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
	if frappe.db.exists("Workspace", "Cashflow Management"):
		from endowments.endowments.cashflow_utils.setup import merge_cashflow_shortcuts_into_sidebar

		merge_cashflow_shortcuts_into_sidebar("Endowments")

		# "warning"/"bank" aren't real Lucide icon ids (icon-warning and
		# icon-bank don't exist in frappe/public/icons/lucide.svg - only
		# icon-triangle-alert and icon-landmark do), so any site that ran
		# this patch before setup.py's shortcut() calls were corrected
		# would have merged those bad names in and need them repaired here
		# too, not just skipped as "already present".
		frappe.db.sql(
			"""update `tabWorkspace Sidebar Item` set icon='triangle-alert'
			where parent='Endowments' and label='Needs Review' and icon='warning'"""
		)
		frappe.db.sql(
			"""update `tabWorkspace Sidebar Item` set icon='landmark'
			where parent='Endowments' and label='Cashflow Bank' and icon='bank'"""
		)
		frappe.db.sql(
			"""update `tabWorkspace Shortcut` set icon='triangle-alert'
			where parent='Cashflow Management' and label='Needs Review' and icon='warning'"""
		)
		frappe.db.sql(
			"""update `tabWorkspace Shortcut` set icon='landmark'
			where parent='Cashflow Management' and label='Cashflow Bank' and icon='bank'"""
		)
		frappe.db.commit()
