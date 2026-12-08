"""
Server-side API for the daily Bloomberg -> `mutual fund prices` sync.

Bloomberg (BLPAPI) only works on the PC where the Bloomberg Terminal is
logged in, so the fetch itself runs there (see scripts/bloomberg_mf_sync.py).
That script talks to this module over the Frappe REST API:

    GET  /api/method/endowments.utils.bloomberg_prices.get_bloomberg_tickers
    POST /api/method/endowments.utils.bloomberg_prices.upsert_mutual_fund_prices

`mutual fund prices.fund_name` holds the Bloomberg ticker (e.g. "SENSEXT Index",
"XYZFUND IN Equity") - the Transaction report matches it against
Transaction.ticker, so prices must be stored under exactly that ticker.
"""

import json

import frappe
from frappe.utils import flt, getdate

PRICE_DOCTYPE = "mutual fund prices"

# Benchmark series the Transaction report reads from the price table
# (see transaction_report.py: normalize_key("SENSEXT Index")).
ALWAYS_INCLUDE = ["SENSEXT Index"]


def _check_permission(ptype):
	if not frappe.has_permission(PRICE_DOCTYPE, ptype):
		frappe.throw(f"Not permitted to {ptype} {PRICE_DOCTYPE}", frappe.PermissionError)


def _clean_ticker(value):
	return " ".join((value or "").split())


@frappe.whitelist(methods=["GET"])
def get_bloomberg_tickers():
	"""
	Tickers the sync script should fetch, with the latest stored price date.

	Sources (deduplicated, case-insensitive):
	  - tickers already present in `mutual fund prices`
	  - Transaction.ticker
	  - ISIN Ticker.ticker
	  - ALWAYS_INCLUDE benchmarks
	"""
	_check_permission("read")

	last_dates = {}
	for row in frappe.db.sql(
		f"SELECT fund_name, MAX(`date`) AS last_date FROM `tab{PRICE_DOCTYPE}` GROUP BY fund_name",
		as_dict=True,
	):
		t = _clean_ticker(row.fund_name)
		if t:
			last_dates[t.upper()] = (t, row.last_date)

	candidates = list(ALWAYS_INCLUDE)
	candidates += frappe.get_all(
		"Transaction", filters={"ticker": ["is", "set"]}, pluck="ticker", distinct=True
	)
	candidates += frappe.get_all("ISIN Ticker", filters={"ticker": ["is", "set"]}, pluck="ticker")

	for c in candidates:
		t = _clean_ticker(c)
		if t and t.upper() not in last_dates:
			last_dates[t.upper()] = (t, None)

	return sorted(
		({"ticker": t, "last_date": str(d) if d else None} for t, d in last_dates.values()),
		key=lambda r: r["ticker"].upper(),
	)


@frappe.whitelist(methods=["POST"])
def upsert_mutual_fund_prices(rows):
	"""
	Insert or update prices. `rows` is a list (or JSON string) of
	{"date": "YYYY-MM-DD", "fund_name": "<Bloomberg ticker>", "price": <float>}.

	Idempotent: an existing (date, fund_name) row is updated only if the price
	changed, otherwise skipped - so re-running a day never creates duplicates.
	"""
	_check_permission("create")
	_check_permission("write")

	if isinstance(rows, str):
		rows = json.loads(rows)
	if not isinstance(rows, list):
		frappe.throw("rows must be a list")
	if len(rows) > 20000:
		frappe.throw("Too many rows in one call (max 20000); send in smaller batches")

	# Validate + normalise; last value wins for duplicates within the payload.
	incoming = {}
	errors = []
	for i, r in enumerate(rows):
		try:
			ticker = _clean_ticker(r.get("fund_name"))
			if not ticker:
				raise ValueError("fund_name missing")
			if r.get("price") in (None, ""):
				raise ValueError("price missing")
			d = getdate(r.get("date"))
			incoming[(ticker.upper(), d)] = (ticker, d, flt(r.get("price")))
		except Exception as e:
			errors.append({"row": i, "error": str(e)})

	inserted = updated = unchanged = 0
	if incoming:
		dates = [k[1] for k in incoming]
		existing = {}
		for ex in frappe.db.sql(
			f"""SELECT name, fund_name, `date`, price FROM `tab{PRICE_DOCTYPE}`
			    WHERE `date` BETWEEN %s AND %s AND UPPER(fund_name) IN %s""",
			(min(dates), max(dates), tuple({k[0] for k in incoming})),
			as_dict=True,
		):
			existing.setdefault((_clean_ticker(ex.fund_name).upper(), getdate(ex.date)), ex)

		for key, (ticker, d, price) in incoming.items():
			ex = existing.get(key)
			if ex is None:
				frappe.get_doc(
					{"doctype": PRICE_DOCTYPE, "date": d, "fund_name": ticker, "price": price}
				).insert()
				inserted += 1
			elif abs(flt(ex.price) - price) > 1e-9:
				frappe.db.set_value(PRICE_DOCTYPE, ex.name, "price", price)
				updated += 1
			else:
				unchanged += 1

		frappe.db.commit()

	result = {"inserted": inserted, "updated": updated, "unchanged": unchanged, "errors": errors}
	frappe.logger("bloomberg_prices").info(f"upsert_mutual_fund_prices: {result}")
	return result
