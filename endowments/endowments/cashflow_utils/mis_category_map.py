"""Backend for the "New MIS Map" page - the taxonomy's only management
surface now (the New MIS / Sub Category doctypes' own list views were
dropped from the sidebar once this page could add records directly):
a badge-based view of every New MIS and its Sub Categories, with "+" actions
to add either right from here.
"""
import frappe
from frappe import _


@frappe.whitelist()
def get_mis_category_map():
	new_mis_list = frappe.get_all("new mis", pluck="name", order_by="name asc")
	sub_cats = frappe.get_all("sub category", fields=["label", "new_mis"], order_by="label asc")

	by_mis = {}
	for sc in sub_cats:
		by_mis.setdefault(sc.new_mis, []).append(sc.label)

	return [
		{"new_mis": m, "sub_categories": by_mis.get(m, [])}
		for m in new_mis_list
	]


@frappe.whitelist()
def add_new_mis(name):
	if not frappe.has_permission("new mis", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	name = (name or "").strip()
	if not name:
		frappe.throw(_("New MIS name is required"))
	if frappe.db.exists("new mis", name):
		frappe.throw(_("New MIS \"{0}\" already exists").format(name))
	frappe.get_doc({"doctype": "new mis", "name": name}).insert(ignore_permissions=True)
	return {"name": name}


@frappe.whitelist()
def add_sub_category(new_mis, label):
	if not frappe.has_permission("sub category", "create"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	label = (label or "").strip()
	if not new_mis or not label:
		frappe.throw(_("New MIS and Label are required"))
	if frappe.db.exists("sub category", {"new_mis": new_mis, "label": label}):
		frappe.throw(_("Sub Category \"{0}\" already exists under {1}").format(label, new_mis))
	doc = frappe.get_doc({"doctype": "sub category", "new_mis": new_mis, "label": label}).insert(ignore_permissions=True)
	return {"name": doc.name, "label": doc.label}
