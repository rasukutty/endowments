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
from frappe.utils import flt


DOCTYPE = "AIF fund level summary"

# The stored Commit / DD / Received / Value / Bal Commit are captured in the
# same unit as your source sheet. The dashboard shows "(Cr.)". If your stored
# values are already in Crores, keep _CR_DIVISOR = 1. If they are raw rupees,
# set it to 1e7. Adjust once to match your data.
_CR_DIVISOR = 1.0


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
            "first_close_date", "final_close_date",
            "commitment_close_date", "fund_closure_date",
            "hurdle_rate", "carry_age", "management_fees",
            "operating_expenses", "set_up_fees",
        ],
    )


def _headline_cards(rows):
    """Row 1 cards shared by both tabs (sum of the money columns)."""
    total_commit   = sum(flt(r.get("commit")) for r in rows)
    total_dd       = sum(flt(r.get("dd")) for r in rows)
    total_received = sum(flt(r.get("received")) for r in rows)
    total_value    = sum(flt(r.get("value")) for r in rows)
    total_bal      = sum(flt(r.get("bal_commit")) for r in rows)
    return {
        "total_commitment":     round(_to_cr(total_commit)),
        "total_drawdown":       round(_to_cr(total_dd)),
        "total_received":       round(_to_cr(total_received)),
        "balance_commitment":   round(_to_cr(total_bal)),
        "current_value":        round(_to_cr(total_value)),
    }


@frappe.whitelist()
def get_aif_dashboard(status=None, asset_class=None, fund_group=None,
                      fund_name=None, end_date=None):
    """AIF Dashboard tab: headline cards + two bar charts.

    - Commit by Category (Cr.): sum(commit) grouped by `category`, desc.
    - AUM by Asset Class (Cr.): sum(value) grouped by `asset_type`, desc.
    """
    # Note: the tab's "Asset Class" dropdown maps to `asset_type` here.
    _check_permission()
    filters = _build_filters(
        status=status, asset_type=asset_class,
        fund_group=fund_group, fund_name=fund_name,
        end_date=end_date,
    )
    rows = _fetch(filters)

    headline = _headline_cards(rows)

    # Commit by Category
    commit_by_cat = {}
    for r in rows:
        cat = (r.get("category") or "Uncategorized").strip() or "Uncategorized"
        commit_by_cat[cat] = commit_by_cat.get(cat, 0.0) + flt(r.get("commit"))
    commit_by_category = sorted(
        [{"label": k, "value": round(_to_cr(v))} for k, v in commit_by_cat.items()],
        key=lambda x: x["value"], reverse=True,
    )

    # AUM (current value) by Asset Class
    aum_by_ac = {}
    for r in rows:
        ac = (r.get("asset_type") or "Others").strip() or "Others"
        aum_by_ac[ac] = aum_by_ac.get(ac, 0.0) + flt(r.get("value"))
    aum_by_asset_class = sorted(
        [{"label": k, "value": round(_to_cr(v))} for k, v in aum_by_ac.items()],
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
                           fund_group=None, fund_name=None, end_date=None):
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
        end_date=end_date,
    )
    rows = _fetch(filters)

    headline = _headline_cards(rows)

    def _weighted_return(pre_field, avg_field):
        # sum(pre_tax) / sum(average) * 100  — matches the sheet's ratio of
        # aggregated pre-tax gain over aggregated average investment.
        pre = sum(flt(r.get(pre_field)) for r in rows)
        avg = sum(flt(r.get(avg_field)) for r in rows)
        return round((pre / avg * 100.0), 2) if avg else 0.0

    returns = {
        "fytd_ret":            _weighted_return("fytd_pre_tax", "fytd_average"),
        "one_yr_ret":          _weighted_return("one_yr_pre_tax", "one_yr_average"),
        "three_yr_ret":        _weighted_return("three_yr_pre_tax", "three_yr_average"),
        "five_yr_ret":         _weighted_return("five_yr_pre_tax", "five_yr_average"),
        "since_inception_ret": _weighted_return("since_inception_pre_tax", "since_inception_average"),
        "sensex_ret":          _weighted_return("sensex_pre_tax", "sensex_average"),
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

    # Fee / term tables — distinct text values across the filtered funds.
    def _distinct_values(field):
        seen = []
        for r in rows:
            v = (r.get(field) or "").strip()
            if v and v not in seen:
                seen.append(v)
        return seen

    fee_tables = {
        "hurdle_rate":        _distinct_values("hurdle_rate"),
        "carry_age":          _distinct_values("carry_age"),
        "management_fees":    _distinct_values("management_fees"),
        "operating_expenses": _distinct_values("operating_expenses"),
        "set_up_fees":        _distinct_values("set_up_fees"),
    }

    return {
        "headline": headline,
        "returns": returns,
        "ratios": ratios,
        "fee_tables": fee_tables,
        "first_dd": str(first_dd) if first_dd else None,
        "category": category_label,
        "row_count": len(rows),
    }


@frappe.whitelist()
def get_aif_filter_options():
    """Distinct values for the dashboard dropdowns."""
    _check_permission()
    def _distinct(field):
        vals = frappe.get_all(DOCTYPE, fields=[field], distinct=True)
        out = sorted({(v.get(field) or "").strip() for v in vals if v.get(field)})
        return out

    return {
        "status":        _distinct("current_status"),
        "asset_type":    _distinct("asset_type"),
        "asset_sub_type": _distinct("asset_sub_type"),
        "fund_group":    _distinct("fund_group"),
        "fund_name":     _distinct("name_of_aif"),
        "category":      _distinct("category"),
    }