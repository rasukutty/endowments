"""Backend for the Cashflow Home page (page/cashflow_home) - the portal's
landing page. One call returns everything the page shows: headline totals,
the four workflow queues (review / duplicates / unmapped / sync), a monthly
credit-vs-debit trend, a per-bank breakdown and the latest imports.

Totals follow the same rule as the Summary page: confirmed duplicates are
excluded (duplicate_status != 'Confirmed Duplicate').
"""

import frappe
from frappe import _
from frappe.utils import add_months, get_first_day, getdate, nowdate

from endowments.endowments.cashflow_utils.transaction_sync import sync_counts

# Same rule as api.EXCLUDE_DUPLICATE_SQL, written into each query as a fixed
# string (no f-strings in SQL): confirmed duplicates never count in totals.


@frappe.whitelist(methods=["GET"])
def cashflow_home_data():
	if not frappe.has_permission("Cashflow", "read"):
		frappe.throw(_("Not permitted"), frappe.PermissionError)

	totals = frappe.db.sql(
		"""select coalesce(sum(debit_amt), 0) as debit, coalesce(sum(credit_amt), 0) as credit,
			count(name) as cnt, max(date) as last_date
		from `tabCashflow` where duplicate_status != 'Confirmed Duplicate'""",
		as_dict=True,
	)[0]

	queues = {
		"needs_review": frappe.db.count("Cashflow", {"review_status": "Pending"}),
		"potential_duplicates": frappe.db.count("Cashflow", {"duplicate_status": "Potential Duplicate"}),
		"unmapped": frappe.db.count("Cashflow", {"mapping_status": "Unmapped"}),
		"pending_sync": sync_counts().get("pending", 0),
	}

	# Last 6 calendar months, ending with the month of the latest Cashflow
	# date (not today) so an older statement backlog still shows a full trend.
	end = getdate(totals.last_date or nowdate())
	start = get_first_day(add_months(end, -5))
	monthly_rows = frappe.db.sql(
		"""select date_format(date, '%%Y-%%m') as ym,
			coalesce(sum(credit_amt), 0) as credit, coalesce(sum(debit_amt), 0) as debit
		from `tabCashflow`
		where duplicate_status != 'Confirmed Duplicate' and date >= %(start)s and date <= %(end)s
		group by ym order by ym""",
		{"start": start, "end": end},
		as_dict=True,
	)
	by_month = {r.ym: r for r in monthly_rows}
	monthly = []
	for i in range(6):
		d = add_months(start, i)
		ym = d.strftime("%Y-%m")
		r = by_month.get(ym)
		monthly.append(
			{
				"ym": ym,
				"label": d.strftime("%b %y"),
				"credit": float(r.credit) if r else 0.0,
				"debit": abs(float(r.debit)) if r else 0.0,
			}
		)

	banks = frappe.db.sql(
		"""select bank, count(name) as cnt,
			coalesce(sum(credit_amt), 0) as credit, coalesce(sum(debit_amt), 0) as debit
		from `tabCashflow` where duplicate_status != 'Confirmed Duplicate' and ifnull(bank, '') != ''
		group by bank order by cnt desc limit 6""",
		as_dict=True,
	)

	imports = []
	if frappe.has_permission("Bank Statement Import", "read"):
		imports = frappe.get_all(
			"Bank Statement Import",
			fields=[
				"name",
				"title",
				"upload_type",
				"default_bank",
				"status",
				"import_date",
				"total_rows",
				"mapped_count",
				"unmapped_count",
				"pushed_count",
				"creation",
			],
			order_by="creation desc",
			limit=6,
		)

	return {
		"totals": {
			"credit": float(totals.credit),
			"debit": float(totals.debit),
			"net": float(totals.credit) + float(totals.debit),
			"transactions": totals.cnt,
			"last_date": totals.last_date,
		},
		"queues": queues,
		"monthly": monthly,
		"banks": [
			{
				"bank": b.bank,
				"cnt": b.cnt,
				"credit": float(b.credit),
				"debit": float(b.debit),
				"net": float(b.credit) + float(b.debit),
			}
			for b in banks
		],
		"imports": imports,
	}
