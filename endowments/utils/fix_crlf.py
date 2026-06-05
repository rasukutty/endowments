"""Fix \r\n in Fund Document filenames and rebuild their fund_name from filename."""
import frappe
import re


def run():
    bad = frappe.get_all(
        "Fund Document",
        filters=[["original_filename", "like", "%\r%"]],
        fields=["name", "original_filename", "financial_year"],
        limit_page_length=0,
    )

    from endowments.endowments.page.fund_document_upload.fund_document_api import (
        parse_filename, _resolve_asset_head, _resolve_sub_head, _resolve_current_fund_status
    )

    fixed = 0
    for doc in bad:
        old_fname = doc["original_filename"]
        new_fname = re.sub(r'[\r\n]+\s*', ' ', old_fname).strip()
        new_fname = re.sub(r'  +', ' ', new_fname)

        parsed = parse_filename(new_fname)

        update = {"original_filename": new_fname}
        if parsed.get("parseable"):
            update["fund_name"]       = parsed.get("fund_name", "")
            update["financial_year"]  = parsed.get("financial_year", "")
            update["month"]           = parsed.get("month", "")
            update["quarter"]         = parsed.get("quarter", "")
            update["calendar_year"]   = parsed.get("calendar_year", 0)
            update["category"]        = parsed.get("category", "") or None

            ah = _resolve_asset_head(parsed.get("asset_head_shortcode", ""))
            sh = _resolve_sub_head(parsed.get("sub_head_name", ""))
            st = _resolve_current_fund_status(parsed.get("current_fund_status", ""))
            if ah: update["asset_head"] = ah
            if sh: update["sub_head"]   = sh
            if st: update["current_fund_status"] = st
            if parsed.get("file_reference"): update["file_reference"] = parsed["file_reference"]

            # Re-evaluate parseable
            is_clean = (
                update.get("fund_name") and update.get("financial_year")
                and update.get("month") and update.get("category")
                and update.get("current_fund_status") and update.get("asset_head")
                and update.get("sub_head") and update.get("file_reference")
            )
            update["parseable"] = 1 if is_clean else 0

        frappe.db.set_value("Fund Document", doc["name"], update)
        fixed += 1

    frappe.db.commit()
    return {"fixed": fixed}
