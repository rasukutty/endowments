import frappe

from endowments.endowments.doctype.transactions.transactions import unit_cost_for


def execute():
	"""Fill Unit Cost (= Total Cost / Quantity) on Transactions pushed from
	Cashflow that have a Quantity but no Unit Cost. Blanks only, so it is
	safe to run twice and leaves imported records (bond prices etc.) alone."""
	rows = frappe.get_all(
		"Transactions",
		filters={"cashflow_reference": ["is", "set"], "quantity": ["!=", 0]},
		or_filters=[["unit_cost", "is", "not set"], ["unit_cost", "=", 0]],
		fields=["name", "quantity", "total_cost"],
	)
	for r in rows:
		value = unit_cost_for(r.total_cost, r.quantity)
		if value is not None:
			frappe.db.set_value("Transactions", r.name, "unit_cost", value, update_modified=False)
