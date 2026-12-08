"""Whitelisted server methods backing the Cashflow List, Review and Summary
pages. The Bank Statement Upload wizard's backend lives in
cashflow_utils/bank_statement_matching.py instead.

"Whitelisted" (the @frappe.whitelist() decorator below) is Frappe's way of
marking a Python function as callable from JavaScript via frappe.call() -
every function in this file with that decorator is a network-reachable API
endpoint; every function without it (the ones starting with `_`) is a private
helper only ever called from inside this file, never directly from the
browser.
"""

import datetime
import json

import frappe
from frappe import _
from frappe.utils import get_datetime, getdate, now_datetime

from endowments.endowments.cashflow_utils import core

# ---------------------------------------------------------------------------
# Bulk actions used by the Cashflow list view (Needs Review / Duplicate Review)
# These are the functions called when you tick a batch of rows on the Needs
# Review or Duplicate Review page and click Approve/Reject/Confirm/Delete.
# ---------------------------------------------------------------------------


def _check_write():
	"""Shared permission guard - throws if the logged-in user's role doesn't
	have write access on Cashflow (e.g. a Cashflow Viewer trying to approve
	something)."""
	if not frappe.has_permission("Cashflow", "write"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)


def _touch_review(names, review_status):
	"""Shared implementation behind approve/reject/mark-not-an-issue: stamps
	every given row with the new status plus who did it and when, using
	frappe.db.set_value (a direct, lightweight UPDATE) rather than loading
	each full Document - this intentionally does NOT re-run Cashflow.validate(),
	so it can't accidentally re-trigger the automatic duplicate/review checks
	and overwrite the human decision that was just made."""
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	now = now_datetime()
	for name in names:
		frappe.db.set_value(
			"Cashflow",
			name,
			{
				"review_status": review_status,
				"reviewed_by": frappe.session.user,
				"reviewed_on": now,
			},
		)


@frappe.whitelist()
def approve_review(names):
	"""names: a JSON array of Cashflow record names, sent from the Needs
	Review page's "Approve selected" button."""
	_touch_review(names, "Approved")


@frappe.whitelist()
def reject_review(names):
	_touch_review(names, "Rejected")


@frappe.whitelist()
def mark_not_an_issue(names):
	_touch_review(names, "Not an Issue")


@frappe.whitelist()
def confirm_duplicate(names):
	"""Called from the Duplicate Review page's "Confirm Duplicate" button -
	a human saying "yes, this row and the others in its duplicate_group
	really are copies of each other". Confirmed-duplicate rows are then
	excluded from every summary total (see EXCLUDE_DUPLICATE_SQL below)."""
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	for name in names:
		frappe.db.set_value("Cashflow", name, "duplicate_status", "Confirmed Duplicate")


@frappe.whitelist()
def mark_not_a_duplicate(names):
	"""The opposite of confirm_duplicate() - a human saying "no, this flag
	was a false positive, this row is legitimate". Clearing the flag this way
	does not delete the duplicate_group link, so the group's history is kept
	for reference."""
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	for name in names:
		frappe.db.set_value("Cashflow", name, "duplicate_status", "Not a Duplicate")


@frappe.whitelist()
def bulk_delete(names):
	"""Permanently removes the given Cashflow records - used by the Delete
	button on both the Needs Review and Duplicate Review pages. Deletes one
	at a time inside a try/except so that one bad row (e.g. something else
	links to it) doesn't abort the whole batch; failures are reported back to
	the frontend instead of silently dropped."""
	if not frappe.has_permission("Cashflow", "delete"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	names = json.loads(names) if isinstance(names, str) else names
	deleted, failed = 0, []
	for name in names:
		try:
			frappe.delete_doc("Cashflow", name, ignore_permissions=False)
			deleted += 1
		except Exception:
			failed.append(name)
	return {"deleted": deleted, "failed": failed}


# ---------------------------------------------------------------------------
# Needs Review page: paginated fetch + summary counts
# These two functions feed the Needs Review page's stat tiles and its table -
# counts() runs on page load (and after every bulk action) to refresh the
# tile numbers, list() fetches the actual rows for whichever status tile is
# currently selected.
# ---------------------------------------------------------------------------


@frappe.whitelist()
def needs_review_counts():
	"""Powers the 4 stat tiles at the top of the Needs Review page."""
	return {
		"pending": frappe.db.count("Cashflow", {"review_status": "Pending"}),
		"approved": frappe.db.count("Cashflow", {"review_status": "Approved"}),
		"rejected": frappe.db.count("Cashflow", {"review_status": "Rejected"}),
		"not_an_issue": frappe.db.count("Cashflow", {"review_status": "Not an Issue"}),
	}


@frappe.whitelist()
def needs_review_list(filters=None, start=0, page_length=20):
	"""filters: JSON object from the page's filter bar (review_status, bank,
	new_mis, type, duplicate_status). review_status defaults to "Pending" -
	that's the tab the page opens on. start/page_length exist for a future
	server-side-paginated version; today the frontend fetches up to 2000 rows
	in one call and paginates client-side via DataTables."""
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	conditions = {"review_status": filters.get("review_status") or "Pending"}
	for field in ("bank", "new_mis", "type", "duplicate_status"):
		if filters.get(field):
			conditions[field] = filters[field]

	total = frappe.db.count("Cashflow", conditions)
	rows = frappe.get_all(
		"Cashflow",
		filters=conditions,
		fields=[
			"name",
			"bank",
			"date",
			"particulars",
			"debit_amt",
			"credit_amt",
			"total",
			"asset_nature",
			"category",
			"isin",
			"new_mis",
			"type",
			"sub_cat",
			"transaction_category",
			"review_status",
			"review_reason",
			"duplicate_status",
			"classification_status",
		],
		order_by="date desc",
		start=int(start),
		page_length=int(page_length),
	)
	return {"total": total, "rows": rows}


# Fields the Needs Review page's inline "Edit" dialog is allowed to change -
# deliberately just Particulars + the 6 classification columns, never
# Bank/Date/Debit/Credit/review_status/duplicate_status etc, so this stays a
# narrow "fix the classification" tool rather than a general field editor.
_EDITABLE_FIELDS = (
	"particulars",
	"asset_nature",
	"category",
	"isin",
	"new_mis",
	"type",
	"sub_cat",
	"transaction_category",
)


@frappe.whitelist()
def update_cashflow_fields(name, values):
	"""Called from the Needs Review page's inline Edit dialog, so a reviewer
	can fix a row's classification directly from the list instead of having
	to open the full Cashflow form. Goes through doc.save() (not a direct
	db_set), so Cashflow.validate()'s run_needs_review_check() re-evaluates
	and automatically clears review_status back to "Not Required" once the
	row no longer has anything to flag - the same logic a fresh import row
	gets, just re-run on demand."""
	_check_write()
	values = json.loads(values) if isinstance(values, str) else (values or {})
	doc = frappe.get_doc("Cashflow", name)
	for field in _EDITABLE_FIELDS:
		if field in values:
			doc.set(field, values[field])
	doc.save(ignore_permissions=True)
	return {
		"review_status": doc.review_status,
		"review_reason": doc.review_reason,
		"classification_status": doc.classification_status,
	}


# Classification-only subset of _EDITABLE_FIELDS - Particulars is excluded
# from bulk edit on purpose: overwriting many different transactions'
# narration with one shared piece of text would almost never be intended.
_BULK_EDITABLE_FIELDS = tuple(f for f in _EDITABLE_FIELDS if f != "particulars")


@frappe.whitelist()
def bulk_update_cashflow_fields(names, values):
	"""Bulk counterpart of update_cashflow_fields(), used by the Needs Review
	page's toolbar "Bulk Edit" action. A field left out of `values` means
	"leave this field as it is" on every row - only fields the reviewer
	actually filled in are touched, so this is safe to use as a quick batch
	classify without risking wiping out values already set on rows that
	didn't need that particular fix. Each row is saved independently (same
	as the per-row import commit loop in this file) so one bad row can't
	abort the whole batch."""
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	values = json.loads(values) if isinstance(values, str) else (values or {})
	values = {k: v for k, v in values.items() if k in _BULK_EDITABLE_FIELDS and v not in (None, "")}
	if not values:
		frappe.throw(_("Nothing to update - set at least one field"))

	updated = 0
	failed = 0
	for name in names:
		try:
			doc = frappe.get_doc("Cashflow", name)
			for field, value in values.items():
				doc.set(field, value)
			doc.save(ignore_permissions=True)
			updated += 1
		except Exception:
			frappe.log_error(title=f"Needs Review bulk edit failed ({name})")
			failed += 1
	return {"updated": updated, "failed": failed}


# ---------------------------------------------------------------------------
# Duplicate Review page: paginated fetch + summary counts
# Mirror of the Needs Review pair above, but keyed on duplicate_status
# instead of review_status.
# ---------------------------------------------------------------------------


@frappe.whitelist()
def duplicate_review_counts():
	return {
		"potential": frappe.db.count("Cashflow", {"duplicate_status": "Potential Duplicate"}),
		"confirmed": frappe.db.count("Cashflow", {"duplicate_status": "Confirmed Duplicate"}),
		"not_duplicate": frappe.db.count("Cashflow", {"duplicate_status": "Not a Duplicate"}),
		"not_checked": frappe.db.count("Cashflow", {"duplicate_status": "Not Checked"}),
	}


@frappe.whitelist()
def duplicate_review_list(filters=None, start=0, page_length=20):
	"""Default view (no duplicate_status filter chosen) shows BOTH Potential
	and Confirmed together, since those are the two statuses that actually
	need a human decision - "Not a Duplicate"/"Not Checked" rows are only
	shown when explicitly filtered to. Ordered by duplicate_group first so
	rows that belong to the same suspected-duplicate cluster sit next to each
	other in the table."""
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	conditions = {
		"duplicate_status": filters.get("duplicate_status")
		or ["in", ["Potential Duplicate", "Confirmed Duplicate"]]
	}
	for field in ("bank", "new_mis", "type"):
		if filters.get(field):
			conditions[field] = filters[field]

	total = frappe.db.count("Cashflow", conditions)
	rows = frappe.get_all(
		"Cashflow",
		filters=conditions,
		fields=[
			"name",
			"bank",
			"date",
			"particulars",
			"debit_amt",
			"credit_amt",
			"total",
			"asset_nature",
			"category",
			"new_mis",
			"type",
			"review_status",
			"duplicate_status",
			"duplicate_group",
			"reference_no",
		],
		order_by="duplicate_group asc, date desc",
		start=int(start),
		page_length=int(page_length),
	)
	return {"total": total, "rows": rows}


@frappe.whitelist()
def get_duplicate_group_members(duplicate_group, exclude=None):
	"""Used by the Duplicate Review page's detail dialog: given one row's
	duplicate_group, fetch every OTHER row in that same group so the user can
	see the full suspected-duplicate cluster side by side before deciding."""
	filters = {"duplicate_group": duplicate_group}
	if exclude:
		filters["name"] = ["!=", exclude]
	return frappe.get_all(
		"Cashflow",
		filters=filters,
		fields=[
			"name",
			"bank",
			"date",
			"particulars",
			"debit_amt",
			"credit_amt",
			"total",
			"duplicate_status",
		],
	)


# ---------------------------------------------------------------------------
# Dashboard / Summary aggregation - always computed live from Cashflow,
# never from a separate stored dataset (see the architecture rule: Cashflow
# is the single source of truth - Bank/Asset/MIS/Monthly Summary are just
# different GROUP BY views over the same table, computed fresh on every
# request).
# ---------------------------------------------------------------------------

# Every query below starts from this clause: a "Confirmed Duplicate" row must
# never contribute to a total, no matter which summary or filter is applied -
# this one constant is reused everywhere instead of repeating the condition.
EXCLUDE_DUPLICATE_SQL = "duplicate_status != 'Confirmed Duplicate'"


def _build_where(filters):
	"""Turns the Summary page's filter bar (a plain dict from JSON) into a
	WHERE clause string + a matching list of query parameters.

	Why raw SQL instead of frappe.get_all(filters=...)? Because these queries
	need sum()/count() aggregates, and a newer Frappe security guard blocks
	passing SQL functions as plain strings inside get_all()'s `fields` list
	(it's meant to stop a malicious client-supplied field list from running
	arbitrary SQL). Since these aggregate expressions are hardcoded by us,
	not user input, that guard doesn't apply here - but it also doesn't allow
	an exception, so frappe.db.sql() with %s placeholders is used instead.
	The actual FILTER VALUES (bank name, dates, years) are still always
	passed as separate `params`, never pasted into the SQL string directly -
	that's what keeps this safe from SQL injection even though the query
	text itself is built with an f-string."""
	clauses = [EXCLUDE_DUPLICATE_SQL]
	params = []
	for field in ("bank", "asset_nature", "category", "new_mis", "type", "sub_cat", "transaction_category"):
		value = filters.get(field)
		if not value:
			continue
		# Each of these is now a multiselect on the Summary page (a list of
		# chosen values), but a plain single string is still accepted too -
		# kept for anything else that might call this with the older filter
		# shape (e.g. a saved link, a future API caller).
		if isinstance(value, list):
			if not value:
				continue
			placeholders = ", ".join(["%s"] * len(value))
			clauses.append(f"`{field}` in ({placeholders})")
			params.extend(value)
		else:
			clauses.append(f"`{field}` = %s")
			params.append(value)
	if filters.get("from_date"):
		clauses.append("`date` >= %s")
		params.append(filters["from_date"])
	if filters.get("to_date"):
		clauses.append("`date` <= %s")
		params.append(filters["to_date"])
	# "years" is the Summary page's year multiselect - a list like [2021, 2023]
	# (possibly non-contiguous), so it needs its own IN(...) clause rather
	# than reusing from_date/to_date (which only express one continuous range).
	years = filters.get("years")
	if years:
		placeholders = ", ".join(["%s"] * len(years))
		clauses.append(f"YEAR(`date`) in ({placeholders})")
		params.extend(int(y) for y in years)
	return " and ".join(clauses), params


@frappe.whitelist()
def get_available_years():
	"""Populates the year checkboxes in the Summary page's filter - queried
	live so it always reflects whatever years actually exist in the data,
	rather than a hardcoded range that would go stale."""
	# Raw SQL skips Frappe's permission layer - same gate as cashflow_summary().
	if not frappe.has_permission("Cashflow", "read"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	rows = frappe.db.sql("select distinct YEAR(date) as y from `tabCashflow` order by y", as_dict=True)
	return [r.y for r in rows if r.y]


# Only these columns may be queried by get_filter_values() - never build the
# column name from the raw `fieldname` argument a browser sends without
# checking it against this allowlist first (that's the only thing standing
# between this endpoint and an arbitrary-column SQL injection).
_FILTER_VALUE_FIELDS = {
	"bank",
	"asset_nature",
	"category",
	"new_mis",
	"type",
	"sub_cat",
	"transaction_category",
	"entity",
}


@frappe.whitelist()
def get_filter_values(fieldname):
	"""Populates each multiselect dropdown on the Summary page's filter bar
	(Bank, Asset Nature, Category, New MIS, Type) with whatever values
	actually appear in the data - same idea as get_available_years() above,
	just generalised to any of the classification columns instead of being
	hardcoded to one field."""
	if not frappe.has_permission("Cashflow", "read"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	if fieldname not in _FILTER_VALUE_FIELDS:
		frappe.throw(_("Invalid field"))
	rows = frappe.db.sql(
		f"select distinct `{fieldname}` as v from `tabCashflow` "
		f"where `{fieldname}` is not null and `{fieldname}` != '' order by v",
		as_dict=True,
	)
	return [r.v for r in rows]


@frappe.whitelist()
def dashboard_counts():
	"""Feeds the Number Cards on the Cashflow Management workspace (Total
	Debit/Credit, Transactions, Needs Review, Duplicates) - unfiltered,
	whole-table figures, unlike cashflow_summary() below which respects the
	Summary page's filter bar."""
	total = frappe.db.count("Cashflow")
	needs_review = frappe.db.count("Cashflow", {"review_status": "Pending"})
	duplicates = frappe.db.count("Cashflow", {"duplicate_status": "Confirmed Duplicate"})
	row = frappe.db.sql(
		f"select sum(debit_amt) as debit, sum(credit_amt) as credit "
		f"from `tabCashflow` where {EXCLUDE_DUPLICATE_SQL}",
		as_dict=True,
	)[0]
	debit = row.debit or 0
	credit = row.credit or 0
	return {
		"total_transactions": total,
		"needs_review": needs_review,
		"duplicates": duplicates,
		"total_debit": debit,
		"total_credit": credit,
		"net_cashflow": credit + debit,
	}


@frappe.whitelist()
def cashflow_summary(filters: str | dict | None = None):
	"""The single call the Cashflow Summary page makes on load and whenever
	"Apply Filters" is clicked - runs 5 separate aggregate queries (one per
	section of the page) all sharing the same WHERE clause from
	_build_where(), so every number on the page is always consistent with
	the same filter selection."""
	# These are raw-SQL aggregates (they skip Frappe's permission layer), so
	# check Cashflow read access explicitly before returning any figures.
	if not frappe.has_permission("Cashflow", "read"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	where, params = _build_where(filters)

	# Overall Summary: one row, no GROUP BY.
	overall = frappe.db.sql(
		f"select sum(debit_amt) as debit, sum(credit_amt) as credit, count(name) as cnt "
		f"from `tabCashflow` where {where}",
		params,
		as_dict=True,
	)[0]

	# Bank Summary: one row per bank.
	bank_summary = frappe.db.sql(
		f"select bank, sum(debit_amt) as debit, sum(credit_amt) as credit, count(name) as cnt "
		f"from `tabCashflow` where {where} group by bank order by bank",
		params,
		as_dict=True,
	)

	# Asset Summary: Asset Nature -> Category, as a flat two-column grouping
	# (NOT an enforced tree - see the architecture notes: these two fields
	# don't form a clean parent/child hierarchy in the real data, so the
	# frontend just groups sequentially rather than assuming one).
	asset_summary = frappe.db.sql(
		f"select asset_nature, category, sum(total) as total, count(name) as cnt "
		f"from `tabCashflow` where {where} group by asset_nature, category order by asset_nature, category",
		params,
		as_dict=True,
	)

	# MIS Summary: New MIS -> Sub Category, same flat-grouping approach as
	# above - this is the real taxonomy hierarchy (New MIS.sub_categories),
	# matching the original APT Summary pivot's row structure (e.g. "Equity"
	# with "Interest"/"Sell"/"Buy" beneath it), unlike Type which doesn't
	# nest under New MIS at all.
	mis_summary = frappe.db.sql(
		f"select new_mis, sub_cat, sum(total) as total, count(name) as cnt "
		f"from `tabCashflow` where {where} group by new_mis, sub_cat order by new_mis, sub_cat",
		params,
		as_dict=True,
	)

	# Three-level grouping (New MIS -> Sub Category -> Transaction Category)
	# per month, so the frontend can rebuild the nested APT Summary pivot
	# (e.g. "Equity" > "AIF" > Buy / Sell / Interest). The page adds the
	# levels up itself, so New MIS and Sub Category totals are unchanged.
	monthly = frappe.db.sql(
		f"select period, new_mis, sub_cat, transaction_category, sum(total) as total "
		f"from `tabCashflow` where {where} "
		f"group by period, new_mis, sub_cat, transaction_category order by period",
		params,
		as_dict=True,
	)

	# Money in / money out per month, for the page's "Monthly cash movement"
	# chart. Same WHERE as every other block, so the chart agrees with the
	# KPI cards and tables.
	monthly_flow = frappe.db.sql(
		f"select period, sum(credit_amt) as credit, sum(debit_amt) as debit, count(name) as cnt "
		f"from `tabCashflow` where {where} and period is not null "
		f"group by period order by period",
		params,
		as_dict=True,
	)

	return {
		"monthly_flow": monthly_flow,
		"overall": {
			"total_debit": overall.debit or 0,
			"total_credit": overall.credit or 0,
			# Debit is stored as a negative number, Credit as positive, so
			# Total (and this sum) nets toward zero when the books balance -
			# that's expected, not a bug; it reflects double-entry style data,
			# not "nothing happened".
			"net_cashflow": (overall.credit or 0) + (overall.debit or 0),
			"transaction_count": overall.cnt or 0,
		},
		"bank_summary": bank_summary,
		"asset_summary": asset_summary,
		"mis_summary": mis_summary,
		"monthly_summary": monthly,
	}


# Cashflow.fund_name/type/new_mis/sub_cat/transaction_category are plain
# free-text fields (editing any of them doesn't need to match a real
# Transaction record), but typing one from scratch every time invites typos
# against the real taxonomy that already lives in Transaction - so these
# are shown as suggestions only (Autocomplete, not Link/Select): picking
# one or typing something brand new both just save as plain text, exactly
# like today, with nothing enforced.
CASHFLOW_SUGGESTION_FIELDS = ("fund_name", "type", "new_mis", "sub_cat", "transaction_category")


@frappe.whitelist()
def get_cashflow_field_suggestions():
	out = {}
	for field in CASHFLOW_SUGGESTION_FIELDS:
		out[field] = frappe.db.sql_list(
			f"""
			select distinct `{field}` from `tabTransactions`
			where `{field}` is not null and `{field}` != ''
			order by `{field}`
			limit 500
			"""
		)

	# New MIS -> Sub-Cat suggestion, for auto-filling Sub-Cat the moment New
	# MIS is picked (most-used Sub-Cat for that New MIS first, since that's
	# the one worth defaulting to - the user can still change it). Counts
	# rather than a plain distinct, specifically to get that ordering.
	pairs = frappe.db.sql(
		"""
		select new_mis, sub_cat, count(*) as cnt
		from `tabTransactions`
		where new_mis is not null and new_mis != '' and sub_cat is not null and sub_cat != ''
		group by new_mis, sub_cat
		order by new_mis, cnt desc
		"""
	)
	new_mis_sub_cat_map = {}
	for new_mis, sub_cat, _cnt in pairs:
		new_mis_sub_cat_map.setdefault(new_mis, []).append(sub_cat)
	out["new_mis_sub_cat_map"] = new_mis_sub_cat_map
	return out
