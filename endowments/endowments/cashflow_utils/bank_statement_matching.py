"""Backend for the "Bank Statement Upload" wizard - a 4-step tab flow:
  1. Upload - pick a file (+ Default Bank, for the raw Bank Statement path)
  2. Insert into Cashflow - parsing + ISIN/keyword matching happen here,
     and every row is inserted as a REAL Cashflow record immediately
     (through the exact same Cashflow.validate() pipeline - duplicate
     detection, needs-review flagging - every other Cashflow row goes
     through, no matter how it got here).
  3. Review & fix unmapped - edits/bulk-edits those now-live Cashflow rows
     directly (scoped to this import batch via Cashflow.import_reference).
  4. Push to Transactions - a separate, later step: pushes this batch's
     eligible rows into the Transaction master (reusing transaction_sync.py,
     the same logic the standalone "Sync to Transactions" page uses).

Matching: extracts an ISIN out of each row's statement text (Narrative
preferred, Particulars as fallback) and looks it up against the `Transaction`
doctype - copying its Fund Name/Ticker/Type/New MIS/Sub-Cat/tax-rate fields
onto the Cashflow row. In real data Transaction.isin isn't reliably a formal
ISIN code (it's also used to hold a plain fund/account name), so a formal-
ISIN miss falls back to free-text substring matching against every known
Transaction identifier, and finally to the Cashflow Classification Rule
keyword engine for rows with nothing ISIN-like at all.
"""
import datetime
import json
import re

import frappe
from frappe import _
from frappe.utils import flt, getdate

from endowments.endowments.cashflow_utils import core

# ---------------------------------------------------------------------------
# File parsing - CSV / Excel / PDF -> plain row dicts (raw Bank Statement path)
# ---------------------------------------------------------------------------

# Maps a lower-cased raw-statement column header to one of our internal
# staging keys. Different banks name these differently, so this list is
# intentionally broad/fuzzy - add more aliases here as new bank export
# formats are seen.
#
# "narration"/"narrative"/"particulars" are kept in their own tier, ranked
# ahead of "transaction description"/"description" below (RAW_HEADER_MAP_
# FALLBACK) - several real bank exports carry BOTH a genuinely descriptive
# Narration/Particulars column AND a near-useless generic "Transaction
# Description" column (e.g. just "DEBIT"/"CREDIT" or a boilerplate string),
# and column order varies by bank. Without this split, whichever one simply
# happened to appear first in the file won, which silently fed the generic
# column into matching/display instead of the real one.
RAW_HEADER_MAP = {
	"value date": "date",
	"transaction date": "date",
	"date": "date",
	"particulars": "particulars",
	"narration": "narrative",
	"narrative": "narrative",
	"transaction amount": "amount_with_sign",
	"amount": "amount_with_sign",
	"debit": "debit_amt",
	"debit amount": "debit_amt",
	"debit amt": "debit_amt",
	"withdrawal amt": "debit_amt",
	"credit": "credit_amt",
	"credit amount": "credit_amt",
	"credit amt": "credit_amt",
	"deposit amt": "credit_amt",
	"customer reference number": "reference_no",
	"reference no": "reference_no",
	"reference number": "reference_no",
	"cheque no": "reference_no",
	"bank reference number": "bank_reference_no",
}

# Only consulted for an internal key RAW_HEADER_MAP didn't already fill -
# see the note above.
RAW_HEADER_MAP_FALLBACK = {
	"transaction description": "particulars",
	"description": "particulars",
}

# A full 12-char ISIN is "2-letter country + 9 alphanumeric + 1 check digit",
# but matching that generically (with a word boundary) both MISSES real
# matches - verified against real sample data, narration text often runs the
# ISIN straight into an adjacent stray character with no boundary, e.g.
# "IINE134E07380" - and produces false positives from ordinary bank
# reference numbers that happen to contain "IN", e.g. "CITIN26723796451" (a
# UTR number) would otherwise look like a plausible ISIN. Since every Indian
# ISIN starts with "INE" (equities/debt) or "INF" (mutual fund units) - this
# app only ever deals with Indian securities - anchoring on that 3-letter
# depository prefix instead of a generic 2-letter country code avoids both
# problems without needing a full check-digit validator (which real/test
# data here isn't guaranteed to satisfy anyway).
ISIN_PATTERN = re.compile(r"IN[EF][A-Z0-9]{8}[0-9]", re.IGNORECASE)


def extract_isin(text):
	"""Pulls an ISIN out of free narration text, if one is present. Coverage
	is inherently partial - only security-related rows (interest, dividend,
	buy/sell) tend to carry one; NEFT/salary/EFT rows never will, which is
	expected and handled by the keyword-rule fallback below, not an error."""
	if not text or not isinstance(text, str):
		return None
	m = ISIN_PATTERN.search(text)
	return m.group(0).upper() if m else None


def _parse_raw_amount(value):
	"""Raw bank exports often format amounts as text with a leading "'"
	(Excel's "force text" marker), thousand separators and a leading '-' for
	debits, e.g. "'-12,400,000.00" or "31,53,00,000.00" - this strips all of
	that down to a plain float."""
	if value is None or value == "":
		return 0.0
	text = str(value).strip().lstrip("'").replace(",", "")
	try:
		return float(text)
	except ValueError:
		return 0.0


def _parse_quantity(value):
	"""Same comma/force-text-quote stripping as _parse_raw_amount, but
	returns None (not 0.0) for a blank or unparseable cell, so a bad cell in
	the uploaded Quantity template is skipped rather than silently zeroing
	out that row - a bulk upload's whole point is entering real numbers,
	most of which will have thousand separators exactly like the amount
	columns already handled elsewhere in this file."""
	if value is None or value == "":
		return None
	text = str(value).strip().lstrip("'").replace(",", "")
	try:
		return float(text)
	except ValueError:
		return None


def _normalize_raw_date(value):
	"""Raw bank statement dates arrive as a plain string (CSV) in whatever
	format the bank exports - commonly MM/DD/YYYY or DD/MM/YYYY, never ISO -
	or as a native date/datetime object (Excel, via openpyxl). MariaDB's Date
	column rejects a non-ISO string outright ("Incorrect date value"), so
	every raw-statement date is normalised to ISO (YYYY-MM-DD) here, before
	it's saved. Returns None (rather than raising) on anything unparseable,
	so that row falls through to the existing "missing date = invalid row"
	handling instead of crashing the whole import."""
	if value is None or value == "":
		return None
	if isinstance(value, (datetime.date, datetime.datetime)):
		return value.strftime("%Y-%m-%d")
	try:
		return getdate(str(value).strip()).strftime("%Y-%m-%d")
	except Exception:
		return None


def _rows_from_header_and_iter(header, rows_iter):
	"""Given a header row and an iterator of raw data rows (each a plain
	sequence of cell values), builds the {fieldname: column index} map and
	returns the list of row dicts. Shared by the CSV/Excel/PDF paths below -
	they only differ in how they produce `header`/`rows_iter`."""
	col_index = {}
	for i, cell in enumerate(header):
		if not cell:
			continue
		key = str(cell).strip().lower()
		if key in RAW_HEADER_MAP:
			# First match wins per internal key, so a second, later column
			# with the same mapped key can't override an earlier one.
			col_index.setdefault(RAW_HEADER_MAP[key], i)
	# Fallback headers ("Transaction Description"/"Description") only fill a
	# key the preferred pass above left empty - see the note on
	# RAW_HEADER_MAP_FALLBACK.
	for i, cell in enumerate(header):
		if not cell:
			continue
		key = str(cell).strip().lower()
		if key in RAW_HEADER_MAP_FALLBACK:
			col_index.setdefault(RAW_HEADER_MAP_FALLBACK[key], i)

	if "date" not in col_index:
		frappe.throw(_("The uploaded file is missing a transaction date column"))
	if not ({"amount_with_sign", "debit_amt", "credit_amt"} & col_index.keys()):
		frappe.throw(_("The uploaded file is missing a transaction amount column"))

	rows = []
	for raw in rows_iter:
		if raw is None or all(v is None or v == "" for v in raw):
			continue  # skip fully blank rows
		row = {}
		for field, idx in col_index.items():
			row[field] = raw[idx] if idx < len(raw) else None
		row["date"] = _normalize_raw_date(row.get("date"))
		rows.append(row)
	return rows


def _read_csv_or_excel_rows(file_doc, path):
	if (file_doc.file_name or "").lower().endswith(".csv"):
		import csv

		with open(path, newline="", encoding="utf-8-sig") as f:
			reader = csv.reader(f)
			try:
				header = next(reader)
			except StopIteration:
				frappe.throw(_("The uploaded file is empty"))
			return _rows_from_header_and_iter(header, reader)

	import openpyxl

	wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
	ws = wb.worksheets[0]
	rows_iter = ws.iter_rows(values_only=True)
	header = next(rows_iter)
	return _rows_from_header_and_iter(header, rows_iter)


def _read_pdf_rows(path):
	"""PDF bank statements have no real table structure to parse (no cell
	boundaries, unlike .xlsx) - this extracts text per page via `pypdf`
	(already an app dependency, used elsewhere in utils/email_fetcher.py)
	and splits each line into columns on runs of 2+ spaces, which is how
	most bank-statement PDF exports visually align columns. This is
	inherently heuristic and WILL need tuning against real sample PDFs from
	different banks - it is not as reliable as the CSV/Excel path."""
	import pypdf

	reader = pypdf.PdfReader(path)
	lines = []
	for page in reader.pages:
		text = page.extract_text() or ""
		lines.extend(line for line in text.split("\n") if line.strip())

	if not lines:
		frappe.throw(_("Could not extract any text from the PDF - it may be a scanned image rather than a text PDF"))

	def split_columns(line):
		return [c.strip() for c in re.split(r" {2,}|\t+", line.strip()) if c.strip()]

	header_idx = None
	header_cols = None
	for i, line in enumerate(lines):
		cols = [c.lower() for c in split_columns(line)]
		if any(c in RAW_HEADER_MAP and RAW_HEADER_MAP[c] == "date" for c in cols):
			header_idx, header_cols = i, split_columns(line)
			break
	if header_idx is None:
		frappe.throw(_("Could not find a header row (with a date column) in the PDF"))

	data_lines = (split_columns(line) for line in lines[header_idx + 1:])
	return _rows_from_header_and_iter(header_cols, data_lines)


def read_statement_rows(file_url):
	"""Opens an uploaded raw bank statement (.csv/.xlsx/.xls/.pdf) and
	returns rows keyed by our internal staging fields (date, particulars,
	narrative, reference_no, and either amount_with_sign or debit_amt/
	credit_amt - not yet split into signed debit/credit)."""
	file_doc = frappe.get_doc("File", {"file_url": file_url})
	path = file_doc.get_full_path()

	if (file_doc.file_name or "").lower().endswith(".pdf"):
		return _read_pdf_rows(path)
	return _read_csv_or_excel_rows(file_doc, path)


# ---------------------------------------------------------------------------
# Matching: ISIN-against-Transaction-history first, keyword rules fallback.
# Entity is NOT set here - Cashflow.set_entity() derives it from the row's
# Bank automatically on every save, so the matching engine never has to.
# ---------------------------------------------------------------------------

_TRANSACTION_MATCH_FIELDS = [
	"fund_name", "type", "new_mis", "sub_cat", "ticker",
	"security_tax_rate", "entity_rate", "income_tax_rate",
	"gain_tax_rate", "entity_max_tax_rate", "transaction_category",
]


def lookup_transaction_by_isin(isin):
	"""Looks up the best historical `Transaction` record for this exact
	ISIN/identifier. Returns a dict of the classification + fund-detail
	fields to copy (Fund Name, Ticker, tax/entity rates, Type, New MIS,
	Sub-Cat), or None if it has never been seen before (which just means
	Unmapped, not an error - the master data is populated separately/over
	time).

	Classified rows are ranked ahead of blank ones regardless of date, THEN
	by most recent transaction_date - without this, a blank Transaction
	record created by pushing an unclassified row (isin known, nothing else)
	always has today's date, so a plain "most recent" sort would pick it
	over a properly classified but older historical record for the same
	ISIN, and every subsequent match for that ISIN would copy nothing - a
	self-reinforcing feedback loop (seen in real data: a bond ISIN with 5
	correctly classified years of history started matching a same-day blank
	row instead, the moment that blank row existed)."""
	# frappe.get_all's order_by rejects raw CASE expressions (not a plain
	# "field direction" clause), so this goes through frappe.db.sql directly.
	fields_sql = ", ".join(f"`{f}`" for f in _TRANSACTION_MATCH_FIELDS)
	rows = frappe.db.sql(
		f"""
		select {fields_sql}
		from `tabTransaction`
		where isin = %s
		order by (case when `type` is not null and `type` != '' then 1 else 0 end) desc,
				 `transaction_date` desc
		limit 1
		""",
		(isin,), as_dict=True,
	)
	return rows[0] if rows else None


@frappe.whitelist()
def get_transaction_match_for_isin(isin):
	"""Live counterpart of the auto-match this same lookup already does
	during import (match_row/_commit_bulk_excel_import) - lets the Edit
	panel offer the same "fill from Transaction history" behaviour the
	moment a reviewer types/changes an ISIN by hand, not just at import
	time."""
	isin = (isin or "").strip()
	if not isin:
		return None
	return lookup_transaction_by_isin(isin)


# A Transaction.isin value that looks like a one-time bank payment
# reference (UTR/NEFT/RTGS/TRN REF) rather than a reusable fund/security
# identifier must never be used for substring matching - verified against
# real data: a single such value matched EVERY row that happened to quote
# the same UTR, copying its classification onto all of them regardless of
# whether they had anything to do with each other.
_REFERENCE_LIKE_PATTERN = re.compile(r"\bUTR\b|\bNEFT\b|\bRTGS\b|\bTRN REF\b", re.IGNORECASE)

# Real data also uses several literal "no ISIN available" placeholders in
# Transaction.isin ("0", "NA", "N/A", "-", "NIL", ...) instead of leaving it
# blank. Treating one of these as a reusable identifier is far worse than
# the UTR case above: "0" alone matched 471 Transaction rows and, as a
# substring, is contained in almost every bank statement line that quotes
# any amount or date - it was silently "Mapping" nearly everything in the
# wizard to a blank classification. Excluded by exact value (case-
# insensitive) and, as a second safety net, by a minimum length - a genuine
# fund/account identifier is never this short.
_PLACEHOLDER_IDENTIFIERS = {"0", "NA", "N/A", "NIL", "NONE", "-", "--", "NULL"}
_MIN_IDENTIFIER_LENGTH = 4


def get_known_transaction_identifiers():
	"""All distinct values ever used in Transaction.isin. In real data this
	field is NOT reliably a formal 12-char ISIN code - it is also used to
	hold a plain fund/account name (e.g. "ASK- RESSF III", "Citibank
	Vidyaniti"), so matching can't rely on ISIN-regex extraction alone.
	Sorted longest-first so a more specific identifier is checked before a
	shorter one that might also appear as its substring. Fetched once per
	import (not per row) and passed into match_row(), since this list is
	the same for every row being matched."""
	values = frappe.get_all("Transaction", pluck="isin", distinct=True)
	cleaned = {
		v.strip() for v in values
		if v and v.strip()
		and len(v.strip()) >= _MIN_IDENTIFIER_LENGTH
		and v.strip().upper() not in _PLACEHOLDER_IDENTIFIERS
		and not _REFERENCE_LIKE_PATTERN.search(v)
	}
	return sorted(cleaned, key=len, reverse=True)


def _apply_classification_rules(source_text, bank):
	"""Keyword-rule fallback for rows with no ISIN match - matches each
	active Cashflow Classification Rule's matching_text as a case-insensitive
	substring against the row's source text. Bank-specific rules are tried
	before bank-agnostic ones (rules with no Bank set), each group ordered by
	priority; first match wins. Returns None if nothing matches, which the
	caller treats as Unmapped."""
	rules = frappe.get_all(
		"Cashflow Classification Rule",
		filters={"active": 1},
		fields=["bank", "matching_text", "priority", "asset_nature", "category",
				"isin", "new_mis", "type", "sub_cat", "transaction_category"],
		order_by="priority asc",
	)
	bank_rules = [r for r in rules if r.bank == bank]
	general_rules = [r for r in rules if not r.bank]
	normalized = core.normalize_text(source_text)
	if not normalized:
		return None
	for rule in bank_rules + general_rules:
		if rule.matching_text and rule.matching_text.strip().upper() in normalized:
			return rule
	return None


def match_row(row, bank_name, known_identifiers=None):
	"""Fills in classification + mapping-status fields on one row dict, in
	place. `row` must already have "particulars"/"narrative" set (narrative
	preferred for matching, per the user's instruction - particulars is the
	fallback when a statement has no separate Narrative column).

	`known_identifiers` should be get_known_transaction_identifiers()'s
	result, computed ONCE per import and passed in here - callers that skip
	it get a correct but much slower per-row DB query instead."""
	source_text = row.get("narrative") or row.get("particulars") or ""

	# 1. A formal ISIN embedded in the text (e.g. "INE134E07380" for
	#    interest/dividend rows) - looked up by exact match.
	isin = extract_isin(source_text)
	match = lookup_transaction_by_isin(isin) if isin else None

	# 2. Fall back to treating Transaction.isin as a free-text identifier
	#    (fund/account name etc, not only a formal ISIN code) - checked by
	#    substring, longest identifier first, since that's how this field is
	#    actually used in this app's real data.
	identifier = isin
	if not match:
		if known_identifiers is None:
			known_identifiers = get_known_transaction_identifiers()
		normalized = source_text.upper()
		for candidate in known_identifiers:
			if candidate.upper() in normalized:
				identifier = candidate
				match = lookup_transaction_by_isin(candidate)
				break

	row["isin"] = identifier
	matched_via_formal_isin = bool(isin)

	if match:
		row.update({
			"fund_name": match.fund_name,
			"ticker": match.ticker,
			"security_tax_rate": match.security_tax_rate,
			"entity_rate": match.entity_rate,
			"income_tax_rate": match.income_tax_rate,
			"gain_tax_rate": match.gain_tax_rate,
			"entity_max_tax_rate": match.entity_max_tax_rate,
			"type": match.type,
			"new_mis": match.new_mis,
			"sub_cat": match.sub_cat,
			"transaction_category": match.transaction_category,
			"mapping_status": "Mapped",
			"map_method": "Auto",
			"matched_via": "ISIN Match" if matched_via_formal_isin else "Fund Name Match",
			"confidence": "High",
		})
		return row
	if isin:
		# A formal ISIN was found in the text but has no Transaction history
		# yet - still worth showing to the reviewer, but there is nothing to
		# auto-classify from (and no point trying keyword rules on a row
		# that's clearly a security transaction, not a fee/transfer/etc).
		row["mapping_status"] = "Unmapped"
		return row

	rule = _apply_classification_rules(source_text, bank_name)
	if rule:
		row.update({
			"asset_nature": rule.asset_nature,
			"category": rule.category,
			"isin": rule.isin or row.get("isin"),
			"new_mis": rule.new_mis,
			"type": rule.type,
			"sub_cat": rule.sub_cat,
			"transaction_category": rule.transaction_category,
			"mapping_status": "Mapped",
			"map_method": "Auto",
			"matched_via": "Keyword Rule",
			"confidence": "Medium",
		})
	else:
		row["mapping_status"] = "Unmapped"
	return row


_CASHFLOW_ROW_FIELDS = (
	"asset_nature", "category", "isin", "fund_name", "ticker",
	"security_tax_rate", "entity_rate", "income_tax_rate", "gain_tax_rate",
	"entity_max_tax_rate", "new_mis", "type", "sub_cat", "transaction_category",
	"mapping_status", "map_method", "matched_via", "confidence",
)


def _make_cashflow_doc(bank, date, particulars, debit_amt, credit_amt,
						reference_no, source, import_name, row):
	doc = {
		"doctype": "Cashflow",
		"bank": bank,
		"date": date,
		"particulars": particulars,
		"reference_no": reference_no,
		"debit_amt": debit_amt or 0,
		"credit_amt": credit_amt or 0,
		"source": source,
		"import_reference": import_name,
	}
	for field in _CASHFLOW_ROW_FIELDS:
		if row.get(field) is not None:
			doc[field] = row[field]
	return frappe.get_doc(doc)


def _update_batch_summary(import_name, status=None):
	"""Recomputes the Bank Statement Import parent's summary tiles straight
	from the Cashflow rows that carry its import_reference - there is no
	separate staging table to keep in sync any more, Cashflow IS the data."""
	counts = frappe.db.get_all(
		"Cashflow", filters={"import_reference": import_name},
		fields=["mapping_status", "pushed_to_transaction", "debit_amt", "credit_amt"],
	)
	total = len(counts)
	mapped = sum(1 for c in counts if c.mapping_status == "Mapped")
	pushed = sum(1 for c in counts if c.pushed_to_transaction)
	total_amount = sum((c.debit_amt or 0) + (c.credit_amt or 0) for c in counts)

	updates = {
		"total_rows": total,
		"mapped_count": mapped,
		"unmapped_count": total - mapped,
		"pushed_count": pushed,
		"total_amount": total_amount,
	}
	if status:
		updates["status"] = status
	frappe.db.set_value("Bank Statement Import", import_name, updates)
	frappe.db.commit()


# ---------------------------------------------------------------------------
# Whitelisted endpoints - Tab 1/2: upload, parse, insert into Cashflow
# ---------------------------------------------------------------------------

@frappe.whitelist()
def start_bank_statement_import(file_url, default_bank, title=None):
	"""Tab 1 -> Tab 2: creates the batch record and hands parsing+matching+
	Cashflow-insertion off to a background job (a multi-thousand-row file is
	too slow for one web request). The frontend polls get_import_batch_status
	for Tab 2's "inserted into Cashflow" confirmation."""
	if not frappe.has_permission("Cashflow", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	if not default_bank:
		frappe.throw(_("Bank is required"))
	if not frappe.db.exists("Cashflow Bank", default_bank):
		frappe.throw(_("Unknown Bank: {0}").format(default_bank))

	import_doc = frappe.get_doc({
		"doctype": "Bank Statement Import",
		"title": title or file_url.rsplit("/", 1)[-1],
		"upload_type": "Bank Statement",
		"statement_file": file_url,
		"default_bank": default_bank,
		"status": "Processing",
	}).insert(ignore_permissions=True)

	frappe.enqueue(
		"endowments.endowments.cashflow_utils.bank_statement_matching._commit_bank_statement_import",
		queue="long",
		timeout=3600,
		import_name=import_doc.name,
		file_url=file_url,
		default_bank=default_bank,
	)
	return {"import_name": import_doc.name}


def _commit_bank_statement_import(import_name, file_url, default_bank):
	raw_rows = read_statement_rows(file_url)
	known_identifiers = get_known_transaction_identifiers()

	frappe.db.set_value("Bank Statement Import", import_name, "expected_rows", len(raw_rows))
	frappe.db.commit()

	created = 0
	processed = 0
	for raw in raw_rows:
		processed += 1
		if "debit_amt" in raw or "credit_amt" in raw:
			# A real bank export's own Debit column is a plain positive
			# magnitude in its own right (separate from Credit) - force it
			# negative here so Cashflow.debit_amt always follows the same
			# sign convention as the Bulk Pre-Classified Excel path (verified
			# against 12,000+ real rows there), where Debit is negative and
			# Credit is positive. abs() first so an already-negative source
			# value (rare, but seen) isn't flipped back to positive.
			debit_amt = -abs(_parse_raw_amount(raw.get("debit_amt")))
			credit_amt = abs(_parse_raw_amount(raw.get("credit_amt")))
		else:
			# Single signed "Transaction Amount" column - negative already
			# means a debit in the source file, so debit_amt should stay
			# negative too (previously flipped positive here, which made
			# Total/Amount with sign always negative regardless of
			# direction for every row that went through this branch).
			signed = _parse_raw_amount(raw.get("amount_with_sign"))
			debit_amt = signed if signed < 0 else 0.0
			credit_amt = signed if signed > 0 else 0.0

		row = {"mapping_status": "Unmapped", "particulars": raw.get("particulars"), "narrative": raw.get("narrative")}
		match_row(row, default_bank, known_identifiers)
		# Narrative first, Particulars as fallback - same priority match_row
		# itself uses for matching (it's the richer, more specific text; see
		# the module docstring). This is what actually gets saved/displayed
		# as Cashflow.particulars, so the two must stay in sync - having
		# them reversed here previously meant the generic "Transaction
		# Description" text silently won over real Narrative text whenever
		# both columns existed in the source file.
		particulars = raw.get("narrative") or raw.get("particulars") or ""

		try:
			doc = _make_cashflow_doc(
				default_bank, raw.get("date"), particulars, debit_amt, credit_amt,
				raw.get("reference_no") or raw.get("bank_reference_no"),
				"Bank Statement Import", import_name, row,
			)
			doc.insert(ignore_permissions=True)
			created += 1
		except Exception:
			frappe.log_error(title=f"Bank Statement Import row failed ({import_name})")
		# Keyed off `processed` (increments every row, success or not), not
		# `created` - a long run of skipped/errored rows would otherwise
		# stall this progress update indefinitely even though the loop is
		# still actively working through the file.
		if processed % 100 == 0:
			frappe.db.set_value("Bank Statement Import", import_name, "processed_rows", processed)
			frappe.db.commit()

	frappe.db.set_value("Bank Statement Import", import_name, "processed_rows", processed)
	_update_batch_summary(import_name, status="Reviewing")


# Maps a lower-cased column header from an already-classified bulk Excel
# (the old "Completed APT Cash Flow" format - Bank/Asset Nature/Category/...
# already filled in per row) to the Cashflow fieldname it belongs in. Unlike
# RAW_HEADER_MAP above, this format needs no matching at all - it's just
# read straight through.
BULK_HEADER_MAP = {
	"bank": "bank",
	"period": "period",
	"date": "date",
	"particulars": "particulars",
	"debit amt": "debit_amt",
	"credit amt": "credit_amt",
	"total": "total",
	"asset nature": "asset_nature",
	"category": "category",
	"isin": "isin",
	"new mis": "new_mis",
	"type": "type",
	"sub-cat": "sub_cat",
	"transaction category": "transaction_category",
	"amount": "amount",
	"amount with sign": "amount_with_sign",
}


def _rows_from_bulk_header_and_iter(header, rows_iter):
	col_index = {}
	for i, cell in enumerate(header):
		if not cell:
			continue
		key = str(cell).strip().lower()
		if key in BULK_HEADER_MAP:
			col_index[BULK_HEADER_MAP[key]] = i

	missing = [c for c in ("bank", "date") if c not in col_index]
	if missing:
		frappe.throw(_("The uploaded file is missing required column(s): {0}").format(", ".join(missing)))

	rows = []
	for raw in rows_iter:
		if raw is None or all(v is None or v == "" for v in raw):
			continue
		row = {}
		for field, idx in col_index.items():
			row[field] = raw[idx] if idx < len(raw) else None
		row["date"] = _normalize_raw_date(row.get("date"))
		rows.append(row)
	return rows


def _read_bulk_rows(file_url):
	"""Opens an already-classified bulk Excel/CSV and returns rows keyed by
	Cashflow fieldname, straight from the file's own columns - no ISIN/
	keyword matching happens here, the file already has Bank + full
	classification per row."""
	file_doc = frappe.get_doc("File", {"file_url": file_url})
	path = file_doc.get_full_path()

	if (file_doc.file_name or "").lower().endswith(".csv"):
		import csv

		with open(path, newline="", encoding="utf-8-sig") as f:
			reader = csv.reader(f)
			try:
				header = next(reader)
			except StopIteration:
				frappe.throw(_("The uploaded file is empty"))
			return _rows_from_bulk_header_and_iter(header, reader)

	import openpyxl

	wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
	ws = None
	if "APT Cash Flow" in wb.sheetnames:
		ws = wb["APT Cash Flow"]
	else:
		for name in wb.sheetnames:
			header_row = next(wb[name].iter_rows(values_only=True), None)
			header_keys = {str(c).strip().lower() for c in (header_row or []) if c}
			if {"bank", "date"}.issubset(header_keys):
				ws = wb[name]
				break
	if ws is None:
		ws = wb.worksheets[0]
	rows_iter = ws.iter_rows(values_only=True)
	header = next(rows_iter)
	return _rows_from_bulk_header_and_iter(header, rows_iter)


def _get_or_create_bank(bank_code):
	"""bank_code is the raw Bank column value from the bulk Excel (e.g.
	"1 - CITI APT"), which also doubles as the Cashflow Bank record's name
	(autoname: field:bank_code) - so this is just a get-or-create against
	that name. Unlike the Bank Statement path (which always requires an
	existing Default Bank to be picked up front), a bulk file can reference
	banks that haven't been registered yet."""
	if not frappe.db.exists("Cashflow Bank", bank_code):
		frappe.get_doc({
			"doctype": "Cashflow Bank",
			"bank_code": bank_code,
			"bank_name": bank_code,
			"active": 1,
		}).insert(ignore_permissions=True)


@frappe.whitelist()
def start_bulk_excel_import(file_url, title=None):
	"""Tab 1 -> Tab 2 for the Bulk Pre-Classified Excel path - every row
	already has Bank + full classification, so no ISIN/keyword matching is
	needed; an ISIN present in the file is still looked up against
	Transaction to backfill Fund Name/Ticker/tax-rate fields the original
	file never had, without touching the classification columns the file
	already authoritatively provides."""
	if not frappe.has_permission("Cashflow", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	import_doc = frappe.get_doc({
		"doctype": "Bank Statement Import",
		"title": title or file_url.rsplit("/", 1)[-1],
		"upload_type": "Bulk Pre-Classified Excel",
		"statement_file": file_url,
		"status": "Processing",
	}).insert(ignore_permissions=True)

	frappe.enqueue(
		"endowments.endowments.cashflow_utils.bank_statement_matching._commit_bulk_excel_import",
		queue="long",
		timeout=3600,
		import_name=import_doc.name,
		file_url=file_url,
	)
	return {"import_name": import_doc.name}


def _commit_bulk_excel_import(import_name, file_url):
	raw_rows = _read_bulk_rows(file_url)
	bank_cache = set()

	frappe.db.set_value("Bank Statement Import", import_name, "expected_rows", len(raw_rows))
	frappe.db.commit()

	created = 0
	processed = 0
	skipped_balance = 0
	for raw in raw_rows:
		processed += 1
		if not raw.get("bank") or not raw.get("date"):
			continue
		# Opening/Closing Balance rows are a running cash total the bank
		# itself prints at the top/bottom of a statement period, not a real
		# transaction - explicitly excluded per the user's own instruction,
		# never inserted into Cashflow at all (so there's nothing left to
		# push to Transaction either).
		if (raw.get("type") or "").strip() in ("Opening Balance", "Closing Balance"):
			skipped_balance += 1
			continue
		bank_code = raw["bank"]
		if bank_code not in bank_cache:
			_get_or_create_bank(bank_code)
			bank_cache.add(bank_code)

		row = {
			"asset_nature": raw.get("asset_nature"),
			"category": raw.get("category"),
			"isin": raw.get("isin"),
			"new_mis": raw.get("new_mis"),
			"type": raw.get("type"),
			"sub_cat": raw.get("sub_cat"),
			"transaction_category": raw.get("transaction_category"),
			"mapping_status": "Mapped",
			"map_method": "Manual",
			"matched_via": "Pre-classified",
		}
		if raw.get("isin"):
			match = lookup_transaction_by_isin(raw["isin"])
			if match:
				row["fund_name"] = match.fund_name
				row["ticker"] = match.ticker
				row["security_tax_rate"] = match.security_tax_rate
				row["entity_rate"] = match.entity_rate
				row["income_tax_rate"] = match.income_tax_rate
				row["gain_tax_rate"] = match.gain_tax_rate
				row["entity_max_tax_rate"] = match.entity_max_tax_rate

		try:
			doc = _make_cashflow_doc(
				bank_code, raw.get("date"), raw.get("particulars"),
				_parse_raw_amount(raw.get("debit_amt")), _parse_raw_amount(raw.get("credit_amt")),
				None, "Bank Statement Import", import_name, row,
			)
			doc.insert(ignore_permissions=True)
			created += 1
		except Exception:
			frappe.log_error(title=f"Bulk Pre-Classified Excel row failed ({import_name})")
		if processed % 100 == 0:
			frappe.db.set_value("Bank Statement Import", import_name, "processed_rows", processed)
			frappe.db.commit()

	frappe.db.set_value("Bank Statement Import", import_name, "processed_rows", processed)
	_update_batch_summary(import_name, status="Reviewing")


@frappe.whitelist()
def get_import_batch_status(import_name):
	"""Polled during Tab 1->2 (while _commit_*_import runs in the
	background), and used for Tab 2/4's summary tiles."""
	return frappe.db.get_value(
		"Bank Statement Import", import_name,
		["status", "upload_type", "total_rows", "mapped_count",
		 "unmapped_count", "pushed_count", "total_amount",
		 "expected_rows", "processed_rows"],
		as_dict=True,
	)


@frappe.whitelist()
def get_import_batch_history(limit=20):
	"""Backs the Import History popup - every batch ever run through this
	wizard (both upload types), newest first."""
	return frappe.get_all(
		"Bank Statement Import",
		fields=["name", "upload_type", "status", "creation", "total_rows",
				"mapped_count", "unmapped_count", "pushed_count", "total_amount"],
		order_by="creation desc",
		limit_page_length=int(limit or 20),
	)


# ---------------------------------------------------------------------------
# Tab 3: Review & fix unmapped - operates directly on the live Cashflow rows
# this batch created (scoped by import_reference), not a separate staging
# table.
# ---------------------------------------------------------------------------

@frappe.whitelist()
def get_import_batch_rows(import_name, only_unmapped=0, mapping_status=None, start=0, page_length=2000):
	conditions = {"import_reference": import_name}
	if mapping_status:
		conditions["mapping_status"] = mapping_status
	elif int(only_unmapped or 0):
		conditions["mapping_status"] = "Unmapped"

	total = frappe.db.count("Cashflow", conditions)
	rows = frappe.get_all(
		"Cashflow", filters=conditions,
		fields=["name", "bank", "date", "particulars", "reference_no", "debit_amt", "credit_amt",
				"isin", "fund_name", "entity", "asset_nature", "category", "new_mis", "type",
				"sub_cat", "transaction_category", "mapping_status", "map_method",
				"matched_via", "confidence", "pushed_to_transaction", "quantity", "unit_cost"],
		order_by="date desc",
		start=int(start), page_length=int(page_length),
	)
	return {"total": total, "rows": rows}


_ROW_EDITABLE_FIELDS = (
	"particulars", "isin", "fund_name", "asset_nature", "category",
	"new_mis", "sub_cat", "type", "transaction_category",
)


def _check_write():
	if not frappe.has_permission("Cashflow", "write"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)


@frappe.whitelist()
def update_import_row(name, values):
	"""Tab 3 single-row edit - same handful of fields as the Needs Review
	page's inline editor, but fixing a row here IS the act of mapping it, so
	this also flips mapping_status/map_method/matched_via to Mapped/Manual/
	Manual (and clears Confidence, since it's no longer an algorithmic
	guess) - unlike api.update_cashflow_fields, which Needs Review uses for
	general classification fixes unrelated to this wizard's mapping concept."""
	_check_write()
	values = json.loads(values) if isinstance(values, str) else (values or {})
	doc = frappe.get_doc("Cashflow", name)
	for field in _ROW_EDITABLE_FIELDS:
		if field in values:
			doc.set(field, values[field])
	doc.mapping_status = "Mapped"
	doc.map_method = "Manual"
	doc.matched_via = "Manual"
	doc.confidence = None
	doc.save(ignore_permissions=True)
	return {"mapping_status": doc.mapping_status}


@frappe.whitelist()
def bulk_update_import_rows(names, values):
	"""Bulk counterpart of update_import_row() - applies the same handful of
	fields to every selected row; a field left out of `values` is left
	unchanged, same convention as the Needs Review page's bulk edit."""
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	values = json.loads(values) if isinstance(values, str) else (values or {})
	values = {k: v for k, v in values.items() if k in _ROW_EDITABLE_FIELDS and v not in (None, "")}
	if not values:
		frappe.throw(_("Set at least one field before applying"))

	updated = 0
	for name in names:
		try:
			doc = frappe.get_doc("Cashflow", name)
			for field, value in values.items():
				doc.set(field, value)
			doc.mapping_status = "Mapped"
			doc.map_method = "Manual"
			doc.matched_via = "Manual"
			doc.confidence = None
			doc.save(ignore_permissions=True)
			updated += 1
		except Exception:
			frappe.log_error(title=f"Bulk edit failed ({name})")
	return {"updated": updated}


# ---------------------------------------------------------------------------
# Tab 4: Push to Transactions - a separate, later step. Reuses
# transaction_sync.push_cashflow_rows_to_transaction, scoped to this batch.
# ---------------------------------------------------------------------------

def _find_duplicate_against_pushed(names):
	"""Transaction itself has no Bank or cash-amount field (just quantity/
	unit_cost/value_at_cost - security cost-basis fields, nothing like
	Cashflow.debit_amt/credit_amt) so a Transaction-to-Transaction check
	isn't possible. Instead this flags any PENDING row whose Bank + Date +
	Debit + Credit exactly matches a Cashflow row that's ALREADY been
	pushed (pushed_to_transaction=1, anywhere - not just this batch) - the
	same transaction quietly entering the Transaction master twice under
	two different Cashflow row names, which nothing previously checked
	for."""
	if not names:
		return set()
	# One self-joined query instead of a per-row frappe.db.exists() loop -
	# the latter was fine for a small batch but took noticeably long (and
	# visibly delayed the Push dialog opening) on a 2,000+ row one, since
	# it issued one full SQL round trip per row.
	placeholders = ", ".join(["%s"] * len(names))
	rows = frappe.db.sql(
		f"""
		select distinct c1.name
		from `tabCashflow` c1
		inner join `tabCashflow` c2
			on c2.bank = c1.bank
			and c2.date = c1.date
			and coalesce(c2.debit_amt, 0) = coalesce(c1.debit_amt, 0)
			and coalesce(c2.credit_amt, 0) = coalesce(c1.credit_amt, 0)
			and c2.pushed_to_transaction = 1
			and c2.name != c1.name
		where c1.name in ({placeholders})
		""",
		tuple(names),
	)
	return {r[0] for r in rows}


@frappe.whitelist()
def push_import_batch_to_transaction(import_name, mapped_only=0, exclude_duplicates=0):
	from endowments.endowments.cashflow_utils.transaction_sync import _ELIGIBLE_OR_FILTERS

	if not frappe.has_permission("Cashflow", "write"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	conditions = {"import_reference": import_name, "pushed_to_transaction": 0}
	if int(mapped_only or 0):
		conditions["mapping_status"] = "Mapped"

	names = frappe.get_all(
		"Cashflow",
		filters=conditions,
		or_filters=_ELIGIBLE_OR_FILTERS,
		pluck="name",
	)
	if not names:
		return {"queued": False, "total": 0, "reason": "no_eligible"}

	if int(exclude_duplicates or 0):
		before_count = len(names)
		dup = _find_duplicate_against_pushed(names)
		names = [n for n in names if n not in dup]
		if not names:
			# Everything in scope was eligible, but every single one of them
			# also looked like a duplicate of an already-pushed row - worth
			# saying explicitly, since "nothing to push" alone makes it look
			# like the scope itself was empty (it wasn't).
			return {"queued": False, "total": 0, "reason": "all_duplicates", "duplicate_count": before_count}

	frappe.enqueue(
		"endowments.endowments.cashflow_utils.transaction_sync.push_cashflow_rows_to_transaction",
		queue="long",
		timeout=3600,
		names=json.dumps(names),
	)
	return {"queued": True, "total": len(names)}


@frappe.whitelist()
def get_import_batch_duplicate_rows(import_name, mapped_only=0):
	"""Row-level detail behind duplicate_candidates_mapped/_all above - so the
	Push panel can list exactly which rows were flagged, not just a count,
	and point the reviewer at Duplicate Review (where Cashflow-level
	duplicate status is actually confirmed/cleared) instead of leaving them
	to guess which rows those were."""
	from endowments.endowments.cashflow_utils.transaction_sync import _ELIGIBLE_OR_FILTERS

	base = {"import_reference": import_name, "pushed_to_transaction": 0}
	if int(mapped_only or 0):
		base["mapping_status"] = "Mapped"
	names = frappe.get_all("Cashflow", filters=base, or_filters=_ELIGIBLE_OR_FILTERS, pluck="name")
	dup_names = _find_duplicate_against_pushed(names)
	if not dup_names:
		return []
	rows = frappe.get_all(
		"Cashflow",
		filters={"name": ["in", list(dup_names)]},
		fields=["name", "bank", "date", "particulars", "debit_amt", "credit_amt", "duplicate_status"],
		order_by="date desc",
	)
	return rows


@frappe.whitelist()
def get_import_batch_transaction_progress(import_name):
	"""Polled during Tab 4's push - watches this batch's own pending/pushed
	counts shrink/grow, not the site-wide backlog."""
	from endowments.endowments.cashflow_utils.transaction_sync import _ELIGIBLE_OR_FILTERS

	pending = len(frappe.get_all(
		"Cashflow", filters={"import_reference": import_name, "pushed_to_transaction": 0},
		or_filters=_ELIGIBLE_OR_FILTERS, pluck="name"))
	pushed = frappe.db.count("Cashflow", {"import_reference": import_name, "pushed_to_transaction": 1})
	total = frappe.db.count("Cashflow", {"import_reference": import_name})
	return {"pending": pending, "pushed": pushed, "total": total}


@frappe.whitelist()
def get_import_batch_push_options(import_name):
	"""Backs the "Mapped only / All eligible" choice shown before a push -
	splits the eligible-and-unpushed set (same ISIN/New MIS/Type eligibility
	rule as the push itself) by whether it's actually Mapped, so the user can
	see what each option would push before picking one."""
	from endowments.endowments.cashflow_utils.transaction_sync import _ELIGIBLE_OR_FILTERS

	base = {"import_reference": import_name, "pushed_to_transaction": 0}
	mapped_names = frappe.get_all(
		"Cashflow", filters={**base, "mapping_status": "Mapped"},
		or_filters=_ELIGIBLE_OR_FILTERS, pluck="name")
	all_names = frappe.get_all(
		"Cashflow", filters=base, or_filters=_ELIGIBLE_OR_FILTERS, pluck="name")

	# mapped_names is always a subset of all_names (same eligibility filter,
	# just additionally scoped to Mapped) - compute the duplicate check once
	# against the larger set and derive the smaller one by intersection,
	# instead of running the same expensive scan twice.
	dup_all = _find_duplicate_against_pushed(all_names)
	dup_mapped = dup_all & set(mapped_names)

	return {
		"mapped_pending": len(mapped_names),
		"all_eligible_pending": len(all_names),
		"unmapped_eligible_pending": len(all_names) - len(mapped_names),
		"duplicate_candidates_mapped": len(dup_mapped),
		"duplicate_candidates_all": len(dup_all),
	}


# ---------------------------------------------------------------------------
# Tab 4 (new): Quantity - entered manually (nothing in the source bank
# statement or the ISIN-match pipeline ever supplies it), after Review and
# before Push, since it's copied onto the Transaction record the same way
# Fund Name/Ticker/tax rates already are. Entirely optional - the push step
# works exactly as before for a row with no quantity set.
# ---------------------------------------------------------------------------

@frappe.whitelist()
def get_import_batch_quantity_stats(import_name):
	total = frappe.db.count("Cashflow", {"import_reference": import_name})
	filled = frappe.db.count("Cashflow", {"import_reference": import_name, "quantity": ["is", "set"]})
	return {"total": total, "filled": filled, "missing": total - filled}


@frappe.whitelist()
def update_import_row_quantity(name, quantity):
	_check_write()
	frappe.db.set_value("Cashflow", name, "quantity", flt(quantity) if quantity not in (None, "") else None)


@frappe.whitelist()
def bulk_update_import_rows_quantity(names, quantity):
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	value = flt(quantity) if quantity not in (None, "") else None
	updated = 0
	for name in names:
		frappe.db.set_value("Cashflow", name, "quantity", value)
		updated += 1
	return {"updated": updated}


@frappe.whitelist()
def update_import_row_unit_cost(name, unit_cost):
	_check_write()
	frappe.db.set_value("Cashflow", name, "unit_cost", flt(unit_cost) if unit_cost not in (None, "") else None)


@frappe.whitelist()
def bulk_update_import_rows_unit_cost(names, unit_cost):
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names
	value = flt(unit_cost) if unit_cost not in (None, "") else None
	updated = 0
	for name in names:
		frappe.db.set_value("Cashflow", name, "unit_cost", value)
		updated += 1
	return {"updated": updated}


def _quantity_template_rows(import_name):
	return frappe.get_all(
		"Cashflow", filters={"import_reference": import_name},
		fields=["name", "bank", "date", "particulars", "isin", "debit_amt", "credit_amt", "quantity", "unit_cost"],
		order_by="date desc",
	)


_QUANTITY_FILE_ID_HEADERS = {"id", "cashflow id", "cashflow", "name"}
_QUANTITY_FILE_QTY_HEADERS = {"quantity", "qty"}
_QUANTITY_FILE_UNIT_COST_HEADERS = {"unit cost", "unit_cost", "unitcost"}


def _read_id_quantity_rows(file_doc, path):
	"""ID/Quantity/Unit Cost reader for the Quantity-step bulk upload
	template - deliberately separate from _rows_from_header_and_iter/
	RAW_HEADER_MAP above, which is tailored to raw bank-statement columns
	(date/amount/particulars aliases) that don't apply here. Unit Cost is
	optional - a template with only ID+Quantity (the older shape) still
	works."""
	def from_header_and_iter(header, rows_iter):
		id_idx = qty_idx = unit_cost_idx = None
		for i, cell in enumerate(header):
			key = str(cell or "").strip().lower()
			if key in _QUANTITY_FILE_ID_HEADERS and id_idx is None:
				id_idx = i
			elif key in _QUANTITY_FILE_QTY_HEADERS and qty_idx is None:
				qty_idx = i
			elif key in _QUANTITY_FILE_UNIT_COST_HEADERS and unit_cost_idx is None:
				unit_cost_idx = i
		if id_idx is None or qty_idx is None:
			frappe.throw(_("The uploaded file must have an \"ID\" column and a \"Quantity\" column"))
		out = []
		for raw in rows_iter:
			if raw is None or all(v is None or v == "" for v in raw):
				continue
			out.append({
				"id": raw[id_idx] if id_idx < len(raw) else None,
				"quantity": raw[qty_idx] if qty_idx < len(raw) else None,
				"unit_cost": raw[unit_cost_idx] if unit_cost_idx is not None and unit_cost_idx < len(raw) else None,
			})
		return out

	if (file_doc.file_name or "").lower().endswith(".csv"):
		import csv

		with open(path, newline="", encoding="utf-8-sig") as f:
			reader = csv.reader(f)
			try:
				header = next(reader)
			except StopIteration:
				frappe.throw(_("The uploaded file is empty"))
			return from_header_and_iter(header, reader)

	import openpyxl

	wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
	ws = wb.worksheets[0]
	rows_iter = ws.iter_rows(values_only=True)
	header = next(rows_iter)
	return from_header_and_iter(header, rows_iter)


@frappe.whitelist()
def bulk_set_quantity_from_file(import_name, file_url):
	"""Applies Quantity (and, if the file has that column too, Unit Cost),
	bulk-uploaded against the ID column from this batch's own downloaded
	template (the frontend builds that template client-side from the same
	rows get_import_batch_rows already returned - no separate "generate
	template" endpoint needed). Only rows that actually belong to this
	import batch can be touched, no matter what ID the uploaded file names -
	this isn't a generic "edit any Cashflow row by ID from a spreadsheet"
	tool. A row needs a valid Quantity to be touched at all (same as
	before) - Unit Cost on its own, without Quantity, is skipped, since
	this template's one row = one Cashflow row grouping only makes sense
	alongside the field it was originally built for."""
	_check_write()
	file_doc = frappe.get_doc("File", {"file_url": file_url})
	path = file_doc.get_full_path()
	rows = _read_id_quantity_rows(file_doc, path)

	valid_names = set(frappe.get_all(
		"Cashflow", filters={"import_reference": import_name}, pluck="name"))

	updated = 0
	skipped = 0
	applied = []
	for row in rows:
		name = str(row.get("id") or "").strip()
		qty = _parse_quantity(row.get("quantity"))
		if not name or name not in valid_names or qty is None:
			skipped += 1
			continue
		unit_cost = _parse_quantity(row.get("unit_cost"))
		values = {"quantity": qty}
		if unit_cost is not None:
			values["unit_cost"] = unit_cost
		frappe.db.set_value("Cashflow", name, values)
		applied.append({"name": name, "quantity": qty, "unit_cost": unit_cost})
		updated += 1
	frappe.db.commit()
	# `applied` lets the frontend update the on-screen table directly from
	# this response instead of re-fetching afterward - a safety net against
	# the Desk Page's own localStorage cache occasionally serving a stale
	# script to an open tab, which made a post-upload reload look like it
	# hadn't done anything even though the write had already succeeded.
	return {"updated": updated, "skipped": skipped, "applied": applied}
