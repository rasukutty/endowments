import frappe
from frappe.model.document import Document

class FundDocument(Document):
    def validate(self):
        self._unlock_file_if_protected()

    def _unlock_file_if_protected(self):
        """Remove the PDF/Excel password using the category-wise passwords in
        Email Fetch Settings when a file is attached from the form.
        Email-sourced files are already unlocked during fetch."""
        if not self.file or self.source == "Email":
            return
        if not self.is_new() and not self.has_value_changed("file"):
            return
        from endowments.utils.email_fetcher import unlock_uploaded_file
        filename = self.original_filename or self.file.rsplit("/", 1)[-1]
        new_url = unlock_uploaded_file(
            self.file, filename, category=self.category, keep_if_used_by=self.name,
        )
        if new_url != self.file:
            self.file = new_url

    def after_insert(self):
        self._update_category_counts()

    def on_update(self):
        before = self.get_doc_before_save()
        self._update_category_counts(before.category if before else None)

    def after_delete(self):
        self._update_category_counts()

    def _update_category_counts(self, *extra):
        from endowments.endowments.doctype.fund_document_category.fund_document_category import (
            update_file_counts,
        )
        categories = {c for c in (self.category, *extra) if c}
        if categories:
            update_file_counts(list(categories))


def has_file_permission(doc, ptype="read", user=None):
    if not user:
        user = frappe.session.user

    roles = frappe.get_roles(user)

    # System Manager has full access to all file operations — check first,
    # before any ptype or doc guards, so Data Import and other admin tasks work.
    if "System Manager" in roles:
        return True

    # doc is None during create-permission preflight — fall through for all roles
    if not doc:
        return None

    # For non-read operations by Fund Document role, allow (needed for Data Import)
    if ptype != "read":
        if "Fund Document" in roles:
            return True
        return None

    # --- read-only checks ---
    if not doc.get("is_private"):
        return True

    if "Fund Document" not in roles:
        return None

    # File is attached to a Fund Document via standard Frappe mechanism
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
