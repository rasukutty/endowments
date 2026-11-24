"""Backend for the "Sync to Transactions" page - lets a user push EXISTING
Cashflow rows (already in the ledger, by any route: Bank Statement Upload,
Bulk Pre-Classified Excel, manual entry, or a row that was never pushed
within the wizard's own Tab 4) into the Transaction master, independent of
the Bank Statement Upload wizard's own Tab 4.

Cashflow carries its own Entity/Fund Name/Ticker/tax-rate fields (Entity is
auto-derived from Bank by Cashflow.set_entity() on every save; the others
are filled in by the wizard's matching engine when an ISIN match is found),
so this module just reads them straight off the Cashflow row - no lookups
of its own needed.
"""
import json

import frappe
from frappe import _

# A Cashflow row only qualifies for sync if it actually has SOMETHING to
# contribute to the Transaction master (an ISIN, New MIS, or Type) - a row
# that was never classified has nothing worth recording, and creating a
# blank Transaction record for it is just clutter, not history.
_ELIGIBLE_OR_FILTERS = {
	"isin": ["is", "set"],
	"new_mis": ["is", "set"],
	"type": ["is", "set"],
}


def _check_write():
	if not frappe.has_permission("Cashflow", "write"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)


def _base_conditions(filters):
	conditions = {}
	for field in ("bank", "source"):
		if filters.get(field):
			conditions[field] = filters[field]
	return conditions


@frappe.whitelist()
def sync_counts(filters=None):
	"""filters (optional): same bank/source filter the list/push-all calls
	use, so a progress poll started after a FILTERED "Push All Pending" only
	watches that subset shrink to zero, not the site-wide pending count
	(which could include unrelated backlog that was never queued)."""
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	conditions = _base_conditions(filters)
	# frappe.db.count() doesn't accept or_filters, so the eligible-pending
	# count goes through get_all(pluck=...) instead - only pulling `name`
	# keeps this cheap even over a large Cashflow table.
	pending_names = frappe.get_all(
		"Cashflow", filters={**conditions, "pushed_to_transaction": 0},
		or_filters=_ELIGIBLE_OR_FILTERS, pluck="name")
	return {
		"pending": len(pending_names),
		"synced": frappe.db.count("Cashflow", {**conditions, "pushed_to_transaction": 1}),
	}


@frappe.whitelist()
def get_unsynced_cashflow_rows(filters=None, start=0, page_length=100):
	"""filters: JSON object (bank, source) from the page's filter bar. Only
	returns rows eligible for sync (see _ELIGIBLE_OR_FILTERS) - a row with no
	ISIN/New MIS/Type never shows up here at all, since there would be
	nothing meaningful to push for it."""
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	conditions = {**_base_conditions(filters), "pushed_to_transaction": 0}

	total = len(frappe.get_all("Cashflow", filters=conditions, or_filters=_ELIGIBLE_OR_FILTERS, pluck="name"))
	rows = frappe.get_all(
		"Cashflow", filters=conditions, or_filters=_ELIGIBLE_OR_FILTERS,
		fields=["name", "bank", "date", "particulars", "debit_amt", "credit_amt",
				"isin", "new_mis", "type", "sub_cat", "source"],
		order_by="date desc",
		start=int(start), page_length=int(page_length),
	)
	return {"total": total, "rows": rows}


@frappe.whitelist()
def push_all_unsynced(filters=None):
	"""Backs the page's "Push All Pending" button - for clearing a large
	backlog without having to select every row by hand. Runs in the
	background (same pattern as the Bank Statement Upload wizard's push
	step); progress is just watched via sync_counts()'s pending number
	ticking down, rather than a separate status record."""
	_check_write()
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	conditions = {**_base_conditions(filters), "pushed_to_transaction": 0}

	names = frappe.get_all("Cashflow", filters=conditions, or_filters=_ELIGIBLE_OR_FILTERS, pluck="name")
	if not names:
		return {"queued": False, "total": 0}

	frappe.enqueue(
		"endowments.endowments.cashflow_utils.transaction_sync.push_cashflow_rows_to_transaction",
		queue="long",
		timeout=3600,
		names=json.dumps(names),
	)
	return {"queued": True, "total": len(names)}


@frappe.whitelist()
def push_cashflow_rows_to_transaction(names):
	"""The actual sync - one Transaction record per given Cashflow name.
	Entity/Fund Name/Ticker/tax rates are read straight off the Cashflow row
	itself (Cashflow.set_entity() already derives Entity from Bank on every
	save, and the Bank Statement Upload wizard's matching engine already
	fills in Fund Name/Ticker/rates from the original ISIN match, when one
	was found). Each row is independent (same per-row try/except pattern as
	the rest of this app) so one bad row can't block the rest of the batch.
	A row with nothing to contribute (no ISIN/New MIS/Type) is skipped
	rather than creating a blank Transaction record - this can happen even
	for an explicitly-selected row, since the Review step's selection
	doesn't re-check eligibility."""
	_check_write()
	names = json.loads(names) if isinstance(names, str) else names

	created = 0
	skipped = 0
	failed = 0
	for name in names:
		try:
			cf = frappe.get_doc("Cashflow", name)
			if cf.pushed_to_transaction:
				continue
			if not (cf.isin or cf.new_mis or cf.type):
				skipped += 1
				continue
			frappe.get_doc({
				"doctype": "Transaction",
				"isin": cf.isin,
				"fund_name": cf.fund_name,
				"entity": cf.entity,
				"type": cf.type,
				"new_mis": cf.new_mis,
				"sub_cat": cf.sub_cat,
				"ticker": cf.ticker,
				"security_tax_rate": cf.security_tax_rate,
				"entity_rate": cf.entity_rate,
				"income_tax_rate": cf.income_tax_rate,
				"gain_tax_rate": cf.gain_tax_rate,
				"entity_max_tax_rate": cf.entity_max_tax_rate,
				"quantity": cf.quantity,
				"unit_cost": cf.unit_cost,
				"transaction_date": cf.date,
				# The cash side of this same event - the amount that actually
				# moved and what kind of movement it was (Buy/Sell/Expenses/
				# Interbank etc, straight from the source bulk Excel's own
				# "Transaction Category" column). Carrying this onto the
				# Transaction record itself means you can see the cash
				# movement that funded/produced it without having to
				# cross-reference the Cashflow row separately. Reuses the
				# doctype's own pre-existing Value at Cost/Total Cost fields
				# (already read everywhere in transaction_report.py for
				# XIRR/realised-profit calculations) rather than a separate
				# Amount/Amount with Sign pair that nothing else reads.
				"transaction_category": cf.transaction_category,
				"value_at_cost": cf.amount_with_sign,
				"total_cost": cf.amount,
				# Lets anyone looking at a Transaction trace it straight back
				# to the exact Cashflow row it was pushed from, instead of
				# having to search Cashflow by bank/date/amount to find it.
				"cashflow_reference": cf.name,
			}).insert(ignore_permissions=True)
			cf.db_set("pushed_to_transaction", 1)
			created += 1
		except Exception:
			frappe.log_error(title=f"Sync to Transaction failed ({name})")
			failed += 1
		if created and created % 200 == 0:
			frappe.db.commit()
	frappe.db.commit()

	return {"created": created, "skipped": skipped, "failed": failed}
