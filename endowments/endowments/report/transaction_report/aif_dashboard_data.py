# Copyright (c) 2026, Azim Premji Foundation and contributors
# For license information, please see license.txt
#
# Backend data provider for the AIF Dashboard page.
#
#   get_aif_dashboard(...)     -> headline cards + "Commit by Category" +
#                                 "AUM by Asset Class" bar charts
#   get_fund_level_summary(...) -> headline cards + ratio cards (FYTD/1yr/3yr/
#                                  5yr/since-inception returns, DPI/RVPI/TVPI)
#
# All amounts are stored in the "AIF Fund Level Summary" DocType. The frontend
# displays everything in Crores (Cr.); we divide raw rupee sums by 1e7 unless
# the source values are already in Cr. (see _CR_DIVISOR note below).

import json
import frappe
from frappe.utils import flt, getdate, nowdate


DOCTYPE = "AIF fund level summary"

# The stored Commit / DD / Received / Value / Bal Commit are captured in raw
# rupees. The dashboard shows "(Cr.)", so divide by 1e7 (1 crore = 10^7).
_CR_DIVISOR = 1e7


def _to_cr(value):
    return flt(value) / _CR_DIVISOR if _CR_DIVISOR else flt(value)


def _check_permission():
    """Access control for all AIF dashboard endpoints.

    Every whitelisted method here returns endowment/AIF financial data, so
    each must verify the caller has read permission on the underlying
    DocType. Without this, any authenticated user could pull the data via
    /api/method/... regardless of role.
    """
    if not frappe.has_permission(DOCTYPE, "read"):
        frappe.throw("You are not permitted to view AIF data.")


def _normalize_multiselect(value):
    """Accept a JSON string, list, comma string, or single value -> list."""
    if value is None or value == "":
        return []
    if isinstance(value, (list, tuple)):
        return [str(v).strip() for v in value if str(v).strip()]
    if isinstance(value, str):
        v = value.strip()
        if v.startswith("["):
            try:
                parsed = json.loads(v)
                return [str(x).strip() for x in parsed if str(x).strip()]
            except Exception:
                pass
        if "," in v:
            return [p.strip() for p in v.split(",") if p.strip()]
        return [v] if v else []
    return [str(value).strip()]


def _build_filters(status=None, asset_type=None, asset_sub_type=None,
                   fund_group=None, fund_name=None, category=None,
                   end_date=None):
    """Map the dashboard's dropdown selections to Frappe query filters."""
    filters = {}
    st = _normalize_multiselect(status)
    at = _normalize_multiselect(asset_type)
    ast_ = _normalize_multiselect(asset_sub_type)
    fg = _normalize_multiselect(fund_group)
    fn = _normalize_multiselect(fund_name)
    cat = _normalize_multiselect(category)

    if st:
        filters["current_status"] = ["in", st]
    if at:
        filters["asset_type"] = ["in", at]
    if ast_:
        filters["asset_sub_type"] = ["in", ast_]
    if fg:
        filters["fund_group"] = ["in", fg]
    if fn:
        filters["name_of_aif"] = ["in", fn]
    if cat:
        filters["category"] = ["in", cat]
    # End Date filter: funds whose end_date is on or before the selected date.
    if end_date:
        ed = str(end_date).strip()
        if ed:
            filters["end_date"] = ["<=", ed]
    return filters


def _fetch(filters):
    return frappe.get_all(
        DOCTYPE,
        filters=filters,
        fields=[
            "name", "fund_group", "name_of_aif", "asset_type", "asset_sub_type",
            "current_status", "category", "first_dd", "end_date",
            "commit", "dd", "received", "value", "bal_commit",
            "fytd_pre_tax", "fytd_average",
            "one_yr_pre_tax", "one_yr_average",
            "three_yr_pre_tax", "three_yr_average",
            "five_yr_pre_tax", "five_yr_average",
            "since_inception_pre_tax", "since_inception_average",
            "sensex_pre_tax", "sensex_average",
            "fytd_sensex_pre_tax", "fytd_sensex_average",
            "one_yr_sensex_pre_tax", "one_yr_sensex_average",
            "three_yr_sensex_pre_tax", "three_yr_sensex_average",
            "five_yr_sensex_pre_tax", "five_yr_sensex_average",
            "since_inception_sensex_pre_tax", "since_inception_sensex_average",
            "first_close_date", "final_close_date",
            "commitment_close_date", "fund_closure_date",
            "hurdle_rate", "carry_age", "management_fees",
            "operating_expenses", "set_up_fees",
        ],
    )


def _headline_cards(rows):
    """Row 1 cards shared by both tabs (sum of the money columns).

    Returns RAW rupee sums; the frontend decides whether to show full numbers
    or divide by 1e7 for crores (Cr toggle), like the MIS dashboard.
    """
    total_commit   = sum(flt(r.get("commit")) for r in rows)
    total_dd       = sum(flt(r.get("dd")) for r in rows)
    total_received = sum(flt(r.get("received")) for r in rows)
    total_value    = sum(flt(r.get("value")) for r in rows)
    total_bal      = sum(flt(r.get("bal_commit")) for r in rows)
    return {
        "total_commitment":     round(total_commit, 2),
        "total_drawdown":       round(total_dd, 2),
        "total_received":       round(total_received, 2),
        "balance_commitment":   round(total_bal, 2),
        "current_value":        round(total_value, 2),
    }


@frappe.whitelist()
def get_aif_dashboard(status=None, asset_class=None, fund_group=None,
                      fund_name=None, end_date=None,
                      asset_sub_type=None, category=None):
    """AIF Dashboard tab: headline cards + two bar charts.

    - Commit by Category (Cr.): sum(commit) grouped by `category`, desc.
    - AUM by Asset Class (Cr.): sum(value) grouped by `asset_type`, desc.
    """
    # Note: the tab's "Asset Class" dropdown maps to `asset_type` here.
    _check_permission()
    filters = _build_filters(
        status=status, asset_type=asset_class,
        asset_sub_type=asset_sub_type, category=category,
        fund_group=fund_group, fund_name=fund_name,
        end_date=end_date,
    )
    rows = _fetch(filters)

    # --- TEMP DEBUG: detect mixed units in the commit column ---
    try:
        cvals = sorted(flt(r.get("commit")) for r in rows)
        _mn = cvals[0] if cvals else 0
        _mx = cvals[-1] if cvals else 0
        _samp = [(r.get("name_of_aif"), r.get("commit"), r.get("received"),
                  r.get("value")) for r in rows[:8]]
        frappe.log_error(
            title="AIF DEBUG units",
            message=(f"n={len(rows)} commit_min={_mn} commit_max={_mx}\n"
                     f"sum_commit={sum(cvals)}\n"
                     f"sample(name,commit,received,value)={_samp}")
        )
    except Exception:
        pass
    # --- END TEMP DEBUG ---

    headline = _headline_cards(rows)

    # Commit by Category
    commit_by_cat = {}
    for r in rows:
        cat = (r.get("category") or "Uncategorized").strip() or "Uncategorized"
        commit_by_cat[cat] = commit_by_cat.get(cat, 0.0) + flt(r.get("commit"))
    commit_by_category = sorted(
        [{"label": k, "value": round(v, 2)} for k, v in commit_by_cat.items()],
        key=lambda x: x["value"], reverse=True,
    )

    # AUM (current value) by Asset Class
    aum_by_ac = {}
    for r in rows:
        ac = (r.get("asset_type") or "Others").strip() or "Others"
        aum_by_ac[ac] = aum_by_ac.get(ac, 0.0) + flt(r.get("value"))
    aum_by_asset_class = sorted(
        [{"label": k, "value": round(v, 2)} for k, v in aum_by_ac.items()],
        key=lambda x: x["value"], reverse=True,
    )

    return {
        "headline": headline,
        "commit_by_category": commit_by_category,
        "aum_by_asset_class": aum_by_asset_class,
        "row_count": len(rows),
    }


@frappe.whitelist()
def get_fund_level_summary(asset_type=None, asset_sub_type=None,
                           fund_group=None, fund_name=None, end_date=None,
                           status=None, category=None):
    """Fund Level Summary tab: headline cards (row 2) + return/ratio cards.

    Returns (row 3): weighted % = sum(pre_tax) / sum(average) * 100
        FYTD, 1yr, 3yr, 5yr, since-inception.
    Ratios (row 4):
        DPI  = received / dd
        RVPI = value / dd
        TVPI = (received + value) / dd
    Also surfaces First DD (earliest) and Category for the header chips.
    """
    _check_permission()
    filters = _build_filters(
        asset_type=asset_type, asset_sub_type=asset_sub_type,
        fund_group=fund_group, fund_name=fund_name,
        end_date=end_date, status=status, category=category,
    )
    rows = _fetch(filters)

    headline = _headline_cards(rows)

    def _weighted_return(pre_field, avg_field):
        # sum(pre_tax) / sum(average) * 100  — matches the sheet's ratio of
        # aggregated pre-tax gain over aggregated average investment.
        pre = sum(flt(r.get(pre_field)) for r in rows)
        avg = sum(flt(r.get(avg_field)) for r in rows)
        return round((pre / avg * 100.0), 2) if avg else 0.0

    def _weighted_return_fallback(pre_field, avg_field, fb_pre, fb_avg):
        """Weighted return, falling back to fb_* fields when the primary pair
        sums to zero (e.g. the dedicated column isn't populated yet)."""
        pre = sum(flt(r.get(pre_field)) for r in rows)
        avg = sum(flt(r.get(avg_field)) for r in rows)
        if avg:
            return round(pre / avg * 100.0, 2)
        # fall back to the general sensex benchmark fields
        fpre = sum(flt(r.get(fb_pre)) for r in rows)
        favg = sum(flt(r.get(fb_avg)) for r in rows)
        return round(fpre / favg * 100.0, 2) if favg else 0.0

    returns = {
        "fytd_ret":            _weighted_return("fytd_pre_tax", "fytd_average"),
        "one_yr_ret":          _weighted_return("one_yr_pre_tax", "one_yr_average"),
        "three_yr_ret":        _weighted_return("three_yr_pre_tax", "three_yr_average"),
        "five_yr_ret":         _weighted_return("five_yr_pre_tax", "five_yr_average"),
        "since_inception_ret": _weighted_return("since_inception_pre_tax", "since_inception_average"),
        "sensex_ret":          _weighted_return("sensex_pre_tax", "sensex_average"),
        "sensex_since_inception_ret": _weighted_return_fallback(
            "since_inception_sensex_pre_tax", "since_inception_sensex_average",
            "sensex_pre_tax", "sensex_average"),
        "fytd_sensex_ret":     _weighted_return("fytd_sensex_pre_tax", "fytd_sensex_average"),
        "one_yr_sensex_ret":   _weighted_return("one_yr_sensex_pre_tax", "one_yr_sensex_average"),
        "three_yr_sensex_ret": _weighted_return("three_yr_sensex_pre_tax", "three_yr_sensex_average"),
        "five_yr_sensex_ret":  _weighted_return("five_yr_sensex_pre_tax", "five_yr_sensex_average"),
    }

    # DPI / RVPI / TVPI use aggregated money columns
    total_dd       = sum(flt(r.get("dd")) for r in rows)
    total_received = sum(flt(r.get("received")) for r in rows)
    total_value    = sum(flt(r.get("value")) for r in rows)

    ratios = {
        "dpi":  round(total_received / total_dd, 2) if total_dd else 0.0,
        "rvpi": round(total_value / total_dd, 2) if total_dd else 0.0,
        "tvpi": round((total_received + total_value) / total_dd, 2) if total_dd else 0.0,
    }

    # Header chips: earliest First DD + Category (if a single one selected)
    first_dds = [r.get("first_dd") for r in rows if r.get("first_dd")]
    first_dd = min(first_dds) if first_dds else None
    cats = sorted({(r.get("category") or "").strip() for r in rows if r.get("category")})
    category_label = cats[0] if len(cats) == 1 else ("All" if not cats else "Multiple")

    # Fees & Terms — one row per fund with all term/date columns.
    def _d(v):
        return str(v) if v else ""
    fee_table_rows = []
    for r in sorted(rows, key=lambda x: (x.get("name_of_aif") or "")):
        fee_table_rows.append({
            "fund_name":            r.get("name_of_aif") or "",
            "first_close_date":     _d(r.get("first_close_date")),
            "final_close_date":     _d(r.get("final_close_date")),
            "commitment_close_date": _d(r.get("commitment_close_date")),
            "fund_closure_date":    _d(r.get("fund_closure_date")),
            "first_dd":             _d(r.get("first_dd")),
            "management_fees":      (r.get("management_fees") or "").strip(),
            "set_up_fees":          (r.get("set_up_fees") or "").strip(),
            "operating_expenses":   (r.get("operating_expenses") or "").strip(),
            "hurdle_rate":          (r.get("hurdle_rate") or "").strip(),
            "carry_age":            (r.get("carry_age") or "").strip(),
        })

    return {
        "headline": headline,
        "returns": returns,
        "ratios": ratios,
        "fee_table_rows": fee_table_rows,
        "first_dd": str(first_dd) if first_dd else None,
        "category": category_label,
        "row_count": len(rows),
    }


@frappe.whitelist()
def get_aif_filter_options(status=None, asset_type=None, asset_sub_type=None,
                           category=None, fund_group=None, fund_name=None):
    """Distinct values for the dashboard dropdowns, built as a filter chain:

        Status, Asset Type, Category   -> always the full list (top-level axes)
        Asset Sub Type                 -> narrowed by Status / Asset Type / Category
        Fund Group                     -> narrowed by the above + Asset Sub Type
        Fund Name                      -> narrowed by the above + Fund Group

    i.e. picking a parent (e.g. Asset Type, or Fund Group) narrows the
    options offered for its child (Asset Sub Type, or Fund Name). Also
    returns the valid End Date(s) — the last uploaded data date — since all
    other dates auto-consolidate.
    """
    _check_permission()

    def _distinct_all(field):
        vals = frappe.get_all(DOCTYPE, fields=[field], distinct=True)
        return sorted({(v.get(field) or "").strip() for v in vals if v.get(field)})

    def _distinct_filtered(field, filters):
        vals = frappe.get_all(DOCTYPE, filters=filters, fields=[field], distinct=True)
        return sorted({(v.get(field) or "").strip() for v in vals if v.get(field)})

    st = _normalize_multiselect(status)
    at = _normalize_multiselect(asset_type)
    ast_ = _normalize_multiselect(asset_sub_type)
    cat = _normalize_multiselect(category)
    fg = _normalize_multiselect(fund_group)

    # Top-level axes — always the full list.
    status_opts = _distinct_all("current_status")
    asset_type_opts = _distinct_all("asset_type")
    category_opts = _distinct_all("category")

    # Asset Sub Type depends on Status / Asset Type / Category.
    sub_type_filters = {}
    if st:
        sub_type_filters["current_status"] = ["in", st]
    if at:
        sub_type_filters["asset_type"] = ["in", at]
    if cat:
        sub_type_filters["category"] = ["in", cat]
    asset_sub_type_opts = _distinct_filtered("asset_sub_type", sub_type_filters)

    # Fund Group depends on the above plus the selected Asset Sub Type.
    group_filters = dict(sub_type_filters)
    if ast_:
        group_filters["asset_sub_type"] = ["in", ast_]
    fund_group_opts = _distinct_filtered("fund_group", group_filters)

    # Fund Name depends on all of the above plus the selected Fund Group.
    name_filters = dict(group_filters)
    if fg:
        name_filters["fund_group"] = ["in", fg]
    fund_name_opts = _distinct_filtered("name_of_aif", name_filters)

    # Valid End Dates. end_date is a datetime.date (NOT a string) so it has no
    # .strip() — handle it separately from the text fields above.
    ed_vals = frappe.get_all(DOCTYPE, fields=["end_date"], distinct=True)
    end_dates = sorted({str(v.get("end_date")) for v in ed_vals if v.get("end_date")})
    max_end_date = end_dates[-1] if end_dates else None
    min_end_date = end_dates[0] if end_dates else None

    return {
        "status":         status_opts,
        "asset_type":     asset_type_opts,
        "asset_sub_type": asset_sub_type_opts,
        "category":       category_opts,
        "fund_group":     fund_group_opts,
        "fund_name":      fund_name_opts,
        "end_dates":      end_dates,
        "max_end_date":   max_end_date,
        "min_end_date":   min_end_date,
    }

# ======================================================================
#  AIF EQUITY PUBLIC MARKET — pivot report (3rd dashboard tab)
#
#  Rows    : Name of AIF and/or Portfolio Company (chosen by drag & drop on
#            the frontend; whichever is not a Row is offered as a filter).
#            Pivoting happens client-side, so re-arranging rows needs no
#            server round-trip.
#  Columns : Indian financial year (Apr–Mar) > Q1..Q4, limited to the quarters
#            that fall between Start Date and End Date
#  Values  : SUM(Portfolio Wgt) — the frontend displays it as a percentage
# ======================================================================
import re

# market key (sent by the dashboard tab) -> DocType name, lower-cased.
# Only these keys are accepted, so the client can never pick an arbitrary table.
_EQ_MARKETS = {
    "public":  "aif equity public market",
    "private": "aif equity private equity market",
    "debt":    "aif equity debt market",
}

# logical key -> (field label as created in the DocType, default fieldname)
_EQ_FIELDS = {
    "name_of_aif":       ("name of aif", "name_of_aif"),
    "portfolio_company": ("portfolio company", "portfolio_company"),
    "portfolio_wgt":     ("portfolio wgt", "portfolio_wgt"),
    "date":              ("date", "date"),
}
_EQ_DIMENSIONS = ("name_of_aif", "portfolio_company")
_IDENT = re.compile(r"^[a-z0-9_]+$")


def _eq_doctype(market="public"):
    """Resolve the market's DocType by its actual stored name, matched
    case-insensitively (so 'AIF equity debt market' and 'AIF Equity Debt
    Market' both work — MariaDB on Linux is case-sensitive)."""
    lower = _EQ_MARKETS.get((market or "public").strip().lower())
    if not lower:
        frappe.throw("Unknown AIF equity market.")
    row = frappe.db.sql(
        "SELECT name FROM `tabDocType` WHERE LOWER(name) = %s LIMIT 1",
        (lower,),
    )
    if not row:
        frappe.throw(f"DocType '{lower.title()}' not found. Run bench migrate.")
    name = row[0][0]
    if "`" in name:
        frappe.throw("Invalid DocType name.")
    return name


def _eq_fieldmap(dt):
    """Map logical keys to real fieldnames, matched by field label first
    (so a fieldname like 'portfolio_weight' still resolves)."""
    meta = frappe.get_meta(dt)
    by_label = {(df.label or "").strip().lower(): df.fieldname
                for df in meta.fields if df.fieldname}
    names = {df.fieldname for df in meta.fields}
    out = {}
    for key, (label, default) in _EQ_FIELDS.items():
        fn = by_label.get(label) or (default if default in names else None)
        if not fn or not _IDENT.match(fn):
            frappe.throw(f"Field '{label.title()}' not found on DocType {dt}.")
        out[key] = fn
    return out


def _eq_check_permission(dt):
    if not frappe.has_permission(dt, "read"):
        frappe.throw("You are not permitted to view AIF equity data.")


def _fy_start(d):
    return d.year if d.month >= 4 else d.year - 1


def _fy_label(y):
    return f"{y}-{str(y + 1)[-2:]}"


def _fy_quarter(d):
    # Apr-Jun=Q1, Jul-Sep=Q2, Oct-Dec=Q3, Jan-Mar=Q4
    return ((d.month - 4) % 12) // 3 + 1


def _eq_min_max(dt, fm):
    row = frappe.db.sql(f"SELECT MIN(`{fm['date']}`), MAX(`{fm['date']}`) FROM `tab{dt}`")
    mn, mx = (row[0] if row else (None, None))
    return (getdate(mn) if mn else None), (getdate(mx) if mx else None)


def _eq_date_range(dt, fm, start_date, end_date):
    """Selected range, defaulting to financial-year-to-date of the latest data."""
    _mn, mx = _eq_min_max(dt, fm)
    end = getdate(end_date) if end_date else (mx or getdate(nowdate()))
    start = getdate(start_date) if start_date else getdate(f"{_fy_start(end)}-04-01")
    if start > end:
        start, end = end, start
    return start, end


def _eq_periods(start, end):
    """Ordered [{fy:'2024-25', quarters:[1,2,3,4]}, ...] covering start..end."""
    y, q = _fy_start(start), _fy_quarter(start)
    last = (_fy_start(end), _fy_quarter(end))
    periods = []
    guard = 0
    while (y, q) <= last and guard < 400:
        label = _fy_label(y)
        if not periods or periods[-1]["fy"] != label:
            periods.append({"fy": label, "quarters": []})
        periods[-1]["quarters"].append(q)
        q += 1
        if q > 4:
            q, y = 1, y + 1
        guard += 1
    return periods


def _eq_selected(name_of_aif, portfolio_company):
    return {
        "name_of_aif": _normalize_multiselect(name_of_aif),
        "portfolio_company": _normalize_multiselect(portfolio_company),
    }


@frappe.whitelist()
def get_aif_equity_pivot(start_date=None, end_date=None, name_of_aif=None,
                         portfolio_company=None, market="public"):
    """Portfolio weights aggregated to (dimensions, FY, quarter) for the
    client-side pivot, plus the FY/quarter column layout."""
    dt = _eq_doctype(market)
    _eq_check_permission(dt)
    fm = _eq_fieldmap(dt)
    start, end = _eq_date_range(dt, fm, start_date, end_date)

    filters = {fm["date"]: ["between", [start, end]]}
    for key, vals in _eq_selected(name_of_aif, portfolio_company).items():
        if vals:
            filters[fm[key]] = ["in", vals]

    raw = frappe.get_all(
        dt, filters=filters,
        fields=[fm[k] for k in _EQ_DIMENSIONS] + [fm["portfolio_wgt"], fm["date"]],
        limit_page_length=0,
    )

    agg = {}
    for r in raw:
        d = r.get(fm["date"])
        if not d:
            continue
        d = getdate(d)
        dims = tuple((str(r.get(fm[k]) or "").strip() or "(blank)") for k in _EQ_DIMENSIONS)
        key = dims + (_fy_label(_fy_start(d)), _fy_quarter(d))   # (..., fy, q)
        agg[key] = agg.get(key, 0.0) + flt(r.get(fm["portfolio_wgt"]))

    records = []
    for key, w in agg.items():
        n = len(_EQ_DIMENSIONS)
        rec = {k: key[i] for i, k in enumerate(_EQ_DIMENSIONS)}
        rec.update({"fy": key[n], "q": key[n + 1], "w": round(w, 6)})
        records.append(rec)

    return {
        "records": records,
        "periods": _eq_periods(start, end),
        "start_date": str(start),
        "end_date": str(end),
        "row_count": len(raw),
    }


@frappe.whitelist()
def get_aif_equity_filter_options(name_of_aif=None, portfolio_company=None,
                                  start_date=None, end_date=None, market="public"):
    """Cascading options: each filter lists the values present in rows that
    match all the OTHER selections (and the date range, when given)."""
    dt = _eq_doctype(market)
    _eq_check_permission(dt)
    fm = _eq_fieldmap(dt)
    sel = _eq_selected(name_of_aif, portfolio_company)

    date_filter = {}
    if start_date and end_date:
        s, e = getdate(start_date), getdate(end_date)
        if s > e:
            s, e = e, s
        date_filter = {fm["date"]: ["between", [s, e]]}

    def _options_for(field):
        f = dict(date_filter)
        for k, vals in sel.items():
            if k != field and vals:
                f[fm[k]] = ["in", vals]
        rows = frappe.get_all(dt, filters=f, fields=[fm[field]],
                              distinct=True, limit_page_length=0)
        return sorted({str(r.get(fm[field]) or "").strip()
                       for r in rows if r.get(fm[field])})

    mn, mx = _eq_min_max(dt, fm)
    default_end = mx or getdate(nowdate())
    return {
        "name_of_aif": _options_for("name_of_aif"),
        "portfolio_company": _options_for("portfolio_company"),
        "min_date": str(mn) if mn else None,
        "max_date": str(mx) if mx else None,
        "default_start": f"{_fy_start(default_end)}-04-01",
        "default_end": str(default_end),
    }