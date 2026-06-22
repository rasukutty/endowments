import frappe
from frappe.model.document import Document

class FundDocument(Document):
    pass


def has_file_permission(doc, ptype="read", user=None):
    """
    Allow users with the 'Fund Document' role to download any private file
    that is referenced by a Fund Document record.
    """
    if not user:
        user = frappe.session.user

    if "Fund Document" not in frappe.get_roles(user):
        return None  # not our role — fall through to Frappe's default check

    # File is directly attached to a Fund Document
    if doc.get("attached_to_doctype") == "Fund Document":
        return True

    # File URL is stored in the Fund Document.file field
    if doc.get("file_url") and frappe.db.exists("Fund Document", {"file": doc.file_url}):
        return True

    return None  # not a fund document file — fall through to Frappe's default check
