"""
Make the Desktop show one icon: Endowment.

1. Turn on Frappe's Desktop Icon grid. Frappe defaults Desktop Settings >
   Desktop Page to "Apps", and in that mode it imports no app's desktop icons,
   so the site shows only the "Framework" tile. Switching to "Desktop Icons"
   and seeding the grid is what the setting's own on_update does; that enqueues
   the seeding, so it runs inline here instead.
2. Hide every other icon (Framework, Builder, Insights, Cashflow, Investments,
   generated workspace icons, ...). Cashflow, Investments and Documents are
   reached from the Endowment dock. All of them are hidden, not only top-level
   ones: the grid promotes a child icon to the top when its parent is hidden.
   Hidden icons stay in the database and can be shown again from the Desktop's
   edit mode.
3. Drop saved per-user Desktop Layouts. A saved layout decides which icons a
   user sees, so without this, users keep their old arrangement and never see
   the change. They only hold icon order and folders.

Safe to re-run: seeding skips existing icons, and the rest sets fixed values.
"""

import frappe

KEEP = "Endowment"


def execute():
	try:
		from frappe.desk.doctype.desktop_icon.desktop_icon import clear_every_users_desktop_icons
		from frappe.desk.doctype.desktop_settings.desktop_settings import (
			DESKTOP_ICONS,
			get_desktop_page,
			seed_desktop_icons,
		)
	except ImportError:
		# Frappe version without the Desktop Icon grid: nothing to do.
		return

	if not frappe.get_meta("Desktop Settings").has_field("desktop_page"):
		return

	if get_desktop_page() != DESKTOP_ICONS:
		frappe.db.set_single_value("Desktop Settings", "desktop_page", DESKTOP_ICONS)

	# Creates generated icons and imports every app's shipped desktop_icon/ rows.
	seed_desktop_icons()

	# Direct updates, not doc.save(): saving a standard icon in developer mode
	# would rewrite its JSON file in the app.
	frappe.db.set_value("Desktop Icon", {"name": ("!=", KEEP)}, "hidden", 1, update_modified=False)
	if frappe.db.exists("Desktop Icon", KEEP):
		frappe.db.set_value("Desktop Icon", KEEP, "hidden", 0, update_modified=False)

	if frappe.db.table_exists("Desktop Layout"):
		frappe.db.delete("Desktop Layout")

	clear_every_users_desktop_icons()
	frappe.clear_cache()
