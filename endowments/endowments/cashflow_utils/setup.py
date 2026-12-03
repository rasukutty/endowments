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
	{
		"label": "Cashflow Total Debit",
		"function": "Sum",
		"aggregate_function_based_on": "debit_amt",
		"color": "#ff4d4f",
	},
	{
		"label": "Cashflow Total Credit",
		"function": "Sum",
		"aggregate_function_based_on": "credit_amt",
		"color": "#52c41a",
	},
	{
		"label": "Cashflow Transactions",
		"function": "Count",
		"aggregate_function_based_on": None,
		"color": "#1890ff",
	},
	{
		"label": "Cashflow Needs Review",
		"function": "Count",
		"aggregate_function_based_on": None,
		"color": "#faad14",
		"filters_json": json.dumps([["Cashflow", "review_status", "=", "Pending"]]),
	},
	{
		"label": "Cashflow Duplicates",
		"function": "Count",
		"aggregate_function_based_on": None,
		"color": "#f5222d",
		"filters_json": json.dumps([["Cashflow", "duplicate_status", "=", "Confirmed Duplicate"]]),
	},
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
				ignore_permissions=True
			)


def create_number_cards():
	for card in NUMBER_CARDS:
		if frappe.db.exists("Number Card", card["label"]):
			continue
		frappe.get_doc(
			{
				"doctype": "Number Card",
				"label": card["label"],
				"document_type": "Cashflow",
				"function": card["function"],
				"aggregate_function_based_on": card.get("aggregate_function_based_on"),
				"filters_json": card.get("filters_json", "[]"),
				"is_public": 1,
				"color": card["color"],
				"module": "endowments",
			}
		).insert(ignore_permissions=True, ignore_mandatory=True)


def create_workspace():
	blocks = [
		{
			"id": "cf-header",
			"type": "header",
			"data": {"text": '<span class="h4">💰 Cashflow Management</span>', "col": 12},
		},
		{
			"id": "cf-header-sub",
			"type": "paragraph",
			"data": {
				"text": "Upload, validate, review and report on cashflow transactions - Cashflow is the single source of truth for every summary below.",
				"col": 12,
			},
		},
		{
			"id": "cf-cards",
			"type": "number_card",
			"data": {"number_card_name": "Cashflow Total Debit", "col": 3},
		},
		{
			"id": "cf-cards2",
			"type": "number_card",
			"data": {"number_card_name": "Cashflow Total Credit", "col": 3},
		},
		{
			"id": "cf-cards3",
			"type": "number_card",
			"data": {"number_card_name": "Cashflow Transactions", "col": 3},
		},
		{
			"id": "cf-cards4",
			"type": "number_card",
			"data": {"number_card_name": "Cashflow Needs Review", "col": 3},
		},
		{
			"id": "cf-cards5",
			"type": "number_card",
			"data": {"number_card_name": "Cashflow Duplicates", "col": 3},
		},
		{"id": "cf-spacer", "type": "spacer", "data": {"col": 12}},
		{
			"id": "cf-quick",
			"type": "header",
			"data": {"text": '<span class="h4">Workflow - step by step</span>', "col": 12},
		},
		{"id": "cf-sc1", "type": "shortcut", "data": {"shortcut_name": "Bank Statement Upload", "col": 4}},
		{"id": "cf-sc3", "type": "shortcut", "data": {"shortcut_name": "Needs Review", "col": 4}},
		{"id": "cf-sc4", "type": "shortcut", "data": {"shortcut_name": "Duplicate Review", "col": 4}},
		{"id": "cf-sc10", "type": "shortcut", "data": {"shortcut_name": "Sync to Transactions", "col": 4}},
		{"id": "cf-sc5", "type": "shortcut", "data": {"shortcut_name": "Cashflow Summary", "col": 4}},
		{"id": "cf-spacer2", "type": "spacer", "data": {"col": 12}},
		{
			"id": "cf-review-header",
			"type": "header",
			"data": {"text": '<span class="h4">Records & masters</span>', "col": 12},
		},
		{"id": "cf-sc2", "type": "shortcut", "data": {"shortcut_name": "Cashflow", "col": 4}},
		{"id": "cf-sc9", "type": "shortcut", "data": {"shortcut_name": "Transactions", "col": 4}},
		{"id": "cf-sc6", "type": "shortcut", "data": {"shortcut_name": "Cashflow Bank", "col": 4}},
		{"id": "cf-sc7", "type": "shortcut", "data": {"shortcut_name": "Classification Rules", "col": 4}},
		{"id": "cf-sc14", "type": "shortcut", "data": {"shortcut_name": "New MIS Map", "col": 4}},
		{"id": "cf-sc13", "type": "shortcut", "data": {"shortcut_name": "Fund Name", "col": 4}},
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
		doc.append(
			"shortcuts",
			{
				"type": link_type,
				"link_to": link_to,
				"label": label,
				"doc_view": doc_view,
				"stats_filter": stats_filter or "[]",
				"color": color,
				"icon": icon,
			},
		)

	# Step-by-step workflow first (the order you'd actually use this in),
	# then reference records/masters - each with its own distinct icon
	# (no two shortcuts share an icon, so the sidebar reads at a glance).
	shortcut("Bank Statement Upload", "Page", "bank-statement-upload", color="#2563eb", icon="upload")
	shortcut("Needs Review", "Page", "cashflow-needs-review", color="#d97706", icon="triangle-alert")
	shortcut("Duplicate Review", "Page", "cashflow-duplicate-review", color="#dc2626", icon="copy")
	shortcut("Sync to Transactions", "Page", "sync-to-transactions", color="#2563eb", icon="repeat")
	shortcut("Cashflow Summary", "Page", "cashflow-summary", color="#0d9488", icon="dashboard")

	shortcut("Cashflow", "DocType", "Cashflow", doc_view="List", color="#16a34a", icon="table")
	shortcut("Transactions", "DocType", "Transactions", doc_view="List", color="#6b7280", icon="database")
	shortcut("Cashflow Bank", "DocType", "Cashflow Bank", doc_view="List", color="#6b7280", icon="landmark")
	shortcut(
		"Classification Rules",
		"DocType",
		"Cashflow Classification Rule",
		doc_view="List",
		color="#6b7280",
		icon="filter",
	)
	shortcut("New MIS Map", "Page", "new-mis-map", color="#2563eb", icon="grid")
	shortcut("Fund Name", "DocType", "fund name", doc_view="List", color="#6b7280", icon="tag")

	for card in NUMBER_CARDS:
		doc.append("number_cards", {"number_card_name": card["label"]})

	if doc.is_new():
		doc.insert(ignore_permissions=True)
	else:
		doc.save(ignore_permissions=True)

	sync_sidebar_item_icons(doc.name)


def sync_sidebar_item_icons(workspace_name):
	"""The left-nav sidebar's own generator (create_workspace_sidebar_for_
	workspaces) copies label/link_to/link_type into Workspace Sidebar Item
	but never icon, so every compact-sidebar row silently falls back to a
	generic "list" icon (see sidebar_item.js). Workspace Shortcut.icon is the
	source of truth; mirror it onto the matching sidebar item by label so the
	per-item icons actually show up in the thin left-nav list, not just on
	the workspace's own landing-page cards.
	"""
	icon_by_label = frappe.get_all(
		"Workspace Shortcut",
		filters={"parent": workspace_name, "parenttype": "Workspace"},
		fields=["label", "icon"],
	)
	icon_by_label = {row.label: row.icon for row in icon_by_label if row.icon}

	sidebar_items = frappe.get_all(
		"Workspace Sidebar Item",
		filters={"parent": workspace_name, "parenttype": "Workspace Sidebar"},
		fields=["name", "label"],
	)
	for item in sidebar_items:
		icon = icon_by_label.get(item.label)
		if icon:
			frappe.db.set_value("Workspace Sidebar Item", item.name, "icon", icon)


def merge_cashflow_shortcuts_into_sidebar(target_sidebar="Endowments"):
	"""Adds every Cashflow Management shortcut into an EXISTING sidebar
	(default: "Endowments") as new items, rather than relying on a second,
	separate "Cashflow Management" sidebar - whichever sidebar Frappe's
	left-nav resolver happens to pick for a given module (by exact name
	match - see sidebar.js's show_sidebar_for_module) needs to actually
	carry the Cashflow links itself, or they never show up no matter how
	complete the other sidebar is. Purely additive: never deletes the
	target sidebar or any of its existing items, and skips any shortcut
	whose label is already present so re-running this is always safe.

	Some sites have a stale `DocType.module` pointer for "Workspace Sidebar"
	left over from an earlier Frappe version (production's says "Core";
	the controller actually lives under "Desk" in every Frappe source this
	app has ever shipped against) - so `frappe.db.exists("DocType", ...)`
	isn't a reliable way to tell whether this doctype is actually usable
	here, and the only thing that catches that is trying the real
	operation and seeing if the controller import blows up. Any such
	failure makes this whole merge a no-op instead of crashing migrate."""
	if not frappe.db.exists("Workspace", "Cashflow Management"):
		return

	try:
		if not frappe.db.exists("Workspace Sidebar", target_sidebar):
			frappe.get_doc(
				{
					"doctype": "Workspace Sidebar",
					"name": target_sidebar,
					"title": target_sidebar,
				}
			).insert(ignore_permissions=True)

		sidebar = frappe.get_doc("Workspace Sidebar", target_sidebar)
		existing_labels = {item.label for item in sidebar.items}

		shortcuts = frappe.get_all(
			"Workspace Shortcut",
			filters={"parent": "Cashflow Management", "parenttype": "Workspace"},
			fields=["label", "link_to", "type", "icon"],
			order_by="idx asc",
		)
		next_idx = (max((item.idx or 0 for item in sidebar.items), default=0)) + 1
		added = 0
		for s in shortcuts:
			if s.label in existing_labels:
				continue
			sidebar.append(
				"items",
				{
					"label": s.label,
					"link_to": s.link_to,
					"link_type": s.type,
					"type": "Link",
					"icon": s.icon,
					"idx": next_idx,
				},
			)
			existing_labels.add(s.label)
			next_idx += 1
			added += 1

		if added:
			sidebar.save(ignore_permissions=True)
		return added
	except (ImportError, ModuleNotFoundError):
		return
