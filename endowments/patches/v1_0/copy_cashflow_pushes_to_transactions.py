"""
Transactions (plural) is the master the Transaction Report, MIS dashboard and
Endowment Dashboard v2 read. The Cashflow push used to write to the older
Transaction (singular) doctype instead, so pushed rows never reached those
reports. The push now writes to Transactions; this copies everything pushed
before that change.

- Only Transaction rows created from a Cashflow row (cashflow_reference set).
- Skips any Cashflow row already present in Transactions, so it is safe to
  run twice and on sites with no data.
- Fills transaction_type from the Cashflow category when it is blank, using
  the same mapping as the push.
- Does NOT delete anything from Transaction.
"""

import frappe

from endowments.endowments.cashflow_utils.transaction_sync import transaction_type_for

_COPY_FIELDS = [
	"entity",
	"type",
	"new_mis",
	"sub_cat",
	"fund_name",
	"isin",
	"conc",
	"transaction_date",
	"quantity",
	"unit_cost",
	"value_at_cost",
	"total_cost",
	"transaction_type",
	"transaction_category",
	"cashflow_reference",
	"isin_ticker",
	"ticker",
	"security_tax_rate",
	"entity_rate",
	"income_tax_rate",
	"gain_tax_rate",
	"entity_max_tax_rate",
	"fund_benchmark",
]


def execute():
	if not frappe.db.table_exists("Transaction") or not frappe.db.has_column(
		"Transactions", "cashflow_reference"
	):
		return
	if not frappe.db.has_column("Transaction", "cashflow_reference"):
		return

	already = set(
		frappe.get_all(
			"Transactions", filters={"cashflow_reference": ["is", "set"]}, pluck="cashflow_reference"
		)
	)
	rows = frappe.get_all(
		"Transaction",
		filters={"cashflow_reference": ["is", "set"]},
		fields=_COPY_FIELDS,
		order_by="creation asc",
	)

	copied = 0
	for row in rows:
		if row.cashflow_reference in already:
			continue
		values = {f: row.get(f) for f in _COPY_FIELDS}
		if not (values.get("transaction_type") or "").strip():
			values["transaction_type"] = transaction_type_for(values.get("transaction_category"))
		# System data move during migrate: the target is a System Manager-only
		# master, and link targets (Cashflow / ISIN Ticker) may since be gone.
		frappe.get_doc({"doctype": "Transactions", **values}).insert(
			ignore_permissions=True, ignore_links=True, ignore_mandatory=True
		)
		already.add(row.cashflow_reference)
		copied += 1

	if copied:
		print(f"Copied {copied} Cashflow-pushed Transaction rows into Transactions")
