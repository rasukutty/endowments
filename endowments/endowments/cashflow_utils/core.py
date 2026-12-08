"""
Shared, framework-independent business logic for the Cashflow module.

Kept free of Frappe Document objects so the same functions can run both
inside a Document.validate() and inside a pure-python preview (no DB writes)
during the Review step of the Bank Statement Upload wizard.
"""

import hashlib
import re
from difflib import SequenceMatcher

# The 16 business columns of the source APT Cash Flow excel, in order.
APT_CASHFLOW_COLUMNS = [
	"Bank",
	"Period",
	"DATE",
	"Particulars",
	"DEBIT AMT",
	"CREDIT AMT",
	"Total",
	"Asset Nature",
	"Category",
	"ISIN",
	"New MIS",
	"Type",
	"Sub-Cat",
	"Transaction Category",
	"Amount",
	"Amount with sign",
]

# Structurally required - a row without these cannot be reasoned about at all.
REQUIRED_COLUMNS = ["Bank", "DATE"]

# Two narration formats seen in the real data, tried in order:
#   "...TRN REF NO:D01ZOAC210045TyW"           -> matches pattern 1
#   "...UTR HDFCH00467114659||TRF FROM..."     -> matches pattern 2
# Pattern 1 is checked first because some narrations contain both and the
# TRN REF NO is the more specific/reliable one of the two.
REF_NO_PATTERNS = [
	re.compile(r"TRN REF NO[:\s]*([A-Za-z0-9]+)", re.IGNORECASE),
	re.compile(r"UTR[\s\|]*([A-Za-z0-9]+)", re.IGNORECASE),
]

AMOUNT_TOLERANCE = 1.0  # rupee-level rounding tolerance
SIMILARITY_THRESHOLD = 0.92  # for the "similar particulars" Level 3 check
# NB: verified against real data - narrations for genuinely different funds
# bought on the same day share a large boilerplate template ("PAYMENT
# TOWARDS <FUND NAME> - DIRECT ...", "BOOK TRANSFER||...||TRF TO||<FUND>||...")
# and scored 0.64-0.78 on this metric across several real same-day, same-amount,
# different-fund pairs in the APT sample - all of which must NOT be flagged.
# 0.92 was calibrated to sit above that cluster.


def extract_reference_no(particulars):
	"""Pull the bank UTR / TRN REF NO out of a Particulars/Narration string.

	Coverage is inconsistent by bank (verified against the APT Cash Flow
	sample: ~96% for CITI APT, ~0% for PIT-256) - callers must treat a
	missing reference number as normal, not an error.
	"""
	if not particulars or not isinstance(particulars, str):
		return None
	for pattern in REF_NO_PATTERNS:
		m = pattern.search(particulars)
		if m:
			return m.group(1)
	return None


def normalize_text(value):
	"""Collapse whitespace and uppercase, so two narrations that differ only
	in casing or a stray extra space/newline still compare as identical."""
	if not value:
		return ""
	return re.sub(r"\s+", " ", str(value)).strip().upper()


def text_similarity(a, b):
	"""0.0 (nothing alike) to 1.0 (identical) similarity between two
	narration strings, used only by duplicate.py's Level 3 "potential
	duplicate" check. See SIMILARITY_THRESHOLD above for how the cutoff was
	picked - this is deliberately a soft, approximate signal, not an exact
	match (that's what compute_row_hash is for)."""
	a, b = normalize_text(a), normalize_text(b)
	if not a or not b:
		return 0.0
	return SequenceMatcher(None, a, b).ratio()


def compute_row_hash(bank, date, particulars, debit_amt, credit_amt):
	"""Level 2 exact-match key: Bank + Date + full Particulars text + Debit + Credit."""
	key = "|".join(
		[
			normalize_text(bank),
			str(date or ""),
			normalize_text(particulars),
			f"{float(debit_amt or 0):.2f}",
			f"{float(credit_amt or 0):.2f}",
		]
	)
	return hashlib.sha1(key.encode("utf-8")).hexdigest()


def derive_amounts(debit_amt, credit_amt):
	"""Total = Debit + Credit (verified: 0 mismatches across 12,123 source rows).
	Amount = ABS(Total); Amount with sign = -Total (verified formulas)."""
	debit_amt = float(debit_amt or 0)
	credit_amt = float(credit_amt or 0)
	total = debit_amt + credit_amt
	amount = abs(total)
	amount_with_sign = -total
	return total, amount, amount_with_sign


def classify_needs_review(row):
	"""row: dict with the business fields (keys match Cashflow fieldnames).
	Returns a list of human-readable reasons; empty list = no review needed.

	Deliberately does NOT flag a missing ISIN - many legitimate non-security
	transactions (transfers, expenses, interbank) have no ISIN/fund name in
	the source data (4,429 / 12,123 rows in the APT sample).
	"""
	reasons = []

	# --- missing-field checks: each one appends its own plain-English reason,
	# so review_reason on the Cashflow row can show exactly what's wrong ---
	if not row.get("particulars"):
		reasons.append("Missing Particulars")

	if not row.get("transaction_category"):
		reasons.append("Missing Transaction Category")

	# --- arithmetic check: Debit + Credit must equal Total within a 1-rupee
	# rounding tolerance (verified: 0 violations across the full 12,123-row
	# source file, so any mismatch here is a genuine data problem) ---
	debit_amt = float(row.get("debit_amt") or 0)
	credit_amt = float(row.get("credit_amt") or 0)
	total = row.get("total")
	if total is None:
		reasons.append("Missing Total")
	elif abs((debit_amt + credit_amt) - float(total)) > AMOUNT_TOLERANCE:
		reasons.append("Debit/Credit/Total relationship does not reconcile")

	if row.get("amount") is None:
		reasons.append("Missing Amount")
	if row.get("amount_with_sign") is None:
		reasons.append("Missing Amount with Sign")

	# A row needs SOME classification to be useful in the Asset/MIS summaries -
	# it doesn't matter which of the two, just that it isn't completely blank.
	if not row.get("asset_nature") and not row.get("category"):
		reasons.append("Missing classification (Asset Nature / Category)")

	return reasons
