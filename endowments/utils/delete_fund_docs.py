"""Delete all Fund Document records and their attached files."""
import frappe


def run():
    # Delete attached files
    file_names = frappe.get_all(
        "File",
        filters={"attached_to_doctype": "Fund Document"},
        pluck="name",
        limit_page_length=0,
    )
    for name in file_names:
        try:
            frappe.delete_doc("File", name, ignore_permissions=True, force=True)
        except Exception:
            pass
    frappe.db.commit()

    # Delete Fund Documents in batches
    total = 0
    while True:
        names = frappe.get_all("Fund Document", pluck="name", limit_page_length=200)
        if not names:
            break
        for name in names:
            try:
                frappe.delete_doc("Fund Document", name, ignore_permissions=True, force=True)
                total += 1
            except Exception:
                pass
        frappe.db.commit()

    remaining = frappe.db.count("Fund Document")
    return {"deleted": total, "files_deleted": len(file_names), "remaining": remaining}
