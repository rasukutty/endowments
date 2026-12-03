"""Step 1 of the report: read one Fund Document with Gemini and store the
figures it finds as a Document Extraction record.

Each Fund Document is read at most once - the result is cached in Document
Extraction (one row per Fund Document). A person can correct the JSON and mark
it Verified; reports always use whatever is stored there.
"""

import io
import json

import frappe
from frappe.utils import cint, now_datetime

from endowments.endowments.investment_report_utils import openrouter

# What each Fund Document Category is mainly used for in the report.
POSITION_CATEGORIES = {"CAS", "SOA"}
PERFORMANCE_CATEGORIES = {"PU", "PRN", "IR", "NL", "PRES", "MO", "VPI", "AR"}
FINANCIAL_CATEGORIES = {"AFS", "FS"}
PIPELINE_CATEGORIES = {"PD", "DD", "DDP"}

CATEGORY_FOCUS = {
	"CAS": "Capital Account Statement: focus on the investor's commitment, drawdowns, undrawn commitment, distributions, NAV / closing capital balance, and every capital call / distribution listed.",
	"SOA": "Statement of Account: focus on the investor's units, NAV, closing value, commitment/drawdown figures if shown, and every transaction line (calls, distributions, redemptions, fees).",
	"PU": "Portfolio Update: focus on fund performance (IRR, TVPI, DPI, MOIC), portfolio companies, new investments, exits, write-downs, outlook and risks.",
	"PRN": "Portfolio Review Note: focus on performance, portfolio changes, key concerns and recommendations.",
	"IR": "Investor Report: focus on performance, portfolio changes, investor's capital account if present, highlights and risks.",
	"NL": "Newsletter: focus on fund/manager news, portfolio changes, highlights and risks. Figures are often not present - leave them null.",
	"AFS": "Annual Financial Statement (audited): focus on year-end NAV, total fees and expenses, auditor's opinion or qualifications.",
	"FS": "Financial Statement: focus on NAV, income, fees and expenses.",
	"PD": "Pitch Deck of a fund being evaluated: focus on fund_terms (strategy, target size, tenure, fees, carry, hurdle), team, track record, and risks.",
	"DD": "Due Diligence document: focus on fund_terms, track record, strengths and risks/red flags.",
	"DDP": "Due Diligence Pack: focus on fund_terms, track record, strengths and risks/red flags.",
}

SYSTEM_PROMPT = """You are an investment analyst for an Indian endowment. You read one fund document and extract facts into JSON.

Rules:
- Use ONLY what is written in the document. Never estimate or calculate a figure that is not printed. Unknown -> null.
- Amounts: return plain numbers in absolute units of the document currency. If the document says "Rs in lakhs" multiply by 100000; "in crores" multiply by 10000000; "in millions" multiply by 1000000. Record the unit you saw in amount_unit_in_document.
- Percentages as numbers: 12.5% -> 12.5. Multiples (TVPI etc.) as numbers: 1.35x -> 1.35.
- Dates as YYYY-MM-DD.
- "position" is the INVESTOR'S OWN account (our commitment, our drawdowns, our NAV), not the whole fund. Whole-fund totals go in "fund_level".
- Every list item should be one short factual sentence.
- source_pages: the PDF page numbers (1-based) where you found each group of figures.

Return exactly this JSON shape:
{
  "fund_name": str|null,
  "investor_name": str|null,
  "document_type": str,
  "as_of_date": "YYYY-MM-DD"|null,
  "currency": "INR"|"USD"|str|null,
  "amount_unit_in_document": str|null,
  "position": {"commitment": num|null, "drawn_down": num|null, "undrawn_commitment": num|null,
               "distributions": num|null, "nav": num|null, "units": num|null, "nav_per_unit": num|null},
  "transactions": [{"date": "YYYY-MM-DD"|null, "type": "Capital Call"|"Distribution"|"Redemption"|"Purchase"|"Fee"|"Expense"|"Other",
                    "amount": num, "description": str}],
  "performance": {"irr_pct": num|null, "tvpi": num|null, "dpi": num|null, "moic": num|null,
                  "period_return_pct": num|null, "benchmark_name": str|null, "benchmark_return_pct": num|null},
  "fund_level": {"fund_size": num|null, "total_called": num|null, "total_distributed": num|null, "fund_nav": num|null},
  "portfolio": {"top_holdings": [{"name": str, "value": num|null, "pct_of_nav": num|null}],
                "new_investments": [str], "exits": [str], "write_downs": [str]},
  "fees_expenses": {"management_fee": num|null, "other_expenses": num|null, "carry": num|null},
  "fund_terms": {"strategy": str|null, "target_size": num|null, "vintage": str|null, "tenure": str|null,
                 "management_fee_pct": num|null, "carry_pct": num|null, "hurdle_pct": num|null},
  "highlights": [str],
  "risks": [str],
  "summary": str,
  "source_pages": {"position": [int], "transactions": [int], "performance": [int]},
  "confidence": "High"|"Medium"|"Low",
  "notes": str|null
}"""


def get_file_bytes(file_url):
	file_name = frappe.db.get_value("File", {"file_url": file_url}, "name")
	if not file_name:
		frappe.throw(f"File not found: {file_url}")
	return frappe.get_doc("File", file_name).get_content()


def _unlock_in_memory(reader, filename, category):
	"""Try the same passwords the email fetcher uses (Email Fetch Settings:
	category-wise first, then common). Only the in-memory copy is unlocked -
	the stored Fund Document file is not changed."""
	if reader.decrypt(""):
		return True
	from endowments.utils.email_fetcher import _get_password_config, _passwords_for_file

	config = _get_password_config(frappe.get_single("Email Fetch Settings"))
	for pwd in _passwords_for_file(filename or "", config, category):
		try:
			if reader.decrypt(pwd):
				return True
		except Exception:
			continue
	return False


def _prepare_pdf(data, max_pages, filename=None, category=None):
	"""Return PDF bytes ready to send: unlocked + trimmed to max_pages."""
	from pypdf import PdfReader, PdfWriter

	reader = PdfReader(io.BytesIO(data))
	if reader.is_encrypted and not _unlock_in_memory(reader, filename, category):
		frappe.throw(
			"PDF is password protected and none of the passwords in Email Fetch Settings worked. "
			"Add its password under Category-wise Passwords and read it again."
		)
	total = len(reader.pages)
	if total <= max_pages and not reader.is_encrypted:
		return data, total, total
	writer = PdfWriter()
	for page in reader.pages[:max_pages]:
		writer.add_page(page)
	out = io.BytesIO()
	writer.write(out)
	return out.getvalue(), total, min(total, max_pages)


def _spreadsheet_as_text(data, ext):
	"""Excel/CSV statements are sent as text (the model can't take xlsx files)."""
	if ext == "csv":
		return data.decode("utf-8", errors="ignore")[:200000]
	import openpyxl

	wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True, read_only=True)
	parts = []
	for ws in wb.worksheets[:10]:
		parts.append(f"### Sheet: {ws.title}")
		for row in ws.iter_rows(values_only=True):
			if any(c is not None and str(c).strip() for c in row):
				parts.append(" | ".join("" if c is None else str(c) for c in row))
	return "\n".join(parts)[:200000]


def _transactions_instruction(fund_doc):
	"""Statements often repeat the fund's whole history (70+ rows). Copying it
	all is most of the reading time, and the report only uses this period."""
	from endowments.endowments.investment_report_utils.analysis import period_range

	# The document's whole financial year - the report narrows it further to its own period.
	start, end = period_range(fund_doc.financial_year)
	if not start:
		return "Transactions: list only the most recent transactions shown (at most 20)."
	return (
		f"Transactions: list ONLY transactions dated between {start} and {end} (inclusive). "
		"Ignore older history even if the statement shows it. Position figures are still the latest balances."
	)


def _build_user_content(fund_doc, data, settings):
	ext = (fund_doc.file_extension or fund_doc.file.rsplit(".", 1)[-1]).lower().strip(".")
	category = fund_doc.category or "OTHERS"
	intro = (
		f"Document category: {category}. {CATEGORY_FOCUS.get(category, 'Extract every relevant fact.')}\n"
		f"Fund (from our records): {fund_doc.fund_name or 'unknown'}\n"
		f"Period (from our records): {fund_doc.financial_year or ''} {fund_doc.quarter or ''}\n"
		f"{_transactions_instruction(fund_doc)}\n"
		f"File name: {fund_doc.original_filename or fund_doc.file}"
	)
	if ext == "pdf":
		pdf, total, sent = _prepare_pdf(
			data, cint(settings.max_pages) or 40, fund_doc.original_filename, category
		)
		if sent < total:
			intro += f"\nNote: only the first {sent} of {total} pages are included."
		return [
			{"type": "text", "text": intro},
			openrouter.pdf_part(fund_doc.original_filename or "document.pdf", pdf),
		]
	if ext in ("xlsx", "xlsm", "xls", "csv"):
		return intro + "\n\nDocument contents:\n" + _spreadsheet_as_text(data, ext)
	frappe.throw(f"File type .{ext} is not supported for extraction (PDF, Excel or CSV only).")


def get_or_create_extraction(fund_document):
	if frappe.db.exists("Document Extraction", fund_document):
		return frappe.get_doc("Document Extraction", fund_document)
	fd = frappe.db.get_value(
		"Fund Document", fund_document, ["fund_name", "category", "financial_year", "quarter"], as_dict=True
	)
	doc = frappe.get_doc(
		{
			"doctype": "Document Extraction",
			"fund_document": fund_document,
			"fund_name": fd.fund_name,
			"category": fd.category,
			"financial_year": fd.financial_year,
			"quarter": fd.quarter,
			"status": "Pending",
		}
	)
	doc.insert(ignore_permissions=True)
	return doc


# ---------------------------------------------------------------------------
# Reading documents: prepare (DB, main thread) -> AI call (any thread) -> save
# (DB, main thread). Splitting it this way lets several documents be read at
# the same time - Frappe's database connection is not shared across threads,
# but the slow part (the HTTP call to the model) needs no database at all.
# ---------------------------------------------------------------------------


def _prepare(fund_document, force=False):
	"""Returns a job dict to send, or a status string when nothing to do."""
	ext_doc = get_or_create_extraction(fund_document)
	# Verified figures are never overwritten, even with force - a person checked them.
	if ext_doc.status == "Verified" or (ext_doc.status == "Extracted" and not force):
		return ext_doc.status
	ext_doc.db_set({"status": "Processing", "error": None})
	frappe.db.commit()
	try:
		fund_doc = frappe.get_doc("Fund Document", fund_document)
		if not fund_doc.file:
			frappe.throw("Fund Document has no file attached.")
		settings = frappe.get_single("Investment AI Settings")
		content = _build_user_content(fund_doc, get_file_bytes(fund_doc.file), settings)
		request = openrouter.build_request(
			settings.extraction_model,
			SYSTEM_PROMPT,
			content,
			reasoning_effort=settings.extraction_reasoning or "low",
		)
		return {
			"name": fund_document,
			"request": request,
			"model": settings.extraction_model,
			"meta": {
				"fund_name": fund_doc.fund_name,
				"category": fund_doc.category,
				"financial_year": fund_doc.financial_year,
				"quarter": fund_doc.quarter,
			},
		}
	except Exception as e:
		return _save_failure(fund_document, e)


def _save_failure(fund_document, error):
	frappe.db.rollback()
	frappe.log_error(f"{fund_document}: {error}", "Document extraction failed")
	frappe.db.set_value(
		"Document Extraction", fund_document, {"status": "Failed", "error": str(error)[:1000]}
	)
	frappe.db.commit()
	return "Failed"


def _save_result(job, result, usage):
	try:
		openrouter.record_usage(usage)
		ext_doc = frappe.get_doc("Document Extraction", job["name"])
		ext_doc.update(
			{
				**job["meta"],
				"extracted_json": json.dumps(result, indent=2, ensure_ascii=False),
				"status": "Extracted",
				"model": job["model"],
				"prompt_tokens": cint(usage.get("prompt_tokens")),
				"completion_tokens": cint(usage.get("completion_tokens")),
				"cost_usd": float(usage.get("cost") or 0),
				"extracted_on": now_datetime(),
				"error": None,
			}
		)
		ext_doc.save(ignore_permissions=True)
		frappe.db.commit()
		return "Extracted"
	except Exception as e:
		return _save_failure(job["name"], e)


def extract_document(fund_document, force=False):
	"""Read one Fund Document with Gemini. Returns the Document Extraction status."""
	return extract_many([fund_document], force=force, workers=1)[fund_document]


def extract_many(names, force=False, workers=None, on_start=None, on_done=None):
	"""Read several Fund Documents, up to `workers` at the same time.
	on_start(name) / on_done(name, status) are called on the main thread.
	Returns {name: status}."""
	from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait

	if workers is None:
		workers = cint(frappe.db.get_single_value("Investment AI Settings", "parallel_reads")) or 4
	workers = max(1, min(workers, 8))
	statuses, queue = {}, list(names)
	with ThreadPoolExecutor(max_workers=workers) as pool:
		running = {}
		while queue or running:
			# Keep up to `workers` requests in flight; preparing is quick (DB + file read).
			while queue and len(running) < workers:
				name = queue.pop(0)
				if on_start:
					on_start(name)
				job = _prepare(name, force)
				if isinstance(job, str):  # skipped or failed while preparing
					statuses[name] = job
					if on_done:
						on_done(name, job)
					continue
				running[pool.submit(openrouter.send, job["request"])] = job
			if not running:
				continue
			done, _ = wait(running, return_when=FIRST_COMPLETED)
			for fut in done:
				job = running.pop(fut)
				try:
					result, usage = fut.result()
					status = _save_result(job, result, usage)
				except Exception as e:
					status = _save_failure(job["name"], e)
				statuses[job["name"]] = status
				if on_done:
					on_done(job["name"], status)
	return statuses
