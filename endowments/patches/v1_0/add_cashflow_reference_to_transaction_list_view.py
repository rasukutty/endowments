"""
A "List View Settings" record for Transaction already existed (someone had
customised the list's column picker before), which freezes an explicit
column list and doesn't pick up newly added doctype fields on its own -
confirmed on local dev: cashflow_reference was added to the doctype but
never showed up in the Transaction list until it was added here too. Safe
to re-run: only appends the column if it isn't already present.
"""

import json

import frappe


def execute():
	if not frappe.db.exists("List View Settings", "Transaction"):
		return
	doc = frappe.get_doc("List View Settings", "Transaction")
	fields = json.loads(doc.fields) if isinstance(doc.fields, str) else (doc.fields or [])
	if any(f.get("fieldname") == "cashflow_reference" for f in fields):
		return
	fields.append({"fieldname": "cashflow_reference", "label": "Cashflow Reference"})
	doc.fields = json.dumps(fields)
	doc.save(ignore_permissions=True)
	frappe.db.commit()
