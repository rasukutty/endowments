"""
Transaction.amount / Transaction.amount_with_sign duplicated the doctype's
own pre-existing Value at Cost / Total Cost fields (already read everywhere
in transaction_report.py for XIRR/realised-profit calculations) - any row
pushed from Cashflow was setting the unused pair instead of the fields the
rest of the system actually reads. Before those two columns are dropped by
this same migrate (this patch runs in pre_model_sync, ahead of schema sync),
copy whatever they hold into value_at_cost/total_cost so no pushed data is
lost. Only touches rows where value_at_cost/total_cost are still empty, so
it never overwrites a value someone has since entered by hand.
"""

import frappe


def execute():
	if not frappe.db.has_column("Transaction", "amount_with_sign"):
		return
	frappe.db.sql(
		"""
		update `tabTransaction`
		set value_at_cost = amount_with_sign
		where coalesce(value_at_cost, 0) = 0
			and coalesce(amount_with_sign, 0) != 0
		"""
	)
	frappe.db.sql(
		"""
		update `tabTransaction`
		set total_cost = amount
		where coalesce(total_cost, 0) = 0
			and coalesce(amount, 0) != 0
		"""
	)
	frappe.db.commit()
