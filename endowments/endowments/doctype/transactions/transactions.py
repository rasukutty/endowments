# Copyright (c) 2025, apf and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document
from frappe.utils import flt

# Literal "no value" placeholders used in isin / fund_name / new_mis instead
# of leaving them blank (same list as the Transaction doctype and
# bank_statement_matching.py).
_PLACEHOLDER_VALUES = {"0", "NA", "N/A", "NIL", "NONE", "-", "--", "NULL"}


def _clean(value):
	value = (value or "").strip()
	return value if value and value.upper() not in _PLACEHOLDER_VALUES else None


def unit_cost_for(total_cost, quantity):
	"""Unit Cost = Total Cost / Quantity (both as positive magnitudes, as
	stored in existing Transactions). None when there is no quantity, e.g.
	the bank-account leg or an Interest row."""
	quantity = abs(flt(quantity))
	if not quantity:
		return None
	return abs(flt(total_cost)) / quantity


class Transactions(Document):
	def validate(self):
		self.set_unit_cost()

	def set_unit_cost(self):
		"""Unit Cost is worked out, not entered: Total Cost / Quantity. It is
		(re)set on a new record, when blank, or when Quantity or Total Cost
		changes - so older records whose Unit Cost is a market price (bonds
		quoted per 100 of face value) keep it unless those numbers change."""
		if not flt(self.quantity):
			return
		changed = (
			self.is_new()
			or not flt(self.unit_cost)
			or self.has_value_changed("quantity")
			or self.has_value_changed("total_cost")
		)
		if changed:
			self.unit_cost = unit_cost_for(self.total_cost, self.quantity)


# Related transactions are those of the same holding: same ISIN + Entity,
# the key every report groups by (transaction_report.py: key = (isin, entity)).
# Bank-statement rows often have no ISIN ("NA"); those are grouped by their
# classification instead - same New MIS + Sub Category + Entity (e.g.
# Interbank > FT from HDFC), which is how they're summarised elsewhere.
_RELATED_LIMIT = 20000
_RECENT_ROWS = 15


@frappe.whitelist(methods=["GET"])
def get_related_transactions(name: str | int) -> dict:
	"""For the Transactions form's "Related transactions" panel.

	- cashflow_entry: when the record was pushed from a Cashflow row, that
	  row and every Transaction created from it (the investment + bank
	  account pair) - the same view as the preview shown before pushing.
	- the holding summary: every Transaction of the same holding, summed per
	  Transaction Type, plus the latest few rows.

	Permission-aware: the record itself must be readable, and related rows
	come through frappe.get_list."""
	doc = frappe.get_doc("Transactions", name)
	doc.check_permission("read")
	return {**_holding_summary(doc), "cashflow_entry": _cashflow_entry(doc)}


def _cashflow_entry(doc):
	"""The Cashflow row this Transaction was pushed from, and all the
	Transactions created from it (investment first, then the bank account)."""
	ref = doc.get("cashflow_reference")
	if not ref:
		return None
	legs = frappe.get_list(
		"Transactions",
		filters={"cashflow_reference": ref},
		fields=[
			"name",
			"transaction_date",
			"fund_name",
			"isin",
			"entity",
			"new_mis",
			"sub_cat",
			"transaction_type",
			"quantity",
			"unit_cost",
			"value_at_cost",
			"total_cost",
		],
		order_by="creation asc",
		limit=20,
	)
	for leg in legs:
		leg["side"] = "Bank account" if leg.new_mis == "Bank" else "Investment"
	legs.sort(key=lambda leg: leg["side"] == "Bank account")

	cashflow = {"name": ref}
	if frappe.has_permission("Cashflow", "read", doc=ref) and frappe.db.exists("Cashflow", ref):
		cashflow.update(
			frappe.db.get_value(
				"Cashflow",
				ref,
				["date", "bank", "particulars", "amount_with_sign", "transaction_category"],
				as_dict=True,
			)
		)
	return {"cashflow": cashflow, "legs": legs}


def _holding_summary(doc):
	entity = doc.entity if doc.entity else ["is", "not set"]
	if _clean(doc.isin):
		basis = "isin"
		filters = {"isin": doc.isin, "entity": entity}
	elif _clean(doc.new_mis) and _clean(doc.sub_cat):
		basis = "category"
		filters = {"new_mis": doc.new_mis, "sub_cat": doc.sub_cat, "entity": entity}
	else:
		return {"holding": None}

	rows = frappe.get_list(
		"Transactions",
		filters=filters,
		fields=[
			"name",
			"transaction_date",
			"transaction_type",
			"quantity",
			"unit_cost",
			"value_at_cost",
			"total_cost",
			"fund_name",
			"isin",
			"entity",
			"new_mis",
			"sub_cat",
		],
		order_by="transaction_date desc, name desc",
		limit=_RELATED_LIMIT,
	)

	by_type = {}
	for r in rows:
		t = (r.transaction_type or "").strip() or "(No type)"
		s = by_type.setdefault(
			t, {"type": t, "count": 0, "total_cost": 0.0, "value_at_cost": 0.0, "quantity": 0.0}
		)
		s["count"] += 1
		s["total_cost"] += float(r.total_cost or 0)
		s["value_at_cost"] += float(r.value_at_cost or 0)
		s["quantity"] += float(r.quantity or 0)

	return {
		"basis": basis,
		"holding": {
			"isin": doc.isin if basis == "isin" else None,
			"new_mis": doc.new_mis if basis == "category" else None,
			"sub_cat": doc.sub_cat if basis == "category" else None,
			"entity": doc.entity,
			"fund_name": _clean(doc.fund_name),
		},
		"count": len(rows),
		"capped": len(rows) >= _RELATED_LIMIT,
		"net_value_at_cost": sum(float(r.value_at_cost or 0) for r in rows),
		"by_type": sorted(by_type.values(), key=lambda x: (-x["count"], x["type"])),
		"recent": _recent_with_current(rows, doc.name),
	}


def _recent_with_current(rows, current):
	"""The latest rows, always including the record being viewed so it can be
	highlighted in the panel even when it's older than the latest few."""
	recent = rows[:_RECENT_ROWS]
	if not any(str(r.name) == str(current) for r in recent):
		match = next((r for r in rows if str(r.name) == str(current)), None)
		if match:
			recent = [*recent[: _RECENT_ROWS - 1], match]
	return recent


# Data fields shown as filters on the Transactions list that get a dropdown
# of their existing values (transactions_list.js). Allowlist: only these.
FILTER_OPTION_FIELDS = (
	"entity",
	"type",
	"new_mis1",
	"new_mis",
	"sub_cat",
	"fund_name",
	"conc",
	"transaction_type",
	"transaction_category",
)
_MAX_OPTIONS = 2000


@frappe.whitelist(methods=["GET"])
def get_filter_options() -> dict:
	"""Distinct existing values for the list's filter dropdowns. Uses
	frappe.get_list, so it only returns values from Transactions the user may
	read."""
	if not frappe.has_permission("Transactions", "read"):
		frappe.throw(frappe._("Not permitted"), frappe.PermissionError)
	out = {}
	for field in FILTER_OPTION_FIELDS:
		values = frappe.get_list(
			"Transactions",
			filters={field: ["is", "set"]},
			fields=[field],
			group_by=field,
			order_by=f"{field} asc",
			limit=_MAX_OPTIONS,
			pluck=field,
		)
		out[field] = [v for v in values if v and str(v).strip()]
	return out
