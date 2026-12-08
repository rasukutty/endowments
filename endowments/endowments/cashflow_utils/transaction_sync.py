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
import re

import frappe
from frappe import _

from endowments.endowments.doctype.transactions.transactions import unit_cost_for

# A Cashflow row only qualifies for sync if it actually has SOMETHING to
# contribute to the Transaction master (an ISIN, New MIS, or Type) - a row
# that was never classified has nothing worth recording, and creating a
# blank Transaction record for it is just clutter, not history.
_ELIGIBLE_OR_FILTERS = {
	"isin": ["is", "set"],
	"new_mis": ["is", "set"],
	"type": ["is", "set"],
}

# Cashflow Transaction Category -> Transaction.transaction_type, for categories
# whose wording differs from the types the reports and existing Transactions
# use. Anything not listed is copied as-is. Transaction.transaction_category
# always keeps the original Cashflow wording.
TRANSACTION_TYPE_MAP = {
	"Expenses and Taxes": "Expenses",
	"Taxes": "TDS",
}


def transaction_type_for(category):
	"""The transaction_type to store for a Cashflow Transaction Category."""
	category = (category or "").strip()
	return TRANSACTION_TYPE_MAP.get(category, category)


# ── Double entry ───────────────────────────────────────────────────────────
# Each Cashflow row becomes its Transactions "legs", the way the team records
# movements by hand on live (e.g. 31-08-2026: IDFC Cash Fund Sell 31L +
# Citibank Vidyaniti Buy 31L).
#
# A Cashflow row's Buy / Sell is from the bank account's side: Buy = money
# came in, Sell = money went out (true for ~98% of rows; Cashflow's
# amount_with_sign is negative for money in, positive for money out). So:
#   Category   Cash   Bank-account leg       Security leg
#   Buy        in     Buy,  value -X         Sell,     value +X
#   Sell       out    Sell, value +X         Buy,      value -X
#   Interest   in     Buy,  value -X         Interest, value 0
#   Expenses   out    Expenses, value +X     (none - one leg only)
#   other      either Buy if in / Sell if out, and the category as-is
#   (blank)    either worked out from the cash: Expenses if classified as
#              Expenses, Interest if the particulars say interest and money
#              came in, otherwise Buy (money in) / Sell (money out). Bank
#              statement rows usually have no category; only Bulk
#              Pre-Classified Excel files carry one.
# build_transaction_legs() is the single source for both the preview shown
# before pushing and the push itself.

# Bank statement wording for interest received: "INTEREST/DIVIDEND PAYMENT ..."
# or bond coupon lines ending "... INTR49622504474".
_INTEREST_TEXT = re.compile(r"\bINTEREST\b|\bINTR\d")

# Transaction types recorded as one bank leg only.
SINGLE_LEG_TYPES = {"Expenses"}

# Transactions.new_mis1 ("Asset Group") is the broad bucket the Transaction
# Report and MIS dashboard group by; Cashflow has no such field, so the
# investment leg's group is derived from its New MIS. Spelled as on live.
# A New MIS not listed here is left blank rather than guessed.
ASSET_GROUP_BY_NEW_MIS = {
	"short term debt mf": "Short term debt",
	"bank": "Short term debt",
	"commercial paper": "Short term debt",
	"tax free bonds": "Long term Debt",
	"other long term debt": "Long term Debt",
	"long term debt mf": "Long term Debt",
	"equity": "Equity",
}


def asset_group_for(new_mis):
	"""The Asset Group (new_mis1) for a New MIS, or None when not mapped."""
	return ASSET_GROUP_BY_NEW_MIS.get((new_mis or "").strip().strip('"').lower())


# ── Tax rates ─────────────────────────────────────────────────────────────
# Cashflow rows only carry rates when the matching engine found the security
# by ISIN. Every other leg takes them from Transactions history, most
# specific first: same ISIN + Entity (that security's latest rates) -> same
# New MIS + Sub Category + Entity (most used) -> same New MIS + Sub Category.
# Only blank rate fields are filled.
RATE_FIELDS = ("security_tax_rate", "entity_rate", "income_tax_rate", "gain_tax_rate", "entity_max_tax_rate")


def _key(*parts):
	return tuple((p or "").strip().strip('"').lower() for p in parts)


def get_rate_table():
	"""Rate sets learned from Transactions not created by the Cashflow push."""
	rows = frappe.db.sql(
		"""
		select isin, entity, new_mis, sub_cat, transaction_date,
			security_tax_rate, entity_rate, income_tax_rate, gain_tax_rate, entity_max_tax_rate
		from `tabTransactions`
		where coalesce(cashflow_reference, '') = ''
			and coalesce(security_tax_rate, '') != ''
		order by transaction_date desc
		""",
		as_dict=True,
	)
	by_isin, counts_group, counts_mis = {}, {}, {}
	for r in rows:
		rates = tuple(r[f] for f in RATE_FIELDS)
		by_isin.setdefault(_key(r.isin, r.entity), rates)  # latest first
		g = counts_group.setdefault(_key(r.new_mis, r.sub_cat, r.entity), {})
		g[rates] = g.get(rates, 0) + 1
		m = counts_mis.setdefault(_key(r.new_mis, r.sub_cat), {})
		m[rates] = m.get(rates, 0) + 1

	def most(d):
		return {k: max(v, key=v.get) for k, v in d.items()}

	return {"isin": by_isin, "group": most(counts_group), "mis": most(counts_mis)}


def _fill_rates(leg, rates):
	"""Fill a leg's blank rate fields from the rate table (most specific match)."""
	if not rates or all((leg.get(f) or "") != "" for f in RATE_FIELDS):
		return
	found = (
		(rates["isin"].get(_key(leg.get("isin"), leg.get("entity"))) if leg.get("isin") else None)
		or rates["group"].get(_key(leg.get("new_mis"), leg.get("sub_cat"), leg.get("entity")))
		or rates["mis"].get(_key(leg.get("new_mis"), leg.get("sub_cat")))
	)
	if found:
		for f, v in zip(RATE_FIELDS, found, strict=False):
			if (leg.get(f) or "") == "":
				leg[f] = v


# How the bank-account leg is classified (as on live).
BANK_LEG_FIELDS = {"new_mis": "Bank", "type": "Bank", "new_mis1": "Short term debt", "sub_cat": "CP"}

_LEG_FIELDS = (
	"name",
	"bank",
	"entity",
	"date",
	"particulars",
	"isin",
	"fund_name",
	"type",
	"new_mis",
	"sub_cat",
	"ticker",
	"security_tax_rate",
	"entity_rate",
	"income_tax_rate",
	"gain_tax_rate",
	"entity_max_tax_rate",
	"quantity",
	"unit_cost",
	"transaction_category",
	"amount",
	"amount_with_sign",
	"pushed_to_transaction",
)


def get_bank_accounts():
	"""Cashflow Bank -> the bank-account holding its leg is booked against."""
	return {
		b.name: {"account_name": (b.account_name or "").strip(), "entity": (b.entity or "").strip()}
		for b in frappe.get_all("Cashflow Bank", fields=["name", "account_name", "entity"])
	}


def build_transaction_legs(cf, bank_accounts, rates=None):
	"""The Transactions to create for one Cashflow row.

	Returns (legs, issue, note): legs is a list of Transactions field dicts
	(each with a "leg" key: "Security" or "Bank"); issue is a message when the
	row can't be pushed as a complete, consistent entry (then nothing is
	created); note is an informational message (e.g. how the type was worked
	out) that doesn't stop the push."""
	signed = float(cf.get("amount_with_sign") or 0)  # < 0 money in, > 0 money out
	money_in = signed < 0
	ttype = transaction_type_for(cf.get("transaction_category"))
	note = None
	if not ttype:
		if (cf.get("new_mis") or "").strip().lower() == "expenses":
			ttype = "Expenses"
		elif money_in and _INTEREST_TEXT.search((cf.get("particulars") or "").upper()):
			ttype = "Interest"
		else:
			ttype = "Buy" if money_in else "Sell"
		note = _("No category on this row - worked out from the money {0}").format(
			_("coming in") if money_in else _("going out")
		)
	amount = abs(float(cf.get("amount") or signed))
	account = bank_accounts.get(cf.get("bank")) or {}
	entity = account.get("entity") or cf.get("entity")

	if ttype in SINGLE_LEG_TYPES:
		bank_type = ttype
	else:
		bank_type = "Buy" if money_in else "Sell"
	if ttype in ("Buy", "Sell"):
		security_type = "Sell" if money_in else "Buy"
	else:
		security_type = ttype  # Interest, Donation funds, FT ... as categorised

	common = {
		"transaction_date": cf.get("date"),
		"transaction_category": cf.get("transaction_category"),
		"cashflow_reference": cf.get("name"),
		"total_cost": amount,
	}
	bank_leg = {
		**common,
		**BANK_LEG_FIELDS,
		"leg": "Bank",
		"isin": account.get("account_name"),
		"fund_name": account.get("account_name"),
		"entity": entity,
		"quantity": 0,
		"transaction_type": bank_type,
		"value_at_cost": signed,
	}
	security_leg = {
		**common,
		"leg": "Security",
		"isin": cf.get("isin"),
		"fund_name": cf.get("fund_name"),
		"entity": cf.get("entity") or entity,
		"type": cf.get("type"),
		"new_mis": cf.get("new_mis"),
		"new_mis1": asset_group_for(cf.get("new_mis")),
		"sub_cat": cf.get("sub_cat"),
		"ticker": cf.get("ticker"),
		"security_tax_rate": cf.get("security_tax_rate"),
		"entity_rate": cf.get("entity_rate"),
		"income_tax_rate": cf.get("income_tax_rate"),
		"gain_tax_rate": cf.get("gain_tax_rate"),
		"entity_max_tax_rate": cf.get("entity_max_tax_rate"),
		"quantity": cf.get("quantity"),
		# Worked out, never entered: Total Cost / Quantity (Transactions
		# recomputes the same on save).
		"unit_cost": unit_cost_for(amount, cf.get("quantity")),
		"transaction_type": security_type,
		# Interest is income on the holding, not a change in its cost.
		"value_at_cost": 0 if ttype == "Interest" else -signed,
	}

	legs = [bank_leg] if ttype in SINGLE_LEG_TYPES else [security_leg, bank_leg]
	for leg in legs:
		_fill_rates(leg, rates)
	issue = None
	if not account.get("account_name"):
		issue = _("Bank account not set on Cashflow Bank {0}").format(cf.get("bank") or "-")
	elif note and ttype == "Expenses" and money_in:
		# Classified as Expenses (usually by a keyword rule) but money came in -
		# e.g. a mutual fund redemption caught by a broad rule.
		issue = _("Classified as Expenses but money came in - check the classification")
	elif (ttype == "Buy" and not money_in) or (ttype == "Sell" and money_in):
		# Buy means money came in and Sell money went out; the opposite means
		# the category (or the debit/credit) is wrong, and pushing it would
		# book the legs the wrong way round.
		issue = _("Category is {0} but money {1} - check the category").format(
			ttype, _("came in") if money_in else _("went out")
		)
	return legs, issue, note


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
		"Cashflow",
		filters={**conditions, "pushed_to_transaction": 0},
		or_filters=_ELIGIBLE_OR_FILTERS,
		pluck="name",
	)
	return {
		"pending": len(pending_names),
		"synced": frappe.db.count("Cashflow", {**conditions, "pushed_to_transaction": 1}),
	}


@frappe.whitelist()
def get_unsynced_cashflow_rows(filters: str | dict | None = None, start: int = 0, page_length: int = 100):
	"""filters: JSON object (bank, source) from the page's filter bar. Only
	returns rows eligible for sync (see _ELIGIBLE_OR_FILTERS) - a row with no
	ISIN/New MIS/Type never shows up here at all, since there would be
	nothing meaningful to push for it."""
	filters = json.loads(filters) if isinstance(filters, str) else (filters or {})
	conditions = {**_base_conditions(filters), "pushed_to_transaction": 0}

	total = len(frappe.get_all("Cashflow", filters=conditions, or_filters=_ELIGIBLE_OR_FILTERS, pluck="name"))
	rows = frappe.get_all(
		"Cashflow",
		filters=conditions,
		or_filters=_ELIGIBLE_OR_FILTERS,
		fields=[
			"name",
			"bank",
			"date",
			"particulars",
			"debit_amt",
			"credit_amt",
			"isin",
			"new_mis",
			"type",
			"sub_cat",
			"transaction_category",
			"source",
		],
		order_by="date desc",
		start=int(start),
		page_length=int(page_length),
	)
	return {"total": total, "rows": rows}


@frappe.whitelist(methods=["POST"])
def push_all_unsynced(filters: str | dict | None = None):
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


@frappe.whitelist(methods=["POST"])
def push_cashflow_rows_to_transaction(names: str | list):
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
	legs_created = 0
	incomplete = []
	bank_accounts = get_bank_accounts()
	rates = get_rate_table()
	for name in names:
		try:
			cf = frappe.get_doc("Cashflow", name)
			if cf.pushed_to_transaction:
				continue
			if not (cf.isin or cf.new_mis or cf.type):
				skipped += 1
				continue
			legs, issue, _note = build_transaction_legs(cf.as_dict(), bank_accounts, rates)
			if issue:
				# Never create half an entry: the row stays pending until fixed.
				incomplete.append({"name": name, "issue": issue})
				continue
			frappe.db.savepoint("cf_push_row")
			try:
				for leg in legs:
					leg = {k: v for k, v in leg.items() if k != "leg"}
					frappe.get_doc({"doctype": "Transactions", **leg}).insert(ignore_permissions=True)
			except Exception:
				frappe.db.rollback(save_point="cf_push_row")
				raise
			cf.db_set("pushed_to_transaction", 1)
			created += 1
			legs_created += len(legs)
		except Exception:
			frappe.log_error(title=f"Sync to Transaction failed ({name})")
			failed += 1
		if created and created % 200 == 0:
			frappe.db.commit()
	frappe.db.commit()

	return {
		"created": created,
		"transactions_created": legs_created,
		"skipped": skipped,
		"failed": failed,
		"incomplete": len(incomplete),
		"incomplete_rows": incomplete[:50],
	}


_PREVIEW_MAX_PAGE = 200


@frappe.whitelist(methods=["GET"])
def preview_transaction_legs(
	import_name: str | None = None,
	names: str | list | None = None,
	mapped_only: int = 0,
	only_issues: int = 0,
	start: int = 0,
	page_length: int = 50,
) -> dict:
	"""What the push will create, before anything is written: for each
	pending Cashflow row (of one import, or the given names), its Transactions
	legs from build_transaction_legs(), plus totals for the whole scope."""
	if not frappe.has_permission("Cashflow", "read"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	if not import_name and not names:
		frappe.throw(_("Give an import or a list of Cashflow rows"))
	start = max(int(start or 0), 0)
	page_length = min(max(int(page_length or 50), 1), _PREVIEW_MAX_PAGE)

	filters = {"pushed_to_transaction": 0}
	if import_name:
		filters["import_reference"] = import_name
	if names:
		names = json.loads(names) if isinstance(names, str) else names
		filters["name"] = ["in", [str(n) for n in names][:5000]]
	if int(mapped_only or 0):
		filters["mapping_status"] = "Mapped"

	rows = frappe.get_list(
		"Cashflow",
		filters=filters,
		or_filters=_ELIGIBLE_OR_FILTERS,
		fields=list(_LEG_FIELDS),
		order_by="date desc, name desc",
		limit=0,
	)
	bank_accounts = get_bank_accounts()
	rates = get_rate_table()

	built = []
	summary = {"rows": 0, "transactions": 0, "two_legs": 0, "one_leg": 0, "with_issue": 0}
	missing_accounts = set()
	for cf in rows:
		legs, issue, note = build_transaction_legs(cf, bank_accounts, rates)
		summary["rows"] += 1
		if issue:
			summary["with_issue"] += 1
			if not (bank_accounts.get(cf.bank) or {}).get("account_name"):
				missing_accounts.add(cf.bank)
		else:
			summary["transactions"] += len(legs)
			summary["two_legs" if len(legs) == 2 else "one_leg"] += 1
		if int(only_issues or 0) and not issue:
			continue
		built.append(
			{
				"name": cf.name,
				"date": cf.date,
				"bank": cf.bank,
				"particulars": cf.particulars,
				"amount_with_sign": cf.amount_with_sign,
				"transaction_category": cf.transaction_category,
				"issue": issue,
				"note": note,
				"legs": legs,
			}
		)

	return {
		"summary": summary,
		"missing_bank_accounts": sorted(b for b in missing_accounts if b),
		"total_listed": len(built),
		"rows": built[start : start + page_length],
	}


@frappe.whitelist(methods=["GET"])
def get_import_push_result(import_name: str) -> dict:
	"""After a push: what this import has in Transactions now, and why each
	still-pending Cashflow row was not pushed - for a clear result message."""
	if not frappe.has_permission("Cashflow", "read"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)
	base = {"import_reference": import_name}
	pushed_rows = frappe.get_list(
		"Cashflow", filters={**base, "pushed_to_transaction": 1}, pluck="name", limit=0
	)
	transactions = (
		frappe.db.count("Transactions", {"cashflow_reference": ["in", pushed_rows]}) if pushed_rows else 0
	)

	pending = frappe.get_list(
		"Cashflow",
		filters={**base, "pushed_to_transaction": 0},
		fields=[*_LEG_FIELDS, "mapping_status"],
		limit=0,
	)
	bank_accounts = get_bank_accounts()
	reasons = {
		"unmapped": 0,
		"not_classified": 0,
		"missing_bank_account": 0,
		"check_classification": 0,
		"ready": 0,
	}
	for cf in pending:
		if not (cf.isin or cf.new_mis or cf.type):
			reasons["not_classified"] += 1
			continue
		_legs, issue, _note = build_transaction_legs(cf, bank_accounts)
		if issue and "Bank account not set" in issue:
			reasons["missing_bank_account"] += 1
		elif issue:
			reasons["check_classification"] += 1
		elif cf.mapping_status != "Mapped":
			reasons["unmapped"] += 1
		else:
			reasons["ready"] += 1
	return {
		"pushed_rows": len(pushed_rows),
		"transactions": transactions,
		"pending_rows": len(pending),
		"pending": reasons,
	}
