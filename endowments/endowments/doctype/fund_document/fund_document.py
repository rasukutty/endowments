import frappe
from frappe.model.document import Document

class FundDocument(Document):
    pass


def has_file_permission(doc, ptype="read", user=None):
    """
    Control read access to private files linked to Fund Document records.
    System Manager can read all files; Fund Document role users can read
    any file whose URL is stored in a Fund Document record.
    """
    if not user:
        user = frappe.session.user

    # Only restrict read access; let Frappe handle create/write/delete normally
    if ptype != "read":
        return True

    roles = frappe.get_roles(user)

    # System Manager has unrestricted file access
    if "System Manager" in roles:
        return True

    # Public files are accessible to all logged-in users
    if not doc.get("is_private"):
        return True

    if "Fund Document" not in roles:
        return None  # fall through to Frappe's default check

    # File URL is stored in the Fund Document.file field (uploaded via custom page,
    # so attached_to_doctype is not set — match on the file URL directly)
    file_url = doc.get("file_url") or doc.get("file_name")
    if file_url and frappe.db.exists("Fund Document", {"file": file_url}):
        return True

    # Also cover files attached via standard Frappe mechanism
    if doc.get("attached_to_doctype") == "Fund Document":
        return True

    return None  # not a fund document file — fall through to Frappe's default check
