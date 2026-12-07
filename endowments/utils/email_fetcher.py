"""
Email fetcher — connects via IMAP, pulls unseen emails, saves Email Log records,
saves attachments as Frappe Files, and attempts to unlock password-protected
PDF and Excel files.
"""

import imaplib
import email as email_lib
import os
import io
import base64
import tempfile
from email.header import decode_header
from email.utils import parseaddr, parsedate_to_datetime

import frappe
import requests
from frappe.utils import now_datetime, get_files_path
from frappe.utils.file_manager import save_file, MaxFileSizeReachedError


# Fetched attachments may be larger than the site's default upload limit (10 MB)
EMAIL_MAX_FILE_SIZE = 100 * 1024 * 1024

# Email Log.subject is a Data field (max 140 chars)
SUBJECT_MAX_LENGTH = 140


# ─── helpers ────────────────────────────────────────────────────────────────

def _normalize_message_id(message_id):
	"""Strip the surrounding <> from a Message-ID.
	Frappe HTML-escapes them on save (<x> is stored as &lt;x&gt;), so a raw
	<x> never matched the stored value and the duplicate check always failed."""
	return (message_id or "").strip().strip("<>").strip()


def _email_log_exists(message_id):
	"""True if an Email Log already exists for this (normalized) Message-ID.
	Also matches the escaped form stored by older records."""
	if not message_id:
		return False
	return frappe.db.exists(
		"Email Log", {"message_id": ["in", [message_id, f"&lt;{message_id}&gt;"]]}
	)


def _save_email_file(fname, content, dn, is_private=1):
	"""save_file() for Email Log files, with the size limit raised to EMAIL_MAX_FILE_SIZE."""
	conf = frappe.local.conf
	original = conf.get("max_file_size")
	conf.max_file_size = max(EMAIL_MAX_FILE_SIZE, original or 0)
	try:
		return save_file(fname=fname, content=content, dt="Email Log", dn=dn, is_private=is_private)
	finally:
		if original is None:
			conf.pop("max_file_size", None)
		else:
			conf.max_file_size = original


def _too_large_attachment_row(filename, data):
	"""Attachment row recorded when a file exceeds EMAIL_MAX_FILE_SIZE and is not saved."""
	size_mb = round(len(data) / (1024 * 1024), 1)
	return {
		"original_filename": filename,
		"file_extension": os.path.splitext(filename)[1].lstrip(".").lower(),
		"file_size_kb": round(len(data) / 1024, 1),
		"file": None,
		"unlock_status": "Failed",
		"unlock_note": f"Not saved: file is {size_mb} MB, above the {EMAIL_MAX_FILE_SIZE // (1024 * 1024)} MB limit",
		"fund_document": None,
	}


def _decode_str(value):
	"""Decode an encoded email header string to plain text."""
	if not value:
		return ""
	parts = decode_header(value)
	result = []
	for part, enc in parts:
		if isinstance(part, bytes):
			result.append(part.decode(enc or "utf-8", errors="replace"))
		else:
			result.append(part)
	return " ".join(result)


def _clean_filename(filename):
	"""Strip folded-header whitespace and control characters from attachment filenames."""
	import re as _re
	# Replace \r\n + optional whitespace (RFC 2822 header folding) with a single space, then strip
	cleaned = _re.sub(r'[\r\n]+\s*', ' ', filename or '').strip()
	# Collapse multiple spaces
	cleaned = _re.sub(r'  +', ' ', cleaned)
	return cleaned


def _parse_received_at(msg):
	"""Return a naive UTC datetime from the Date header, or now()."""
	date_str = msg.get("Date", "")
	try:
		dt = parsedate_to_datetime(date_str)
		return dt.replace(tzinfo=None)
	except Exception:
		return now_datetime()


def _get_body(msg):
	"""Extract plain-text or HTML body from a multipart email."""
	body = ""
	if msg.is_multipart():
		for part in msg.walk():
			ctype = part.get_content_type()
			disp = str(part.get("Content-Disposition") or "")
			if "attachment" in disp:
				continue
			if ctype == "text/plain" and not body:
				payload = part.get_payload(decode=True)
				if payload:
					body = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
			elif ctype == "text/html" and not body:
				payload = part.get_payload(decode=True)
				if payload:
					body = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
	else:
		payload = msg.get_payload(decode=True)
		if payload:
			body = payload.decode(msg.get_content_charset() or "utf-8", errors="replace")
	return body[:100000]


def _get_attachments(msg):
	"""Return list of (filename, bytes) for all attachments in the email.

	Uses filename presence as the primary signal rather than Content-Disposition
	value, because Outlook and some other clients send real file attachments with
	Content-Disposition: inline (or omit the header entirely).  Body parts
	(text/plain, text/html) are excluded unless explicitly marked as attachments.
	"""
	attachments = []
	if msg.is_multipart():
		for part in msg.walk():
			filename = part.get_filename()
			if not filename:
				continue

			ctype = part.get_content_type()
			disp  = str(part.get("Content-Disposition") or "")

			# Skip body parts that aren't explicitly marked as attachments
			if ctype in ("text/plain", "text/html") and "attachment" not in disp:
				continue

			filename = _clean_filename(_decode_str(filename))
			data = part.get_payload(decode=True)
			if data:
				attachments.append((filename, data))
	return attachments


# ─── PDF unlock ─────────────────────────────────────────────────────────────

def _try_unlock_pdf(data, password_hints=None):
	try:
		import pikepdf
	except ImportError:
		return data, "Not Applicable", "pikepdf not installed"

	try:
		with pikepdf.open(io.BytesIO(data)) as pdf:
			if not pdf.is_encrypted:
				return data, "Not Applicable", "PDF is not encrypted"
			out = io.BytesIO()
			pdf.save(out)
			return out.getvalue(), "Unlocked", "Owner restrictions removed"
	except pikepdf.PasswordError:
		pass
	except Exception as e:
		return data, "Not Applicable", f"Open error: {e}"

	# Try empty password — many fund house PDFs use blank user password
	try:
		with pikepdf.open(io.BytesIO(data), password="") as pdf:
			out = io.BytesIO()
			pdf.save(out)
			return out.getvalue(), "Unlocked", "Unlocked (empty password)"
	except pikepdf.PasswordError:
		pass
	except Exception:
		pass

	# Try user-defined password hints
	hints = _build_password_list(password_hints)
	for pwd in hints:
		try:
			with pikepdf.open(io.BytesIO(data), password=pwd) as pdf:
				out = io.BytesIO()
				pdf.save(out)
				return out.getvalue(), "Unlocked", f"Unlocked with hint: {pwd[:3]}***"
		except pikepdf.PasswordError:
			continue
		except Exception:
			continue

	# Could not decrypt — save the original file as-is so the workflow continues
	return data, "Not Applicable", "Could not remove password — file saved as original."


def _try_unlock_excel(data, password_hints=None):
	try:
		import msoffcrypto
	except ImportError:
		return data, "Not Applicable", "msoffcrypto-tool not installed"

	try:
		f = io.BytesIO(data)
		office_file = msoffcrypto.OfficeFile(f)
		if not office_file.is_encrypted():
			return data, "Not Applicable", "Excel file is not encrypted"
	except Exception:
		return data, "Not Applicable", "Could not inspect Excel file"

	hints = _build_password_list(password_hints)
	for pwd in hints:
		try:
			f = io.BytesIO(data)
			office_file = msoffcrypto.OfficeFile(f)
			office_file.load_key(password=pwd)
			out = io.BytesIO()
			office_file.decrypt(out)
			return out.getvalue(), "Unlocked", f"Unlocked with pattern: {pwd[:3]}***"
		except Exception:
			continue

	# Could not decrypt — save the original file as-is so the workflow continues
	return data, "Not Applicable", "Could not remove password — file saved as original."


def _build_password_list(hints):
	"""Accepts newline-separated text or an already-built list of passwords."""
	if not hints:
		return []
	if isinstance(hints, (list, tuple)):
		return list(hints)
	return [l.strip() for l in hints.splitlines() if l.strip()]


def _get_password_config(settings):
	"""Read common + category-wise password lists from Email Fetch Settings."""
	by_category = {}
	for row in settings.get("category_password_patterns") or []:
		code = (row.category or "").strip().upper()
		if not code:
			continue
		by_category.setdefault(code, []).extend(_build_password_list(row.password_patterns))
	return {
		"common": _build_password_list(settings.pdf_password_hints or ""),
		"by_category": by_category,
	}


def _passwords_for_file(filename, password_config, category=None):
	"""
	Ordered, de-duplicated password list for one attachment:
	  1. passwords of the given category (or the one parsed from the filename)
	  2. common passwords
	  3. every other category's passwords (last resort)
	"""
	if not isinstance(password_config, dict):
		return _build_password_list(password_config)

	by_category = password_config.get("by_category") or {}
	common = password_config.get("common") or []

	category = (category or "").strip().upper()
	if by_category and not category:
		try:
			from endowments.endowments.page.fund_document_upload.fund_document_api import parse_filename
			category = (parse_filename(filename).get("category") or "").strip().upper()
		except Exception:
			category = ""

	# Matched category first, then common, then other categories as a last
	# resort (covers files whose category code is missing or mislabelled).
	ordered = list(by_category.get(category, [])) + list(common)
	for code, pwds in by_category.items():
		if code != category:
			ordered.extend(pwds)

	seen, result = set(), []
	for pwd in ordered:
		if pwd not in seen:
			seen.add(pwd)
			result.append(pwd)
	return result


def _unlock_attachment(filename, data, password_config=None, category=None):
	ext = os.path.splitext(filename)[1].lower()
	if ext == ".pdf":
		return _try_unlock_pdf(data, _passwords_for_file(filename, password_config, category))
	elif ext in (".xlsx", ".xls", ".xlsm"):
		return _try_unlock_excel(data, _passwords_for_file(filename, password_config, category))
	return data, "Not Applicable", ""


UNLOCKABLE_EXTENSIONS = (".pdf", ".xlsx", ".xls", ".xlsm")


def unlock_uploaded_file(file_url, filename, category=None, password_config=None, keep_if_used_by=None):
	"""
	Remove the password from an already-uploaded file using the Email Fetch Settings
	passwords (category-wise first, then common). Used by manual uploads.

	Saves the unlocked copy as a new private File and returns its file_url;
	returns the original file_url unchanged if the file is not protected or no
	password works. The old File record is deleted unless another Fund Document
	(other than `keep_if_used_by`) still points to it.
	"""
	if not file_url or not filename:
		return file_url
	if os.path.splitext(filename)[1].lower() not in UNLOCKABLE_EXTENSIONS:
		return file_url
	try:
		names = frappe.get_all("File", filters={"file_url": file_url}, pluck="name", limit=1)
		if not names:
			return file_url
		old_file = frappe.get_doc("File", names[0])
		data = old_file.get_content()
		if isinstance(data, str):
			data = data.encode()

		if password_config is None:
			password_config = _get_password_config(frappe.get_cached_doc("Email Fetch Settings"))

		unlocked, status, _note = _unlock_attachment(filename, data, password_config, category)
		if status != "Unlocked" or unlocked == data:
			return file_url

		new_file = frappe.get_doc({
			"doctype": "File",
			"file_name": filename,
			"content": unlocked,
			"is_private": 1,
		})
		new_file.save(ignore_permissions=True)

		used_elsewhere = frappe.db.exists(
			"Fund Document",
			{"file": file_url, "name": ["!=", keep_if_used_by or ""]},
		)
		if not used_elsewhere:
			try:
				frappe.delete_doc("File", old_file.name, ignore_permissions=True, force=True)
			except Exception:
				pass
		return new_file.file_url
	except Exception:
		frappe.log_error(frappe.get_traceback(), f"Unlock uploaded file failed: {filename}")
		return file_url


# ─── email cover page + PDF merge ────────────────────────────────────────────

def _build_cover_html(log, attachment_filename=""):
	"""Build the HTML string for the email cover page."""
	import html as _html, re as _re

	received = str(log.received_at or "")[:19] if log.received_at else ""
	sender   = _html.escape(f"{log.sender_name or ''} <{log.sender_email or ''}>".strip(" <>"))
	subject  = _html.escape(log.subject or "(No Subject)")
	fname    = _html.escape(attachment_filename)
	body_raw = log.email_body or ""

	to_val = cc_val = ""
	if log.notes:
		to_match = _re.search(r'^To:\s*(.+)$', log.notes, _re.MULTILINE)
		cc_match = _re.search(r'^CC:\s*(.+)$', log.notes, _re.MULTILINE)
		to_val = _html.escape((to_match.group(1) or "").strip()) if to_match else ""
		cc_val = _html.escape((cc_match.group(1) or "").strip()) if cc_match else ""

	to_row = f'<tr><td class="lbl">To</td><td>{to_val}</td></tr>' if to_val else ""
	cc_row = f'<tr><td class="lbl">CC</td><td>{cc_val}</td></tr>' if cc_val else ""

	is_html_body = bool('<' in body_raw and '>' in body_raw)
	body_section = (
		f'<div class="body-html">{body_raw}</div>'
		if is_html_body
		else f'<pre class="body-text">{_html.escape(body_raw)}</pre>'
	)

	return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  @page {{ size: A4; margin: 18mm 16mm; }}
  body {{ font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111; line-height: 1.65; }}
  .cover-header {{ background: #1e3a5f; color: #fff; padding: 16px 20px; margin-bottom: 20px; border-radius: 4px; }}
  .cover-header h1 {{ margin: 0 0 4px; font-size: 17px; font-weight: 700; letter-spacing: -.2px; }}
  .cover-header .fname {{ font-size: 10px; opacity: .75; margin: 0; word-break: break-all; }}
  .meta-table {{ width: 100%; border-collapse: collapse; margin-bottom: 18px; border: 1px solid #e0e0e0; }}
  .meta-table tr:last-child td {{ border-bottom: none; }}
  .meta-table td {{ padding: 7px 10px; border-bottom: 1px solid #e0e0e0; vertical-align: top; }}
  .meta-table td.lbl {{ font-weight: 700; color: #4b5563; width: 72px; white-space: nowrap; background: #f9fafb; }}
  .divider {{ border: none; border-top: 2px solid #1e3a5f; margin: 0 0 14px; }}
  .body-label {{ font-weight: 700; color: #4b5563; font-size: 10px; text-transform: uppercase; letter-spacing: .6px; margin-bottom: 8px; }}
  .body-text {{ white-space: pre-wrap; word-break: break-word; font-family: inherit; font-size: 11px; background: #f9fafb; padding: 12px 14px; border: 1px solid #e0e0e0; border-radius: 3px; }}
  .body-html {{ font-size: 11px; word-break: break-word; }}
  .body-html img {{ max-width: 100%; height: auto; }}
  .footer {{ margin-top: 24px; font-size: 9px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 6px; }}
</style>
</head>
<body>
  <div class="cover-header">
    <h1>&#128231; Email Content</h1>
    {'<p class="fname">Attachment: ' + fname + '</p>' if fname else ''}
  </div>
  <table class="meta-table">
    <tr><td class="lbl">From</td><td>{sender}</td></tr>
    {to_row}{cc_row}
    <tr><td class="lbl">Subject</td><td><strong>{subject}</strong></td></tr>
    <tr><td class="lbl">Received</td><td>{received}</td></tr>
  </table>
  <hr class="divider">
  <div class="body-label">Email Body</div>
  {body_section}
  <div class="footer">Fund Documents Dashboard &mdash; Azim Premji Foundation &nbsp;|&nbsp; {received}</div>
</body>
</html>"""


def _create_cover_page_pdf(log, attachment_filename=""):
	"""
	Generate a styled cover-page PDF from email metadata.
	Tries Frappe's built-in wkhtmltopdf first (available on Frappe Cloud),
	then falls back to weasyprint.
	"""
	html_content = _build_cover_html(log, attachment_filename)

	# Primary: Frappe's wkhtmltopdf wrapper (works on Frappe Cloud without extra deps)
	try:
		from frappe.utils.pdf import get_pdf
		pdf_bytes = get_pdf(html_content)
		if pdf_bytes:
			return pdf_bytes
	except Exception:
		pass

	# Fallback: weasyprint
	try:
		from weasyprint import HTML
		return HTML(string=html_content).write_pdf()
	except Exception:
		frappe.log_error(frappe.get_traceback(), "Cover page generation failed")
		return None


def _merge_pdfs(cover_bytes, attachment_bytes):
	"""Prepend cover_bytes (Page 1) before all pages of attachment_bytes.
	Tries pikepdf first, then falls back to pypdf (pure Python, no system deps).
	"""
	import io

	# Primary: pikepdf
	try:
		import pikepdf
		out = pikepdf.Pdf.new()
		cov = pikepdf.open(io.BytesIO(cover_bytes))
		att = pikepdf.open(io.BytesIO(attachment_bytes))
		out.pages.extend(cov.pages)
		out.pages.extend(att.pages)
		buf = io.BytesIO()
		out.save(buf)
		return buf.getvalue()
	except Exception:
		pass

	# Fallback: pypdf (pure Python, available on Frappe Cloud)
	try:
		from pypdf import PdfWriter, PdfReader
		writer = PdfWriter()
		for page in PdfReader(io.BytesIO(cover_bytes)).pages:
			writer.add_page(page)
		for page in PdfReader(io.BytesIO(attachment_bytes)).pages:
			writer.add_page(page)
		buf = io.BytesIO()
		writer.write(buf)
		return buf.getvalue()
	except Exception:
		frappe.log_error(frappe.get_traceback(), "PDF merge failed (both pikepdf and pypdf)")
		return attachment_bytes  # last resort: return original without cover


@frappe.whitelist()
def check_duplicate_in_clean(original_filename):
	"""Check if a file with this name already exists in Clean Documents (parseable=1)."""
	existing = frappe.get_all(
		"Fund Document",
		filters={"original_filename": original_filename, "parseable": 1},
		fields=["name", "fund_name", "financial_year", "month"],
		limit=1,
	)
	if existing:
		d = existing[0]
		label = f"{d.get('fund_name') or ''} — {d.get('financial_year') or ''} {d.get('month') or ''}".strip(" —")
		return {"exists": True, "name": d["name"], "label": label}
	return {"exists": False}


@frappe.whitelist()
def get_merged_pdf(email_log_name, original_filename, download_name=None):
	"""
	Return a merged PDF: email cover page (Page 1) + original attachment pages.
	download_name: optional override for the downloaded filename.
	"""
	log = frappe.get_doc("Email Log", email_log_name)

	attachment_row = None
	for row in log.attachments:
		if row.original_filename == original_filename:
			attachment_row = row
			break

	if not attachment_row or not attachment_row.file:
		frappe.throw("Attachment not found")

	ext = (attachment_row.file_extension or "").lower()
	if ext != "pdf":
		frappe.throw("Only PDF attachments can be merged")

	file_docs = frappe.get_all("File", filters={"file_url": attachment_row.file}, fields=["name"], limit=1)
	if not file_docs:
		frappe.throw("File record not found")

	f = frappe.get_doc("File", file_docs[0]["name"])
	original_bytes = f.get_content()

	cover_bytes = _create_cover_page_pdf(log, original_filename)
	if not cover_bytes:
		frappe.throw("Could not generate cover page")

	merged = _merge_pdfs(cover_bytes, original_bytes)

	import os
	if not download_name:
		base_name = os.path.splitext(original_filename)[0]
		download_name = base_name + "_with_email.pdf"

	frappe.local.response.filename    = download_name
	frappe.local.response.filecontent = merged
	frappe.local.response.type        = "download"


# ─── email body → PDF ────────────────────────────────────────────────────────

def _safe_filename(text):
	"""Convert any string to a filesystem-safe filename (no special chars)."""
	import re as _re
	safe = _re.sub(r'[^\w\s\-]', '', text or 'email').strip()
	safe = _re.sub(r'[\s]+', '_', safe)
	return safe[:80] or 'email_body'


def _convert_body_to_pdf(body, subject=""):
	"""
	Convert email body (HTML or plain text) to a PDF using WeasyPrint.
	Returns PDF bytes or None on failure.
	"""
	try:
		from weasyprint import HTML, CSS

		is_html = bool(body and '<' in body and '>' in body)

		if is_html:
			html_content = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  body {{ font-family: Arial, sans-serif; font-size: 12px; line-height: 1.6;
         padding: 30px; color: #333; }}
  img {{ max-width: 100%; }}
  a {{ color: #2563eb; }}
</style>
</head><body>
<h3 style="color:#555;border-bottom:1px solid #ddd;padding-bottom:8px">{subject or 'Email Content'}</h3>
{body}
</body></html>"""
		else:
			# Plain text — wrap in <pre> to preserve formatting
			import html as _html
			escaped = _html.escape(body or '')
			html_content = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  body {{ font-family: Arial, sans-serif; font-size: 12px; padding: 30px; color: #333; }}
  h3  {{ color:#555; border-bottom:1px solid #ddd; padding-bottom:8px; }}
  pre {{ white-space: pre-wrap; word-break: break-word; font-family: inherit; line-height: 1.6; }}
</style>
</head><body>
<h3>{subject or 'Email Content'}</h3>
<pre>{escaped}</pre>
</body></html>"""

		pdf_bytes = HTML(string=html_content).write_pdf()
		return pdf_bytes
	except Exception:
		frappe.log_error(frappe.get_traceback(), "Email body to PDF conversion failed")
		return None


# ─── PDF thumbnail ────────────────────────────────────────────────────────────

def _render_pdf_thumbnail(pdf_data, max_width=800):
	"""
	Render the first page of a PDF as a PNG image.
	Returns PNG bytes, or None if rendering fails.
	max_width: resize so width ≤ max_width (keeps aspect ratio).
	"""
	try:
		import fitz  # PyMuPDF
	except ImportError:
		return None

	try:
		doc = fitz.open(stream=pdf_data, filetype="pdf")
		if doc.page_count == 0:
			return None

		page = doc[0]
		# Calculate zoom so width ≤ max_width
		zoom = min(max_width / page.rect.width, 2.0)
		mat  = fitz.Matrix(zoom, zoom)
		pix  = page.get_pixmap(matrix=mat, alpha=False)
		return pix.tobytes("png")
	except Exception:
		return None


# ─── main fetcher ────────────────────────────────────────────────────────────

@frappe.whitelist()
def fetch_emails_now():
	"""Whitelisted — manual trigger from dashboard or Settings."""
	_do_fetch()
	return {"status": "ok"}


def fetch_emails_scheduled():
	"""Called by Frappe scheduler."""
	settings = frappe.get_single("Email Fetch Settings")
	if not settings.is_active:
		return

	interval = int(settings.fetch_interval_minutes or 15)
	if settings.last_fetched_at:
		from frappe.utils import time_diff_in_seconds
		elapsed = time_diff_in_seconds(now_datetime(), settings.last_fetched_at)
		if elapsed < (interval * 60 - 30):
			return

	_do_fetch()


def _do_fetch():
	settings = frappe.get_single("Email Fetch Settings")

	auth_method = settings.auth_method or "Password"
	if auth_method == "Microsoft Graph":
		missing = not settings.email_id or not settings.oauth_client_id or not settings.oauth_tenant_id
	elif auth_method == "OAuth2 - Microsoft 365":
		missing = not settings.email_id or not settings.imap_host \
			or not settings.oauth_client_id or not settings.oauth_tenant_id
	else:
		missing = not settings.email_id or not settings.imap_host or not settings.email_password

	if missing:
		frappe.log_error("Email Fetch Settings incomplete", "Email Fetcher")
		return

	frappe.db.set_value("Email Fetch Settings", None, {
		"fetch_status": "Running",
		"last_error": ""
	})
	frappe.db.commit()

	try:
		if auth_method == "Microsoft Graph":
			count = _fetch_emails_via_graph(settings)
		else:
			count = _fetch_and_save(settings)
		frappe.db.set_value("Email Fetch Settings", None, {
			"fetch_status": "Success",
			"last_fetched_at": now_datetime(),
			"last_error": ""
		})
		frappe.db.commit()
		return count
	except Exception as e:
		frappe.log_error(frappe.get_traceback(), "Email Fetcher Error")
		frappe.db.set_value("Email Fetch Settings", None, {
			"fetch_status": "Failed",
			"last_error": str(e)[:500]
		})
		frappe.db.commit()
		raise


def _get_oauth2_access_token(settings):
	"""Exchange a refresh token for a new access token using Microsoft OAuth2."""
	client_id = settings.oauth_client_id
	tenant_id = settings.oauth_tenant_id
	try:
		client_secret = settings.get_password("oauth_client_secret")
	except Exception:
		client_secret = None

	try:
		refresh_token = settings.get_password("oauth_refresh_token")
	except Exception:
		refresh_token = None

	if not refresh_token:
		frappe.throw("Refresh Token is not set. Please provide the OAuth2 Refresh Token in Email Fetch Settings to continue.")

	token_url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token"
	resp = requests.post(token_url, data={
		"client_id": client_id,
		"client_secret": client_secret,
		"refresh_token": refresh_token,
		"grant_type": "refresh_token",
		"scope": "https://outlook.office365.com/IMAP.AccessAsUser.All offline_access",
	}, timeout=30)

	if resp.status_code != 200:
		error_desc = resp.json().get("error_description", resp.text)
		frappe.throw(f"OAuth2 token refresh failed: {error_desc}")

	data = resp.json()
	new_refresh = data.get("refresh_token")
	if new_refresh and new_refresh != refresh_token:
		frappe.db.set_value("Email Fetch Settings", None, "oauth_refresh_token", new_refresh)
		frappe.db.commit()

	return data["access_token"]


def _imap_xoauth2_login(mail, email_id, access_token):
	"""Authenticate via XOAUTH2 SASL mechanism (required for Microsoft 365)."""
	auth_string = f"user={email_id}\x01auth=Bearer {access_token}\x01\x01"
	auth_bytes = base64.b64encode(auth_string.encode())

	def auth_handler(challenge):
		return auth_bytes

	typ, dat = mail.authenticate("XOAUTH2", auth_handler)
	if typ != "OK":
		raise imaplib.IMAP4.error(dat[-1] if dat else b"XOAUTH2 authentication failed")


# ─── microsoft graph ─────────────────────────────────────────────────────────

@frappe.whitelist()
def get_microsoft_graph_auth_url():
	"""Return the Microsoft OAuth2 authorization URL and the redirect URI to register in Azure."""
	import hashlib, base64
	settings = frappe.get_single("Email Fetch Settings")
	client_id = settings.oauth_client_id
	tenant_id = settings.oauth_tenant_id

	if not client_id or not tenant_id:
		frappe.throw("Please enter Client ID and Tenant ID first, then save the form.")

	redirect_uri = _get_graph_redirect_uri()
	state = frappe.generate_hash(length=32)

	# PKCE — required when the Azure app platform is "SPA"; harmless for "Web" apps
	code_verifier = frappe.generate_hash(length=64)
	code_challenge = base64.urlsafe_b64encode(
		hashlib.sha256(code_verifier.encode()).digest()
	).rstrip(b"=").decode()

	frappe.cache().set_value(f"ms_graph_state:{state}", code_verifier, expires_in_sec=600)

	from urllib.parse import urlencode
	params = urlencode({
		"client_id": client_id,
		"response_type": "code",
		"redirect_uri": redirect_uri,
		"scope": "https://graph.microsoft.com/Mail.ReadWrite offline_access",
		"state": state,
		"code_challenge": code_challenge,
		"code_challenge_method": "S256",
	})
	auth_url = f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/authorize?{params}"
	return {"auth_url": auth_url, "redirect_uri": redirect_uri}


@frappe.whitelist(allow_guest=True)
def microsoft_oauth_callback():
	"""Handle Microsoft OAuth2 callback — exchanges code for tokens and stores refresh token."""
	code = frappe.form_dict.get("code")
	state = frappe.form_dict.get("state")
	error = frappe.form_dict.get("error")
	error_desc = frappe.form_dict.get("error_description", "")

	if error:
		frappe.respond_as_web_page(
			"Microsoft Sign In Failed",
			# Guest endpoint: error/error_description come from the URL, so escape them
			# (otherwise anyone can inject links/text into a page on our domain).
			f"Sign in failed: {frappe.utils.escape_html(error_desc or error)}<br><br>Please close this tab and try again.",
			indicator_color="red",
			http_status_code=400,
		)
		return

	if not code or not state:
		frappe.respond_as_web_page(
			"Microsoft Sign In Failed",
			"Invalid callback — missing code or state. Please close this tab and try again.",
			indicator_color="red",
			http_status_code=400,
		)
		return

	cache_key = f"ms_graph_state:{state}"
	code_verifier = frappe.cache().get_value(cache_key)
	if not code_verifier:
		frappe.respond_as_web_page(
			"Microsoft Sign In Failed",
			"Invalid state parameter. Please close this tab and try signing in again.",
			indicator_color="red",
			http_status_code=400,
		)
		return
	frappe.cache().delete_value(cache_key)

	settings = frappe.get_single("Email Fetch Settings")
	client_id = settings.oauth_client_id
	tenant_id = settings.oauth_tenant_id
	try:
		client_secret = settings.get_password("oauth_client_secret")
	except Exception:
		client_secret = None

	redirect_uri = _get_graph_redirect_uri()

	token_data = {
		"client_id": client_id,
		"code": code,
		"redirect_uri": redirect_uri,
		"grant_type": "authorization_code",
		"scope": "https://graph.microsoft.com/Mail.ReadWrite offline_access",
		"code_verifier": code_verifier,
	}
	# client_secret is required for "Web" platform apps; omit for pure SPA/PKCE-only apps
	if client_secret:
		token_data["client_secret"] = client_secret

	resp = requests.post(
		f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token",
		data=token_data,
		timeout=30,
	)

	if resp.status_code != 200:
		msg = resp.json().get("error_description", resp.text)
		frappe.respond_as_web_page(
			"Microsoft Sign In Failed",
			f"Token exchange failed: {frappe.utils.escape_html(msg)}<br><br>Please close this tab and try again.",
			indicator_color="red",
			http_status_code=400,
		)
		return

	data = resp.json()
	refresh_token = data.get("refresh_token")
	if not refresh_token:
		frappe.respond_as_web_page(
			"Microsoft Sign In Failed",
			"No refresh token received. Ensure <code>offline_access</code> scope is enabled.<br><br>Please close this tab and try again.",
			indicator_color="red",
			http_status_code=400,
		)
		return

	from frappe.utils.password import set_encrypted_password
	set_encrypted_password("Email Fetch Settings", "Email Fetch Settings", refresh_token, "oauth_refresh_token")
	frappe.db.set_value("Email Fetch Settings", "Email Fetch Settings", "ms_graph_connected", 1)
	frappe.db.commit()

	frappe.respond_as_web_page(
		"Microsoft Sign In Successful",
		"You have successfully signed in to Microsoft 365.<br><br>"
		"<b>Please close this tab</b> and return to the Email Fetch Settings page to start fetching emails.",
		indicator_color="green",
	)


def _get_graph_redirect_uri():
	return frappe.utils.get_url("/api/method/endowments.utils.email_fetcher.microsoft_oauth_callback")


def _get_graph_access_token(settings):
	"""Refresh the Graph API access token using the stored refresh token."""
	client_id = settings.oauth_client_id
	tenant_id = settings.oauth_tenant_id
	try:
		client_secret = settings.get_password("oauth_client_secret")
	except Exception:
		client_secret = None
	try:
		refresh_token = settings.get_password("oauth_refresh_token")
	except Exception:
		refresh_token = None

	if not refresh_token:
		frappe.throw(
			"Microsoft Graph: Not signed in. "
			"Please click 'Sign in with Microsoft' in Email Fetch Settings."
		)

	resp = requests.post(
		f"https://login.microsoftonline.com/{tenant_id}/oauth2/v2.0/token",
		data={
			"client_id": client_id,
			"client_secret": client_secret,
			"refresh_token": refresh_token,
			"grant_type": "refresh_token",
			"scope": "https://graph.microsoft.com/Mail.ReadWrite offline_access",
		},
		timeout=30,
	)

	if resp.status_code != 200:
		msg = resp.json().get("error_description", resp.text)
		frappe.throw(f"Graph token refresh failed: {msg}")

	data = resp.json()
	new_refresh = data.get("refresh_token")
	if new_refresh and new_refresh != refresh_token:
		from frappe.utils.password import set_encrypted_password
		set_encrypted_password("Email Fetch Settings", "Email Fetch Settings", new_refresh, "oauth_refresh_token")
		frappe.db.commit()

	return data["access_token"]


def _graph_mark_as_read(message_id, headers):
	try:
		requests.patch(
			f"https://graph.microsoft.com/v1.0/me/messages/{message_id}",
			headers=headers,
			json={"isRead": True},
			timeout=15,
		)
	except Exception:
		pass


def _fetch_emails_via_graph(settings):
	"""Fetch unread emails from the Microsoft Graph API and save as Email Log records."""
	access_token = _get_graph_access_token(settings)
	headers = {"Authorization": f"Bearer {access_token}", "Content-Type": "application/json"}
	email_id = settings.email_id
	password_hints = _get_password_config(settings)

	resp = requests.get(
		"https://graph.microsoft.com/v1.0/me/messages",
		headers=headers,
		params={
			"$filter": "isRead eq false",
			"$select": "id,subject,from,toRecipients,ccRecipients,receivedDateTime,body,hasAttachments,internetMessageId",
			"$top": 50,
		},
		timeout=60,
	)
	if resp.status_code != 200:
		frappe.throw(f"Graph API error: {resp.json().get('error', {}).get('message', resp.text)}")

	messages = resp.json().get("value", [])
	if not messages:
		return 0

	saved = 0
	for msg in messages:
		try:
			message_id = _normalize_message_id(msg.get("internetMessageId"))
			if _email_log_exists(message_id):
				_graph_mark_as_read(msg["id"], headers)
				continue

			subject = (msg.get("subject") or "(No Subject)")[:SUBJECT_MAX_LENGTH]
			from_addr = msg.get("from", {}).get("emailAddress", {})
			sender_email = from_addr.get("address", "")
			sender_name = from_addr.get("name", "") or sender_email
			to_raw = ", ".join(r["emailAddress"]["address"] for r in msg.get("toRecipients", []) if r.get("emailAddress"))
			cc_raw = ", ".join(r["emailAddress"]["address"] for r in msg.get("ccRecipients", []) if r.get("emailAddress"))

			received_at = None
			received_str = msg.get("receivedDateTime", "")
			if received_str:
				try:
					from dateutil import parser as _dp
					received_at = _dp.parse(received_str).replace(tzinfo=None)
				except Exception:
					pass

			body = msg.get("body", {}).get("content", "")

			raw_attachments = []
			if msg.get("hasAttachments"):
				att_resp = requests.get(
					f"https://graph.microsoft.com/v1.0/me/messages/{msg['id']}/attachments",
					headers=headers,
					# No $select — returning all fields avoids Graph silently omitting
					# contentBytes or returning the base attachment type instead of the
					# derived fileAttachment type, both of which cause attachments to be
					# silently dropped.
					timeout=60,
				)
				if att_resp.status_code != 200:
					frappe.log_error(
						f"Graph attachments API returned {att_resp.status_code}: {att_resp.text[:500]}",
						f"Graph Fetch Attachments: {msg.get('id', '?')}",
					)
				else:
					for att in att_resp.json().get("value", []):
						odata_type = att.get("@odata.type", "")
						# Skip known non-file types (calendar items, reference links).
						# Accept fileAttachment, base attachment type, or missing type.
						if "itemAttachment" in odata_type or "referenceAttachment" in odata_type:
							continue
						content_bytes = att.get("contentBytes")
						if not content_bytes:
							# contentBytes absent — fetch attachment content individually
							att_id = att.get("id")
							if att_id:
								single = requests.get(
									f"https://graph.microsoft.com/v1.0/me/messages/{msg['id']}/attachments/{att_id}",
									headers=headers,
									timeout=60,
								)
								if single.status_code == 200:
									content_bytes = single.json().get("contentBytes")
						if content_bytes:
							raw_attachments.append((att.get("name", "attachment"), base64.b64decode(content_bytes)))

			log = frappe.new_doc("Email Log")
			log.subject          = subject
			log.sender_email     = sender_email
			log.sender_name      = sender_name
			log.received_at      = received_at
			log.email_body       = body
			log.message_id       = message_id
			log.monitored_email  = email_id
			log.attachment_count = len(raw_attachments)
			log.status           = "New"
			log.notes = f"To: {to_raw}\nCC: {cc_raw}" if (to_raw or cc_raw) else ""
			log.insert(ignore_permissions=True)

			for filename, data in raw_attachments:
				unlocked_data, unlock_status, unlock_note = _unlock_attachment(filename, data, password_hints)

				try:
					saved_file = _save_email_file(filename, unlocked_data, log.name, is_private=1)
				except MaxFileSizeReachedError:
					# Record the attachment as not saved instead of failing the whole email
					log.append("attachments", _too_large_attachment_row(filename, unlocked_data))
					continue
				ext = os.path.splitext(filename)[1].lstrip(".").lower()
				size_kb = round(len(data) / 1024, 1)

				thumbnail_url = None
				merged_pdf_url = None
				cover_bytes = None
				if ext == "pdf":
					try:
						cover_bytes = _create_cover_page_pdf(log, filename)
						if cover_bytes:
							merged_bytes = _merge_pdfs(cover_bytes, unlocked_data)
							# If _merge_pdfs could not open the PDF (still encrypted),
							# it returns the raw attachment bytes — fall back to cover only.
							if merged_bytes == unlocked_data:
								merged_bytes = cover_bytes
							merged_fname = os.path.splitext(filename)[0] + "_with_email.pdf"
							merged_file = _save_email_file(merged_fname, merged_bytes, log.name, is_private=1)
							merged_pdf_url = merged_file.file_url
					except Exception:
						frappe.log_error(frappe.get_traceback(), f"Merged PDF generation failed: {filename}")

					# Generate thumbnail from first page of attachment; fall back to cover page
					thumb_bytes = _render_pdf_thumbnail(unlocked_data)
					if not thumb_bytes and cover_bytes:
						thumb_bytes = _render_pdf_thumbnail(cover_bytes)
					if thumb_bytes:
						thumb_file = save_file(
							fname=os.path.splitext(filename)[0] + "_page1.png",
							content=thumb_bytes, dt="Email Log", dn=log.name, is_private=0,
						)
						thumbnail_url = thumb_file.file_url

				log.append("attachments", {
					"original_filename": filename,
					"file_extension": ext,
					"file_size_kb": size_kb,
					"file": saved_file.file_url,
					"unlock_status": unlock_status,
					"unlock_note": unlock_note,
					"fund_document": None,
					"pdf_thumbnail": thumbnail_url,
					"merged_pdf": merged_pdf_url,
				})

			log.status = "Processed"

			if not raw_attachments:
				body_pdf = _convert_body_to_pdf(body, subject)
				if body_pdf:
					pdf_name = _safe_filename(subject or "email_body") + ".pdf"
					saved_pdf = save_file(fname=pdf_name, content=body_pdf, dt="Email Log", dn=log.name, is_private=1)
					thumb_bytes = _render_pdf_thumbnail(body_pdf)
					thumb_url = None
					if thumb_bytes:
						thumb_file = save_file(
							fname=pdf_name.replace(".pdf", "_page1.png"),
							content=thumb_bytes, dt="Email Log", dn=log.name, is_private=0,
						)
						thumb_url = thumb_file.file_url
					log.attachment_count = 1
					log.append("attachments", {
						"original_filename": pdf_name,
						"file_extension": "pdf",
						"file_size_kb": round(len(body_pdf) / 1024, 1),
						"file": saved_pdf.file_url,
						"unlock_status": "Not Applicable",
						"unlock_note": "Auto-generated from email body (no attachments)",
						"fund_document": None,
						"pdf_thumbnail": thumb_url,
					})
					log.status = "New"

			log.save(ignore_permissions=True)
			frappe.db.commit()

			_graph_mark_as_read(msg["id"], headers)

			try:
				from endowments.utils.fund_document_linker import link_attachments_to_fund_documents
				link_attachments_to_fund_documents(log.name)
			except Exception:
				frappe.log_error(frappe.get_traceback(), f"Email Linker: {log.name}")

			saved += 1

		except Exception:
			# Discard the half-saved Email Log so the unread email is retried cleanly
			# next fetch, instead of a partial record being committed later.
			frappe.db.rollback()
			frappe.log_error(frappe.get_traceback(), f"Graph Fetch: msg {msg.get('id', '?')}")
			continue

	return saved


# ─── imap fetcher ─────────────────────────────────────────────────────────────

def _fetch_and_save(settings):
	host = settings.imap_host
	port = int(settings.imap_port or 993)
	use_ssl = int(settings.use_ssl or 1)
	email_id = settings.email_id
	auth_method = settings.auth_method or "Password"
	password_hints = _get_password_config(settings)

	if use_ssl:
		mail = imaplib.IMAP4_SSL(host, port)
	else:
		mail = imaplib.IMAP4(host, port)

	if auth_method == "OAuth2 - Microsoft 365":
		access_token = _get_oauth2_access_token(settings)
		_imap_xoauth2_login(mail, email_id, access_token)
	else:
		password = settings.get_password("email_password")
		mail.login(email_id, password)

	mail.select("INBOX")

	status, messages = mail.search(None, "UNSEEN")
	if status != "OK":
		mail.logout()
		return 0

	msg_ids = messages[0].split()
	if not msg_ids:
		mail.logout()
		return 0

	saved = 0
	for msg_id in msg_ids:
		try:
			res, msg_data = mail.fetch(msg_id, "(RFC822)")
			if res != "OK":
				continue

			raw_email = msg_data[0][1]
			msg = email_lib.message_from_bytes(raw_email)

			message_id = _normalize_message_id(msg.get("Message-ID"))

			if _email_log_exists(message_id):
				continue

			subject = _decode_str(msg.get("Subject", "(No Subject)"))[:SUBJECT_MAX_LENGTH]
			sender_raw = msg.get("From", "")
			sender_name, sender_email = parseaddr(sender_raw)
			sender_name = _decode_str(sender_name) or sender_email
			to_raw  = _decode_str(msg.get("To", ""))
			cc_raw  = _decode_str(msg.get("CC", "") or msg.get("Cc", ""))
			received_at = _parse_received_at(msg)
			body = _get_body(msg)
			raw_attachments = _get_attachments(msg)

			log = frappe.new_doc("Email Log")
			log.subject         = subject
			log.sender_email    = sender_email
			log.sender_name     = sender_name
			log.received_at     = received_at
			log.email_body      = body
			log.message_id      = message_id
			log.monitored_email = email_id
			log.attachment_count = len(raw_attachments)
			log.status          = "New"
			# Store To/CC in notes for cover page use (no dedicated field needed)
			log.notes = f"To: {to_raw}\nCC: {cc_raw}" if (to_raw or cc_raw) else ""
			log.insert(ignore_permissions=True)

			for filename, data in raw_attachments:
				unlocked_data, unlock_status, unlock_note = _unlock_attachment(
					filename, data, password_hints
				)

				try:
					saved_file = _save_email_file(filename, unlocked_data, log.name, is_private=1)
				except MaxFileSizeReachedError:
					# Record the attachment as not saved instead of failing the whole email
					log.append("attachments", _too_large_attachment_row(filename, unlocked_data))
					continue

				ext = os.path.splitext(filename)[1].lstrip(".").lower()
				size_kb = round(len(data) / 1024, 1)

				thumbnail_url = None
				merged_pdf_url = None
				if ext == "pdf":
					try:
						cover_bytes = _create_cover_page_pdf(log, filename)
						if cover_bytes:
							merged_bytes = _merge_pdfs(cover_bytes, unlocked_data)
							# If _merge_pdfs could not open the PDF (still encrypted),
							# it returns the raw attachment bytes — fall back to cover only.
							if merged_bytes == unlocked_data:
								merged_bytes = cover_bytes
							merged_fname = os.path.splitext(filename)[0] + "_with_email.pdf"
							merged_file = _save_email_file(merged_fname, merged_bytes, log.name, is_private=1)
							merged_pdf_url = merged_file.file_url
					except Exception:
						frappe.log_error(frappe.get_traceback(), f"Merged PDF generation failed: {filename}")

					# Generate thumbnail from first page of attachment; fall back to cover page
					thumb_bytes = _render_pdf_thumbnail(unlocked_data)
					if not thumb_bytes and cover_bytes:
						thumb_bytes = _render_pdf_thumbnail(cover_bytes)
					if thumb_bytes:
						thumb_name = os.path.splitext(filename)[0] + "_page1.png"
						thumb_file = save_file(
							fname=thumb_name,
							content=thumb_bytes,
							dt="Email Log",
							dn=log.name,
							is_private=0
						)
						thumbnail_url = thumb_file.file_url

				log.append("attachments", {
					"original_filename": filename,
					"file_extension": ext,
					"file_size_kb": size_kb,
					"file": saved_file.file_url,
					"unlock_status": unlock_status,
					"unlock_note": unlock_note,
					"fund_document": None,
					"pdf_thumbnail": thumbnail_url,
					"merged_pdf": merged_pdf_url,
				})

			log.status = "Processed"

			# If no attachments, convert email body to PDF and attach it
			if not raw_attachments:
				body_pdf = _convert_body_to_pdf(body, subject)
				if body_pdf:
					pdf_name = _safe_filename(subject or "email_body") + ".pdf"
					saved_pdf = save_file(
						fname=pdf_name,
						content=body_pdf,
						dt="Email Log",
						dn=log.name,
						is_private=1
					)
					thumb_bytes = _render_pdf_thumbnail(body_pdf)
					thumb_url = None
					if thumb_bytes:
						thumb_file = save_file(
							fname=pdf_name.replace(".pdf", "_page1.png"),
							content=thumb_bytes,
							dt="Email Log",
							dn=log.name,
							is_private=0
						)
						thumb_url = thumb_file.file_url

					log.attachment_count = 1
					log.append("attachments", {
						"original_filename": pdf_name,
						"file_extension":    "pdf",
						"file_size_kb":      round(len(body_pdf) / 1024, 1),
						"file":              saved_pdf.file_url,
						"unlock_status":     "Not Applicable",
						"unlock_note":       "Auto-generated from email body (no attachments)",
						"fund_document":     None,
						"pdf_thumbnail":     thumb_url,
					})
					log.status = "New"

			log.save(ignore_permissions=True)
			frappe.db.commit()

			try:
				from endowments.utils.fund_document_linker import link_attachments_to_fund_documents
				link_attachments_to_fund_documents(log.name)
			except Exception:
				frappe.log_error(frappe.get_traceback(), f"Email Linker: {log.name}")

			saved += 1

		except Exception:
			# Discard the half-saved Email Log so it isn't committed later as a partial record
			frappe.db.rollback()
			frappe.log_error(frappe.get_traceback(), f"Email Fetch: processing msg {msg_id}")
			continue

	mail.logout()
	return saved


# ─── delete all email logs ───────────────────────────────────────────────────

@frappe.whitelist()
def fix_private_thumbnails():
	"""Move existing private thumbnail PNGs to public so <img> tags can load them."""
	frappe.only_for("System Manager")
	import shutil, re as _re

	private_thumbs = frappe.get_all(
		"File",
		filters={"file_name": ["like", "%_page1%.png"], "is_private": 1},
		fields=["name", "file_url", "file_name"],
	)

	fixed = 0
	for f in private_thumbs:
		try:
			doc = frappe.get_doc("File", f["name"])
			old_path = doc.get_full_path()
			if not os.path.exists(old_path):
				continue

			# Build public path
			public_dir = frappe.get_site_path("public", "files")
			new_name = f["file_name"]
			new_path = os.path.join(public_dir, new_name)

			# Avoid collision
			if os.path.exists(new_path):
				base, ext2 = os.path.splitext(new_name)
				import uuid
				new_name = base + "_" + uuid.uuid4().hex[:6] + ext2
				new_path = os.path.join(public_dir, new_name)

			shutil.copy2(old_path, new_path)
			new_url = "/files/" + new_name

			doc.is_private = 0
			doc.file_url = new_url
			doc.file_name = new_name
			doc.save(ignore_permissions=True)

			# Update Email Log Attachment row
			frappe.db.sql(
				"UPDATE `tabEmail Log Attachment` SET pdf_thumbnail=%s WHERE pdf_thumbnail=%s",
				(new_url, f["file_url"])
			)
			fixed += 1
		except Exception:
			frappe.log_error(frappe.get_traceback(), f"fix_private_thumbnails: {f['name']}")

	# Also fix attachment filenames that have \r\n
	bad_filenames = frappe.db.sql(
		"SELECT name, original_filename FROM `tabEmail Log Attachment` WHERE original_filename LIKE %s",
		('%\r%',), as_dict=True
	)
	for row in bad_filenames:
		cleaned = _re.sub(r'[\r\n]+\s*', ' ', row["original_filename"]).strip()
		frappe.db.set_value("Email Log Attachment", row["name"], "original_filename", cleaned)

	frappe.db.commit()
	return {"thumbnails_fixed": fixed, "filenames_cleaned": len(bad_filenames)}


@frappe.whitelist()
def regenerate_thumbnails():
	"""
	Re-attempt thumbnail generation for all Email Log Attachments
	that are PDFs but have no thumbnail yet.
	"""
	frappe.only_for("System Manager")

	rows = frappe.get_all(
		"Email Log Attachment",
		filters={"file_extension": "pdf", "pdf_thumbnail": ["in", ["", None]]},
		fields=["name", "parent", "original_filename", "file", "unlock_status"],
	)

	updated = 0
	for row in rows:
		if not row.get("file"):
			continue
		# Read file from filesystem
		file_doc = frappe.get_all(
			"File",
			filters={"file_url": row["file"]},
			fields=["name"],
			limit=1,
		)
		if not file_doc:
			continue
		try:
			f = frappe.get_doc("File", file_doc[0]["name"])
			file_path = f.get_full_path()
			with open(file_path, "rb") as fp:
				data = fp.read()
			thumb_bytes = _render_pdf_thumbnail(data)
			if thumb_bytes:
				thumb_name = row["original_filename"].rsplit(".", 1)[0] + "_page1.png"
				thumb_file = save_file(
					fname=thumb_name,
					content=thumb_bytes,
					dt="Email Log",
					dn=row["parent"],
					is_private=0,
				)
				frappe.db.set_value(
					"Email Log Attachment", row["name"], "pdf_thumbnail", thumb_file.file_url
				)
				updated += 1
		except Exception:
			continue

	frappe.db.commit()
	return {"updated": updated, "total": len(rows)}


@frappe.whitelist()
def delete_all_email_logs():
	"""Delete all Email Log records, their child rows, and attached files."""
	frappe.only_for("System Manager")

	# Delete attached files
	file_names = frappe.get_all(
		"File",
		filters={"attached_to_doctype": "Email Log"},
		pluck="name"
	)
	for name in file_names:
		try:
			frappe.delete_doc("File", name, ignore_permissions=True, force=True)
		except Exception:
			pass
	frappe.db.commit()

	# Delete Email Log records in batches
	total = 0
	while True:
		names = frappe.get_all("Email Log", pluck="name", limit_page_length=200)
		if not names:
			break
		for name in names:
			try:
				frappe.delete_doc("Email Log", name, ignore_permissions=True, force=True)
				total += 1
			except Exception:
				pass
		frappe.db.commit()

	# Reset Fund Documents that were sourced from email
	linked = frappe.get_all("Fund Document", filters={"source": "Email"}, pluck="name")
	for name in linked:
		frappe.db.set_value("Fund Document", name, {"source": "Manual Upload", "email_log": None})
	frappe.db.commit()

	return {"deleted": total, "files_deleted": len(file_names), "fund_docs_reset": len(linked)}


# ─── dashboard API ───────────────────────────────────────────────────────────

@frappe.whitelist()
def get_email_logs(limit=50, offset=0, status=None, search=None):
	"""Return paginated Email Log records for the dashboard."""
	filters = {}
	if status and status != "All":
		filters["status"] = status

	logs = frappe.get_all(
		"Email Log",
		filters=filters,
		fields=[
			"name", "subject", "sender_email", "sender_name",
			"received_at", "status", "attachment_count", "monitored_email"
		],
		order_by="received_at desc",
		limit_page_length=int(limit),
		limit_start=int(offset),
	)

	if search:
		s = search.lower()
		logs = [
			l for l in logs
			if s in (l.get("subject") or "").lower()
			or s in (l.get("sender_email") or "").lower()
			or s in (l.get("sender_name") or "").lower()
		]

	total = frappe.db.count("Email Log", filters)
	return {"logs": logs, "total": total}


@frappe.whitelist()
def get_email_log_detail(name):
	"""Return full Email Log with attachments for the detail modal."""
	log = frappe.get_doc("Email Log", name)

	attachments = []
	for row in log.attachments:
		fd_name = row.fund_document
		fd_label = None
		if fd_name:
			fd_label = frappe.db.get_value(
				"Fund Document", fd_name,
				["fund_name", "financial_year", "month", "quarter"],
				as_dict=True
			)

		# Resolve duplicate_of label
		dup_name  = row.duplicate_of or None
		dup_label = None
		if dup_name:
			dup_fd = frappe.db.get_value(
				"Fund Document", dup_name,
				["fund_name", "financial_year", "month", "quarter"],
				as_dict=True
			)
			if dup_fd:
				dup_label = f"{dup_fd.fund_name} — {dup_fd.financial_year} {dup_fd.month} {dup_fd.quarter}".strip(" —")

		attachments.append({
			"original_filename":  row.original_filename,
			"file_extension":     row.file_extension,
			"file_size_kb":       row.file_size_kb,
			"file":               row.file,
			"unlock_status":      row.unlock_status,
			"unlock_note":        row.unlock_note,
			"fund_document":      fd_name,
			"pdf_thumbnail":      row.pdf_thumbnail or None,
			"duplicate_of":       dup_name,
			"duplicate_of_label": dup_label,
			"fund_document_label": (
				f"{fd_label.fund_name} — {fd_label.financial_year} {fd_label.month} {fd_label.quarter}"
				if fd_label else None
			),
		})

	return {
		"name":            log.name,
		"subject":         log.subject,
		"sender_email":    log.sender_email,
		"sender_name":     log.sender_name,
		"received_at":     str(log.received_at),
		"status":          log.status,
		"email_body":      log.email_body,
		"monitored_email": log.monitored_email,
		"attachments":     attachments,
	}


@frappe.whitelist()
def get_email_log_kpis():
	"""Return KPI counts for the email log dashboard tab."""
	total     = frappe.db.count("Email Log")
	processed = frappe.db.count("Email Log", {"status": "Processed"})
	partial   = frappe.db.count("Email Log", {"status": "Partially Processed"})
	pwd_req   = frappe.db.count("Email Log", {"status": "Password Required"})
	new_count = frappe.db.count("Email Log", {"status": "New"})
	failed    = frappe.db.count("Email Log", {"status": "Failed"})

	settings = frappe.get_single("Email Fetch Settings")

	return {
		"total":               total,
		"processed":           processed,
		"partial":             partial,
		"password_required":   pwd_req,
		"new":                 new_count,
		"failed":              failed,
		"last_fetched_at":     str(settings.last_fetched_at or ""),
		"fetch_status":        settings.fetch_status or "",
		"is_active":           settings.is_active,
	}
