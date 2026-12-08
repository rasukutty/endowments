import frappe
from frappe.model.document import Document
from frappe.utils import get_first_day

# core.py = the pure, framework-independent math/parsing rules (derive
# amounts, extract reference numbers, etc). duplicate.py = the 3-level
# duplicate detection that queries the database. Both are plain Python
# modules (not DocTypes) living under cashflow_utils/, shared by this
# controller AND by the Upload page's preview/import code in api.py.
from endowments.endowments.cashflow_utils import core
from endowments.endowments.cashflow_utils import duplicate as duplicate_utils


class Cashflow(Document):
	"""The controller for the main Cashflow DocType - one instance of this
	class wraps every row shown in the Cashflow list. Frappe calls validate()
	automatically every time a record is inserted or saved (via the UI, via
	the Upload page's import, or via bench console) - this is the one place
	all the business rules below always run, no matter how the row got here."""

	def validate(self):
		# Order matters: period/amounts/reference/hash must be computed BEFORE
		# the two check methods, because classify_needs_review() and the
		# duplicate matchers both read those derived fields (self.total,
		# self.row_hash, self.reference_no) off self.
		self.set_period()
		self.set_entity()
		self.set_derived_amounts()
		self.set_reference_no()
		self.set_row_hash()
		self.set_classification_status()
		# Both checks are on by default; an import can opt out of either via
		# doc.flags (set by the Bank Statement Upload wizard's push step when
		# a row is explicitly pushed as-is) to import data untouched.
		# doc.flags is a plain dict Frappe gives every Document for exactly
		# this kind of "just for this one save" signal - it's never saved to
		# the database, so it has no effect on later edits to the same row.
		if not self.flags.get("skip_needs_review_check"):
			self.run_needs_review_check()
		if not self.flags.get("skip_duplicate_check"):
			self.run_duplicate_check()

	def set_period(self):
		"""Period = the 1st of the transaction's month (e.g. 2021-03-17 -> 2021-03-01).
		This is the "month bucket" the Monthly Summary pivot groups rows by -
		storing it as a real Date field (rather than computing it on every
		report query) makes that GROUP BY cheap and matches how the original
		APT Summary excel pivot worked."""
		if self.date:
			self.period = get_first_day(self.date)

	def set_entity(self):
		"""Entity always comes from the row's Bank, never typed in directly or
		copied from anywhere else (e.g. a Transaction-doctype ISIN match) -
		re-derived on every save so it can't silently go stale if the Bank's
		Entity is corrected later."""
		if self.bank:
			self.entity = frappe.db.get_value("Cashflow Bank", self.bank, "entity")

	def set_derived_amounts(self):
		"""Total/Amount/Amount-with-sign are never typed in by a human or
		trusted from an import file - they are always recalculated from
		Debit/Credit here, so they can never silently drift out of sync."""
		self.total, self.amount, self.amount_with_sign = core.derive_amounts(self.debit_amt, self.credit_amt)

	def set_reference_no(self):
		"""Pull the bank's UTR / transaction reference number out of the
		free-text Particulars field, if one is present (coverage varies a lot
		by bank - see core.extract_reference_no). Only fills it in if it's
		still blank, so a value set another way (e.g. a future bank-statement
		import that has a dedicated reference column) is never overwritten."""
		if not self.reference_no:
			self.reference_no = core.extract_reference_no(self.particulars)

	def set_row_hash(self):
		"""A fingerprint of Bank+Date+Particulars+Debit+Credit, used by
		duplicate.py's Level 2 check to find an exact-text duplicate via a
		single indexed lookup instead of comparing every row to every other
		row."""
		self.row_hash = core.compute_row_hash(
			self.bank, self.date, self.particulars, self.debit_amt, self.credit_amt
		)

	def set_classification_status(self):
		""" "Classified" just means at least one of the 6 classification
		columns (Asset Nature, Category, New MIS, Type, Sub-Cat, Transaction
		Category) was filled in - it says nothing about whether that
		classification is correct, only that something was assigned."""
		classified = any(
			[
				self.asset_nature,
				self.category,
				self.new_mis,
				self.type,
				self.sub_cat,
				self.transaction_category,
			]
		)
		self.classification_status = "Classified" if classified else "Unclassified"

	def run_needs_review_check(self):
		"""Decide whether this row needs a human to look at it. The actual
		rules (missing fields, Debit/Credit/Total mismatch, etc) live in
		core.classify_needs_review() - this method just adds one more
		Cashflow-specific reason (Unclassified) and translates the result
		into the review_status/review_reason fields the Needs Review page
		reads."""
		reasons = core.classify_needs_review(self.as_dict())
		if not self.classification_status == "Classified":
			reasons.append("Unclassified - no classification rule matched")

		if reasons:
			# Only auto-promote to Pending if nothing has already set a
			# status - never downgrade an Approved/Rejected/Not-an-Issue
			# decision a human already made on the Needs Review page.
			if self.review_status in (None, "", "Not Required"):
				self.review_status = "Pending"
			self.review_reason = "; ".join(reasons)
		elif self.review_status == "Pending" and not self.reviewed_by:
			# The row no longer has any auto-detected problem (e.g. someone
			# fixed its classification) AND no human ever reviewed it, so it's
			# safe to clear the flag automatically. If a human HAD reviewed
			# it (reviewed_by is set), we leave their decision alone even if
			# the underlying reasons happen to have resolved themselves.
			self.review_status = "Not Required"
			self.review_reason = None

	def run_duplicate_check(self):
		"""Run the Level 1/2/3 duplicate detection (see duplicate.py) - but
		only on a brand-new row, or one that's never been checked before.
		Never re-run automatic detection over a human decision made on the
		Duplicate Review page (Confirm Duplicate / Not a Duplicate) - once a
		person has judged a row, later edits to it should not silently
		overwrite that judgement."""
		if self.is_new() or self.duplicate_status in (None, "", "Not Checked"):
			duplicate_utils.run_duplicate_detection(self)
