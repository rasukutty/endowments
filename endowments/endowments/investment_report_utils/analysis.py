"""Step 2 of the report: turn the stored Document Extractions into the figures
snapshot. Pure Python - no AI here, so every total and ratio is reproducible.
"""

import json
import re

import frappe
from frappe.utils import flt, now_datetime

from endowments.endowments.investment_report_utils.extraction import (
	PIPELINE_CATEGORIES,
	POSITION_CATEGORIES,
)

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
POSITION_KEYS = [
	"commitment",
	"drawn_down",
	"undrawn_commitment",
	"distributions",
	"nav",
	"units",
	"nav_per_unit",
]
PERFORMANCE_KEYS = [
	"irr_pct",
	"tvpi",
	"dpi",
	"moic",
	"period_return_pct",
	"benchmark_name",
	"benchmark_return_pct",
]


# ---------------------------------------------------------------------------
# Document selection
# ---------------------------------------------------------------------------


def get_period_documents(financial_year, quarter=None, fund_status=None, funds=None):
	"""Fund Documents in the period, joined with their extraction status."""
	conditions = ["fd.financial_year = %(fy)s"]
	values = {"fy": financial_year}
	if quarter:
		conditions.append("fd.quarter = %(quarter)s")
		values["quarter"] = quarter
	if fund_status and fund_status != "All":
		conditions.append("fd.current_fund_status = %(status)s")
		values["status"] = fund_status
	if funds:
		conditions.append("fd.fund_name in %(funds)s")
		values["funds"] = tuple(funds)

	return frappe.db.sql(
		f"""
		select fd.name, fd.fund_name, fd.category, fd.financial_year, fd.quarter, fd.month,
			fd.calendar_year, fd.current_fund_status, fd.original_filename, fd.file,
			fd.file_extension, fd.asset_head, fd.sub_head, fd.creation,
			de.status as extraction_status, de.extracted_json, de.verified_by, de.error as extraction_error
		from `tabFund Document` fd
		left join `tabDocument Extraction` de on de.fund_document = fd.name
		where {' and '.join(conditions)}
		order by fd.fund_name, fd.category, fd.calendar_year, fd.creation
		""",
		values,
		as_dict=True,
	)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def period_range(financial_year, quarter=None):
	"""Indian financial year: FY2526 = 1 Apr 2025 - 31 Mar 2026.
	Q1 Apr-Jun, Q2 Jul-Sep, Q3 Oct-Dec, Q4 Jan-Mar. Returns (start, end) as
	'YYYY-MM-DD' strings, or (None, None) when the year can't be read."""
	fy = str(financial_year or "").upper().replace("FY", "").strip()
	if len(fy) != 4 or not fy.isdigit():
		return None, None
	start_year = 2000 + int(fy[:2])
	quarters = {
		"Q1": (f"{start_year}-04-01", f"{start_year}-06-30"),
		"Q2": (f"{start_year}-07-01", f"{start_year}-09-30"),
		"Q3": (f"{start_year}-10-01", f"{start_year}-12-31"),
		"Q4": (f"{start_year + 1}-01-01", f"{start_year + 1}-03-31"),
	}
	if quarter in quarters:
		return quarters[quarter]
	return f"{start_year}-04-01", f"{start_year + 1}-03-31"


def _num(v):
	"""Model output -> float or None (handles '1,23,456', '12.5%', '1.3x')."""
	if v is None or isinstance(v, bool):
		return None
	if isinstance(v, (int, float)):
		return float(v)
	s = str(v).replace(",", "").replace("%", "").replace("x", "").replace("₹", "").strip()
	try:
		return float(s)
	except ValueError:
		return None


def _sort_key(doc, data):
	"""Latest document first: the as-of date the model read, else our month/year tags."""
	as_of = (data or {}).get("as_of_date") or ""
	month = MONTHS.index(doc.month) + 1 if doc.month in MONTHS else 0
	tagged = f"{doc.calendar_year or 0:04d}-{month:02d}"
	return (str(as_of), tagged, str(doc.creation))


def _ratio(a, b):
	return round(a / b, 2) if a is not None and b else None


def _dedupe(items, limit):
	seen, out = set(), []
	for item in items:
		key = str(item).strip().lower()
		if key and key not in seen:
			seen.add(key)
			out.append(str(item).strip())
	return out[:limit]


def to_crore(v):
	return None if v is None else round(v / 1e7, 2)


# ---------------------------------------------------------------------------
# Committee scorecard (RAG) - simple, explainable rules so the committee can
# see WHY a fund is flagged. Thresholds are deliberately conservative.
# ---------------------------------------------------------------------------

SCORE_LABELS = {"good": "On track", "warning": "Watch", "critical": "Action needed", "nodata": "No data"}


def assess_fund(row):
	p, m, perf = row["position"], row["metrics"], row["performance"]
	critical, watch = [], []
	tvpi, drawn_pct = m.get("tvpi"), m.get("drawn_pct")
	irr = perf.get("irr_pct")
	excess = None
	if perf.get("period_return_pct") is not None and perf.get("benchmark_return_pct") is not None:
		excess = round(perf["period_return_pct"] - perf["benchmark_return_pct"], 1)
	row["metrics"]["excess_return"] = excess

	if tvpi is not None:
		if tvpi < 0.9:
			critical.append(f"TVPI {tvpi:.2f}x - below money back")
		elif tvpi < 1.1 and (drawn_pct or 0) >= 25:
			watch.append(f"TVPI {tvpi:.2f}x - little value created yet")
	if irr is not None and irr < 0:
		critical.append(f"Reported IRR {irr:.1f}% - negative")
	if excess is not None:
		if excess <= -5:
			critical.append(f"{abs(excess):.1f} pts behind benchmark")
		elif excess < 0:
			watch.append(f"{abs(excess):.1f} pts behind benchmark")
	if drawn_pct is not None and drawn_pct > 100:
		watch.append(f"Drawn {drawn_pct:.0f}% of commitment - check statement")
	if any("could not be read" in w for w in row["warnings"]):
		watch.append("Some documents could not be read")
	if any("low confidence" in w for w in row["warnings"]):
		watch.append("AI reported low confidence on a document")

	has_data = p.get("nav") is not None or irr is not None or tvpi is not None
	if critical:
		status = "critical"
	elif watch:
		status = "warning"
	elif not has_data:
		status = "nodata"
		watch.append("No statement with figures in this period")
	else:
		status = "good"
	reasons = critical + watch
	return {
		"status": status,
		"label": SCORE_LABELS[status],
		"reasons": reasons or ["Performing as expected on the available figures"],
	}


def monthly_activity(transactions):
	"""INR capital calls (out) vs distributions (in) per month, for the chart."""
	months = {}
	for t in transactions:
		if (t.get("currency") or "INR") != "INR" or not t.get("date"):
			continue
		key = str(t["date"])[:7]
		m = months.setdefault(key, {"month": key, "calls": 0.0, "distributions": 0.0})
		if t["type"] in ("Capital Call", "Purchase", "Fee", "Expense", "Tax"):
			m["calls"] += abs(t["amount"])
		elif t["type"] in ("Distribution", "Redemption"):
			m["distributions"] += abs(t["amount"])
	return [months[k] for k in sorted(months)]


TX_OUT = ("Capital Call", "Purchase")  # money we paid into the fund
TX_IN = ("Distribution", "Redemption")  # money the fund paid back to us
TX_COST = ("Fee", "Expense", "Tax")
# Statement lines that are valuations / book entries, not cash movements.
NON_CASH = re.compile(
	r"notional|unreali[sz]ed|revaluation|appreciation|depreciation|mark[- ]to[- ]market|opening balance|closing balance",
	re.I,
)


def tx_type(t):
	"""The AI's transaction type, except valuation / notional lines count as Other."""
	if NON_CASH.search(str(t.get("description") or "")):
		return "Other"
	return t.get("type") or "Other"


# ---------------------------------------------------------------------------
# Our books: the Transaction DocType (entries posted by the accounts team)
# ---------------------------------------------------------------------------

BOOK_TYPES = {  # Transaction.transaction_type -> report type
	"Buy": "Capital Call",
	"Sell": "Redemption",
	"Interest": "Distribution",
	"TDS": "Tax",
	"Expenses": "Expense",
}
_ROMAN = {
	"i": "1",
	"ii": "2",
	"iii": "3",
	"iv": "4",
	"v": "5",
	"vi": "6",
	"vii": "7",
	"viii": "8",
	"ix": "9",
	"x": "10",
}


def fund_key(name):
	"""Normalised fund name, so the books' "Trifecta Venture Debt Fund 2" matches
	the documents' "Trifecta Venture Debt Fund - II"."""
	words = re.sub(r"[^a-z0-9]+", " ", str(name or "").lower()).split()
	return " ".join(_ROMAN.get(w, w) for w in words)


def books_transactions(fund_names, p_start, p_end):
	"""Transaction DocType rows in the period for the given funds.
	Returns (rows, allowed). Uses get_list, so the user's permissions apply."""
	if not frappe.has_permission("Transaction", "read"):
		return [], False
	keys = {fund_key(f): f for f in fund_names}
	filters = {"transaction_date": ["between", [p_start, p_end]]} if p_start else {}
	out = []
	for r in frappe.get_list(
		"Transaction",
		filters=filters,
		fields=[
			"name",
			"fund_name",
			"transaction_date",
			"transaction_type",
			"total_cost",
			"value_at_cost",
			"quantity",
			"unit_cost",
			"cashflow_reference",
			"sub_cat",
		],
		order_by="transaction_date asc",
		limit_page_length=0,
	):
		fund = keys.get(fund_key(r.fund_name))
		amount = _num(r.total_cost) if r.total_cost not in (None, "") else _num(r.value_at_cost)
		if not fund or not amount:
			continue
		desc = r.transaction_type or "Entry"
		if r.quantity:
			desc += f" · {r.quantity:,.2f} units"
		if r.cashflow_reference:
			desc += f" · {r.cashflow_reference}"
		out.append(
			{
				"fund_name": fund,
				"date": str(r.transaction_date) if r.transaction_date else None,
				"type": BOOK_TYPES.get(r.transaction_type, "Other"),
				"amount": abs(amount),
				"description": desc,
				"currency": "INR",
				"source": r.name,
				"source_kind": "Books",
			}
		)
	return out, True


def reconcile(fund_names, book_tx, stmt_tx):
	"""Per fund: net cash flow in our books vs in the fund statements."""
	books = {c["fund_name"]: c for c in fund_cashflows(book_tx) if c["currency"] == "INR"}
	stmts = {c["fund_name"]: c for c in fund_cashflows(stmt_tx) if c["currency"] == "INR"}
	rows = []
	for f in sorted(fund_names):
		b, st = books.get(f), stmts.get(f)
		if not b and not st:
			continue
		diff = (b["net"] if b else 0) - (st["net"] if st else 0)
		if not b:
			status, label = "warning", "Missing in books"
		elif not st:
			status, label = "nodata", "No statement entries"
		elif abs(diff) <= max(1000.0, 0.005 * max(abs(b["net"]), abs(st["net"]))):
			status, label = "good", "Matches"
		else:
			status, label = "critical", "Differs"
		rows.append(
			{
				"fund_name": f,
				"status": status,
				"label": label,
				"books_count": b["count"] if b else 0,
				"books_net": b["net"] if b else None,
				"books_calls": b["calls"] if b else None,
				"books_received": (b["distributions"] + b["redemptions"]) if b else None,
				"statement_count": st["count"] if st else 0,
				"statement_net": st["net"] if st else None,
				"statement_calls": st["calls"] if st else None,
				"statement_received": (st["distributions"] + st["redemptions"]) if st else None,
				"difference": diff if b and st else None,
			}
		)
	return rows


def fund_cashflows(transactions):
	"""Per fund (and currency) cash-flow summary of the period's transactions.
	net = money back to us - money paid out (positive = net inflow)."""
	rows = {}
	for t in transactions:
		r = rows.setdefault(
			(t["fund_name"], t.get("currency") or "INR"),
			{
				"fund_name": t["fund_name"],
				"currency": t.get("currency") or "INR",
				"calls": 0.0,
				"distributions": 0.0,
				"redemptions": 0.0,
				"fees": 0.0,
				"other": 0.0,
				"count": 0,
				"first_date": None,
				"last_date": None,
			},
		)
		a = abs(t["amount"])
		if t["type"] in TX_OUT:
			r["calls"] += a
		elif t["type"] == "Distribution":
			r["distributions"] += a
		elif t["type"] == "Redemption":
			r["redemptions"] += a
		elif t["type"] in TX_COST:
			r["fees"] += a
		else:
			r["other"] += a
		r["count"] += 1
		d = str(t.get("date") or "")[:10] or None
		if d:
			r["first_date"] = min(r["first_date"] or d, d)
			r["last_date"] = max(r["last_date"] or d, d)
	out = []
	for r in rows.values():
		r["net"] = r["distributions"] + r["redemptions"] - r["calls"] - r["fees"]
		out.append(r)
	return sorted(
		out, key=lambda r: (r["currency"] != "INR", -(r["calls"] + r["distributions"] + r["redemptions"]))
	)


def cashflow_totals(rows):
	totals = {}
	for r in rows:
		t = totals.setdefault(
			r["currency"],
			{k: 0.0 for k in ("calls", "distributions", "redemptions", "fees", "other", "net")}
			| {"count": 0},
		)
		for k in ("calls", "distributions", "redemptions", "fees", "other", "net", "count"):
			t[k] += r[k]
	return totals


# ---------------------------------------------------------------------------
# Snapshot
# ---------------------------------------------------------------------------


def build_snapshot(financial_year, quarter=None, fund_status=None, funds=None):
	docs = get_period_documents(financial_year, quarter, fund_status, funds)
	p_start, p_end = period_range(financial_year, quarter)

	by_fund = {}
	for d in docs:
		data = None
		if d.extraction_status in ("Extracted", "Verified") and d.extracted_json:
			try:
				data = json.loads(d.extracted_json)
			except ValueError:
				data = None
		d["_data"] = data
		by_fund.setdefault(d.fund_name or "(Fund not set)", []).append(d)

	fund_rows, transactions, pipeline, warnings = [], [], [], []

	for fund_name, fdocs in sorted(by_fund.items()):
		status = next((d.current_fund_status for d in fdocs if d.current_fund_status), "")
		with_data = [d for d in fdocs if d._data]
		latest_first = sorted(with_data, key=lambda d: _sort_key(d, d._data), reverse=True)

		row = {
			"fund_name": fund_name,
			"fund_status": status,
			"asset_head": next((d.asset_head for d in fdocs if d.asset_head), ""),
			"sub_head": next((d.sub_head for d in fdocs if d.sub_head), ""),
			"documents": [
				{
					"name": d.name,
					"category": d.category,
					"quarter": d.quarter,
					"file": d.file,
					"filename": d.original_filename,
					"status": d.extraction_status or "Pending",
					"verified": bool(d.verified_by),
				}
				for d in fdocs
			],
			"position": {k: None for k in POSITION_KEYS},
			"position_source": None,
			"as_of_date": None,
			"currency": None,
			"performance": {k: None for k in PERFORMANCE_KEYS},
			"performance_source": None,
			"highlights": [],
			"risks": [],
			"summaries": [],
			"portfolio": {"new_investments": [], "exits": [], "write_downs": [], "top_holdings": []},
			"fund_terms": {},
			"warnings": [],
		}

		# Position: the single latest document that reports the investor's account
		# (statements first). Values are never mixed across documents/dates.
		pos_docs = sorted(
			[
				d
				for d in latest_first
				if any(
					_num((d._data.get("position") or {}).get(k)) is not None
					for k in ("nav", "commitment", "drawn_down")
				)
			],
			key=lambda d: (d.category in POSITION_CATEGORIES, _sort_key(d, d._data)),
			reverse=True,
		)
		if pos_docs:
			src = pos_docs[0]
			pos = src._data.get("position") or {}
			row["position"] = {k: _num(pos.get(k)) for k in POSITION_KEYS}
			row["position_source"] = src.name
			row["as_of_date"] = src._data.get("as_of_date")
			row["currency"] = (src._data.get("currency") or "INR").upper()
		elif status != "Pipeline":
			row["warnings"].append("No statement (CAS/SOA) with investment figures in this period.")

		# Performance: latest document per metric.
		for d in latest_first:
			perf = d._data.get("performance") or {}
			for k in PERFORMANCE_KEYS:
				if row["performance"][k] is None and perf.get(k) not in (None, ""):
					row["performance"][k] = perf.get(k) if k == "benchmark_name" else _num(perf.get(k))
					row["performance_source"] = row["performance_source"] or d.name

		# Qualitative facts from every document, newest first.
		for d in latest_first:
			row["highlights"] += d._data.get("highlights") or []
			row["risks"] += d._data.get("risks") or []
			if d._data.get("summary"):
				row["summaries"].append(
					{"document": d.name, "category": d.category, "text": d._data["summary"]}
				)
			port = d._data.get("portfolio") or {}
			for k in ("new_investments", "exits", "write_downs"):
				row["portfolio"][k] += port.get(k) or []
			if not row["portfolio"]["top_holdings"] and port.get("top_holdings"):
				row["portfolio"]["top_holdings"] = port["top_holdings"][:10]
			for k, v in (d._data.get("fund_terms") or {}).items():
				if v not in (None, "") and k not in row["fund_terms"]:
					row["fund_terms"][k] = v
			if d._data.get("confidence") == "Low":
				row["warnings"].append(
					f"{d.category} {d.name}: model reported low confidence - please verify."
				)

		# Transactions: from statements (CAS / SOA) to avoid double counting the
		# same call reported again in a newsletter or portfolio update. If the
		# fund has no statement with transactions, fall back to any document
		# that lists them (e.g. an AFS / account statement filed elsewhere).
		tx_docs = [
			d for d in latest_first if d.category in POSITION_CATEGORIES and d._data.get("transactions")
		]
		if not tx_docs:
			tx_docs = [d for d in latest_first if d._data.get("transactions")]
		for d in tx_docs:
			for t in d._data.get("transactions") or []:
				amount = _num(t.get("amount"))
				if amount is None:
					continue
				# Statements repeat the whole history - keep only this period's activity.
				tdate = str(t.get("date") or "")[:10]
				if p_start and tdate and not (p_start <= tdate <= p_end):
					continue
				transactions.append(
					{
						"fund_name": fund_name,
						"date": t.get("date"),
						"type": tx_type(t),
						"amount": amount,
						"description": t.get("description") or "",
						"currency": (d._data.get("currency") or "INR").upper(),
						"source": d.name,
						"source_category": d.category,
					}
				)

		row["highlights"] = _dedupe(row["highlights"], 8)
		row["risks"] = _dedupe(row["risks"], 8)
		for k in ("new_investments", "exits", "write_downs"):
			row["portfolio"][k] = _dedupe(row["portfolio"][k], 10)

		# Derived metrics - calculated here, never by the model.
		p = row["position"]
		if p["undrawn_commitment"] is None and p["commitment"] is not None and p["drawn_down"] is not None:
			p["undrawn_commitment"] = p["commitment"] - p["drawn_down"]
		elif None not in (p["undrawn_commitment"], p["commitment"], p["drawn_down"]) and p["commitment"]:
			gap = abs(p["commitment"] - p["drawn_down"] - p["undrawn_commitment"])
			if gap > 0.01 * p["commitment"]:
				row["warnings"].append(
					"Commitment - Drawn does not equal Undrawn in the statement; please check."
				)
		row["metrics"] = {
			"drawn_pct": round(p["drawn_down"] / p["commitment"] * 100, 1)
			if p["commitment"] and p["drawn_down"] is not None
			else None,
			"tvpi": _ratio((p["nav"] or 0) + (p["distributions"] or 0), p["drawn_down"])
			if p["nav"] is not None
			else None,
			"dpi": _ratio(p["distributions"] or 0, p["drawn_down"])
			if p["distributions"] is not None
			else None,
			"gain": ((p["nav"] or 0) + (p["distributions"] or 0) - p["drawn_down"])
			if p["nav"] is not None and p["drawn_down"] is not None
			else None,
		}

		unverified = [d.name for d in with_data if not d.verified_by]
		if unverified:
			row["warnings"].append(f"{len(unverified)} document(s) not yet verified by a person.")
		failed = [d.name for d in fdocs if d.extraction_status == "Failed"]
		if failed:
			row["warnings"].append(f"{len(failed)} document(s) could not be read: {', '.join(failed)}")

		has_pipeline_docs = any(d.category in PIPELINE_CATEGORIES for d in fdocs)
		if status == "Pipeline" or (has_pipeline_docs and not pos_docs):
			pipeline.append(row)
		else:
			fund_rows.append(row)
		warnings += [f"{fund_name}: {w}" for w in row["warnings"]]

	# Portfolio totals, per currency (INR and USD are never added together).
	totals = {}
	for r in fund_rows:
		p = r["position"]
		if p["nav"] is None and p["commitment"] is None:
			continue
		t = totals.setdefault(
			r["currency"] or "INR",
			{
				"commitment": 0.0,
				"drawn_down": 0.0,
				"undrawn_commitment": 0.0,
				"distributions": 0.0,
				"nav": 0.0,
				"fund_count": 0,
			},
		)
		t["fund_count"] += 1
		for k in ("commitment", "drawn_down", "undrawn_commitment", "distributions", "nav"):
			t[k] += p[k] or 0
	for t in totals.values():
		t["tvpi"] = _ratio(t["nav"] + t["distributions"], t["drawn_down"])
		t["dpi"] = _ratio(t["distributions"], t["drawn_down"])
		t["drawn_pct"] = round(t["drawn_down"] / t["commitment"] * 100, 1) if t["commitment"] else None
		t["gain"] = t["nav"] + t["distributions"] - t["drawn_down"]

	# Allocation by asset head (share of NAV, INR only).
	allocation = {}
	for r in fund_rows:
		if (r["currency"] or "INR") == "INR" and r["position"]["nav"]:
			key = r["asset_head"] or "Unclassified"
			allocation[key] = allocation.get(key, 0) + r["position"]["nav"]
	inr_nav = sum(allocation.values())
	allocation_rows = [
		{"asset_head": k, "nav": v, "pct": round(v / inr_nav * 100, 1) if inr_nav else None}
		for k, v in sorted(allocation.items(), key=lambda kv: -kv[1])
	]

	# De-duplicate statement transactions (the same call appears in consecutive statements).
	seen, stmt_tx = set(), []
	for t in transactions:
		key = (t["fund_name"], t["date"], t["type"], round(t["amount"], 0))
		if key not in seen:
			seen.add(key)
			t.setdefault("source_kind", "Statement")
			stmt_tx.append(t)

	# Our books (Transaction DocType) are the primary record of cash movements.
	# Statements are used only for funds with no book entries in the period,
	# and both are compared in the reconciliation table.
	report_funds = [r["fund_name"] for r in fund_rows]
	book_tx, books_allowed = books_transactions(report_funds, p_start, p_end)
	book_funds = {t["fund_name"] for t in book_tx}
	unique_tx = book_tx + [t for t in stmt_tx if t["fund_name"] not in book_funds]
	unique_tx.sort(key=lambda t: (t["date"] or "", t["fund_name"]))
	reconciliation = reconcile(report_funds, book_tx, stmt_tx) if books_allowed else []
	if not books_allowed:
		warnings.append(
			"Transactions from our books (Transaction) were skipped - you do not have permission to read them."
		)
	for rec in reconciliation:
		if rec["status"] == "warning":
			warnings.append(
				f"{rec['fund_name']}: no entries in our books (Transaction) for this period, but the fund statement shows {rec['statement_count']} - books may be behind; statement figures used."
			)
		elif rec["status"] == "critical":
			warnings.append(
				f"{rec['fund_name']}: net cash flow in our books differs from the fund statement - please reconcile."
			)
	cashflows = fund_cashflows(unique_tx)
	tx_summary = {}
	for t in unique_tx:
		s = tx_summary.setdefault(
			f"{t['type']}|{t['currency']}",
			{"type": t["type"], "currency": t["currency"], "count": 0, "amount": 0.0},
		)
		s["count"] += 1
		s["amount"] += abs(t["amount"])

	for r in fund_rows:
		r["score"] = assess_fund(r)
	score_counts = {k: sum(1 for r in fund_rows if r["score"]["status"] == k) for k in SCORE_LABELS}

	status_counts = {}
	for d in docs:
		status_counts[d.extraction_status or "Pending"] = (
			status_counts.get(d.extraction_status or "Pending", 0) + 1
		)

	return {
		"period": {
			"financial_year": financial_year,
			"quarter": quarter or "",
			"label": f"{financial_year} {quarter}".strip() if quarter else f"{financial_year} (full year)",
			"start": p_start,
			"end": p_end,
			"fund_status": fund_status or "All",
		},
		"generated_on": str(now_datetime()),
		"totals": totals,
		"allocation": allocation_rows,
		"funds": fund_rows,
		"pipeline": pipeline,
		"transactions": unique_tx,
		"transaction_summary": sorted(tx_summary.values(), key=lambda s: -s["amount"]),
		"fund_cashflows": cashflows,
		"cashflow_totals": cashflow_totals(cashflows),
		"reconciliation": reconciliation,
		"transaction_sources": {
			"books": len(book_tx),
			"statements": len(unique_tx) - len(book_tx),
			"books_allowed": books_allowed,
		},
		"monthly_activity": monthly_activity(unique_tx),
		"score_counts": score_counts,
		"coverage": {
			"documents": len(docs),
			"funds": len(by_fund),
			"by_status": status_counts,
			"verified": sum(1 for d in docs if d.verified_by),
		},
		"warnings": warnings,
	}


def compact_for_prompt(snapshot):
	"""Smaller view of the snapshot for the narrative model: INR amounts in crore,
	no file paths, transactions summarised. Keeps the prompt cheap and readable."""

	def money(v, cur):
		if v is None:
			return None
		return {"crore": to_crore(v)} if (cur or "INR") == "INR" else {cur: round(v, 2)}

	funds = []
	for r in snapshot["funds"]:
		cur = r["currency"]
		funds.append(
			{
				"fund": r["fund_name"],
				"asset_head": r["asset_head"],
				"as_of": r["as_of_date"],
				"commitment": money(r["position"]["commitment"], cur),
				"drawn": money(r["position"]["drawn_down"], cur),
				"undrawn": money(r["position"]["undrawn_commitment"], cur),
				"distributions": money(r["position"]["distributions"], cur),
				"nav": money(r["position"]["nav"], cur),
				"drawn_pct": r["metrics"]["drawn_pct"],
				"tvpi_calculated": r["metrics"]["tvpi"],
				"dpi_calculated": r["metrics"]["dpi"],
				"reported_performance": {k: v for k, v in r["performance"].items() if v is not None},
				"highlights": r["highlights"],
				"risks": r["risks"],
				"portfolio_changes": r["portfolio"],
				"document_summaries": [s["text"] for s in r["summaries"][:3]],
				"data_warnings": r["warnings"],
				"scorecard": {"status": r["score"]["label"], "reasons": r["score"]["reasons"]},
				"excess_return_vs_benchmark_pts": r["metrics"].get("excess_return"),
			}
		)
	return {
		"period": snapshot["period"],
		"totals": {
			cur: {
				k: (
					to_crore(v)
					if cur == "INR"
					and k
					in ("commitment", "drawn_down", "undrawn_commitment", "distributions", "nav", "gain")
					else v
				)
				for k, v in t.items()
			}
			for cur, t in snapshot["totals"].items()
		},
		"amount_unit_note": "INR amounts are in crore (Rs Cr).",
		"allocation": [
			{"asset_head": a["asset_head"], "pct_of_nav": a["pct"]} for a in snapshot["allocation"]
		],
		"funds": funds,
		"transaction_summary": [
			{**s, "amount": to_crore(s["amount"]) if s["currency"] == "INR" else s["amount"]}
			for s in snapshot["transaction_summary"]
		],
		"cash_flows_by_fund": [
			{
				"fund": c["fund_name"],
				"currency": c["currency"],
				"entries": c["count"],
				**{
					k: (to_crore(c[k]) if c["currency"] == "INR" else round(c[k], 2))
					for k in ("calls", "distributions", "redemptions", "fees", "net")
				},
			}
			for c in snapshot.get("fund_cashflows") or []
		],
		"books_vs_statements": [
			{
				"fund": r["fund_name"],
				"status": r["label"],
				"books_entries": r["books_count"],
				"statement_entries": r["statement_count"],
				"books_net_crore": to_crore(r["books_net"]),
				"statement_net_crore": to_crore(r["statement_net"]),
				"difference_crore": to_crore(r["difference"]),
			}
			for r in snapshot.get("reconciliation") or []
		],
		"cash_flow_note": "Transactions come from our books (Transaction register) where available, otherwise from fund statements. calls = capital called/purchases paid by us; net = distributions + redemptions - calls - fees (positive = net cash back to us).",
		"largest_transactions": [
			{
				"fund": t["fund_name"],
				"date": t["date"],
				"type": t["type"],
				"amount": to_crore(t["amount"]) if t["currency"] == "INR" else t["amount"],
				"currency": t["currency"],
			}
			for t in sorted(snapshot["transactions"], key=lambda t: -abs(t["amount"]))[:15]
		],
		"pipeline": [
			{
				"fund": p["fund_name"],
				"terms": p["fund_terms"],
				"highlights": p["highlights"],
				"risks": p["risks"],
				"summaries": [s["text"] for s in p["summaries"][:2]],
			}
			for p in snapshot["pipeline"]
		],
		"coverage": snapshot["coverage"],
		"scorecard_counts": {SCORE_LABELS[k]: v for k, v in (snapshot.get("score_counts") or {}).items()},
	}


def enrich_snapshot(snapshot):
	"""Fill in fields added after a report was saved (scorecard, monthly
	activity), so older reports still render the full meeting pack."""
	if not snapshot:
		return snapshot
	for r in snapshot.get("funds") or []:
		r.setdefault("metrics", {})
		r.setdefault("warnings", [])
		r.setdefault("performance", {})
		if "score" not in r:
			r["score"] = assess_fund(r)
	if "monthly_activity" not in snapshot:
		snapshot["monthly_activity"] = monthly_activity(snapshot.get("transactions") or [])
	if "fund_cashflows" not in snapshot:
		snapshot["fund_cashflows"] = fund_cashflows(snapshot.get("transactions") or [])
		snapshot["cashflow_totals"] = cashflow_totals(snapshot["fund_cashflows"])
	if "score_counts" not in snapshot:
		snapshot["score_counts"] = {
			k: sum(1 for r in snapshot.get("funds") or [] if r["score"]["status"] == k) for k in SCORE_LABELS
		}
	return snapshot
