"""
The "Endowments" Workspace Sidebar (module-level, auto-generated) has no
Cashflow items of its own - and Frappe's sidebar resolver matches a module
to a sidebar by exact NAME first (see sidebar.js's show_sidebar_for_module),
so for any doctype whose module is "endowments" it's this sidebar that
actually renders, not the separate "Cashflow Management" one, no matter how
complete that one is. Rather than deleting "Endowments" (kept exactly as
it is), this merges the Cashflow Management shortcuts directly into it as
additional items, so both sets of links show up together. Safe to re-run:
only adds items whose label isn't already present.
"""

import frappe


def execute():
	if not frappe.db.exists("Workspace", "Cashflow Management"):
		return

	# merge_cashflow_shortcuts_into_sidebar() already no-ops safely on a
	# site where "Workspace Sidebar" can't actually be used (confirmed on
	# production: a stale DocType.module pointer - "Core" there, "Desk" in
	# every Frappe source this app has shipped against - makes
	# frappe.get_doc() throw ModuleNotFoundError; a plain
	# frappe.db.exists("DocType", ...) check doesn't catch that, since the
	# stale row itself still exists).
	from endowments.endowments.cashflow_utils.setup import merge_cashflow_shortcuts_into_sidebar

	merge_cashflow_shortcuts_into_sidebar("Endowments")

	# "warning"/"bank" aren't real Lucide icon ids (icon-warning and
	# icon-bank don't exist in frappe/public/icons/lucide.svg - only
	# icon-triangle-alert and icon-landmark do), so any site that ran this
	# patch before setup.py's shortcut() calls were corrected would have
	# merged those bad names in and need them repaired here too, not just
	# skipped as "already present". Raw SQL, not the ORM, so this only
	# needs the table to exist, not the controller to import - still
	# guarded since the table itself may not exist on a site where
	# "Workspace Sidebar" was never actually usable.
	if frappe.db.table_exists("Workspace Sidebar Item"):
		frappe.db.sql(
			"""update `tabWorkspace Sidebar Item` set icon='triangle-alert'
			where parent='Endowments' and label='Needs Review' and icon='warning'"""
		)
		frappe.db.sql(
			"""update `tabWorkspace Sidebar Item` set icon='landmark'
			where parent='Endowments' and label='Cashflow Bank' and icon='bank'"""
		)

	# These two are against "Workspace Shortcut", a plain child doctype of
	# "Workspace" present on every Frappe version - safe to run regardless
	# of whether "Workspace Sidebar" itself exists on this site.
	frappe.db.sql(
		"""update `tabWorkspace Shortcut` set icon='triangle-alert'
		where parent='Cashflow Management' and label='Needs Review' and icon='warning'"""
	)
	frappe.db.sql(
		"""update `tabWorkspace Shortcut` set icon='landmark'
		where parent='Cashflow Management' and label='Cashflow Bank' and icon='bank'"""
	)
	frappe.db.commit()
