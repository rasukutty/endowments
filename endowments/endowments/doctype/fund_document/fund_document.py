import frappe
from frappe.model.document import Document

class FundDocument(Document):
    pass


def has_file_permission(doc, ptype="read", user=None):
    if not user:
        user = frappe.session.user

    # doc is None for create-permission checks — let Frappe decide
    if not doc:
        return None

    # Only apply custom logic for read; fall through for create/write/delete
    if ptype != "read":
        return None

    roles = frappe.get_roles(user)

    if "System Manager" in roles:
        return True

    if not doc.get("is_private"):
        return True

    if "Fund Document" not in roles:
        return None

    # File is attached to a Fund Document via the standard Frappe mechanism
    if doc.get("attached_to_doctype") == "Fund Document":
        return True

    # Match by file_url stored in Fund Document.file field
    file_url = doc.get("file_url") or ""
    if file_url and frappe.db.exists("Fund Document", {"file": file_url}):
        return True

    # Match by original_filename — works on S3 where file_url format differs
    file_name = doc.get("file_name") or ""
    if file_name and frappe.db.exists("Fund Document", {"original_filename": file_name}):
        return True

    return None
