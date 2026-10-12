"""
Fund Document auto-linker.

Parses each email attachment filename using parse_filename(), then resolves
Asset Head and Sub Head exclusively from the Asset Head Sub Head master table
(not from the individual Asset Head / Sub Head tables).
"""

import frappe
from frappe.utils import cint

from endowments.endowments.page.fund_document_upload.fund_document_api import (
    parse_filename,
    _find_mapping_by_tokens,
    _resolve_current_fund_status,
    _get_all_mappings,
)


def _resolve_from_mapping(parsed):
    """
    Resolve asset_head and sub_head text values using Asset Head Sub Head as sole source of truth.

    Returns (asset_head_text, sub_head_text, combination_valid)
      combination_valid = True  → found; texts are the canonical values to store
      combination_valid = False → tokens not found at all
      combination_valid = None  → asset head matched but sub head not mapped to it
    """
    ah = parsed.get('_resolved_asset_head')
    sh = parsed.get('_resolved_sub_head')

    if ah and sh:
        return ah, sh, True   # pre-resolved by parse_filename

    shortcode = parsed.get('asset_head_shortcode', '').strip()
    sub_name  = parsed.get('sub_head_name', '').strip()

    if not shortcode or not sub_name:
        return None, None, False

    return _find_mapping_by_tokens(shortcode, sub_name)


def link_attachments_to_fund_documents(email_log_name):
    """
    Process all attachments on the given Email Log.
    Returns a summary dict.
    """
    # Pre-warm the mapping cache once for all attachments in this email
    _get_all_mappings()

    log = frappe.get_doc("Email Log", email_log_name)

    created = linked = skipped = unlinked = duplicates = 0

    for row in log.attachments:
        # No file means the attachment was not saved (e.g. above the size limit)
        if row.fund_document or row.duplicate_of or not row.file:
            skipped += 1
            continue

        result = _link_single_attachment(row, email_log_name)

        if result == "created":    created   += 1
        elif result == "linked":   linked    += 1
        elif result == "unlinked": unlinked  += 1
        elif result == "duplicate":duplicates+= 1

    # Auto-scan: detect cross-source duplicates ONLY when the linked Fund Document
    # has the EXACT same original_filename as the attachment.
    # If the filenames differ, the link came from a broad file_reference match
    # (e.g. two different funds both using "PRN" as their file_reference) —
    # that is a wrong link, not a duplicate. Unlink it and let it be re-created.
    for row in log.attachments:
        if not row.fund_document or row.duplicate_of:
            continue
        fname = row.original_filename or ""
        if not fname:
            continue

        fd_info = frappe.db.get_value(
            "Fund Document", row.fund_document,
            ["source", "email_log", "parseable", "original_filename"], as_dict=True
        )
        if not fd_info:
            continue

        fd_filename = (fd_info.get("original_filename") or "").strip()
        same_file   = fd_filename == fname.strip()

        is_external = (
            fd_info.get("source") == "Manual Upload"
            or (fd_info.get("email_log") and fd_info.get("email_log") != email_log_name)
        )

        if is_external and fd_info.get("parseable") and same_file:
            # Genuine duplicate: same filename, different source → ask user
            row.duplicate_of  = row.fund_document
            row.fund_document = None
            row.unlock_note   = (row.unlock_note or "") + \
                f" | Duplicate: filename already exists in Clean Documents ({row.duplicate_of})."
            duplicates += 1
        elif not same_file and is_external:
            # Wrong file_reference match: different filenames linked together → unlink
            # and let _link_single_attachment create the correct Fund Document
            row.fund_document = None
            result = _link_single_attachment(row, email_log_name)
            if result == "created":   created    += 1
            elif result == "duplicate": duplicates += 1

    log.save(ignore_permissions=True)
    frappe.db.commit()
    _update_email_log_status(log)

    return {"created": created, "linked": linked,
            "skipped": skipped, "unlinked": unlinked, "duplicates": duplicates}


def _link_single_attachment(row, email_log_name):
    filename = row.original_filename or ""
    parsed   = parse_filename(filename)

    # ── Resolve Asset Head + Sub Head from Asset Head Sub Head mapping table ──
    ah_id, sh_id, combo_valid = _resolve_from_mapping(parsed)

    file_ref      = parsed.get("file_reference", "").strip()
    category_code = parsed.get("category", "").strip() or None
    status_id     = _resolve_current_fund_status(parsed.get("current_fund_status", "")) or None

    # Auto-create missing category
    if category_code and not frappe.db.exists("Fund Document Category", category_code):
        cat = frappe.new_doc("Fund Document Category")
        cat.category_code = category_code
        cat.category_name = ""
        cat.insert(ignore_permissions=True)

    # ── Duplicate check ───────────────────────────────────────────────────────
    if filename:
        existing_clean = frappe.db.get_value(
            "Fund Document",
            {"original_filename": filename, "parseable": 1},
            "name"
        )
        if existing_clean:
            row.duplicate_of = existing_clean
            row.unlock_note  = (row.unlock_note or "") + \
                f" | Duplicate: same filename exists in Clean Documents ({existing_clean})."
            return "duplicate"

    # NOTE: file_reference matching intentionally removed for email attachments.
    # file_reference codes (SOA, NL, PRN etc.) are shared across multiple periods
    # of the same fund, causing false links. original_filename is the correct
    # unique identifier — if it didn't match above, create a new Fund Document.

    # Determine if all required fields are present and combination is valid
    would_be_clean = bool(
        combo_valid is True
        and parsed.get("parseable")
        and parsed.get("fund_name") and parsed.get("financial_year") and parsed.get("month")
        and category_code and status_id and ah_id and sh_id   # noqa: ah_id/sh_id = text values here
        and file_ref
    )

    # Use pre-generated merged PDF if available; otherwise generate it now
    merged_file_url = row.file or ""
    ext = parsed.get("file_extension", "").lower()
    if ext == "pdf" and row.file:
        if row.get("merged_pdf"):
            merged_file_url = row.merged_pdf
        else:
            merged_file_url = _prepend_email_cover(email_log_name, row.file, filename)

    doc = frappe.new_doc("Fund Document")
    doc.current_fund_status = status_id
    doc.asset_head          = ah_id
    doc.sub_head            = sh_id
    doc.file_reference      = file_ref or None
    doc.fund_name           = parsed.get("fund_name", "")
    doc.financial_year      = parsed.get("financial_year", "")
    doc.month               = parsed.get("month", "")
    doc.calendar_year       = cint(parsed.get("calendar_year", 0))
    doc.quarter             = parsed.get("quarter", "")
    doc.category            = category_code
    doc.file                = merged_file_url
    doc.original_filename   = filename
    doc.file_extension      = ext or parsed.get("file_extension", "")
    doc.source              = "Email"
    doc.email_log           = email_log_name
    doc.parseable           = 1 if would_be_clean else 0
    doc.insert(ignore_permissions=True)

    # Re-attach merged file to the new Fund Document record
    if merged_file_url and merged_file_url != (row.file or ""):
        frappe.db.set_value("File", {"file_url": merged_file_url}, {
            "attached_to_doctype": "Fund Document",
            "attached_to_name":    doc.name,
        })

    row.fund_document = doc.name
    return "created"


def _prepend_email_cover(email_log_name, file_url, original_filename):
    """
    Prepend the email cover page to the PDF at file_url.
    Returns the new merged file_url, or the original if merging fails.
    """
    try:
        from endowments.utils.email_fetcher import _create_cover_page_pdf, _merge_pdfs
        from frappe.utils.file_manager import save_file

        log = frappe.get_doc("Email Log", email_log_name)

        # Read original PDF
        file_docs = frappe.get_all("File", filters={"file_url": file_url}, fields=["name"], limit=1)
        if not file_docs:
            return file_url

        f_doc        = frappe.get_doc("File", file_docs[0]["name"])
        orig_bytes   = f_doc.get_content()
        cover_bytes  = _create_cover_page_pdf(log, original_filename)

        if not cover_bytes:
            return file_url

        merged_bytes = _merge_pdfs(cover_bytes, orig_bytes)

        # Save merged file attached to Email Log (will be re-attached to Fund Doc after insert)
        saved = save_file(
            fname=original_filename,
            content=merged_bytes,
            dt="Email Log",
            dn=email_log_name,
            is_private=1,
        )
        return saved.file_url
    except Exception:
        frappe.log_error(frappe.get_traceback(), "_prepend_email_cover failed")
        return file_url


def _attach_file_to_fund_doc(fund_doc_name, file_url, filename):
    if not file_url:
        return
    current_file = frappe.db.get_value("Fund Document", fund_doc_name, "file")
    if not current_file:
        frappe.db.set_value("Fund Document", fund_doc_name, {
            "file": file_url,
            "original_filename": filename,
        })


def _update_email_log_status(log):
    total = len(log.attachments)
    if total == 0:
        log.status = "Processed"
        log.save(ignore_permissions=True)
        return

    unlinked_count  = sum(1 for r in log.attachments if not r.fund_document and not r.duplicate_of and r.unlock_status != "Password Required")
    password_count  = sum(1 for r in log.attachments if r.unlock_status == "Password Required")
    duplicate_count = sum(1 for r in log.attachments if r.duplicate_of)

    # Password-protected files are still saved and attached; they don't count as failures.
    # The attachment-level unlock_status already surfaces the "Password Required" detail.
    if unlinked_count > 0 or duplicate_count > 0 or password_count > 0:
        log.status = "Partially Processed"
    else:
        log.status = "Processed"

    log.save(ignore_permissions=True)


@frappe.whitelist()
def resolve_duplicate(email_log_name, original_filename, action):
    from frappe.utils import now_datetime
    import os

    log = frappe.get_doc("Email Log", email_log_name)
    row = next((r for r in log.attachments if r.original_filename == original_filename), None)
    if not row:
        frappe.throw(f"Attachment '{original_filename}' not found")

    existing_fd_name = row.duplicate_of
    if not existing_fd_name:
        frappe.throw("No duplicate flagged on this attachment")

    if action == "cancel":
        row.duplicate_of = None
        log.save(ignore_permissions=True)
        _update_email_log_status(log)
        frappe.db.commit()
        return {"action": "cancelled"}

    if action == "replace":
        from endowments.utils.email_fetcher import _create_cover_page_pdf, _merge_pdfs
        from frappe.utils.file_manager import save_file

        existing_fd   = frappe.get_doc("Fund Document", existing_fd_name)
        _, ext        = os.path.splitext(original_filename)
        replace_file_url = row.file

        if ext.lower() == ".pdf" and row.file:
            try:
                file_docs = frappe.get_all("File", filters={"file_url": row.file}, fields=["name"], limit=1)
                if file_docs:
                    f_doc          = frappe.get_doc("File", file_docs[0]["name"])
                    original_bytes = f_doc.get_content()
                    cover_bytes    = _create_cover_page_pdf(log, original_filename)
                    if cover_bytes:
                        merged_bytes = _merge_pdfs(cover_bytes, original_bytes)
                        saved = save_file(fname=original_filename, content=merged_bytes,
                                          dt="Email Log", dn=email_log_name, is_private=1)
                        replace_file_url = saved.file_url
            except Exception:
                frappe.log_error(frappe.get_traceback(), "resolve_duplicate replace: merge failed")

        existing_fd.file              = replace_file_url
        existing_fd.original_filename = original_filename
        existing_fd.source            = "Email"
        existing_fd.email_log         = email_log_name
        existing_fd.save(ignore_permissions=True)

        row.fund_document = existing_fd_name
        row.duplicate_of  = None
        log.save(ignore_permissions=True)
        _update_email_log_status(log)
        frappe.db.commit()
        return {"action": "replaced", "fund_document": existing_fd_name}

    if action == "add_new":
        from endowments.utils.email_fetcher import _create_cover_page_pdf, _merge_pdfs
        from frappe.utils.file_manager import save_file

        existing_fd  = frappe.get_doc("Fund Document", existing_fd_name)
        dt           = now_datetime()
        date_suffix  = dt.strftime("%Y%m%d")
        base, ext    = os.path.splitext(original_filename)
        new_filename = f"{base}_WithEmail_{date_suffix}{ext}"
        merged_file_url = row.file

        if ext.lower() == ".pdf" and row.file:
            try:
                file_docs = frappe.get_all("File", filters={"file_url": row.file}, fields=["name"], limit=1)
                if file_docs:
                    f_doc          = frappe.get_doc("File", file_docs[0]["name"])
                    original_bytes = f_doc.get_content()
                    cover_bytes    = _create_cover_page_pdf(log, original_filename)
                    if cover_bytes:
                        merged_bytes = _merge_pdfs(cover_bytes, original_bytes)
                        saved = save_file(fname=new_filename, content=merged_bytes,
                                          dt="Email Log", dn=email_log_name, is_private=1)
                        merged_file_url = saved.file_url
            except Exception:
                frappe.log_error(frappe.get_traceback(), "resolve_duplicate add_new: merge failed")

        new_fd = frappe.new_doc("Fund Document")
        new_fd.current_fund_status = existing_fd.current_fund_status
        new_fd.asset_head          = existing_fd.asset_head
        new_fd.sub_head            = existing_fd.sub_head
        new_fd.file_reference      = (existing_fd.file_reference or "") + f"_E{date_suffix}" or None
        new_fd.fund_name           = existing_fd.fund_name
        new_fd.financial_year      = existing_fd.financial_year
        new_fd.month               = existing_fd.month
        new_fd.calendar_year       = existing_fd.calendar_year
        new_fd.quarter             = existing_fd.quarter
        new_fd.category            = existing_fd.category
        new_fd.file                = merged_file_url
        new_fd.original_filename   = new_filename
        new_fd.file_extension      = existing_fd.file_extension
        new_fd.parseable           = 1
        new_fd.source              = "Email"
        new_fd.email_log           = email_log_name
        new_fd.insert(ignore_permissions=True)

        if merged_file_url and merged_file_url != row.file:
            frappe.db.set_value("File", {"file_url": merged_file_url},
                                {"attached_to_doctype": "Fund Document", "attached_to_name": new_fd.name})
            frappe.db.commit()

        row.fund_document = new_fd.name
        row.duplicate_of  = None
        log.save(ignore_permissions=True)
        _update_email_log_status(log)
        frappe.db.commit()
        return {"action": "added_new", "fund_document": new_fd.name, "filename": new_filename}

    frappe.throw(f"Unknown action: {action}")


@frappe.whitelist()
def rescan_duplicates_for_email(email_log_name):
    log = frappe.get_doc("Email Log", email_log_name)
    flagged = 0

    for row in log.attachments:
        fname = row.original_filename or ""
        if not fname:
            continue
        clean_docs = frappe.get_all("Fund Document",
            filters={"original_filename": fname, "parseable": 1}, fields=["name"])
        if not clean_docs:
            continue
        clean_names = [d["name"] for d in clean_docs]
        if row.fund_document:
            fd_info = frappe.db.get_value("Fund Document", row.fund_document,
                                          ["source", "email_log"], as_dict=True)
            is_from_another_source = fd_info and (
                fd_info.get("source") == "Manual Upload"
                or (fd_info.get("email_log") and fd_info.get("email_log") != email_log_name)
            )
            if is_from_another_source:
                dup_target        = row.fund_document
                row.fund_document = None
                row.duplicate_of  = dup_target
                row.unlock_note   = (row.unlock_note or "") + \
                    f" | Duplicate: filename already exists in Clean Documents ({dup_target})."
                flagged += 1
        else:
            if clean_names:
                row.duplicate_of = clean_names[0]
                row.unlock_note  = (row.unlock_note or "") + \
                    f" | Duplicate of existing Clean Document {clean_names[0]}."
                flagged += 1

    if flagged:
        log.save(ignore_permissions=True)
        _update_email_log_status(log)
        frappe.db.commit()

    return {"flagged": flagged, "total": len(log.attachments)}


@frappe.whitelist()
def relink_email_log(email_log_name):
    result = link_attachments_to_fund_documents(email_log_name)
    return result


@frappe.whitelist()
def reprocess_all_emails():
    """Re-parse all email-sourced Fund Documents and re-link unlinked attachments."""
    frappe.only_for("System Manager")
    _get_all_mappings()   # pre-warm mapping cache

    bad_docs = frappe.get_all("Fund Document",
        filters={"source": "Email", "parseable": 0},
        fields=["name", "fund_name", "original_filename", "email_log"])

    fixed = 0
    for d in bad_docs:
        if not d.get("original_filename"):
            continue
        parsed = parse_filename(d["original_filename"])
        if not parsed.get("parseable"):
            continue

        # Use mapping table as sole source for asset/sub resolution
        ah_id, sh_id, combo_valid = _resolve_from_mapping(parsed)
        status_id     = _resolve_current_fund_status(parsed.get("current_fund_status", "")) or None
        category_code = parsed.get("category", "").strip() or None
        file_ref      = parsed.get("file_reference", "").strip() or None

        if category_code and not frappe.db.exists("Fund Document Category", category_code):
            cat = frappe.new_doc("Fund Document Category")
            cat.category_code = category_code
            cat.category_name = ""
            cat.insert(ignore_permissions=True)

        update = {
            "current_fund_status": status_id,
            "asset_head":          ah_id,
            "sub_head":            sh_id,
            "file_reference":      file_ref,
            "fund_name":           parsed.get("fund_name", "") or d["fund_name"],
            "financial_year":      parsed.get("financial_year", ""),
            "month":               parsed.get("month", ""),
            "calendar_year":       cint(parsed.get("calendar_year", 0)),
            "quarter":             parsed.get("quarter", ""),
            "category":            category_code,
        }
        is_clean = (
            combo_valid is True
            and all([update["fund_name"], update["financial_year"], update["month"],
                     update["category"], update["current_fund_status"],
                     update["asset_head"], update["sub_head"], update["file_reference"]])
        )
        update["parseable"] = 1 if is_clean else 0
        frappe.db.set_value("Fund Document", d["name"], update)
        fixed += 1

    frappe.db.commit()

    logs_with_unlinked = frappe.db.sql(
        """SELECT DISTINCT parent FROM `tabEmail Log Attachment`
           WHERE fund_document IS NULL OR fund_document = ''""", as_dict=True)
    relinked = 0
    for row in logs_with_unlinked:
        try:
            link_attachments_to_fund_documents(row["parent"])
            relinked += 1
        except Exception:
            frappe.log_error(frappe.get_traceback(), f"Reprocess email {row['parent']}")

    return {"fixed_fund_docs": fixed, "relinked_emails": relinked}


@frappe.whitelist()
def create_and_link_attachment(email_log_name, original_filename):
    """Create a new Fund Document (Needs Review) from an unlinked attachment."""
    log = frappe.get_doc("Email Log", email_log_name)
    matched_row = next((r for r in log.attachments if r.original_filename == original_filename), None)
    if not matched_row:
        frappe.throw(f"Attachment '{original_filename}' not found on Email Log {email_log_name}")

    _get_all_mappings()
    parsed = parse_filename(original_filename)
    ah_id, sh_id, _ = _resolve_from_mapping(parsed)

    category_code = parsed.get("category", "").strip() or None
    if category_code and not frappe.db.exists("Fund Document Category", category_code):
        cat = frappe.new_doc("Fund Document Category")
        cat.category_code = category_code
        cat.category_name = ""
        cat.insert(ignore_permissions=True)

    doc = frappe.new_doc("Fund Document")
    doc.current_fund_status = _resolve_current_fund_status(parsed.get("current_fund_status", "")) or None
    doc.asset_head          = ah_id
    doc.sub_head            = sh_id
    doc.file_reference      = parsed.get("file_reference", "").strip() or None
    doc.fund_name           = parsed.get("fund_name", "")
    doc.financial_year      = parsed.get("financial_year", "")
    doc.month               = parsed.get("month", "")
    doc.calendar_year       = cint(parsed.get("calendar_year", 0))
    doc.quarter             = parsed.get("quarter", "")
    doc.category            = category_code
    doc.file                = matched_row.file or ""
    doc.original_filename   = original_filename
    doc.file_extension      = parsed.get("file_extension", "")
    doc.parseable           = 0   # always Needs Review when created manually
    doc.source              = "Email"
    doc.email_log           = email_log_name
    doc.insert(ignore_permissions=True)

    matched_row.fund_document = doc.name
    log.save(ignore_permissions=True)
    _update_email_log_status(log)
    frappe.db.commit()

    return {"fund_document": doc.name, "fund_name": doc.fund_name or original_filename}


@frappe.whitelist()
def manual_link_attachment(email_log_name, original_filename, fund_doc_name):
    log = frappe.get_doc("Email Log", email_log_name)
    matched_row = next((r for r in log.attachments if r.original_filename == original_filename), None)
    if not matched_row:
        frappe.throw(f"Attachment '{original_filename}' not found on Email Log {email_log_name}")
    if not frappe.db.exists("Fund Document", fund_doc_name):
        frappe.throw(f"Fund Document '{fund_doc_name}' not found")

    matched_row.fund_document = fund_doc_name
    log.save(ignore_permissions=True)

    if matched_row.file:
        _attach_file_to_fund_doc(fund_doc_name, matched_row.file, original_filename)

    frappe.db.set_value("Fund Document", fund_doc_name, {
        "source": "Email", "email_log": email_log_name})

    _update_email_log_status(log)
    frappe.db.commit()

    fd = frappe.db.get_value("Fund Document", fund_doc_name,
                              ["fund_name", "financial_year", "month", "quarter"], as_dict=True)
    label = f"{fd.fund_name} — {fd.financial_year} {fd.month} {fd.quarter}" if fd else fund_doc_name
    return {"fund_document": fund_doc_name, "fund_document_label": label}


@frappe.whitelist()
def unlink_attachment(email_log_name, original_filename):
    log = frappe.get_doc("Email Log", email_log_name)
    for row in log.attachments:
        if row.original_filename == original_filename:
            old_fd        = row.fund_document
            row.fund_document = None
            log.save(ignore_permissions=True)
            if old_fd:
                frappe.db.set_value("Fund Document", old_fd,
                                    {"source": "Manual Upload", "email_log": None})
            break
    _update_email_log_status(log)
    frappe.db.commit()
    return {"unlinked": True}


@frappe.whitelist()
def search_fund_documents(query, limit=20):
    if not query:
        docs = frappe.get_all("Fund Document",
            fields=["name", "fund_name", "financial_year", "month", "quarter", "asset_head", "sub_head"],
            order_by="financial_year desc, fund_name asc", limit_page_length=int(limit))
    else:
        q = f"%{query}%"
        docs = frappe.get_all("Fund Document",
            filters=[["fund_name", "like", q]],
            fields=["name", "fund_name", "financial_year", "month", "quarter", "asset_head", "sub_head"],
            order_by="financial_year desc, fund_name asc", limit_page_length=int(limit))
        by_ref = frappe.get_all("Fund Document",
            filters=[["file_reference", "like", q]],
            fields=["name", "fund_name", "financial_year", "month", "quarter", "asset_head", "sub_head"],
            limit_page_length=5)
        seen = {d["name"] for d in docs}
        docs += [d for d in by_ref if d["name"] not in seen]

    # Resolve display names from the Asset Head Sub Head mapping cache
    mappings = _get_all_mappings()
    ah_name_by_id = {m['asset_head']: m['asset_name'] for m in mappings}
    sh_name_by_id = {m['sub_head']:   m['sub_name1'] for m in mappings}

    results = []
    for d in docs:
        ah = ah_name_by_id.get(d.get("asset_head") or "", "")
        sh = sh_name_by_id.get(d.get("sub_head")   or "", "")
        label_parts = [p for p in [d.get("fund_name"), d.get("financial_year"),
                                    d.get("month"), d.get("quarter")] if p]
        results.append({
            "name":      d["name"],
            "fund_name": d.get("fund_name") or "",
            "label":     " · ".join(label_parts),
            "sub_label": f"{ah} / {sh}" if ah and sh else ah or sh,
        })
    return results
