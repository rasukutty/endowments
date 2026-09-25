# Copyright (c) 2026, Azim Premji Foundation and contributors
# For license information, please see license.txt
#
# Backend data provider for the MF Fund Level Summary dashboard.
#
#   get_mf_fund_level_summary(...) -> headline money cards (Invested / Received
#       / Value) + three sets of return cards (Fund / Sensex / Benchmark across
#       FYTD, 1yr, 3yr, 5yr, since-inception) + a Fees & Terms table (Total
#       Expenses Ratio and dates, one row per fund).
#   get_mf_filter_options(...) -> distinct values for the dropdowns; Fund Name
#       narrows to the selected primary filters (status/asset type/sub type/
#       benchmark). Also returns the valid End Date bounds.
#
# Money fields (invested_amount, received, value) are stored in RAW RUPEES; the
# frontend divides by 1e7 for the "Show in Crores" toggle.

import json
import frappe
from frappe.utils import flt


DOCTYPE = "MF Fund Level Summary"


def _check_permission():
    if not frappe.has_permission(DOCTYPE, "read"):
        frappe.throw("You are not permitted to view MF data.")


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
                return [str(x).strip() for x in json.loads(v) if str(x).strip()]
            except Exception:
                pass
        if "," in v:
            return [p.strip() for p in v.split(",") if p.strip()]
        return [v] if v else []
    return [str(value).strip()]


def _build_filters(status=None, asset_type=None, asset_sub_type=None,
                   fund_benchmark=None, fund_house=None, fund_name=None,
                   end_date=None):
    filters = {}
    st = _normalize_multiselect(status)
    at = _normalize_multiselect(asset_type)
    ast_ = _normalize_multiselect(asset_sub_type)
    fb = _normalize_multiselect(fund_benchmark)
    fh = _normalize_multiselect(fund_house)
    fn = _normalize_multiselect(fund_name)

    if st:
        filters["current_status"] = ["in", st]
    if at:
        filters["asset_type"] = ["in", at]
    if ast_:
        filters["asset_sub_type"] = ["in", ast_]
    if fb:
        filters["fund_benchmark"] = ["in", fb]
    if fh:
        filters["fund_house"] = ["in", fh]
    if fn:
        filters["fund_name"] = ["in", fn]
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
            "name", "fund_house", "fund_name", "isin", "asset_type",
            "asset_sub_type", "fund_benchmark", "current_status",
            "first_investment", "end_date",
            "invested_amount", "received", "value",
            "fytd_pre_tax", "fytd_average",
            "one_yr_pre_tax", "one_yr_average",
            "three_yr_pre_tax", "three_yr_average",
            "five_yr_pre_tax", "five_yr_average",
            "total_expenses_ratio",
            "fytd_sensex_pre_tax", "fytd_sensex_average",
            "one_yr_sensex_pre_tax", "one_yr_sensex_average",
            "three_yr_sensex_pre_tax", "three_yr_sensex_average",
            "five_yr_sensex_pre_tax", "five_yr_sensex_average",
            "since_inception_sensex_pre_tax", "since_inception_sensex_average",
            "fytd_benchmark_pre_tax", "fytd_benchmark_average",
            "one_yr_benchmark_pre_tax", "one_yr_benchmark_average",
            "three_yr_benchmark_pre_tax", "three_yr_benchmark_average",
            "five_yr_benchmark_pre_tax", "five_yr_benchmark_average",
            "since_inception_benchmark_pre_tax", "since_inception_benchmark_average",
        ],
    )


@frappe.whitelist()
def get_mf_fund_level_summary(status=None, asset_type=None, asset_sub_type=None,
                              fund_benchmark=None, fund_house=None,
                              fund_name=None, end_date=None):
    """Headline money cards + Fund/Sensex/Benchmark return cards + fees table.

    All money sums are RAW RUPEES (frontend applies the Cr toggle).
    Return % = sum(pre_tax) / sum(average) * 100 (weighted), per horizon.
    """
    _check_permission()
    filters = _build_filters(
        status=status, asset_type=asset_type, asset_sub_type=asset_sub_type,
        fund_benchmark=fund_benchmark, fund_house=fund_house,
        fund_name=fund_name, end_date=end_date,
    )
    rows = _fetch(filters)

    # Headline money cards (raw rupees)
    headline = {
        "invested_amount": round(sum(flt(r.get("invested_amount")) for r in rows), 2),
        "received":        round(sum(flt(r.get("received")) for r in rows), 2),
        "value":           round(sum(flt(r.get("value")) for r in rows), 2),
    }

    def _wret(pre_field, avg_field):
        pre = sum(flt(r.get(pre_field)) for r in rows)
        avg = sum(flt(r.get(avg_field)) for r in rows)
        return round(pre / avg * 100.0, 2) if avg else 0.0

    returns = {
        # Fund returns
        "fytd_ret":            _wret("fytd_pre_tax", "fytd_average"),
        "one_yr_ret":          _wret("one_yr_pre_tax", "one_yr_average"),
        "three_yr_ret":        _wret("three_yr_pre_tax", "three_yr_average"),
        "five_yr_ret":         _wret("five_yr_pre_tax", "five_yr_average"),
        # Sensex returns
        "fytd_sensex_ret":     _wret("fytd_sensex_pre_tax", "fytd_sensex_average"),
        "one_yr_sensex_ret":   _wret("one_yr_sensex_pre_tax", "one_yr_sensex_average"),
        "three_yr_sensex_ret": _wret("three_yr_sensex_pre_tax", "three_yr_sensex_average"),
        "five_yr_sensex_ret":  _wret("five_yr_sensex_pre_tax", "five_yr_sensex_average"),
        "since_inception_sensex_ret": _wret("since_inception_sensex_pre_tax", "since_inception_sensex_average"),
        # Benchmark returns
        "fytd_benchmark_ret":     _wret("fytd_benchmark_pre_tax", "fytd_benchmark_average"),
        "one_yr_benchmark_ret":   _wret("one_yr_benchmark_pre_tax", "one_yr_benchmark_average"),
        "three_yr_benchmark_ret": _wret("three_yr_benchmark_pre_tax", "three_yr_benchmark_average"),
        "five_yr_benchmark_ret":  _wret("five_yr_benchmark_pre_tax", "five_yr_benchmark_average"),
        "since_inception_benchmark_ret": _wret("since_inception_benchmark_pre_tax", "since_inception_benchmark_average"),
    }

    # Header chips: earliest First Investment
    first_invs = [r.get("first_investment") for r in rows if r.get("first_investment")]
    first_investment = min(first_invs) if first_invs else None

    # Fees & Terms — one row per fund.
    def _d(v):
        return str(v) if v else ""
    fee_table_rows = []
    for r in sorted(rows, key=lambda x: (x.get("fund_name") or "")):
        fee_table_rows.append({
            "fund_name":            r.get("fund_name") or "",
            "fund_house":           r.get("fund_house") or "",
            "isin":                 r.get("isin") or "",
            "asset_type":           r.get("asset_type") or "",
            "fund_benchmark":       r.get("fund_benchmark") or "",
            "first_investment":     _d(r.get("first_investment")),
            "end_date":             _d(r.get("end_date")),
            "total_expenses_ratio": r.get("total_expenses_ratio"),
        })

    return {
        "headline": headline,
        "returns": returns,
        "fee_table_rows": fee_table_rows,
        "first_investment": str(first_investment) if first_investment else None,
        "row_count": len(rows),
    }


@frappe.whitelist()
def get_mf_filter_options(status=None, asset_type=None, asset_sub_type=None,
                          fund_benchmark=None, fund_house=None, fund_name=None,
                          end_date=None):
    """Cascading dropdown options. Each filter's option list is the distinct
    values from rows matching ALL the OTHER selected filters (its own
    selection is excluded so you can still widen/change it). This makes all
    six filters interdependent. Also returns End Date bounds."""
    _check_permission()

    sel = {
        "current_status": _normalize_multiselect(status),
        "asset_type":     _normalize_multiselect(asset_type),
        "asset_sub_type": _normalize_multiselect(asset_sub_type),
        "fund_benchmark": _normalize_multiselect(fund_benchmark),
        "fund_house":     _normalize_multiselect(fund_house),
        "fund_name":      _normalize_multiselect(fund_name),
    }

    def _filters_excluding(this_field):
        f = {}
        for field, vals in sel.items():
            if field == this_field:
                continue          # exclude own selection so it stays changeable
            if vals:
                f[field] = ["in", vals]
        return f

    def _options_for(field):
        rows = frappe.get_all(DOCTYPE, filters=_filters_excluding(field),
                              fields=[field])
        return sorted({(r.get(field) or "").strip() for r in rows if r.get(field)})

    result = {
        "status":         _options_for("current_status"),
        "asset_type":     _options_for("asset_type"),
        "asset_sub_type": _options_for("asset_sub_type"),
        "fund_benchmark": _options_for("fund_benchmark"),
        "fund_house":     _options_for("fund_house"),
        "fund_name":      _options_for("fund_name"),
    }

    ed_vals = frappe.get_all(DOCTYPE, fields=["end_date"], distinct=True)
    end_dates = sorted({str(v.get("end_date")) for v in ed_vals if v.get("end_date")})
    result["end_dates"] = end_dates
    result["max_end_date"] = end_dates[-1] if end_dates else None
    result["min_end_date"] = end_dates[0] if end_dates else None
    return result