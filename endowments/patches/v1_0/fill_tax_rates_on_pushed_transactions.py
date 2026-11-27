"""
Fill blank tax rates (Security Tax Rate ... Entity Max Tax Rate) on
Transactions pushed from Cashflow, from Transactions history - the same rule
the push now applies (transaction_sync.get_rate_table): same ISIN + Entity,
else same New MIS + Sub Category + Entity, else same New MIS + Sub Category.

Only fills blank fields on rows with a Cashflow Reference; never overwrites,
and safe to run twice.
"""

import frappe

from endowments.endowments.cashflow_utils.transaction_sync import RATE_FIELDS, _fill_rates, get_rate_table


def execute():
	if not frappe.db.has_column("Transactions", "cashflow_reference"):
		return
	rows = frappe.get_all(
		"Transactions",
		filters={"cashflow_reference": ["is", "set"]},
		or_filters={f: ["in", ["", None]] for f in RATE_FIELDS},
		fields=["name", "isin", "entity", "new_mis", "sub_cat", *RATE_FIELDS],
		limit=0,
	)
	if not rows:
		return
	rates = get_rate_table()
	for row in rows:
		before = {f: row.get(f) for f in RATE_FIELDS}
		_fill_rates(row, rates)
		changed = {f: row[f] for f in RATE_FIELDS if (before[f] or "") == "" and (row.get(f) or "") != ""}
		if changed:
			frappe.db.set_value("Transactions", row.name, changed, update_modified=False)
