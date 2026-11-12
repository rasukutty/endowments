"""Whitelisted server methods backing the Cashflow Upload, List, Review and
Summary pages.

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

# Maps a lower-cased Excel column header to the matching Cashflow DocType
# fieldname, so _read_excel_rows() can find "DEBIT AMT" in the file and know
# it belongs in the debit_amt field, regardless of column order in the sheet.
HEADER_MAP = {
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
		frappe.db.set_value("Cashflow", name, {
			"review_status": review_status,
			"reviewed_by": frappe.session.user,
			"reviewed_on": now,
		})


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
		"Cashflow", filters=conditions,
		fields=["name", "bank", "date", "particulars", "debit_amt", "credit_amt", "total",
				"asset_nature", "category", "new_mis", "type", "review_status", "review_reason",
				"duplicate_status", "classification_status"],
		order_by="date desc",
		start=int(start), page_length=int(page_length),
	)
	return {"total": total, "rows": rows}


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
	conditions = {"duplicate_status": filters.get("duplicate_status") or ["in", ["Potential Duplicate", "Confirmed Duplicate"]]}
	for field in ("bank", "new_mis", "type"):
		if filters.get(field):
			conditions[field] = filters[field]

	total = frappe.db.count("Cashflow", conditions)
	rows = frappe.get_all(
		"Cashflow", filters=conditions,
		fields=["name", "bank", "date", "particulars", "debit_amt", "credit_amt", "total",
				"asset_nature", "category", "new_mis", "type", "review_status",
				"duplicate_status", "duplicate_group", "reference_no"],
		order_by="duplicate_group asc, date desc",
		start=int(start), page_length=int(page_length),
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
		"Cashflow", filters=filters,
		fields=["name", "bank", "date", "particulars", "debit_amt", "credit_amt", "total", "duplicate_status"],
	)


# ---------------------------------------------------------------------------
# Direct APT Cashflow Excel import: preview (no DB writes) then commit
#
# The Upload page flow is two separate calls on purpose:
#   1. preview_direct_excel_import()  - parses the file, classifies every row
#      PURELY IN MEMORY (nothing written to Cashflow yet), and shows the user
#      a summary + samples so nothing is ever imported as a surprise.
#   2. start_direct_excel_import()    - only called if the user clicks
#      "Proceed with Import"; re-runs the real, authoritative check against
#      the live database (as real Cashflow.insert() calls) in a background
#      job, since a multi-thousand-row import takes too long for a normal
#      web request.
# ---------------------------------------------------------------------------

def _rows_from_header_and_iter(header, rows_iter):
	"""Shared by both the .xlsx and .csv code paths below: given a header row
	and an iterator of raw data rows (each a plain sequence of cell values),
	builds the {fieldname: column index} map and returns the list of row
	dicts. Kept separate so Excel and CSV only differ in how they produce
	`header`/`rows_iter`, not in how rows are turned into dicts."""
	col_index = {}
	for i, cell in enumerate(header):
		if not cell:
			continue
		key = str(cell).strip().lower()
		if key in HEADER_MAP:
			col_index[HEADER_MAP[key]] = i

	# Bank and Date are the only two columns a row cannot be reasoned about
	# without (see core.REQUIRED_COLUMNS) - if the FILE itself is missing
	# either column entirely, fail loudly up front rather than silently
	# treating every single row as invalid.
	missing = [c for c in ("bank", "date") if c not in col_index]
	if missing:
		frappe.throw(_("The uploaded file is missing required column(s): {0}").format(
			", ".join(missing)))

	rows = []
	for raw in rows_iter:
		if raw is None or all(v is None or v == "" for v in raw):
			continue  # skip fully blank rows
		row = {}
		for field, idx in col_index.items():
			row[field] = raw[idx] if idx < len(raw) else None
		rows.append(row)
	return rows


def _read_csv_rows(path):
	"""CSV counterpart of the .xlsx path below - a plain CSV has no sheets,
	so there's nothing to pick between, just a header row followed by data
	rows."""
	import csv

	with open(path, newline="", encoding="utf-8-sig") as f:
		reader = csv.reader(f)
		try:
			header = next(reader)
		except StopIteration:
			frappe.throw(_("The uploaded file is empty"))
		return _rows_from_header_and_iter(header, reader)


def _read_excel_rows(file_url):
	"""Opens the uploaded file and returns a list of plain dicts (one per
	data row), keyed by Cashflow fieldname. Everything else in this module
	works with these dicts, not with openpyxl/csv objects, which is why the
	imports are kept local to this function rather than at the top of the
	file."""
	file_doc = frappe.get_doc("File", {"file_url": file_url})
	path = file_doc.get_full_path()

	if (file_doc.file_name or "").lower().endswith(".csv"):
		return _read_csv_rows(path)

	import openpyxl

	wb = openpyxl.load_workbook(path, data_only=True, read_only=True)

	# The uploaded file may be a full multi-sheet consolidation workbook (the
	# APT sample has 9 sheets, including a "Daily Cash Flow" pivot sheet that
	# is NOT the transaction-level data we want). Pick the sheet whose header
	# row actually contains our required business columns, preferring an
	# exact "APT Cash Flow" name match, then falling back to a structural
	# scan, then the first sheet.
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

	# First row = headers. Build a map of {fieldname: column index} so the
	# import works regardless of column order, and tolerates extra/missing
	# columns the HEADER_MAP doesn't know about (they're just ignored).
	rows_iter = ws.iter_rows(values_only=True)
	header = next(rows_iter)
	return _rows_from_header_and_iter(header, rows_iter)


def _classify_batch(rows, check_duplicates=True, flag_needs_review=True):
	"""Pure in-memory pass used only for the preview summary (the stat tiles
	and sample tables shown before you click "Proceed with Import"). The
	authoritative pass happens later, per-row against the real database,
	during commit via Cashflow.validate() - which respects the same two
	check_duplicates/flag_needs_review flags, so what you see in preview and
	what you get after commit should always agree. This function never
	touches the database itself; duplicate detection here is a lightweight
	in-memory approximation (see seen_ref/seen_hash below) that only catches
	duplicates WITHIN this one file, not against rows already saved from a
	previous import - the real commit-time check in duplicate.py does both.
	check_duplicates and flag_needs_review are the two options on the Upload
	page's "Before you upload" card."""
	# seen_ref / seen_hash: a simple "have I seen this key before?" dict used
	# to catch duplicates that appear twice in the SAME uploaded file -
	# equivalent to Level 1 (reference number) and Level 2 (exact row hash)
	# from duplicate.py, just computed in Python instead of SQL since there's
	# no database row to compare against yet.
	seen_ref = {}
	seen_hash = {}
	summary = {
		"total_rows": len(rows), "valid_rows": 0, "duplicate_rows": 0,
		"potential_duplicate_rows": 0, "needs_review_rows": 0, "invalid_rows": 0,
		"total_debit": 0.0, "total_credit": 0.0,
	}
	# Only the first 50 of each category are kept, so the preview response
	# stays small even for a 12,000-row file - the exact counts above are
	# always accurate, only the sample ROWS shown to the user are capped.
	samples = {"duplicate": [], "needs_review": [], "invalid": []}

	for row in rows:
		if not row.get("bank") or not row.get("date"):
			summary["invalid_rows"] += 1
			if len(samples["invalid"]) < 50:
				samples["invalid"].append(row)
			continue

		# Same formulas as Cashflow.set_derived_amounts() - computed here too
		# so the preview's "Debit / Credit" totals match what will actually
		# be saved, not just copy whatever the Excel file happened to contain.
		debit_amt = float(row.get("debit_amt") or 0)
		credit_amt = float(row.get("credit_amt") or 0)
		total, amount, amount_with_sign = core.derive_amounts(debit_amt, credit_amt)
		row["total"], row["amount"], row["amount_with_sign"] = total, amount, amount_with_sign
		summary["total_debit"] += debit_amt
		summary["total_credit"] += credit_amt

		if check_duplicates:
			# A Bank Statement row may already carry a real bank reference
			# number (parsed straight from the file); a Direct Excel row never
			# does, so this falls back to pulling one out of the Particulars
			# text (see core.extract_reference_no) exactly as before.
			reference_no = row.get("reference_no") or core.extract_reference_no(row.get("particulars"))
			row_hash = core.compute_row_hash(
				row.get("bank"), row.get("date"), row.get("particulars"), debit_amt, credit_amt)

			is_duplicate = False
			if reference_no:
				ref_key = (str(row.get("bank")), reference_no, debit_amt, credit_amt)
				if ref_key in seen_ref:
					is_duplicate = True
				seen_ref[ref_key] = True
			if not is_duplicate and row_hash in seen_hash:
				is_duplicate = True
			seen_hash[row_hash] = True

			if is_duplicate:
				summary["duplicate_rows"] += 1
				if len(samples["duplicate"]) < 50:
					samples["duplicate"].append(row)
				continue

		if flag_needs_review:
			reasons = core.classify_needs_review(row)
			if reasons:
				summary["needs_review_rows"] += 1
				if len(samples["needs_review"]) < 50:
					samples["needs_review"].append({**row, "reasons": reasons})
				continue

		summary["valid_rows"] += 1

	return summary, samples


@frappe.whitelist()
def preview_direct_excel_import(file_url, check_duplicates=1, flag_needs_review=1):
	"""Step 1 of the upload flow: parse the file and classify it WITHOUT
	writing any Cashflow records. check_duplicates/flag_needs_review come
	straight from the two checkboxes on the Upload page (Frappe sends
	checkbox values as "1"/"0" strings over the wire, hence the int() casts).

	Returns the parsed rows cached to a private JSON file (so step 2 doesn't
	have to re-read and re-parse the original Excel file), plus a summary and
	sample rows for the preview screen."""
	if not frappe.has_permission("Cashflow Import", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	check_duplicates = int(check_duplicates or 0)
	flag_needs_review = int(flag_needs_review or 0)

	rows = _read_excel_rows(file_url)
	summary, samples = _classify_batch(rows, bool(check_duplicates), bool(flag_needs_review))

	# A Cashflow Import record is created even at preview time (status=Draft)
	# so the chosen options and the parsed data have somewhere to live until
	# the user decides whether to proceed.
	import_doc = frappe.get_doc({
		"doctype": "Cashflow Import",
		"upload_type": "Direct APT Cashflow Excel",
		"file": file_url,
		"status": "Draft",
		"check_duplicates": check_duplicates,
		"flag_needs_review": flag_needs_review,
		"total_transactions": summary["total_rows"],
		"valid_count": summary["valid_rows"],
		"duplicate_count": summary["duplicate_rows"],
		"needs_review_count": summary["needs_review_rows"],
		"invalid_count": summary["invalid_rows"],
		"total_debit": f"{summary['total_debit']:.2f}",
		"total_credit": f"{summary['total_credit']:.2f}",
	}).insert(ignore_permissions=True)

	# Cache the fully-parsed rows (not the original Excel bytes) as a private
	# JSON file attached to this import, so _commit_direct_excel_import()
	# later can read them back instantly instead of re-opening the workbook.
	parsed_file = frappe.get_doc({
		"doctype": "File",
		"file_name": f"{import_doc.name}-parsed.json",
		"content": json.dumps(rows, default=str),
		"attached_to_doctype": "Cashflow Import",
		"attached_to_name": import_doc.name,
		"is_private": 1,
	}).insert(ignore_permissions=True)
	import_doc.db_set("parsed_data_file", parsed_file.file_url)

	return {"import_name": import_doc.name, "summary": summary, "samples": samples}


@frappe.whitelist()
def start_direct_excel_import(import_name):
	"""Step 2: called only when the user clicks "Proceed with Import" on the
	preview screen. Doesn't do the actual import itself - just flips the
	status and hands the work off to a background job (frappe.enqueue),
	because inserting thousands of Cashflow rows one at a time (each running
	full validate() + duplicate detection) can take minutes, far longer than
	a browser request should be left waiting on."""
	if not frappe.has_permission("Cashflow Import", "write"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	frappe.db.set_value("Cashflow Import", import_name, "status", "Processing")
	frappe.enqueue(
		"endowments.endowments.cashflow_utils.api._commit_direct_excel_import",
		queue="long",
		timeout=3600,
		import_name=import_name,
	)
	return {"queued": True}


def _commit_direct_excel_import(import_name):
	"""Runs in the background (see start_direct_excel_import above). This is
	where rows actually become Cashflow records - every doc.insert() below
	runs the FULL Cashflow.validate() from cashflow.py, which is the
	authoritative pass (the preview's _classify_batch was only an
	approximation for display purposes)."""
	import_doc = frappe.get_doc("Cashflow Import", import_name)
	file_doc = frappe.get_doc("File", {"file_url": import_doc.parsed_data_file})
	rows = json.loads(file_doc.get_content())

	# Read back the two checkbox choices the user made on the Upload page -
	# these get passed to each row as doc.flags (see Cashflow.validate).
	skip_duplicate_check = not import_doc.check_duplicates
	skip_needs_review_check = not import_doc.flag_needs_review

	created = 0
	attempted = 0
	failed_examples = []  # up to 5 "<row date/particulars>: <error>" strings, for error_summary
	for row in rows:
		if not row.get("bank") or not row.get("date"):
			continue
		attempted += 1
		# Auto-creates a Cashflow Bank master record the first time a new
		# bank code is seen, so the import never fails just because a bank
		# wasn't pre-registered.
		_get_or_create_bank(row["bank"])
		try:
			doc = frappe.get_doc({
				"doctype": "Cashflow",
				"bank": row.get("bank"),
				"date": row.get("date"),
				"particulars": row.get("particulars"),
				"debit_amt": row.get("debit_amt") or 0,
				"credit_amt": row.get("credit_amt") or 0,
				"asset_nature": row.get("asset_nature"),
				"category": row.get("category"),
				"isin": row.get("isin"),
				"new_mis": row.get("new_mis"),
				"type": row.get("type"),
				"sub_cat": row.get("sub_cat"),
				"transaction_category": row.get("transaction_category"),
				"source": "Direct APT Cashflow Import",
				"import_reference": import_name,
			})
			doc.flags.skip_duplicate_check = skip_duplicate_check
			doc.flags.skip_needs_review_check = skip_needs_review_check
			doc.insert(ignore_permissions=True)
			created += 1
		except Exception as e:
			# One bad row (e.g. an unexpected data type) must not abort the
			# whole import - log it and keep going with the rest of the file.
			# The short message is also surfaced on the Cashflow Import record
			# itself (error_summary) - frappe.log_error alone is invisible
			# unless someone thinks to go looking in the Error Log.
			frappe.log_error(title=f"Cashflow import row failed ({import_name})")
			if len(failed_examples) < 5:
				failed_examples.append(f"{row.get('date')} / {str(row.get('particulars'))[:40]}: {e}")
		if created and created % 200 == 0:
			# Commit periodically rather than once at the very end, so a
			# multi-thousand-row import doesn't hold one giant open
			# transaction (and so progress survives if the job is killed
			# partway through).
			frappe.db.commit()

	# Final tally, read back from the database (the real, post-validate()
	# counts) rather than trusting the earlier in-memory preview numbers.
	counts = frappe.db.get_all(
		"Cashflow", filters={"import_reference": import_name},
		fields=["duplicate_status", "review_status", "debit_amt", "credit_amt"],
	)
	needs_review = sum(1 for c in counts if c.review_status == "Pending")
	duplicates = sum(1 for c in counts if c.duplicate_status == "Confirmed Duplicate")
	potential = sum(1 for c in counts if c.duplicate_status == "Potential Duplicate")

	failed = attempted - created
	error_summary = (
		f"{failed} of {attempted} row(s) failed to import. Examples:\n" + "\n".join(failed_examples)
		if failed else ""
	)

	# attempted > 0 but nothing landed in the database means every single row
	# raised on insert (see the Error Log entries logged above) - that must
	# never be reported as "Completed", which would hide a total failure.
	if attempted and not counts:
		status = "Cancelled"
	elif needs_review or duplicates or potential:
		status = "Review Required"
	else:
		status = "Completed"

	import_doc.db_set({
		"status": status,
		"error_summary": error_summary,
		"total_transactions": len(counts),
		"valid_count": len(counts) - needs_review - duplicates - potential,
		"duplicate_count": duplicates,
		"potential_duplicate_count": potential,
		"needs_review_count": needs_review,
	})
	frappe.db.commit()


def _get_or_create_bank(bank_code):
	"""bank_code is the raw Bank column value from the Excel (e.g.
	"1 - CITI APT"), which also doubles as the Cashflow Bank record's name
	(autoname: field:bank_code) - so this is just a get-or-create against
	that name."""
	if not frappe.db.exists("Cashflow Bank", bank_code):
		frappe.get_doc({
			"doctype": "Cashflow Bank",
			"bank_code": bank_code,
			"bank_name": bank_code,
			"active": 1,
		}).insert(ignore_permissions=True)


# ---------------------------------------------------------------------------
# Bank Statement raw import. Unlike the Direct APT Cashflow Excel path above
# (a file that already has Bank/Asset Nature/Category/... filled in), a raw
# bank statement only has the bank's own export columns (Value Date,
# Narration, Debit/Credit or a single signed Amount, ...) - there is no Bank
# column (the user picks the Bank on the Upload page) and no classification
# columns (filled in here by matching Cashflow Classification Rule against
# the Particulars text - the rules engine that doctype was built for but had
# no code consuming it until now).
# ---------------------------------------------------------------------------

# Maps a lower-cased raw-statement column header to one of our internal
# staging keys. Different banks name these differently, so this list is
# intentionally broader/fuzzier than HEADER_MAP above - add more aliases here
# as new bank export formats are seen.
RAW_HEADER_MAP = {
	"value date": "date",
	"transaction date": "date",
	"date": "date",
	"transaction description": "particulars",
	"narration": "particulars",
	"particulars": "particulars",
	"description": "particulars",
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


def _normalize_raw_date(value):
	"""Raw bank statement dates arrive as a plain string (CSV) in whatever
	format the bank exports - commonly MM/DD/YYYY or DD/MM/YYYY, never ISO -
	or as a native date/datetime object (Excel, via openpyxl). MariaDB's Date
	column rejects a non-ISO string outright ("Incorrect date value"), so
	every raw-statement date is normalised to ISO (YYYY-MM-DD) here, before
	it's cached or inserted. The Direct APT Excel path never needed this
	because openpyxl already hands back genuine Python date objects for an
	Excel Date-formatted column. Returns None (rather than raising) on
	anything unparseable, so that row falls through to the existing
	"missing bank/date = invalid row" handling instead of crashing the
	whole import."""
	if value is None or value == "":
		return None
	if isinstance(value, (datetime.date, datetime.datetime)):
		return value.strftime("%Y-%m-%d")
	try:
		return getdate(str(value).strip()).strftime("%Y-%m-%d")
	except Exception:
		return None


def _rows_from_raw_header_and_iter(header, rows_iter):
	"""Raw-statement counterpart of _rows_from_header_and_iter() above. Only
	a Date column is structurally required - there's no Bank column in a raw
	statement (the bank is fixed for the whole file, chosen on the Upload
	page) - plus an amount column, either a single signed Amount or separate
	Debit/Credit, under any of the header spellings in RAW_HEADER_MAP."""
	col_index = {}
	for i, cell in enumerate(header):
		if not cell:
			continue
		key = str(cell).strip().lower()
		if key in RAW_HEADER_MAP:
			# First match wins per internal key, so e.g. a later, less
			# specific "Description" column can't override an earlier
			# "Transaction Description" match for the same key.
			col_index.setdefault(RAW_HEADER_MAP[key], i)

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
		# Narrative (if present as its own column) is appended to Particulars
		# rather than kept separate - Cashflow has no dedicated field for it.
		narrative = row.pop("narrative", None)
		if narrative:
			row["particulars"] = f"{row.get('particulars') or ''} {narrative}".strip()
		if "date" in row:
			row["date"] = _normalize_raw_date(row["date"])
		rows.append(row)
	return rows


def _read_raw_statement_rows(file_url):
	"""Opens an uploaded raw bank statement (.csv/.xlsx) and returns rows
	keyed by our internal staging fields (date, particulars, reference_no,
	and either amount_with_sign or debit_amt/credit_amt - NOT yet normalised
	to signed-split debit/credit, which preview_bank_statement_import() does
	after classification)."""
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
			return _rows_from_raw_header_and_iter(header, reader)

	import openpyxl

	wb = openpyxl.load_workbook(path, data_only=True, read_only=True)
	ws = wb.worksheets[0]
	rows_iter = ws.iter_rows(values_only=True)
	header = next(rows_iter)
	return _rows_from_raw_header_and_iter(header, rows_iter)


def _apply_classification_rules(rows, bank):
	"""Fills in the classification columns (Asset Nature, Category, ISIN, New
	MIS, Type, Sub-Cat, Transaction Category) on raw bank-statement rows by
	matching each active Cashflow Classification Rule's matching_text as a
	case-insensitive substring against the row's Particulars. Bank-specific
	rules are tried before bank-agnostic ones (rules with no Bank set), each
	group ordered by priority; first match wins. A row that matches nothing
	is left unclassified - classify_needs_review() then flags it for the
	user, which is the intended fallback rather than a hard failure."""
	rules = frappe.get_all(
		"Cashflow Classification Rule",
		filters={"active": 1},
		fields=["bank", "matching_text", "priority", "asset_nature", "category",
				"isin", "new_mis", "type", "sub_cat", "transaction_category"],
		order_by="priority asc",
	)
	bank_rules = [r for r in rules if r.bank == bank]
	general_rules = [r for r in rules if not r.bank]
	ordered_rules = bank_rules + general_rules

	for row in rows:
		particulars = core.normalize_text(row.get("particulars"))
		if not particulars:
			continue
		for rule in ordered_rules:
			if rule.matching_text and rule.matching_text.strip().upper() in particulars:
				row["asset_nature"] = rule.asset_nature
				row["category"] = rule.category
				row["isin"] = rule.isin
				row["new_mis"] = rule.new_mis
				row["type"] = rule.type
				row["sub_cat"] = rule.sub_cat
				row["transaction_category"] = rule.transaction_category
				break


@frappe.whitelist()
def preview_bank_statement_import(file_url, bank, statement_from=None, statement_to=None,
								   check_duplicates=1, flag_needs_review=1):
	"""Bank Statement counterpart of preview_direct_excel_import() above -
	parses a raw bank export, splits its amount column(s) into debit_amt/
	credit_amt, applies Classification Rules (there is no classification
	already present in a raw statement), then runs the same in-memory
	preview pass used by the Direct Excel path."""
	if not frappe.has_permission("Cashflow Import", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	if not bank:
		frappe.throw(_("Bank is required for a Bank Statement import"))

	check_duplicates = int(check_duplicates or 0)
	flag_needs_review = int(flag_needs_review or 0)

	raw_rows = _read_raw_statement_rows(file_url)

	rows = []
	for raw in raw_rows:
		if "debit_amt" in raw or "credit_amt" in raw:
			debit_amt = _parse_raw_amount(raw.get("debit_amt"))
			credit_amt = _parse_raw_amount(raw.get("credit_amt"))
		else:
			# A single signed Amount column: negative = debit, positive = credit.
			signed = _parse_raw_amount(raw.get("amount_with_sign"))
			debit_amt = -signed if signed < 0 else 0.0
			credit_amt = signed if signed > 0 else 0.0
		rows.append({
			"bank": bank,
			"date": raw.get("date"),
			"particulars": raw.get("particulars"),
			"reference_no": raw.get("reference_no") or raw.get("bank_reference_no"),
			"debit_amt": debit_amt,
			"credit_amt": credit_amt,
		})

	_apply_classification_rules(rows, bank)
	summary, samples = _classify_batch(rows, bool(check_duplicates), bool(flag_needs_review))

	# A Cashflow Import record is created even at preview time (status=Draft),
	# same as the Direct Excel path, so the chosen options/parsed data have
	# somewhere to live until the user decides whether to proceed.
	import_doc = frappe.get_doc({
		"doctype": "Cashflow Import",
		"upload_type": "Bank Statement",
		"bank": bank,
		"statement_from_date": statement_from or None,
		"statement_to_date": statement_to or None,
		"file": file_url,
		"status": "Draft",
		"check_duplicates": check_duplicates,
		"flag_needs_review": flag_needs_review,
		"total_transactions": summary["total_rows"],
		"valid_count": summary["valid_rows"],
		"duplicate_count": summary["duplicate_rows"],
		"needs_review_count": summary["needs_review_rows"],
		"invalid_count": summary["invalid_rows"],
		"total_debit": f"{summary['total_debit']:.2f}",
		"total_credit": f"{summary['total_credit']:.2f}",
	}).insert(ignore_permissions=True)

	parsed_file = frappe.get_doc({
		"doctype": "File",
		"file_name": f"{import_doc.name}-parsed.json",
		"content": json.dumps(rows, default=str),
		"attached_to_doctype": "Cashflow Import",
		"attached_to_name": import_doc.name,
		"is_private": 1,
	}).insert(ignore_permissions=True)
	import_doc.db_set("parsed_data_file", parsed_file.file_url)

	return {"import_name": import_doc.name, "summary": summary, "samples": samples}


@frappe.whitelist()
def start_bank_statement_import(import_name):
	"""Step 2 for a Bank Statement import - identical hand-off pattern to
	start_direct_excel_import() above, just pointed at the Bank Statement
	commit function below (rows are already fully normalised by the time
	they're cached, so the two commit functions differ only in which Source
	value they stamp and that the Bank is fixed from the import record
	rather than read per-row)."""
	if not frappe.has_permission("Cashflow Import", "write"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	frappe.db.set_value("Cashflow Import", import_name, "status", "Processing")
	frappe.enqueue(
		"endowments.endowments.cashflow_utils.api._commit_bank_statement_import",
		queue="long",
		timeout=3600,
		import_name=import_name,
	)
	return {"queued": True}


def _commit_bank_statement_import(import_name):
	"""Background commit for a Bank Statement import - same shape as
	_commit_direct_excel_import() above but source="Bank Statement Import"
	and bank/reference_no come from the parsed row / import record instead
	of a Bank column in the file."""
	import_doc = frappe.get_doc("Cashflow Import", import_name)
	file_doc = frappe.get_doc("File", {"file_url": import_doc.parsed_data_file})
	rows = json.loads(file_doc.get_content())

	skip_duplicate_check = not import_doc.check_duplicates
	skip_needs_review_check = not import_doc.flag_needs_review

	_get_or_create_bank(import_doc.bank)

	created = 0
	attempted = 0
	failed_examples = []
	for row in rows:
		if not row.get("date"):
			continue
		attempted += 1
		try:
			doc = frappe.get_doc({
				"doctype": "Cashflow",
				"bank": import_doc.bank,
				"date": row.get("date"),
				"particulars": row.get("particulars"),
				"reference_no": row.get("reference_no"),
				"debit_amt": row.get("debit_amt") or 0,
				"credit_amt": row.get("credit_amt") or 0,
				"asset_nature": row.get("asset_nature"),
				"category": row.get("category"),
				"isin": row.get("isin"),
				"new_mis": row.get("new_mis"),
				"type": row.get("type"),
				"sub_cat": row.get("sub_cat"),
				"transaction_category": row.get("transaction_category"),
				"source": "Bank Statement Import",
				"import_reference": import_name,
			})
			doc.flags.skip_duplicate_check = skip_duplicate_check
			doc.flags.skip_needs_review_check = skip_needs_review_check
			doc.insert(ignore_permissions=True)
			created += 1
		except Exception as e:
			frappe.log_error(title=f"Cashflow import row failed ({import_name})")
			if len(failed_examples) < 5:
				failed_examples.append(f"{row.get('date')} / {str(row.get('particulars'))[:40]}: {e}")
		if created and created % 200 == 0:
			frappe.db.commit()

	counts = frappe.db.get_all(
		"Cashflow", filters={"import_reference": import_name},
		fields=["duplicate_status", "review_status", "debit_amt", "credit_amt"],
	)
	needs_review = sum(1 for c in counts if c.review_status == "Pending")
	duplicates = sum(1 for c in counts if c.duplicate_status == "Confirmed Duplicate")
	potential = sum(1 for c in counts if c.duplicate_status == "Potential Duplicate")

	failed = attempted - created
	error_summary = (
		f"{failed} of {attempted} row(s) failed to import. Examples:\n" + "\n".join(failed_examples)
		if failed else ""
	)

	# attempted > 0 but nothing landed in the database means every single row
	# raised on insert (see the Error Log entries logged above) - that must
	# never be reported as "Completed", which would hide a total failure.
	if attempted and not counts:
		status = "Cancelled"
	elif needs_review or duplicates or potential:
		status = "Review Required"
	else:
		status = "Completed"

	import_doc.db_set({
		"status": status,
		"error_summary": error_summary,
		"total_transactions": len(counts),
		"valid_count": len(counts) - needs_review - duplicates - potential,
		"duplicate_count": duplicates,
		"potential_duplicate_count": potential,
		"needs_review_count": needs_review,
	})
	frappe.db.commit()


@frappe.whitelist()
def get_import_status(import_name):
	"""Polled by the Upload page's JS every few seconds while the background
	job from start_direct_excel_import() is running, so the "Importing..."
	progress screen knows when it's done and what the final counts were."""
	return frappe.db.get_value(
		"Cashflow Import", import_name,
		["status", "total_transactions", "valid_count", "duplicate_count",
		 "potential_duplicate_count", "needs_review_count", "total_debit", "total_credit",
		 "error_summary"],
		as_dict=True,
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
	rows = frappe.db.sql("select distinct YEAR(date) as y from `tabCashflow` order by y", as_dict=True)
	return [r.y for r in rows if r.y]


# Only these columns may be queried by get_filter_values() - never build the
# column name from the raw `fieldname` argument a browser sends without
# checking it against this allowlist first (that's the only thing standing
# between this endpoint and an arbitrary-column SQL injection).
_FILTER_VALUE_FIELDS = {"bank", "asset_nature", "category", "new_mis", "type", "sub_cat", "transaction_category"}


@frappe.whitelist()
def get_filter_values(fieldname):
	"""Populates each multiselect dropdown on the Summary page's filter bar
	(Bank, Asset Nature, Category, New MIS, Type) with whatever values
	actually appear in the data - same idea as get_available_years() above,
	just generalised to any of the classification columns instead of being
	hardcoded to one field."""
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
def cashflow_summary(filters=None):
	"""The single call the Cashflow Summary page makes on load and whenever
	"Apply Filters" is clicked - runs 5 separate aggregate queries (one per
	section of the page) all sharing the same WHERE clause from
	_build_where(), so every number on the page is always consistent with
	the same filter selection."""
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	where, params = _build_where(filters)

	# Overall Summary: one row, no GROUP BY.
	overall = frappe.db.sql(
		f"select sum(debit_amt) as debit, sum(credit_amt) as credit, count(name) as cnt "
		f"from `tabCashflow` where {where}",
		params, as_dict=True,
	)[0]

	# Bank Summary: one row per bank.
	bank_summary = frappe.db.sql(
		f"select bank, sum(debit_amt) as debit, sum(credit_amt) as credit, count(name) as cnt "
		f"from `tabCashflow` where {where} group by bank order by bank",
		params, as_dict=True,
	)

	# Asset Summary: Asset Nature -> Category, as a flat two-column grouping
	# (NOT an enforced tree - see the architecture notes: these two fields
	# don't form a clean parent/child hierarchy in the real data, so the
	# frontend just groups sequentially rather than assuming one).
	asset_summary = frappe.db.sql(
		f"select asset_nature, category, sum(total) as total, count(name) as cnt "
		f"from `tabCashflow` where {where} group by asset_nature, category order by asset_nature, category",
		params, as_dict=True,
	)

	# MIS Summary: New MIS -> Type, same flat-grouping approach as above.
	mis_summary = frappe.db.sql(
		f"select new_mis, type, sum(total) as total, count(name) as cnt "
		f"from `tabCashflow` where {where} group by new_mis, type order by new_mis, type",
		params, as_dict=True,
	)

	# Two-level grouping (New MIS -> Type) per month, so the frontend can
	# rebuild the same nested layout as the original APT Summary pivot
	# (e.g. "Equity" as a bold parent row with Interest/Sell/Buy indented
	# beneath it), rather than a flat New MIS-only row list.
	monthly = frappe.db.sql(
		f"select period, new_mis, type, sum(total) as total "
		f"from `tabCashflow` where {where} group by period, new_mis, type order by period",
		params, as_dict=True,
	)

	return {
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
