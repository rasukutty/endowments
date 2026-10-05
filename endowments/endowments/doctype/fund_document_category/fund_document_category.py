import frappe
from frappe.model.document import Document

class FundDocumentCategory(Document):
    pass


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
