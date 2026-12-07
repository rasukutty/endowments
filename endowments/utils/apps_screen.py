import frappe

LANDING_PAGE = "endowment-home"


def has_app_permission() -> bool:
	"""Show the Endowment tile on the Desk apps screen only to users who can open its landing page.

	Follows the page's own roles (Page > Roles and Role Permissions for Page), so access is
	managed in the permission system, not here.
	"""
	if frappe.session.user == "Guest":
		return False
	if not frappe.db.exists("Page", LANDING_PAGE):
		return False
	return bool(frappe.get_cached_doc("Page", LANDING_PAGE).is_permitted())
