import frappe
from frappe.model.document import Document

class FundDocumentCategory(Document):
    def after_rename(self, old, new, merge=False):
        # The doc is named by category_code, so keep the field in step with the new name
        if not merge:
            frappe.db.set_value("Fund Document Category", new, "category_code", new, update_modified=False)
        flag_documents_with_stale_category(new)
        update_file_counts([new])


def flag_documents_with_stale_category(category):
    """Send Clean documents whose filename still carries an old category code
    (e.g. after FU was merged into PU) to Needs Review, so they get renamed."""
    from endowments.endowments.page.fund_document_upload.fund_document_api import parse_filename

    docs = frappe.get_all("Fund Document",
        filters={"category": category, "parseable": 1},
        fields=["name", "original_filename"])
    stale = [d.name for d in docs
             if (parse_filename(d.original_filename or "").get("category") or "").strip().upper()
                != category.strip().upper()]
    for name in stale:
        frappe.db.set_value("Fund Document", name, "parseable", 0)
    return stale


def update_file_counts(categories=None):
    """Sync file_count with the number of Fund Documents per category.

    Pass a list of category names to update only those; otherwise all are synced.
    Returns True if any count changed.
    """
    filters = {"name": ["in", categories]} if categories else {}
    current = dict(frappe.get_all("Fund Document Category", filters=filters,
                                  fields=["name", "file_count"], as_list=True))
    if not current:
        return False

    actual = dict(frappe.db.sql(
        """SELECT category, COUNT(*) FROM `tabFund Document`
           WHERE category IN %(cats)s GROUP BY category""",
        {"cats": tuple(current)}))

    changed = False
    for name, count in current.items():
        new_count = actual.get(name, 0)
        if (count or 0) != new_count:
            frappe.db.set_value("Fund Document Category", name, "file_count",
                                new_count, update_modified=False)
            changed = True
    return changed


@frappe.whitelist()
def refresh_file_counts():
    return update_file_counts()
