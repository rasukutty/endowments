# Copyright (c) 2026, Azim Premji Foundation and contributors
# For license information, please see license.txt
#
# Individual Fund Analysis & Performance — backend for the `fund-analysis` page.
#
# Every number comes from the SAME engine as the Endowment Dashboard
# drilldown: get_closing_rows() (which runs execute() and is cached for the
# same filters). So a fund's value / XIRR / returns here match the drilldown
# row exactly. Funds held by several entities are combined with the report's
# own weighting rules (Σ gain ÷ Σ average investment), and per-entity
# figures are returned alongside.

import frappe
from frappe.utils import flt, getdate

from endowments.endowments.report.transaction_report.transaction_report import (
    get_closing_rows,
)

# Field names on the report's closing rows.
_SUM_FIELDS = (
    "closing_value", "avg_investment", "pre_tax_return", "post_tax_return",
    "unrealised_profit", "realised_profit", "realised_income", "notional_profit",
    "tax_liability", "total_investment", "total_return", "total_return_post_tax",
    "sensex_pre_tax_return", "sensex_avg", "sensex_outperformance",
    "quantity_with_sign",
)


def _check_permission():
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("You are not permitted to view endowment data.")


def _rows(start_date, end_date, category, entity, type, new_mis, sub_cat, fund_name):
    """The drilldown's rows for these filters (cached by get_closing_rows)."""
    return get_closing_rows(
        start_date=start_date, end_date=end_date,
        category=category, entity=entity, type=type,
        new_mis=new_mis, sub_cat=sub_cat, fund_name=fund_name,
    ) or []


def _is_detail(r):
    """A real position row: a fund's Closing row (indent 1) or one of its
    transactions (indent 2). NOTE: the report marks Closing rows as tree
    PARENTS (is_group=1), so is_group can't be used to spot subtotals —
    the asset-class subtotals are the indent-0 rows, plus the grand total."""
    if r.get("_is_total") or r.get("indent") == 0:
        return False
    isin = (r.get("isin") or "").strip()
    return bool(isin) and isin.upper() != "TOTAL"


def _is_closing(r):
    return _is_detail(r) and (r.get("transaction_type") or "").strip().lower() == "closing"


def _f(v):
    try:
        return flt(v)
    except Exception:
        return 0.0


def _combine(closing_rows):
    """Combine one or more closing rows (e.g. a fund held by APT and TAPT)
    using the report's weighting: percentages are Σ(gain)/Σ(avg)."""
    s = {k: sum(_f(r.get(k)) for r in closing_rows) for k in _SUM_FIELDS}
    avg = s["avg_investment"]
    pre_pct = (s["pre_tax_return"] / avg * 100) if avg else 0.0
    post_pct = (s["post_tax_return"] / avg * 100) if avg else 0.0
    # Same rule as the report's Grand Total: only meaningful above ₹100 avg.
    sensex_pct = (s["sensex_pre_tax_return"] / s["sensex_avg"] * 100) if s["sensex_avg"] > 100 else 0.0
    # XIRR doesn't add across positions; weight each entity's XIRR by its
    # average investment (exact when the fund sits in one entity).
    w = sum(abs(_f(r.get("avg_investment"))) for r in closing_rows)
    xirr = (sum(_f(r.get("xirr_percent")) * abs(_f(r.get("avg_investment"))) for r in closing_rows) / w) if w else (
        _f(closing_rows[0].get("xirr_percent")) if closing_rows else 0.0)
    cost = s["total_investment"]
    return {
        **{k: round(v, 2) for k, v in s.items()},
        "pre_tax_return_pct": round(pre_pct, 2),
        "post_tax_return_pct": round(post_pct, 2),
        "xirr_percent": round(xirr, 2),
        "sensex_return_pct": round(sensex_pct, 2),
        "alpha_bps": round((pre_pct - sensex_pct) * 100) if sensex_pct else None,
        "value_to_cost": round(s["closing_value"] / cost, 3) if cost else None,
    }


# ----------------------------------------------------------------------
#  Fund universe (screener)
# ----------------------------------------------------------------------
@frappe.whitelist()
def get_fund_universe(start_date=None, end_date=None, category=None, entity=None,
                      type=None, new_mis=None, sub_cat=None, fund_name=None):
    """All funds in the current filter scope, combined across entities,
    ranked by closing value — powers the screener list and portfolio weight."""
    _check_permission()
    rows = _rows(start_date, end_date, category, entity, type, new_mis, sub_cat, fund_name)

    by_fund = {}
    for r in rows:
        if not _is_closing(r):
            continue
        fn = (r.get("fund_name") or r.get("isin") or "").strip()
        by_fund.setdefault(fn, []).append(r)

    funds = []
    for fn, crs in by_fund.items():
        c = _combine(crs)
        first = crs[0]
        funds.append({
            "fund_name": fn,
            "isins": sorted({(x.get("isin") or "").strip() for x in crs if x.get("isin")}),
            "entities": sorted({(x.get("entity") or "").strip() for x in crs if x.get("entity")}),
            "asset_group": first.get("new_mis1") or "",
            "asset_class": first.get("new_mis") or "",
            "sub_asset_class": first.get("sub_cat") or "",
            "closing_value": c["closing_value"],
            "avg_investment": c["avg_investment"],
            "xirr_percent": c["xirr_percent"],
            "pre_tax_return_pct": c["pre_tax_return_pct"],
            "pre_tax_return": c["pre_tax_return"],
        })

    total = sum(f["closing_value"] for f in funds)
    funds.sort(key=lambda f: f["closing_value"], reverse=True)
    for i, f in enumerate(funds, start=1):
        f["rank"] = i
        f["weight_pct"] = round(f["closing_value"] / total * 100, 2) if total else 0.0

    return {
        "funds": funds,
        "total_value": round(total, 2),
        "fund_count": len(funds),
        "start_date": str(getdate(start_date)) if start_date else None,
        "end_date": str(getdate(end_date)) if end_date else None,
    }


# ----------------------------------------------------------------------
#  Single fund analysis
# ----------------------------------------------------------------------
@frappe.whitelist()
def get_fund_analysis(fund=None, start_date=None, end_date=None, category=None,
                      entity=None, type=None, new_mis=None, sub_cat=None,
                      fund_name=None):
    """KPIs, per-entity split, transaction ledger, cash-flow series and
    valuation history for one fund, within the current filters."""
    _check_permission()
    fund = (fund or "").strip()
    if not fund:
        frappe.throw("Select a fund.")

    # Rows for the whole filtered universe (cached) — gives the fund's own
    # rows AND the portfolio total for weight/rank, in one call.
    rows = _rows(start_date, end_date, category, entity, type, new_mis, sub_cat, fund_name)

    universe_close = {}
    fund_closing, fund_txns = [], []
    for r in rows:
        if not _is_detail(r):
            continue
        fn = (r.get("fund_name") or r.get("isin") or "").strip()
        if _is_closing(r):
            universe_close[fn] = universe_close.get(fn, 0.0) + _f(r.get("closing_value"))
        if fn != fund:
            continue
        if _is_closing(r):
            fund_closing.append(r)
        else:
            fund_txns.append(r)

    if not fund_closing and not fund_txns:
        frappe.throw(f"No data for “{fund}” in the selected period and filters.")

    kpi = _combine(fund_closing) if fund_closing else _combine([])
    total = sum(universe_close.values())
    ranked = sorted(universe_close.items(), key=lambda x: x[1], reverse=True)
    rank = next((i for i, (n, _) in enumerate(ranked, start=1) if n == fund), None)
    kpi["weight_pct"] = round(kpi["closing_value"] / total * 100, 2) if total else 0.0
    kpi["rank"] = rank
    kpi["rank_of"] = len(ranked)

    # Per-entity breakdown.
    entities = []
    for r in sorted(fund_closing, key=lambda x: _f(x.get("closing_value")), reverse=True):
        entities.append({
            "entity": r.get("entity") or "", "isin": r.get("isin") or "",
            "closing_value": round(_f(r.get("closing_value")), 2),
            "avg_investment": round(_f(r.get("avg_investment")), 2),
            "xirr_percent": round(_f(r.get("xirr_percent")), 2),
            "pre_tax_return_pct": round(_f(r.get("pre_tax_return_pct")), 2),
            "post_tax_return_pct": round(_f(r.get("post_tax_return_pct")), 2),
            "quantity": round(_f(r.get("quantity_with_sign")), 4),
        })

    # Transaction ledger + derived series.
    ledger, monthly = [], {}
    first_date = None
    for t in sorted(fund_txns, key=lambda x: str(x.get("transaction_date") or "")):
        d = t.get("transaction_date")
        ttype = (t.get("transaction_type") or "").strip()
        val = _f(t.get("value_with_sign"))
        ledger.append({
            "date": str(d or ""), "type": ttype, "entity": t.get("entity") or "",
            "isin": t.get("isin") or "",
            "quantity": round(_f(t.get("quantity_with_sign")), 4),
            "value": round(val, 2),
        })
        if d and ttype.lower() != "opening":
            dd = getdate(d)
            first_date = dd if (first_date is None or dd < first_date) else first_date
            key = f"{dd.year:04d}-{dd.month:02d}"
            m = monthly.setdefault(key, {"month": key, "outflow": 0.0, "inflow": 0.0})
            if val < 0:
                m["outflow"] += val
            else:
                m["inflow"] += val

    cash_flows, cum = [], 0.0
    for key in sorted(monthly):
        m = monthly[key]
        cum += m["outflow"] + m["inflow"]
        cash_flows.append({"month": key, "outflow": round(m["outflow"], 2),
                           "inflow": round(m["inflow"], 2), "cumulative": round(cum, 2)})

    first_closing = fund_closing[0] if fund_closing else (fund_txns[0] if fund_txns else {})
    end = getdate(end_date) if end_date else None
    holding_days = (end - first_date).days if (end and first_date) else None

    return {
        "fund": fund,
        "header": {
            "asset_group": first_closing.get("new_mis1") or "",
            "asset_class": first_closing.get("new_mis") or "",
            "sub_asset_class": first_closing.get("sub_cat") or "",
            "isins": sorted({e["isin"] for e in entities if e["isin"]}) or
                     sorted({x["isin"] for x in ledger if x["isin"]}),
            "entities": [e["entity"] for e in entities],
            "first_txn_date": str(first_date) if first_date else None,
            "holding_days": holding_days,
            "txn_count": len([x for x in ledger if x["type"].lower() != "opening"]),
        },
        "kpi": kpi,
        "entities": entities,
        "ledger": ledger,
        "cash_flows": cash_flows,
        "valuation": _valuation_history(fund_closing or fund_txns, start_date, end_date),
        "start_date": str(getdate(start_date)) if start_date else None,
        "end_date": str(getdate(end_date)) if end_date else None,
    }


# ----------------------------------------------------------------------
#  Valuation / NAV history (case-insensitive table resolution)
# ----------------------------------------------------------------------
def _table(doctype_lower):
    """Actual table name for a DocType, matched case-insensitively — avoids
    the lowercase-vs-ProperCase table errors on case-sensitive MariaDB."""
    try:
        row = frappe.db.sql("SELECT name FROM `tabDocType` WHERE LOWER(name)=%s LIMIT 1",
                            (doctype_lower,))
    except Exception:
        return None
    if not row or "`" in row[0][0]:
        return None
    return f"tab{row[0][0]}"


def _sample(points, max_points=180):
    """Thin a long series to ~max_points, always keeping the last point."""
    if len(points) <= max_points:
        return points
    step = len(points) / float(max_points)
    out = [points[int(i * step)] for i in range(max_points)]
    if out[-1] is not points[-1]:
        out.append(points[-1])
    return out


def _valuation_history(rows, start_date, end_date):
    """NAV (mutual funds) or periodic valuation (AIF / other investments)
    for the fund's first position. Never raises — returns {} on any issue
    so the rest of the page still renders."""
    if not rows:
        return {}
    r0 = rows[0]
    isin = (r0.get("isin") or "").strip()
    ent = (r0.get("entity") or "").strip()
    sd = getdate(start_date) if start_date else None
    ed = getdate(end_date) if end_date else None
    if not (isin and ent and sd and ed):
        return {}

    try:
        t = frappe.get_all("Transactions", filters={"isin": isin, "entity": ent},
                           fields=["ticker", "conc"], limit_page_length=20)
    except Exception:
        t = []
    ticker = next(((x.ticker or "").strip().upper() for x in t if x.ticker), "")
    conc = next(((x.conc or "").strip().upper() for x in t if x.conc), "")

    try:
        if ticker:
            tab = _table("mutual fund prices")
            if tab:
                pts = frappe.db.sql(f"""
                    SELECT date, price FROM `{tab}`
                    WHERE UPPER(fund_name)=%s AND date BETWEEN %s AND %s
                    ORDER BY date ASC""", (ticker, sd, ed), as_dict=True)
                if pts:
                    return {"kind": "NAV", "source": "Mutual fund prices",
                            "points": _sample([{"date": str(p.date), "value": flt(p.price)} for p in pts])}
        if conc:
            tv, ta = _table("aif value"), _table("aif")
            if tv and ta:
                pts = frappe.db.sql(f"""
                    SELECT v.date, v.value FROM `{tv}` v JOIN `{ta}` a ON v.AIF = a.name
                    WHERE UPPER(a.conc)=%s AND v.date BETWEEN %s AND %s
                    ORDER BY v.date ASC""", (conc, sd, ed), as_dict=True)
                if pts:
                    return {"kind": "Valuation", "source": "AIF value",
                            "points": [{"date": str(p.date), "value": flt(p.value)} for p in pts]}
        tv, ti = _table("other investment value"), _table("other investment")
        if tv and ti:
            pts = frappe.db.sql(f"""
                SELECT v.date, v.value FROM `{tv}` v JOIN `{ti}` i ON v.other_investment = i.name
                WHERE UPPER(i.isin)=%s AND UPPER(i.entity)=%s AND v.date BETWEEN %s AND %s
                ORDER BY v.date ASC""", (isin.upper(), ent.upper(), sd, ed), as_dict=True)
            if pts:
                return {"kind": "Valuation", "source": "Other investment value",
                        "points": [{"date": str(p.date), "value": flt(p.value)} for p in pts]}
    except Exception:
        frappe.log_error(frappe.get_traceback(), "Fund analysis: valuation history")
    return {}