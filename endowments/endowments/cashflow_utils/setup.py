"""One-time, idempotent setup for the Cashflow module: roles, number cards,
and the Cashflow workspace. Run once after migrate:

    bench --site <site> execute endowments.endowments.cashflow_utils.setup.setup_cashflow_module
"""
import json

import frappe

ROLES = ["Cashflow Manager", "Cashflow Reviewer", "Cashflow Viewer"]

# "label" is also the Number Card's name (autoname is field:label) - keep it
# unique across the whole site, not just within this module.
NUMBER_CARDS = [
	{"label": "Cashflow Total Debit", "function": "Sum",
	 "aggregate_function_based_on": "debit_amt", "color": "#ff4d4f"},
	{"label": "Cashflow Total Credit", "function": "Sum",
	 "aggregate_function_based_on": "credit_amt", "color": "#52c41a"},
	{"label": "Cashflow Transactions", "function": "Count",
	 "aggregate_function_based_on": None, "color": "#1890ff"},
	{"label": "Cashflow Needs Review", "function": "Count",
	 "aggregate_function_based_on": None, "color": "#faad14",
	 "filters_json": json.dumps([["Cashflow", "review_status", "=", "Pending"]])},
	{"label": "Cashflow Duplicates", "function": "Count",
	 "aggregate_function_based_on": None, "color": "#f5222d",
	 "filters_json": json.dumps([["Cashflow", "duplicate_status", "=", "Confirmed Duplicate"]])},
]


def setup_cashflow_module():
	create_roles()
	frappe.db.commit()
	create_number_cards()
	frappe.db.commit()
	create_workspace()
	frappe.db.commit()
	print("Cashflow module setup complete: roles, number cards and workspace created.")


def create_roles():
	for role in ROLES:
		if not frappe.db.exists("Role", role):
			frappe.get_doc({"doctype": "Role", "role_name": role, "desk_access": 1}).insert(
				ignore_permissions=True)


def create_number_cards():
	for card in NUMBER_CARDS:
		if frappe.db.exists("Number Card", card["label"]):
			continue
		frappe.get_doc({
			"doctype": "Number Card",
			"label": card["label"],
			"document_type": "Cashflow",
			"function": card["function"],
			"aggregate_function_based_on": card.get("aggregate_function_based_on"),
			"filters_json": card.get("filters_json", "[]"),
			"is_public": 1,
			"color": card["color"],
			"module": "endowments",
		}).insert(ignore_permissions=True, ignore_mandatory=True)


def create_workspace():
	blocks = [
		{"id": "cf-header", "type": "header",
		 "data": {"text": "<span class=\"h4\">💰 Cashflow Management</span>", "col": 12}},
		{"id": "cf-header-sub", "type": "paragraph",
		 "data": {"text": "Upload, validate, review and report on cashflow transactions - Cashflow is the single source of truth for every summary below.", "col": 12}},
		{"id": "cf-cards", "type": "number_card", "data": {"number_card_name": "Cashflow Total Debit", "col": 3}},
		{"id": "cf-cards2", "type": "number_card", "data": {"number_card_name": "Cashflow Total Credit", "col": 3}},
		{"id": "cf-cards3", "type": "number_card", "data": {"number_card_name": "Cashflow Transactions", "col": 3}},
		{"id": "cf-cards4", "type": "number_card", "data": {"number_card_name": "Cashflow Needs Review", "col": 3}},
		{"id": "cf-cards5", "type": "number_card", "data": {"number_card_name": "Cashflow Duplicates", "col": 3}},
		{"id": "cf-spacer", "type": "spacer", "data": {"col": 12}},
		{"id": "cf-quick", "type": "header",
		 "data": {"text": "<span class=\"h4\">Import</span>", "col": 12}},
		{"id": "cf-sc1", "type": "shortcut", "data": {"shortcut_name": "Cashflow Upload", "col": 4}},
		{"id": "cf-sc6", "type": "shortcut", "data": {"shortcut_name": "Cashflow Bank", "col": 4}},
		{"id": "cf-sc7", "type": "shortcut", "data": {"shortcut_name": "Classification Rules", "col": 4}},
		{"id": "cf-spacer2", "type": "spacer", "data": {"col": 12}},
		{"id": "cf-review-header", "type": "header",
		 "data": {"text": "<span class=\"h4\">Review</span>", "col": 12}},
		{"id": "cf-sc2", "type": "shortcut", "data": {"shortcut_name": "Cashflow", "col": 4}},
		{"id": "cf-sc3", "type": "shortcut", "data": {"shortcut_name": "Needs Review", "col": 4}},
		{"id": "cf-sc4", "type": "shortcut", "data": {"shortcut_name": "Duplicate Review", "col": 4}},
		{"id": "cf-spacer3", "type": "spacer", "data": {"col": 12}},
		{"id": "cf-report-header", "type": "header",
		 "data": {"text": "<span class=\"h4\">Reports</span>", "col": 12}},
		{"id": "cf-sc5", "type": "shortcut", "data": {"shortcut_name": "Cashflow Summary", "col": 4}},
	]

	if frappe.db.exists("Workspace", "Cashflow Management"):
		doc = frappe.get_doc("Workspace", "Cashflow Management")
		doc.shortcuts = []
		doc.number_cards = []
	else:
		doc = frappe.new_doc("Workspace")
		doc.name = "Cashflow Management"

	doc.label = "Cashflow Management"
	doc.title = "Cashflow Management"
	doc.module = "endowments"
	doc.public = 1
	doc.is_hidden = 0
	doc.content = json.dumps(blocks)
	doc.icon = "dollar"

	def shortcut(label, link_type, link_to, stats_filter=None, doc_view="", color="#2563eb", icon=None):
		doc.append("shortcuts", {
			"type": link_type, "link_to": link_to, "label": label,
			"doc_view": doc_view, "stats_filter": stats_filter or "[]",
			"color": color, "icon": icon,
		})

	shortcut("Cashflow Upload", "Page", "cashflow-upload", color="#2563eb", icon="upload")
	shortcut("Cashflow Bank", "DocType", "Cashflow Bank", doc_view="List", color="#6b7280", icon="bank")
	shortcut("Classification Rules", "DocType", "Cashflow Classification Rule", doc_view="List", color="#6b7280", icon="filter")
	shortcut("Cashflow", "DocType", "Cashflow", doc_view="List", color="#16a34a", icon="list")
	shortcut("Needs Review", "Page", "cashflow-needs-review", color="#d97706", icon="warning")
	shortcut("Duplicate Review", "Page", "cashflow-duplicate-review", color="#dc2626", icon="redo")
	shortcut("Cashflow Summary", "Page", "cashflow-summary", color="#0d9488", icon="dashboard")

	for card in NUMBER_CARDS:
		doc.append("number_cards", {"number_card_name": card["label"]})

	if doc.is_new():
		doc.insert(ignore_permissions=True)
	else:
		doc.save(ignore_permissions=True)
