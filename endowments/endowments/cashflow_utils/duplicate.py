"""
Duplicate detection for the Cashflow module.

Three levels, in order of confidence (see the architecture discussion with
the user - same day/type/amount alone is explicitly NOT a duplicate signal,
because legitimate same-day/same-amount transactions occur regularly in the
real data):

Level 1 - Reference Number: Bank + Reference No. + Debit + Credit all match
          an existing row. Requires the amount too, because the same UTR can
          legitimately appear twice for a transfer between two of the
          organisation's own accounts (confirmed in the APT sample: CITI
          APEX debit / CITI-Vidyaniti credit sharing one UTR).
Level 2 - Exact match: Bank + Date + full Particulars text + Debit + Credit
          all match (row_hash). Only used when no reference number exists.
Level 3 - Potential Duplicate: same Bank + same/adjacent Date + same amount
          + textually similar (not necessarily identical) Particulars.
          Always a soft "Potential Duplicate" flag for human review - never
          auto-confirmed.
"""

import frappe

from endowments.endowments.cashflow_utils.core import SIMILARITY_THRESHOLD, text_similarity


def find_level1_match(doc):
	"""Highest-confidence check: does any OTHER row already have this exact
	Bank + Reference No. + Debit + Credit combination? A single
	frappe.db.get_value call (one indexed SQL lookup) - cheap even when
	importing thousands of rows one at a time."""
	if not doc.reference_no:
		# Most rows simply have no extractable reference number (coverage
		# varies 0%-96% by bank - see core.extract_reference_no) - that's
		# normal, not suspicious, so we just skip to Level 2 silently.
		return None
	return frappe.db.get_value(
		"Cashflow",
		{
			"bank": doc.bank,
			"reference_no": doc.reference_no,
			"debit_amt": doc.debit_amt or 0,
			"credit_amt": doc.credit_amt or 0,
			"name": ["!=", doc.name or ""],
		},
		"name",
	)


def find_level2_match(doc):
	"""Second-highest confidence: does any other row have the exact same
	row_hash (Bank+Date+full Particulars text+Debit+Credit)? This is what
	catches a plain copy-paste double-entry when there's no reference number
	to key off of."""
	if not doc.row_hash:
		return None
	return frappe.db.get_value(
		"Cashflow",
		{
			"row_hash": doc.row_hash,
			"name": ["!=", doc.name or ""],
		},
		"name",
	)


def find_level3_candidates(doc, window_days=0, limit=20):
	"""Softest check - looks for rows that are suspicious but not provably
	identical: same bank, same date, same amount, and a SIMILAR (not
	identical) narration. Returns a list of candidate row names; the caller
	treats any match as "Potential Duplicate", never auto-confirmed, because
	this check alone cannot tell a real duplicate from two unrelated
	transactions that happen to share a template and an amount (e.g. two
	different mutual funds bought for the same round-number amount on the
	same day - verified as a real, legitimate pattern in the source data)."""
	if not doc.date:
		return []
	amount = doc.debit_amt if doc.debit_amt else doc.credit_amt
	if not amount:
		return []

	# window_days=0 by default (exact date, not "nearby") - widening this
	# was tried during calibration and made the false-positive rate worse,
	# see SIMILARITY_THRESHOLD's comment in core.py for the full story.
	from_date = frappe.utils.add_days(doc.date, -window_days)
	to_date = frappe.utils.add_days(doc.date, window_days)

	filters = {
		"bank": doc.bank,
		"date": ["between", [from_date, to_date]],
		"name": ["!=", doc.name or ""],
	}
	# Only compare against rows with the same sign of movement (a debit only
	# ever matches another debit, a credit only another credit) - comparing a
	# ₹5L outflow to a ₹5L inflow on the same day would be nonsensical.
	if doc.debit_amt:
		filters["debit_amt"] = doc.debit_amt
	else:
		filters["credit_amt"] = doc.credit_amt

	# Narrow down to same bank/date/amount with a cheap SQL filter FIRST,
	# then only run the (relatively expensive) text-similarity comparison
	# against that small candidate set - not against the whole table.
	candidates = frappe.get_all(
		"Cashflow",
		filters=filters,
		fields=["name", "particulars"],
		limit_page_length=limit,
	)
	return [
		c.name for c in candidates if text_similarity(doc.particulars, c.particulars) >= SIMILARITY_THRESHOLD
	]


def get_or_create_duplicate_group(match_level, original_name):
	"""A "Duplicate Group" just links 2+ rows together so the Duplicate
	Review page can show "these rows are suspected copies of each other" as
	one cluster, instead of isolated flags with no visible relationship.
	Reuse the original row's duplicate group if it already has one (so a
	3rd/4th copy of the same transaction joins the same group instead of
	starting a new one), otherwise create a fresh group linking the two
	rows together."""
	existing_group = frappe.db.get_value("Cashflow", original_name, "duplicate_group")
	if existing_group:
		frappe.db.set_value(
			"Cashflow Duplicate Group",
			existing_group,
			"transaction_count",
			(frappe.db.get_value("Cashflow Duplicate Group", existing_group, "transaction_count") or 1) + 1,
		)
		return existing_group

	group = frappe.get_doc(
		{
			"doctype": "Cashflow Duplicate Group",
			"match_level": match_level,
			"status": "Pending",
			"transaction_count": 2,
		}
	).insert(ignore_permissions=True)
	frappe.db.set_value("Cashflow", original_name, "duplicate_group", group.name)
	return group.name


def run_duplicate_detection(doc):
	"""The single entry point Cashflow.validate() calls. Tries Level 1, then
	2, then 3, stopping at the first one that finds something - mutates doc
	in place (sets duplicate_status/duplicate_group/review fields) but does
	NOT save it; the caller's own .insert()/.save() does that."""
	level1 = find_level1_match(doc)
	if level1:
		doc.duplicate_status = "Confirmed Duplicate"
		doc.duplicate_group = get_or_create_duplicate_group("Reference Number", level1)
		return

	level2 = find_level2_match(doc)
	if level2:
		doc.duplicate_status = "Confirmed Duplicate"
		doc.duplicate_group = get_or_create_duplicate_group("Exact Match", level2)
		return

	level3 = find_level3_candidates(doc)
	if level3:
		# Soft flag only - goes to Needs Review too, since a human has to
		# look at it either way (Confirm Duplicate / Not a Duplicate).
		doc.duplicate_status = "Potential Duplicate"
		doc.duplicate_group = get_or_create_duplicate_group("Potential Duplicate", level3[0])
		if doc.review_status in (None, "", "Not Required"):
			doc.review_status = "Pending"
		doc.review_reason = "; ".join(
			filter(
				None,
				[
					doc.review_reason,
					"Potential duplicate - same bank/date/amount with similar wording; needs manual confirmation",
				],
			)
		)
		return

	# None of the three levels found anything suspicious - but don't
	# overwrite a status a human already set (e.g. via the Duplicate Review
	# page) back to "Not a Duplicate" if it was something else already.
	if doc.duplicate_status in (None, "", "Not Checked"):
		doc.duplicate_status = "Not a Duplicate"
