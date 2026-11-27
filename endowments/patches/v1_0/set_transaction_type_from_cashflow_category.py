"""
Transactions (the master) pushed from Cashflow (Sync to Transactions / Bank
Statement Upload) stored the Buy / Sell / Interest category only in
transaction_category, leaving transaction_type blank. The reports that
split Buy from Sell (Transaction Report XIRR and realised profit, MIS
dashboard) read transaction_type, so those rows were counted like a Sell. The push now writes both; this backfills
rows pushed before that change, using the same category -> type mapping as
the push (e.g. "Expenses and Taxes" -> "Expenses").

Only touches Transactions created from a Cashflow row (cashflow_reference
set). A blank transaction_type is filled; a mapped wording is replaced by
its type; nothing else entered by hand is changed, and running it twice
changes nothing.
"""

import frappe

from endowments.endowments.cashflow_utils.transaction_sync import TRANSACTION_TYPE_MAP


def execute():
	if not frappe.db.has_column("Transactions", "cashflow_reference"):
		return

	# Prefer the category already stored on the Transaction itself.
	frappe.db.sql(
		"""
		update `tabTransactions`
		set transaction_type = transaction_category
		where cashflow_reference is not null
			and coalesce(transaction_type, '') = ''
			and coalesce(transaction_category, '') != ''
		"""
	)
	# Otherwise take it from the Cashflow row it was pushed from.
	frappe.db.sql(
		"""
		update `tabTransactions` t
		inner join `tabCashflow` cf on cf.name = t.cashflow_reference
		set t.transaction_type = cf.transaction_category,
			t.transaction_category = coalesce(nullif(t.transaction_category, ''), cf.transaction_category)
		where coalesce(t.transaction_type, '') = ''
			and coalesce(cf.transaction_category, '') != ''
		"""
	)
	# Apply the category -> type mapping (transaction_category keeps
	# the original wording).
	for category, transaction_type in TRANSACTION_TYPE_MAP.items():
		frappe.db.sql(
			"""
			update `tabTransactions`
			set transaction_type = %s
			where cashflow_reference is not null and transaction_type = %s
			""",
			(transaction_type, category),
		)
