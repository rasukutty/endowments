"""
Fill Transactions.new_mis1 ("Asset Group") on Transactions pushed from
Cashflow where it is blank, from their New MIS - the same mapping the push
now applies (transaction_sync.ASSET_GROUP_BY_NEW_MIS). Without it, pushed
investments are missing from the asset-group views of the Transaction Report
and MIS dashboard.

Only touches rows with a Cashflow Reference and a blank Asset Group, so it
never overwrites a value and is safe to run twice.
"""

import frappe

from endowments.endowments.cashflow_utils.transaction_sync import ASSET_GROUP_BY_NEW_MIS


def execute():
	if not frappe.db.has_column("Transactions", "cashflow_reference"):
		return
	for new_mis, group in ASSET_GROUP_BY_NEW_MIS.items():
		frappe.db.sql(
			"""
			update `tabTransactions`
			set new_mis1 = %s
			where coalesce(cashflow_reference, '') != ''
				and coalesce(new_mis1, '') = ''
				and lower(trim(both '"' from trim(new_mis))) = %s
			""",
			(group, new_mis),
		)
