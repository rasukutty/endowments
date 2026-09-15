# from numpy import isin
import frappe
from frappe.utils import data, getdate, flt
from collections import defaultdict
from math import isclose
import math
from datetime import datetime, time
from decimal import Decimal, getcontext
from babel.numbers import format_currency, format_decimal
from collections import defaultdict, deque
getcontext().prec = 12  # High precision for XIRR

def normalize_key(s):
    return (s or "").strip().upper()

def parse_date(date_str):
    if isinstance(date_str, datetime):
        return date_str
    for fmt in ("%d-%m-%Y", "%d-%m-%Y %H:%M:%S", "%Y-%m-%d", "%Y-%m-%d %H:%M:%S"):
        try:
            return datetime.strptime(str(date_str), fmt)
        except Exception:
            continue
    try:
        return getdate(date_str)
    except Exception:
        return None

def to_date(d):
    if isinstance(d, datetime):
        return d.date()
    return d

def xirr(cash_flows, dates, guess=0.1, tol=1e-6, max_iter=100):
    if len(cash_flows) != len(dates):
        raise ValueError("cash_flows and dates must have the same length")
    if len(cash_flows) < 1:
        return 0

    def xnpv(rate):
        d0 = dates[0]
        return sum([
            cf / (1 + rate) ** ((d - d0).days / 365.0)
            for cf, d in zip(cash_flows, dates)
        ])

    rate = guess
    for _ in range(max_iter):
        f_value = xnpv(rate)
        f_deriv = (xnpv(rate + tol) - f_value) / tol
        if f_deriv == 0:
            return None
        new_rate = rate - f_value / f_deriv
        # Prevent invalid IRR region (< -100%)
        if new_rate <= -0.999999:
            new_rate = -0.999999
        if isclose(new_rate, rate, rel_tol=tol):
            return new_rate
        rate = new_rate
    return None

def calculate_xirr(cash_flows):
    if not cash_flows or len(cash_flows) < 1:
        return 0
    amounts = [cf[1] for cf in cash_flows]
    dates = [to_date(getdate(cf[0])) for cf in cash_flows]
    try:
        result = xirr(amounts, dates)
        return result if result is not None else 0
    except Exception:
        return 0

def calculate_xirr_nt(cash_flows):
    if not cash_flows or len(cash_flows) < 1:
        return 0
    amounts = [cf[1] for cf in cash_flows]
    # frappe.log_error(title="amount", message=f"Calculating XIRR with Cash Flows: {cash_flows}")
    dates = [to_date(getdate(cf[0])) for cf in cash_flows]
    # frappe.log_error(title="dates", message=f"Dates for XIRR: {dates}")    
    try:
        result = xirr(amounts, dates)
        # frappe.log_error(title="results", message=f"Calculated XIRR: {result}")
        return result if result is not None else 0
    except Exception:
        return 0
    


def execute(filters=None):
    filters = filters or {}
    view_type = (filters.get("view_type") or "Detailed").strip()
    start_date = to_date(getdate(filters.get("start_date")))
    end_date = to_date(getdate(filters.get("end_date")))
    show_closing_only = filters.get("show_closing_only") or 0

    fund_name_filter_list = filters.get("fund_name") or []   # from report
    sub_cat_filter_list = filters.get("sub_cat") or []       # from report
    # NEW — add these four lines
    category_filter_list = filters.get("category") or []
    entity_filter_list = filters.get("entity") or []
    type_filter_list = filters.get("type") or []
    new_mis_filter_list = filters.get("new_mis") or []
    isin_filter_list = []

    # --- If both filters are empty, stop early or restrict scope ---
    # if not fund_name_filter_list and not sub_cat_filter_list:
    #     frappe.msgprint("Please select at least one Fund Name or Sub Category before running the report.", indicator='red', title='Error')
    # --- Collect ISINs from Fund Name selections ---
    if fund_name_filter_list:
        isin_records = frappe.get_all(
            "Transactions",
            filters={"fund_name": ["in", fund_name_filter_list]},
            fields=["isin"]
        )
        isin_filter_list.extend([rec.isin for rec in isin_records if rec.isin])

    # --- Collect ISINs from Sub-Cat selections ---
    if sub_cat_filter_list:
        isin_records_from_subcat = frappe.get_all(
            "Fund Name",
            filters={"sub_cat": ["in", sub_cat_filter_list]},
            fields=["isin"]
        )
        isin_filter_list.extend([rec.isin for rec in isin_records_from_subcat if rec.isin])

    # --- Remove duplicates (union of both lists) ---
    isin_filter_list = list(set(isin_filter_list))
    # rows_filters dict — add these four if blocks
    
    # --- Build filters for frappe.get_all ---
    rows_filters = {
        "transaction_date": ["<=", to_date(getdate(filters.get("end_date")))]
    }

    # if isin_filter_list:
    #     rows_filters["isin"] = ["in", isin_filter_list]
    # rows_filters dict — add these four if blocks
    if fund_name_filter_list:
        rows_filters["fund_name"] = ["in", fund_name_filter_list]
    if sub_cat_filter_list:
        rows_filters["sub_cat"] = ["in", sub_cat_filter_list]
    if category_filter_list:
        rows_filters["new_mis1"] = ["in", category_filter_list]   # Category → new_mis1
    if entity_filter_list:
        rows_filters["entity"] = ["in", entity_filter_list]
    if type_filter_list:
        rows_filters["type"] = ["in", type_filter_list]
    if new_mis_filter_list:
        rows_filters["new_mis"] = ["in", new_mis_filter_list]

    columns = [
        {"label": "Sub asset class", "fieldname": "sub_cat", "fieldtype": "Data", "width": 180, "tree": True},
        {"label": "Fund name", "fieldname": "fund_name", "fieldtype": "Data", "width": 250},
        {"label": "Entity", "fieldname": "entity", "fieldtype": "Data"},
        # {"label": "Post-Tax Return%", "fieldname": "post_tax_return_pct", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "Float", "precision": 2, "width": 140},        
        # {"label": "Cashflow Post Tax", "fieldname": "cashflow_post_tax", "fieldtype": "Float", "precision": 2, "width": 150},
        # {"label": "Total Return Post Tax", "fieldname": "total_return_post_tax", "fieldtype": "Float", "precision": 2, "width": 170},
        # {"label": "Tax Liability", "fieldname": "tax_liability", "fieldtype": "Float", "precision": 2},
        # {"label": "notional_profit", "fieldname": "notional_profit", "fieldtype": "Float", "precision": 2},
        # {"label": "Unrealised profit", "fieldname": "unrealised_profit", "fieldtype": "Float", "precision": 2},
        # {"label": "Realised profit", "fieldname": "realised_profit", "fieldtype": "Float", "precision": 2},
        # {"label": "Realised income", "fieldname": "realised_income", "fieldtype": "Float", "precision": 2},
        {"label": "Closing Value", "fieldname": "closing_value", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Average invest.", "fieldname": "avg_investment", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "XIRR", "fieldname": "xirr_percent", "fieldtype": "Percent", "width": 100},
        {"label": "Pre-Tax Return% ", "fieldname": "pre_tax_return_pct", "fieldtype": "Percent", "width": 140},
        {"label": "xirr", "fieldname": "xirr", "fieldtype": "Float", "precision": 2, "width": 140},
        {"label": "Pre-Tax Return", "fieldname": "pre_tax_return", "fieldtype": "Float", "precision": 2, "width": 140},
    #     {"label": "ISIN", "fieldname": "isin", "fieldtype": "Data"},
        {"label": "T Date", "fieldname": "transaction_date", "fieldtype": "Date"},
    #     # {"label": "Quantity", "fieldname": "quantity", "fieldtype": "Float", "precision": 2},
    #     # {"label": "Unit Cost", "fieldname": "unit_cost", "fieldtype": "Currency"},
    #     # {"label": "Total Cost", "fieldname": "total_cost", "fieldtype": "Currency"},
    #     # {"label": "Holding Days", "fieldname": "holding_days", "fieldtype": "Int"},
    #     # {"label": "Holding Years", "fieldname": "holding_years", "fieldtype": "Float", "precision": 2},
        # {"label": "T Type", "fieldname": "transaction_type", "fieldtype": "Data"},
        {"label": "Signed QTY", "fieldname": "quantity_with_sign", "fieldtype": "Float", "precision": 2},
    #     {"label": "Value Cr", "fieldname": "value_in_crores", "fieldtype": "Int"},
    #    # {"label": "Cost basis", "fieldname": "cost_basis", "fieldtype": "Currency"},
        {"label": "Signed Value", "fieldname": "value_with_sign", "fieldtype": "Currency"},
        {"label": "Total investment", "fieldname": "total_investment", "fieldtype": "Currency"},
        {"label": "Total return", "fieldname": "total_return", "fieldtype": "Currency"},
        # {"label": "Benchmark Units", "fieldname": "bm_units", "fieldtype": "Float", "precision": 2, "width": 180},
        # {"label": "Benchmark Value", "fieldname": "benchmark_value", "fieldtype": "Float", "precision": 2, "width": 180},
        # {"label": "Average Benchmark", "fieldname": "avg_benchmark", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Sensex Units", "fieldname": "sensex_units", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Sensex Value", "fieldname": "sensex_value", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Sensex Average", "fieldname": "sensex_avg", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Sensex Return", "fieldname": "sensex_return", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Sensex Pre-Tax Return", "fieldname": "sensex_pre_tax_return", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Sensex Outperformance", "fieldname": "sensex_outperformance", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "FIFO Securities", "fieldname": "fifo_securities", "fieldtype": "Float", "precision": 3, "width": 160},
        # {"label": "Cost_investment", "fieldname": "value_at_cost", "fieldtype": "Float", "precision": 2},
        {"label": "Unrealised profit", "fieldname": "unrealised_profit", "fieldtype": "Float", "precision": 2},
        {"label": "Tax Liability", "fieldname": "tax_liability", "fieldtype": "Float", "precision": 2},
        # {"label": "Post-Tax Return%", "fieldname": "post_tax_return_pct", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "Float", "precision": 2, "width": 140},        
        {"label": "Asset class", "fieldname": "new_mis", "fieldtype": "Data"},
        {"label": "Asset groups", "fieldname": "new_mis1", "fieldtype": "Data"}
    #     # {"label": "ETR%", "fieldname": "etr_pct", "fieldtype": "Percent"},
    #     {"label": "ticker", "fieldname": "ticker", "fieldtype": "Data"}
    ]

    # Fetch prices and build price maps
    prices = frappe.get_all(
        "Mutual Fund Prices",
        filters={"date": ["between", [start_date, end_date]]},
        fields=["date", "fund_name", "price"],
        order_by="date asc"
    )
    price_map = defaultdict(dict)
    for p in prices:
        fund = normalize_key(p["fund_name"])
        date = to_date(getdate(p["date"]))
        price_map[fund][date] = flt(p["price"])

    # ==================================================================
    # PRICE PREFIX-SUM INDEX  (performance optimization)
    #
    # The avg_investment / sensex_avg computation needs, for every row:
    #     sum of prices where  filter_start < d <= end_date
    # Done naively (scan+sum the whole date series per row) this is
    # O(rows x dates) — the main cause of the MIS slowdown.
    #
    # Since end_date is fixed for the whole report, we precompute ONCE
    # per series a sorted date list + cumulative price sums, then answer
    # each range-sum with two binary searches — O(log dates) per row.
    #
    #     range_sum(series, lo, hi) = sum of price[d] for lo < d <= hi
    # ==================================================================
    import bisect
    _price_index = {}   # fund -> (sorted_dates:list, prefix:list) prefix[i]=sum of first i prices

    def _build_price_index(fund):
        date_prices = price_map.get(fund)
        if not date_prices:
            return ([], [0.0])
        sdates = sorted(date_prices.keys())
        prefix = [0.0] * (len(sdates) + 1)
        for i, d in enumerate(sdates):
            prefix[i + 1] = prefix[i] + date_prices[d]
        return (sdates, prefix)

    def _price_range_sum(fund, lo_exclusive, hi_inclusive):
        """Sum of price[d] for lo_exclusive < d <= hi_inclusive (fast)."""
        idx = _price_index.get(fund)
        if idx is None:
            idx = _build_price_index(fund)
            _price_index[fund] = idx
        sdates, prefix = idx
        if not sdates:
            return 0.0
        # first index with date > lo_exclusive
        left = bisect.bisect_right(sdates, lo_exclusive)
        # first index with date > hi_inclusive
        right = bisect.bisect_right(sdates, hi_inclusive)
        if right <= left:
            return 0.0
        return prefix[right] - prefix[left]
    
    # mf_prices = frappe.get_all(
    #     "mutual fund prices",
    #     # filters={"date": ["between", [start_date, end_date]]},
    #     fields=["date", "fund_name", "price"],
    #     order_by="date asc"
    # )
    # mf_price_map = defaultdict(dict)
    # for p in mf_prices:
    #     fund = normalize_key(p["fund_name"])
    #     date = to_date(getdate(p["date"]))
    #     mf_price_map[fund][date] = flt(p["price"])

    oi_prices = frappe.db.sql("""
    SELECT
        oi.conc as conc,
        oiv.date,
        oiv.value AS price
    FROM `tabOther Investment Value` AS oiv
    LEFT JOIN `tabOther Investment` AS oi
        ON oiv.other_investment = oi.name
    WHERE oiv.date BETWEEN %s AND %s
    ORDER BY oiv.date ASC
""", (start_date, end_date), as_dict=True)
    
    oi_price_map = defaultdict(lambda: defaultdict(dict))
    for p in oi_prices:
        conc = normalize_key(p["conc"])
        date = to_date(getdate(p["date"]))
        oi_price_map[conc][date] = flt(p["price"])

    oi_isin_prices = frappe.db.sql("""
    SELECT
        oiv.date,
        oi.isin AS isin,
        oi.entity as entity,                      
        oiv.value AS price
    FROM `tabOther Investment Value` AS oiv
    LEFT JOIN `tabOther Investment` AS oi
        ON oiv.other_investment = oi.name
    WHERE oiv.date BETWEEN %s AND %s
    ORDER BY oiv.date ASC
""", (start_date, end_date), as_dict=True)
    # frappe.log_error(title="OI ISIN Prices", message=f"OI ISIN Prices Fetched: {oi_isin_prices}")
    
    oi_isin_price_map = defaultdict(lambda: defaultdict(dict))
    for p in oi_isin_prices:
        isin = normalize_key(p["isin"])
        date = to_date(getdate(p["date"]))
        entity = normalize_key(p["entity"])
        oi_isin_price_map[isin][date][entity] = flt(p["price"])
    
    aif_prices = frappe.db.sql("""
    SELECT
        aif.conc as conc,                      
        aifv.date,
        aifv.value AS price
    FROM `tabAIF Value` AS aifv
    LEFT JOIN `tabAIF` AS aif
        ON aifv.AIF = aif.name
    WHERE aifv.date BETWEEN %s AND %s
    ORDER BY aifv.date ASC
""", (start_date, end_date), as_dict=True)
    
    aif_price_map = defaultdict(lambda: defaultdict(dict))
    for p in aif_prices:
        conc = normalize_key(p["conc"])
        date = to_date(getdate(p["date"]))
        aif_price_map[conc][date] = flt(p["price"])

    # ==================================================================
    # NEAREST-PRIOR-PRICE HELPERS  (for all four price maps)
    #
    # A transaction / start_date / end_date can fall on a weekend, holiday,
    # or any day with no quoted price. These helpers return the price on the
    # requested date if present, else the most recent price ON OR BEFORE it.
    #
    # Map shapes:
    #   price_map          {fund: {date: price}}            -> _np2
    #   oi_price_map       {conc: {date: price}}            -> _np2
    #   aif_price_map      {conc: {date: price}}            -> _np2
    #   oi_isin_price_map  {isin: {date: {entity: price}}}  -> _np3
    #
    # We also record the LATEST available price DATE for each map so the
    # dashboard can display "prices as of <date>" freshness indicators.
    # ==================================================================
    _nearest_cache = {}   # (map_id, key) -> sorted list of dates (memoized)

    def _sorted_dates(pmap, key, map_id):
        ck = (map_id, key)
        sd = _nearest_cache.get(ck)
        if sd is None:
            dp = pmap.get(key)
            sd = sorted(dp.keys()) if dp else []
            _nearest_cache[ck] = sd
        return sd

    def _np2(pmap, key, target_date, default=0.0, map_id="p"):
        """Nearest price on/before target_date from a {key:{date:price}} map."""
        if target_date is None:
            return default
        target_date = to_date(getdate(target_date))
        dp = pmap.get(key)
        if not dp:
            return default
        if target_date in dp:                      # exact hit (fast path)
            return flt(dp[target_date])
        sd = _sorted_dates(pmap, key, map_id)
        pos = bisect.bisect_right(sd, target_date)  # last date <= target
        return flt(dp[sd[pos - 1]]) if pos > 0 else default

    def _np3(pmap, isin, target_date, entity, default=0.0, map_id="oiisin"):
        """Nearest price on/before target_date from a
        {isin:{date:{entity:price}}} map, for a specific entity."""
        if target_date is None:
            return default
        target_date = to_date(getdate(target_date))
        date_map = pmap.get(isin)
        if not date_map:
            return default
        if target_date in date_map and entity in date_map[target_date]:
            return flt(date_map[target_date][entity])
        # walk dates <= target, newest first, until one has this entity
        cand = sorted((d for d in date_map if d <= target_date), reverse=True)
        for d in cand:
            if entity in date_map[d]:
                return flt(date_map[d][entity])
        return default

    def _latest_date_2(pmap):
        """Most recent date across ALL keys in a {key:{date:...}} map."""
        latest = None
        for dp in pmap.values():
            if dp:
                mx = max(dp.keys())
                if latest is None or mx > latest:
                    latest = mx
        return latest

    def _latest_date_3(pmap):
        """Most recent date across a {isin:{date:{entity:...}}} map."""
        latest = None
        for date_map in pmap.values():
            if date_map:
                mx = max(date_map.keys())
                if latest is None or mx > latest:
                    latest = mx
        return latest

    # Latest available price date per map — surfaced to the dashboard so
    # users can see how fresh each price source is.
    price_freshness = {
        "mutual_fund":      _latest_date_2(price_map),
        "other_investment": _latest_date_2(oi_price_map),
        "oi_isin":          _latest_date_3(oi_isin_price_map),
        "aif":              _latest_date_2(aif_price_map),
    }

    # --- Query transactions ---
    rows = frappe.get_all(
        "Transactions",
        filters=rows_filters,
        # filters={"transaction_date": ["between", [start_date, end_date]]},
        fields="*",
        order_by="fund_name asc,isin asc, entity asc, transaction_date asc"
    )

    # 1. Build cash flows using Excel-style signed value logic per (ISIN, Entity)
    fifo_lots_map = defaultdict(list)  # key: (isin, entity) -> [[remaining_qty, unit_cost], ...]
    cash_flows_map = defaultdict(list)
    nt_cash_flows_map = defaultdict(list)
    sensex_cash_flows_map = defaultdict(list)
    holding_qty_map = defaultdict(float)
    sensex_units_map = defaultdict(float)
    sensex_value_map = defaultdict(float)
    closing_prices = {}
    closing_value_map = {}
    sensex_units_accumulator_cfm = defaultdict(float)
    
    # Build cash flows
    nt_cash_flow_entries = []
    cash_flow_entries = []
    for idx, row in enumerate(rows):
        ttype = (row.transaction_type or "").strip().upper()
        txn_date = to_date(getdate(row.transaction_date))
        quantity = flt(row.get("quantity") or 0)
        unit_cost = flt(row.get("unit_cost") or 0)
        total_cost = flt(row.get("total_cost") or 0)
        isin = row.isin
        entity = row.entity
        key = (isin, entity)
        ticker = normalize_key(row.get("ticker")) 
        benchmark = normalize_key(row.get("fund_benchmark") or "")
        EPSILON = 1e-6
        sensext = normalize_key("SENSEXT Index")
        sensex = normalize_key("SENSEX Index")
        sensex_units = 0
        sensex_value = 0
        sensex_price = 0
        sensex_price_dates = {}
        
        is_last_row = (idx == len(rows) - 1) or ((rows[idx + 1].isin, rows[idx + 1].entity) != key)
        xirr_date = start_date if txn_date <= start_date else txn_date
        is_opening_or_start = txn_date <= start_date
        if benchmark and benchmark != "NA":
            sensex_price_dates = price_map.get(sensext, {})
            sensex_price = _np2(price_map, sensext, xirr_date, 0, "p")
            sensex_value_price = _np2(price_map, sensext, xirr_date, 0, "p")

        # Get price for this transaction date (nearest on/before), else unit_cost
        price = _np2(price_map, ticker, xirr_date, flt(row.unit_cost), "p")
        v_sign = 0.0
        if ticker:
            if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                if is_opening_or_start:
                    v_sign = -quantity * price
                else:
                    v_sign = -total_cost
                if benchmark and benchmark != "NA"  and sensex_price:
                    sensex_units = -v_sign / sensex_price
                    sensex_value = -(sensex_units * sensex_value_price)
                else:
                    sensex_units = 0
                    sensex_value = 0
                
                holding_qty_map[key] += quantity
                fifo_lots_map[key].append([quantity, flt(row.unit_cost)])
            elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                if is_opening_or_start:
                    v_sign = quantity * price
                else:
                    v_sign = total_cost
                
                holding_qty_map[key] -= quantity
                if sensex_price and benchmark and benchmark != "NA":
                    if is_last_row and holding_qty_map[key] < EPSILON:
                        sensex_units = -sensex_units_accumulator_cfm[key]
                        sensex_value = -(sensex_units * sensex_value_price)
                    else:
                        # sensex_units = -(v_sign / sensex_price)
                        # sensex_value = -(sensex_units * sensex_value_price)
                        units_to_remove = v_sign / sensex_price
                        sensex_units = -min(units_to_remove,sensex_units_accumulator_cfm[key])
                        sensex_value = -(sensex_units * sensex_value_price)
                else:
                    sensex_units = 0
            else:
                v_sign = 0
        
        sensex_units_map[key] += sensex_units
        sensex_value_map[key] += sensex_value
        sensex_units_accumulator_cfm[key] += sensex_units
        if abs(v_sign) > 0.01:
            # cash_flow_entries.append({
            #     "key": key,
            #     "transaction_type": ttype,
            #     "transaction_date": str(txn_date),
            #     "xirr_date": str(xirr_date),
            #     "quantity": quantity,
            #     "unit_cost": unit_cost,
            #     "ticker": ticker,
            #     "fund_name": row.get("fund_name"),
            #     "v_sign": v_sign,
            # })
            cash_flows_map[key].append((xirr_date, v_sign))
        if abs(sensex_value) > 0.01:
            sensex_cash_flows_map[key].append((xirr_date, sensex_value))
    
    # if cash_flow_entries:
    #     frappe.log_error(title="Cash Flow", message=cash_flow_entries)
    #     debug_lines = []
    #     for key, flows in cash_flows_map.items():
    #         isin, entity = key
    #         debug_lines.append(f"ISIN: {isin}, Entity: {entity}")
    #         for dt, amt in sorted(flows, key=lambda x: x[0]):
    #             debug_lines.append(f"   {dt} -> {amt:,.2f}")
    #         debug_lines.append("-" * 60)
    #     frappe.log_error(title="Cash Flow Summary", message="\n".join(debug_lines))

    previous_key = (None, None)
    for row in rows:
        ttype = (row.transaction_type or "").strip().upper()
        txn_date = to_date(getdate(row.transaction_date))
        quantity = flt(row.get("quantity") or 0)
        unit_cost = flt(row.get("unit_cost") or 0)
        isin = row.isin
        entity = row.entity
        key = (isin, entity)
        ticker = normalize_key(row.get("ticker")) 
        fund_name = normalize_key(row.get("fund_name") or "")
        conc = normalize_key(row.get("conc") or "")
        total_cost = flt(row.get("total_cost") or 0)
        xirr_date = start_date if txn_date <= start_date else txn_date
        is_opening_or_start = txn_date <= start_date
        v_sign = 0.0
        if not ticker:
            if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                q_sign = -quantity
                if key != previous_key:
                    if is_opening_or_start:
                        # price = oi_isin_price_map.get(isin, {}).get(start_date, {}).get(conc, 0)
                        price = _np2(oi_price_map, conc, start_date, 0, "oi")
                        v_sign = -price
                        previous_key = key
                    else:
                        v_sign = -total_cost
                elif txn_date > start_date:
                            v_sign = -total_cost
                else:
                    v_sign = 0
                    q_sign = quantity
            elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                        q_sign = quantity
                        if is_opening_or_start:
                            v_sign = 0
                        else:
                            v_sign = total_cost
            else:
                v_sign = 0

        # nt_cash_flow_entries.append({
        #         "key": key,
        #         "transaction_type": ttype,
        #         "transaction_date": str(txn_date),
        #         "xirr_date": str(xirr_date),
        #         "quantity": quantity,
        #         "unit_cost": unit_cost,
        #         "ticker": ticker,
        #         "fund_name": row.get("fund_name"),
        #         "v_sign": v_sign,
        #     })        
        if abs(v_sign) > 0.01:
            nt_cash_flows_map[key].append((xirr_date, v_sign))

    # if nt_cash_flow_entries:
    #     # frappe.log_error(title="NT Cash Flow", message=nt_cash_flow_entries)
    #     debug_lines = []
    #     for key, flows in nt_cash_flows_map.items():
    #         isin, entity = key
    #         debug_lines.append(f"ISIN: {isin}, Entity: {entity}")
    #         for dt, amt in sorted(flows, key=lambda x: x[0]):
    #             debug_lines.append(f"   {dt} -> {amt:,.2f}")
    #     debug_lines.append("-" * 60)
    #     frappe.log_error(title="NT Cash Flow Summary", message="\n".join(debug_lines))

    # 2. Calculate closing price per (ISIN, Entity) at end_date
    all_keys = set()

    for row in rows:
        all_keys.add((row.isin, row.entity))

    # Precompute key -> fund (ticker) once, instead of scanning `rows` per key
    key_to_fund = {}
    for row in rows:
        k = (row.isin, row.entity)
        if k not in key_to_fund:
            key_to_fund[k] = normalize_key(row.get("ticker"))

    for key in all_keys:
        fund = key_to_fund.get(key)
        latest_price = 0
        idx = _price_index.get(fund)
        if idx is None and fund is not None:
            idx = _build_price_index(fund)
            _price_index[fund] = idx
        if idx and idx[0]:
            sdates = idx[0]
            pos = bisect.bisect_right(sdates, end_date)   # last date <= end_date
            if pos > 0:
                latest_price = price_map[fund][sdates[pos - 1]]
        closing_prices[key] = latest_price

    # 3. Add closing value as last cash flow if there are remaining units # Closing value as CF
    for key in cash_flows_map:
        qty_left = holding_qty_map[key]
        closing_price = closing_prices.get(key, 0)
        # frappe.log_error(title="Closing Value Calculation Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Qty Left: {qty_left}, Closing Price: {closing_price}")
        if qty_left > 0 and closing_price > 0:
            closing_value = qty_left * closing_price
            cash_flows_map[key].append((end_date, closing_value))
            # frappe.log_error(title="Closing Value Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Qty Left: {qty_left}, Closing Price: {closing_price}, Closing Value: {closing_value}")

    # nt_isin_cash_flows_map = defaultdict(list)
    # for (isin, entity), flows in nt_cash_flows_map.items():
    #     nt_isin_cash_flows_map[isin].extend(flows)

    for key, flows in nt_cash_flows_map.items():
        isin, entity = key
        isin_key = normalize_key(isin)
        entity_key = normalize_key(entity)
        closing_value = _np3(oi_isin_price_map, isin_key, end_date, entity_key, 0, "oiisin")
        # if not closing_value:
        #     continue

        # 🔒 Prevent duplicate closing rows
        # if not any(dt == end_date for dt, _ in flows):
        flows.append((end_date, closing_value))
    
    for key, flows in sensex_cash_flows_map.items():
        # isin, entity = key
        # isin_key = normalize_key(isin)
        # entity_key = normalize_key(entity)
        EPSILON = 1e-6
        sensex_units = 0
        sensex_units = sensex_units_map.get(key, 0)
        # frappe.log_error(title="Sensex Cash Flow Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Sensex Units: {sensex_units}")
        sensext = normalize_key("SENSEXT Index")
        if abs(sensex_units) < EPSILON:
            closing_value = 0
        else:
            closing_price = _np2(price_map, sensext, end_date, 0, "p")
            closing_value = sensex_units * closing_price
        
        sensex_cash_flows_map[key].append((end_date, closing_value))
        # frappe.log_error(title="Sensex Cash Flow Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Sensex Cash Flows: {sensex_cash_flows_map[key]}")
        
    
    # for isin in nt_isin_cash_flows_map:
    #     isin_key = normalize_key(isin)
    #     closing_price = round(sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()), 2)
    #     # frappe.log_error(title="NT Closing Price", message=f"ISIN: {isin}, Closing Price: {closing_price}")
    #     closing_value = closing_price * 1  # or actual quantity held
    #     nt_isin_cash_flows_map[isin].append((end_date, closing_value))

    # if nt_cash_flow_entries:
    #     # frappe.log_error(title="NT Cash Flow", message=nt_cash_flow_entries)
    #     debug_lines = []
    #     for key, flows in nt_cash_flows_map.items():
    #         isin, entity = key
    #         debug_lines.append(f"ISIN: {isin}, Entity: {entity}")
    #         for dt, amt in sorted(flows, key=lambda x: x[0]):
    #             debug_lines.append(f"   {dt} -> {amt:,.2f}")
    #         debug_lines.append("-" * 60)
    #     frappe.log_error(title="NT Cash Flow Summary", message="\n".join(debug_lines))
    # Calculate closing_value_map for fast lookup
    for key in holding_qty_map:
        qty = holding_qty_map.get(key, 0)
        price = closing_prices.get(key, 0)
        closing_value_map[key] = qty * price
        # frappe.log_error(title="Closing Value Map Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Qty: {qty}, Price: {price}, Closing Value: {closing_value_map[key]}")
    
    closing_value_isin_map = defaultdict(float)
    for (isin, entity), closing_value in closing_value_map.items():
        closing_value_isin_map[isin] += closing_value
    
    # 4. Calculate XIRR per (ISIN, Entity)
    xirr_entity_results = {}
    for key, flows in cash_flows_map.items():
        flows_sorted = sorted(flows, key=lambda x: x[0])
        xirr_val = calculate_xirr(flows_sorted)
        xirr_entity_results[key] = xirr_val
    
    sensex_xirr_results = {}
    for key, flows in sensex_cash_flows_map.items():
        flows_sorted = sorted(flows, key=lambda x: x[0])
        sensex_xirr = calculate_xirr(flows_sorted)
        sensex_xirr_results[key] = sensex_xirr
        # frappe.log_error(title="Sensex XIRR Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Sensex Cash Flows: {flows_sorted}, Sensex XIRR: {sensex_xirr}")
    # --- NEW: Aggregate cash flows by ISIN ---
    cash_flows_isin_map = defaultdict(list)
    isin_closing_value = defaultdict(float)
    for (isin, entity), flows in cash_flows_map.items():
        # cash_flows_isin_map[isin].extend(flows)
        # Separate flows into prior and closing flows
        prior_flows = [f for f in flows if f[0] != end_date]
        closing_flows = [f[1] for f in flows if f[0] == end_date]
        cash_flows_isin_map[isin].extend(prior_flows)
        isin_closing_value[isin] += sum(closing_flows)
    
    # Add one aggregate closing value per ISIN
    for isin in isin_closing_value:
        if isin_closing_value[isin] != 0:
            cash_flows_isin_map[isin].append((end_date, isin_closing_value[isin]))
    
    # Calculate XIRR per ISIN
    xirr_isin_results = {}
    post_xirr_isin_results = {}
    for isin, flows in cash_flows_isin_map.items():
        # Sort flows by date for stability
        flows_sorted = sorted(flows, key=lambda x: x[0])
        # frappe.log_error(title="flows_sorted", message=f"Calculating NT XIRR for Key {key} with Flows: {flows_sorted}") 
        xirr_val = calculate_xirr(flows_sorted)
        # frappe.log_error(title="XIRR Result", message=f"ISIN: {isin}, XIRR: {xirr_val}")
        xirr_isin_results[isin] = xirr_val

    # xirr_isin_nt = {}
    # for isin, flows in nt_isin_cash_flows_map.items():
    #     flows_sorted = sorted(flows, key=lambda x: x[0])
    #     # frappe.log_error(title="flows_sorted", message=f"Calculating NT XIRR for ISIN {isin} with Flows: {flows_sorted}")
    #     xirr_val = calculate_xirr_nt(flows_sorted)
    #     xirr_isin_nt[isin] = xirr_val
    
    xirr_entity_nt_results = {}
    for key, flows in nt_cash_flows_map.items():
        flows_sorted = sorted(flows, key=lambda x: x[0])
        # frappe.log_error(title="flows_sorted", message=f"Calculating NT XIRR for Key {key} with Flows: {flows_sorted}") 
        xirr_val = calculate_xirr_nt(flows_sorted)
        xirr_entity_nt_results[key] = xirr_val

    avg_investment_accumulator = defaultdict(float)
    total_return_post_tax_accumulator = defaultdict(float)  # sum of per-row Cashflows Post Tax (AD)
    investment_only_accumulator = defaultdict(float)
    total_avg_investment_accumulator = defaultdict(float)
    total_avg_investment_key_accumulator = defaultdict(float)
    avgi_investment_accumulator = defaultdict(float)
    total_investment_accumulator = defaultdict(float)
    total_investment_key_accumulator = defaultdict(float)
    total_return1_accumulator = defaultdict(float)
    total_investment_isin_accumulator = defaultdict(float)
    total_return_isin_accumulator = defaultdict(float)
    total_return_accumulator = defaultdict(float)
    quantity_with_sign_isin_accumulator = defaultdict(float)
    quantity_with_sign_key_accumulator = defaultdict(float)
    total_quantity_with_sign_accumulator = defaultdict(float)
    value_with_sign_isin_accumulator = defaultdict(float)
    value_with_sign_key_accumulator = defaultdict(float)
    pre_tax_return_accumulator = defaultdict(float)
    value_at_cost_isin_accumulator = defaultdict(float)
    value_at_cost_key_accumulator = defaultdict(float)
    closing_value_key_accumulator = defaultdict(float)
    total_closing_value_accumulator = defaultdict(float)
    closing_value_isin_accumulator = defaultdict(float)
    total_return_pre_tax_accumulator = defaultdict(float)
    post_tax_return_accumulator = defaultdict(float)
    avg_investment_isin_for_return = defaultdict(float)
    unrealised_profit_key_accumulator = defaultdict(float)
    tax_liability_key_accumulator = defaultdict(float)
    value_with_sign_opening_accumulator = defaultdict(float)   
    closing_value_opening_accumulator   = defaultdict(float)   
    value_at_cost_opening_accumulator   = defaultdict(float)
    realised_profit_accumulator   = defaultdict(float)
    realised_income_accumulator   = defaultdict(float)
    notional_profit_accumulator = defaultdict(float)
    xirr_accumulator = defaultdict(float)
    closing_value_accumulator = defaultdict(float)
    value_with_sign_accumulator = defaultdict(float)
    fifo_securities_accumulator = defaultdict(float)
    benchmark_units_accumulator = defaultdict(float)
    benchmark_value_accumulator = defaultdict(float)
    avg_benchmark_accumulator = defaultdict(float)
    sensex_units_accumulator = defaultdict(float)
    sensex_value_accumulator = defaultdict(float)
    sensex_avg_accumulator = defaultdict(float)
    # sensex_cash_flows_map = defaultdict(list)
    sensex_pre_tax_return_accumulator = defaultdict(float)
    sensex_return_accumulator = defaultdict(float)
    sensex_closing_units_accumulator = defaultdict(float)
    sensex_closing_value_accumulator = defaultdict(float)
    sensex_outperformance_accumulator = defaultdict(float)
    # avg_investment_counts = defaultdict(int)
    benchmark_units = defaultdict(float)

    # FIFO queues
    fifo_qty_queue = defaultdict(deque)     # for Equity / MF
    fifo_cost_queue = defaultdict(deque)    # for AIF / PE / Bank

    # # Accumulators
    # value_at_cost_accumulator = defaultdict(float)
    # realised_profit_accumulator = defaultdict(float)
    # unrealised_profit_accumulator = defaultdict(float)
    # tax_liability_accumulator = defaultdict(float)
    # post_tax_cashflow_accumulator = defaultdict(float)


    isin_entity_map = defaultdict(set)
    for row in rows:
        isin_entity_map[row.isin].add(row.entity)
    
    first_txn_date_map = {}
    for row in rows:
        key = (row.isin, row.entity)
        txn_date = to_date(getdate(row.transaction_date))

        if key not in first_txn_date_map:
            first_txn_date_map[key] = txn_date
        else:
            first_txn_date_map[key] = min(first_txn_date_map[key], txn_date)

    
    # sensex_xirr_results = {}
    # 5. Build report data rows
    grouped = defaultdict(list)   # sub_cat → closing rows
    data_rows_map = {}
    current_data_rows = []  
    subtotals = {}
    previous_key = (None, None)
    data = []
    try:
        for idx, row in enumerate(rows):
            sub_cat = (row.get("sub_cat") or "").upper()
            new_mis = (row.get("new_mis") or "").upper()
            ttype = (row.transaction_type or "").strip().upper()
            fund_name_raw = row.get("fund_name") or ""
            fund_name = normalize_key(fund_name_raw)
            ticker_raw = row.get("ticker") #or fund_name_raw
            ticker = normalize_key(ticker_raw)
            days_diff = (end_date - start_date).days or 1
            quantity = flt(row.get("quantity") or 0)
            value_at_cost = flt(row.get("value_at_cost") or 0)
            total_cost = flt(row.get("total_cost") or 0)
            txn_date = to_date(getdate(row.transaction_date))
            conc_raw = row.get("conc") or ""
            conc = normalize_key(conc_raw)
            isin = row.isin
            entity = row.entity
            key = (isin, entity)
            total_investment = 0
            total_return = 0
            is_equity = (row.get("new_mis") or "").upper() == "EQUITY"
            is_aif_pe = sub_cat in ("AIF", "PRIVATE EQUITY")
            is_aif_pe_di = sub_cat in ("AIF", "PRIVATE EQUITY", "DIRECT")
            realised_profit = 0
            realised_income = 0
            benchmark = normalize_key(row.get("fund_benchmark") or "")
            bm_units = 0
            benchmark_value = 0
            avg_benchmark = 0
            bm_price = 0
            bm_value_price = 0
            bm_price_dates = {}

            sensext = normalize_key("SENSEXT Index")
            sensex = normalize_key("SENSEX Index")

            sensex_units = 0
            sensex_value = 0
            sensex_avg = 0
            sensex_outperformance = 0
            sensex_price_dates = {}
            sensex_avg_price_dates = {}
            EPSILON = 1e-6
            closing_value = 0

            filter_date = start_date if txn_date <= start_date else txn_date
            is_opening_or_start = txn_date <= start_date
            if benchmark and benchmark != "NA":
                # bm_price_dates = mf_price_map.get(benchmark, {})
                # bm_price = bm_price_dates.get(txn_date, 0)
                # bm_value_price = bm_price_dates.get(filter_date, 0)
                sensex_price_dates = price_map.get(sensext, {})
                sensex_price = _np2(price_map, sensext, filter_date, 0, "p")
                sensex_value_price = _np2(price_map, sensext, filter_date, 0, "p")
                # sensex_avg_price_dates = price_map.get(sensex, {})
            if ticker:
                price = _np2(price_map, ticker, filter_date, 0, "p")
                if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                    q_sign = -quantity
                    if is_opening_or_start:
                        v_sign = -quantity * price
                        total_investment = -quantity * price
                    else:
                        v_sign = -total_cost
                        total_investment = -total_cost
                    # if benchmark and benchmark != "NA":
                    #     bm_units = total_cost / bm_price
                    #     benchmark_units_accumulator[key] += bm_units
                    #     benchmark_value = -(bm_units * bm_value_price)
                    #     benchmark_value_accumulator[key] += benchmark_value

                    if benchmark and benchmark != "NA"  and sensex_price:
                        # if is_opening_or_start and quantity_with_sign_key_accumulator[key] == 0:
                        #     sensex_units = 0
                        # else:
                        sensex_units = -v_sign / sensex_price
                        sensex_value = -(sensex_units * sensex_value_price)
                    else:
                        sensex_units = 0
                        sensex_value = 0
                elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                    q_sign = quantity
                    if is_opening_or_start:
                        v_sign = quantity * price
                        total_investment = v_sign
                    else:
                        v_sign = total_cost
                        total_investment = 0 if ttype == "SELL" else total_cost
                    # ---------------- Benchmark Units ----------------
                    # if benchmark and benchmark != "NA":
                    #         # sell_units = total_cost / bm_price
                    #         # bm_units = -min(sell_units,benchmark_units_accumulator[key])
                    #         bm_units = -(total_cost / bm_price)
                    #         benchmark_units_accumulator[key] += bm_units
                    #         benchmark_value = -(bm_units * bm_value_price)
                    #         benchmark_value_accumulator[key] += benchmark_value
                    # else:
                    #     bm_units = 0
                    # Running quantity after this transaction
                    remaining_qty = quantity_with_sign_key_accumulator[key] + q_sign
                    is_last_row = (idx == len(rows) - 1) or ((rows[idx + 1].isin, rows[idx + 1].entity) != key)
                    # frappe.log_error(title="Remaining Quantity Debug", message=f"ISIN: {isin}, Entity: {entity}, Remaining Qty: {remaining_qty}, Quantity with Sign Key Accumulator: {quantity_with_sign_key_accumulator[key]}")
                    if benchmark and benchmark != "NA" and sensex_price:
                        # sensex_units = -(v_sign / sensex_price)
                        if is_last_row and abs(remaining_qty) < EPSILON:
                        # Last transaction and position completely exited
                            sensex_units = -sensex_units_accumulator[key]
                            sensex_value = -(sensex_units * sensex_value_price)
                            # frappe.log_error(title="Sensex Units Debug", message=f"ISIN: {isin}, Entity: {entity}, Remaining Qty: {remaining_qty}, Sensex Units Accumulator: {sensex_units_accumulator[key]}, Sensex Units: {sensex_units}")
                        else:
                            units_to_remove = v_sign / sensex_price
                            sensex_units = -min(units_to_remove,sensex_units_accumulator[key])
                            sensex_value = -(sensex_units * sensex_value_price)
                    else:
                        sensex_units = 0
                        sensex_value = 0
                else:
                    q_sign = quantity
                    v_sign = 0
                    total_investment = 0
            else:
                if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                    q_sign = quantity
                    if key != previous_key:
                        if is_opening_or_start:
                            price = _np2(oi_price_map, conc, start_date, 0, "oi")
                            v_sign = -price
                            total_investment = -price
                        else:
                            v_sign = -total_cost
                            total_investment = -total_cost
                        previous_key = key
                    elif txn_date > start_date:
                        v_sign = -total_cost
                        total_investment = -total_cost
                    else:
                        v_sign = 0
                        q_sign = quantity
                        total_investment = 0
                elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                    q_sign = -quantity
                    if is_opening_or_start:
                        v_sign = 0
                        total_investment = 0
                    else:
                        v_sign = total_cost
                        total_investment = 0 if ttype == "SELL" else total_cost
                else:
                    q_sign = quantity
                    v_sign = 0
                    total_investment = 0
                
            v_sign = flt(v_sign)
            closing_value = closing_value_map.get(key, 0)
            # total_return = closing_value + v_sign
            # value_in_crores = round(closing_value / 1e7, 2) if closing_value else 0
            
            if ticker:
                avg_investment = 0
                has_fund_prices = bool(price_map.get(ticker))
                if has_fund_prices:
                    filter_start = max(txn_date, start_date)
                    if ttype == "BUY":
                        sum_prices = _price_range_sum(ticker, filter_start, end_date)
                        avg_investment = (quantity * sum_prices) / days_diff if sum_prices else 0
                        if benchmark != "NA":
                            sx = _price_range_sum(sensex, filter_start, end_date)
                            sensex_avg = (sensex_units * sx) / days_diff
                    elif ttype == "SELL":
                        sum_prices = _price_range_sum(ticker, filter_start, end_date)
                        avg_investment = -(quantity * sum_prices) / days_diff if sum_prices else 0
                        if benchmark != "NA":
                            sx = _price_range_sum(sensex, filter_start, end_date)
                            sensex_avg = (sensex_units * sx) / days_diff
                    elif ttype in ["INTEREST", "TDS"]:
                        sx = _price_range_sum(sensex, filter_start, end_date)
                        sensex_avg = (sensex_units * sx) / days_diff
            else:
                avg_investment = -v_sign * (end_date - filter_date).days / ((end_date - start_date).days or 1)
                
            if benchmark != "NA":
                # benchmark_value = -bm_units * bm_price
                # avg_benchmark_accumulator[key] += avg_benchmark
                sensex_units_accumulator[key] += sensex_units
                sensex_value_accumulator[key] += sensex_value
                sensex_avg_accumulator[key] += sensex_avg
            if is_equity:
                sensex_outperformance = v_sign - sensex_value
                sensex_outperformance_accumulator[key] += sensex_outperformance
            # avg_investment = flt(avg_investment, 1)
            key = (row.isin, row.entity)
            is_first_row = (
                idx == 0 or
                (rows[idx - 1].isin, rows[idx - 1].entity) != key
            )
            # fifo_securities = round(flt(fifo_securities_by_idx.get(idx, 0.0)), 3)
            avg_investment_accumulator[key] += avg_investment
            avgi_investment_accumulator[isin] += avg_investment
            total_investment_key_accumulator[key] += total_investment
            investment_only_accumulator[key] += total_investment
            # total_return_accumulator[key] += total_return
            total_investment_isin_accumulator[isin] += total_investment
            total_return_isin_accumulator[isin] += total_return
            quantity_with_sign_isin_accumulator[isin] += q_sign
            quantity_with_sign_key_accumulator[key] += q_sign
            value_at_cost_key_accumulator[key] += value_at_cost
            value_with_sign_isin_accumulator[isin] += v_sign
            value_with_sign_key_accumulator[key] += v_sign
            closing_value_key_accumulator[key] += closing_value
            fifo_securities_accumulator[key] += value_at_cost
            if is_opening_or_start:
                closing_value_opening = 0
                if is_first_row:
                    if is_aif_pe:
                        # closing_value_opening = oi_isin_price_map.get(isin, {}).get(start_date, {}).get(entity, 0)
                        conc_key = normalize_key(row.conc)
                        closing_value_opening = -(_np2(aif_price_map, conc_key, start_date, 0, "aif"))
                        closing_value = closing_value_opening
                        # frappe.log_error(title="Opening Value Debug", message=f"ISIN: {isin}, Entity: {entity}, Opening Value: {closing_value_opening}")
                    else:
                        closing_value_opening = -v_sign
                        closing_value = v_sign
                
                value_with_sign_opening_accumulator[key] += v_sign
                closing_value_opening_accumulator[key]   += closing_value_opening
                value_at_cost_opening_accumulator[key]   += value_at_cost
                # frappe.log_error(title="Opening Value Debug", message=f"ISIN: {isin}, Entity: {entity}, Opening Value: {closing_value_opening}, Value at Cost: {value_at_cost}, Value with Sign: {v_sign}")
            
            if is_aif_pe and is_opening_or_start and ttype == "SELL":
                realised_profit = v_sign - value_at_cost
                realised_profit_accumulator[key] += realised_profit
            else:
                realised_profit = 0
            
            if is_aif_pe_di and ttype in ["INTEREST", "TDS"]:
                realised_income = v_sign
                realised_income_accumulator[key] += realised_income
            else:
                realised_income = 0

            notional_profit = 0
            # notional_profit = (v_sign - closing_value)

            # ==============================================================
            # PER-TRANSACTION Cashflows Post Tax (Excel col AD)
            #
            #   total_gain (per row) = notional + unrealised + realised_profit
            #                          + realised_income
            #   tax_liability (AC)   = total_gain * row_gain_tax_rate
            #   Cashflows Post Tax (AD) = value_with_sign (Q) - tax_liability
            #
            # Applied to EVERY row: on Buy/plain rows the gain columns are 0,
            # so tax = 0 and AD == v_sign. Total Return Post Tax is the sum of
            # AD across the conc (emitted on the closing row).
            #
            # gain_tax_rate varies PER TRANSACTION — taken from the row, with
            # the same Direct (DI) override used in the closing block.
            # ==============================================================
            row_gain_tax_rate = flt(row.get("gain_tax_rate") or 0)
            if sub_cat in ("DIRECT",):
                row_gain_tax_rate = 0.1495

            # Per-row unrealised profit (Excel col W): Opening first-row of a
            # conc = SUMIFS(R,Opening) - SUMIFS(U,Opening); else 0 on plain
            # transaction rows (the Closing branch belongs to the synthetic
            # closing row emitted separately).
            row_unrealised = 0.0
            if is_opening_or_start and is_first_row:
                row_unrealised = round(
                    closing_value_opening_accumulator.get(key, 0)
                    - value_at_cost_opening_accumulator.get(key, 0), 2)

            row_total_gain = (flt(notional_profit) + flt(row_unrealised)
                              + flt(realised_profit) + flt(realised_income))
            row_tax_liability = row_total_gain * row_gain_tax_rate
            cashflow_post_tax = v_sign - row_tax_liability
            total_return_post_tax_accumulator[key] += cashflow_post_tax

            # sensex_cash_flows_map[key].append((filter_date, sensex_value))
            # value_at_cost_isin_accumulator[isin] += flt(row.get("value_at_cost") or 0)
            # closing_value_isin_accumulator[isin] += closing_value

            # avg_investment_counts[isin] += 1

            holding_days = (end_date - txn_date).days if txn_date and end_date else 0
            holding_years = holding_days / 365.25 if holding_days > 0 else 0
            
            # FIFO Unrealized Profit calculations
            # lots = fifo_lots_map.get(key, [])
            # qty_held = sum(lot[0] for lot in lots)
            # cost_basis = sum(lot[0] * lot[1] for lot in lots)
            # closing_price = closing_prices.get(key, 0)
            # market_value = qty_held * closing_price
            # unrealised_profit = market_value - cost_basis
            # unrealised_profit_key_accumulator[key] += unrealised_profit
            total_v_sign_sum = 0.0
            current_isin = None
            # Detect ISIN change to reset total_v_sign_sum
            if current_isin != isin:
                # If not first ISIN, you can output totals for previous ISIN here if needed
                total_v_sign_sum = 0.0
                current_isin = isin

            total_v_sign_sum += v_sign
            # Determine if this is the last row for this ISIN\
            # is_last_row = (
            #     idx == len(rows) - 1 or
            #     (rows[idx + 1].isin != isin)
            # )
            current_key = (row.isin, row.entity)
            is_last_row = (
                idx == len(rows) - 1 or
                (rows[idx + 1].isin, rows[idx + 1].entity) != current_key
            )

            # ==============================================================
            # PER-TRANSACTION Closing Value (Excel col R)
            #
            #  =ROUND(IF(OR(D="AIF",D="Private Equity"),
            #      IF(N="Opening", IF(G=G_prev, 0, -VLOOKUP(AIF Data, date)),
            #         IF(N="Closing", VLOOKUP(AIF Data, date), Q)),
            #      IF(N="Closing", Q,
            #         IF(N="Opening", IF(G<>G_prev, SUMIFS(Q,Opening), 0), Q))), 3)
            #
            #  These are TRANSACTION rows (never N="Closing"; the synthetic
            #  closing row is emitted separately), so the Closing branch is
            #  not reached here.
            #    AIF/PE : Opening first-row -> -VLOOKUP(aif,date) (already in
            #             closing_value_opening); Opening non-first -> 0; else Q
            #    non-AIF: Opening first-row -> SUMIFS(Q,Opening); Opening
            #             non-first -> 0; else Q
            # ==============================================================
            if is_aif_pe:
                if is_opening_or_start:
                    if is_first_row:
                        # -VLOOKUP(AIF Data, date) — already computed above
                        conc_key = normalize_key(row.conc)
                        row_closing_value = -(_np2(aif_price_map, conc_key, start_date, 0, "aif"))
                    else:
                        row_closing_value = 0.0
                else:
                    row_closing_value = v_sign
            else:
                if is_opening_or_start:
                    # SUMIFS(Q, Opening) for this conc = the opening v_sign
                    # accumulator, but only on the FIRST opening row; else 0.
                    if is_first_row:
                        row_closing_value = value_with_sign_opening_accumulator.get(key, 0)
                    else:
                        row_closing_value = 0.0
                else:
                    row_closing_value = v_sign
            closing_value = round(row_closing_value, 3)

            # Prepare data dict for this row
            data_row = {
                "isin": row.isin,
                "entity": row.entity,
                "new_mis": new_mis,
                "new_mis1": row.new_mis1,
                "sub_cat": row.sub_cat,
                "fund_name": fund_name_raw,
                "transaction_date": txn_date,
                # "fifo_securities": fifo_securities,
                "quantity": quantity,
                "unit_cost": row.unit_cost,
                "total_cost": row.total_cost,
                "value_at_cost": value_at_cost,
                "transaction_type": row.transaction_type,
                "quantity_with_sign": q_sign,
                "value_with_sign": v_sign,
                "closing_value": closing_value,
                "value_in_crores": "",
                "total_investment": "",
                "total_return": "",
                "avg_investment": avg_investment,
                "xirr": '',
                "xirr_percent": "",
                "pre_tax_return": "",
                "pre_tax_return_pct": "",
                "post_tax_return": "",
                "post_tax_return_pct": "",
                "ticker": ticker,
                "holding_days": holding_days,
                "holding_years": holding_years,
                "unrealised_profit": "",
            #    "cost_basis": cost_basis,
                "tax_liability": "",
                # "xirr_percent_isin": "",
                # "post_tax_return_pct_isin": '',
                "bm_units": bm_units,
                "benchmark_value": benchmark_value,
                "avg_benchmark": avg_benchmark,
                "sensex_units": sensex_units,
                "sensex_value": sensex_value,
                "sensex_avg": sensex_avg,
                "sensex_return": "",
                "sensex_pre_tax_return": "",
                "sensex_outperformance": sensex_outperformance,
                "notional_profit": notional_profit,
                "realised_profit": realised_profit,
                "realised_income": realised_income,
                "cashflow_post_tax": round(cashflow_post_tax, 2),
                
            }
            current_data_rows.append(data_row)
            # isin_active_entities = defaultdict(set)
            # isin = normalize_key(row.isin)
            # entity = normalize_key(row.entity)
            # isin_active_entities[isin].add(entity)
            if is_last_row:
                key = (isin, entity)
                # --- Excel VLOOKUP(G,...) equivalent ---
                first_txn_date = first_txn_date_map.get(key)
                # --- Normalize first txn date like Excel O column ---
                if first_txn_date:
                    if first_txn_date < start_date:
                        effective_first_date = start_date
                    elif first_txn_date > end_date:
                        effective_first_date = None
                    else:
                        effective_first_date = first_txn_date
                else:
                    effective_first_date = None
                # --- Holding period for return decision ---
                total_holding_days = (
                    (end_date - effective_first_date).days
                    if effective_first_date else 0
                )

                is_short_term = total_holding_days < 367
                # frappe.log_error(title="Holding Period Debug", message=f"ISIN: {isin}, Entity: {entity}, First Txn Date: {first_txn_date}, Effective First Date: {effective_first_date}, Total Holding Days: {total_holding_days}, Is Short Term: {is_short_term}")
                # today = datetime.today().date()
                # filter_date = start_date if txn_date < start_date else txn_date
                # holding_days = (end_date - filter_date).days
                # if row.isin in ["AJANTA INDIA FUND I", "INF174K014P6", "INF846K01W98", "INF0S5R01042", "DSIF II-Siana Capital","IRON PILLAR INDIA FUND II", "Singularity Growth Opportunities Fund 2","Unitary II"]:
                #     holding_days = (end_date - txn_date).days
                # frappe.log_error(title="Holding Days Debug", message=f"ISIN: {isin}, Holding Days: {holding_days}")
                # first_txn_date = avg_investment_accumulator.get(isin, today)
                # holding_days1 = (today - (first_txn_date if isinstance(first_txn_date, datetime) else today)).days or 365
                gain_tax_rate = flt(row.get("gain_tax_rate") or 0) #0.1794
                is_di = sub_cat in ("DIRECT")
                if is_di:
                    gain_tax_rate = 0.1495 #0.1495 #0.1495 1495# gain_tax_rate_pct / 100
                security_tax_rate = flt(row.get("security_tax_rate") or 0) #0.1794 #0.1794 1495# security_tax_rate_pct / 100 
                entity_rate = flt(row.get("entity_rate") or 0)
                entity_max_tax_rate = flt(row.get("entity_max_tax_rate") or 0) #0.3461 #0.3461 #entity_rate_pct / 100
                isin = row.isin
                entity = row.entity
                key = (isin, entity)
                # Step 1: Build mapping of ISIN -> list of entities
                total_avg_investment = 0
                closing_value = 0
                avg_investment = 0
                value_with_sign = 0
                total_return = 0
                
                
                is_dsec_tf = sub_cat in ("Direct M2M - GSEC", "Taxfree")
                has_ticker = bool(ticker)
                entities = isin_entity_map.get(isin, set())
                isin_key = normalize_key(isin)
                entity_key = normalize_key(entity)
                if ticker:
                    if is_aif_pe:    
                        conc_key = normalize_key(row.conc)
                        closing_value = _np2(aif_price_map, conc_key, end_date, 0, "aif")
                        closing_value_accumulator[key] += closing_value                            
                        value_with_sign = closing_value_map.get(key, 0)
                        value_with_sign_accumulator[key] += value_with_sign
                        total_return = value_with_sign_key_accumulator[key] + closing_value_map.get(key, 0)
                        if quantity_with_sign_key_accumulator[key] == 0:
                            avg_investment = abs(avg_investment_accumulator[key])
                        else:
                            avg_investment = avg_investment_accumulator[key]                       
                        total_avg_investment_accumulator[key] += avg_investment
                        
                    else:
                        closing_value = closing_value_map.get(key, 0)
                        value_with_sign = closing_value_map.get(key, 0)
                        value_with_sign_accumulator[key] += value_with_sign
                        if quantity_with_sign_key_accumulator[key] == 0:
                            avg_investment = abs(avg_investment_accumulator[key])
                        else:
                            avg_investment = avg_investment_accumulator[key]
                        total_avg_investment_accumulator[key] += avg_investment
                        closing_value_accumulator[key] += closing_value
                        total_return = value_with_sign_key_accumulator[key] + closing_value_map.get(key, 0)
                else:
                    closing_value = _np3(oi_isin_price_map, isin_key, end_date, entity_key, 0, "oiisin")
                    value_with_sign = closing_value
                    value_with_sign_key_accumulator[key] += value_with_sign
                    if quantity_with_sign_key_accumulator[key] == 0:
                        avg_investment = abs(avg_investment_accumulator[key] + (value_with_sign_key_accumulator[key] / 2))
                    else:
                        avg_investment = avg_investment_accumulator[key] + (value_with_sign_key_accumulator[key] / 2)
                    
                    avg_investment_accumulator[key] += avg_investment
                    total_avg_investment_accumulator[key] += avg_investment
                    total_return = value_with_sign_key_accumulator[key]
                    if is_aif_pe:    
                        conc_key = normalize_key(row.conc)
                        closing_value = _np2(aif_price_map, conc_key, end_date, 0, "aif")
                    closing_value_accumulator[key] += closing_value
                        
                is_equity = (row.get("new_mis") or "").upper() == "EQUITY"
                is_non_equity = not is_equity
                xirr_ar = 0
                xirra = 0
                total_investment1 = 0
                total_return1 = 0
                xirr_percent = 0
                # total_avg_investment = 0
                # total_investment = 0
                SPECIAL_ISINS = {"IN0020240126", "IN0020240019", "INE053F07629"} # Add special ISINs here, "INE733E07JM3"


                if is_equity and total_avg_investment_accumulator.get(key, 0) > 100:
                    if is_short_term:
                        total_investment1 = abs(investment_only_accumulator.get(key, 0))
                        total_return1 = value_with_sign_key_accumulator.get(key, 0) + closing_value_map.get(key, 0)
                        xirr_percent = (total_return1 / total_investment1) if total_investment1 else 0
                        # frappe.log_error(title="XIRR Percent Debug", message=f"ISIN: {isin}, Entity: {entity}, XIRR Percent: {xirr_percent}")
                    else:
                        xirr_percent = xirr_entity_results.get(key, 0)
                        # frappe.log_error(title="XIRR Percent Debug", message=f"ISIN: {isin}, Entity: {entity}, XIRR Percent: {xirr_percent}")
                elif has_ticker and total_avg_investment_accumulator.get(key, 0) > 100:
                    xirr_percent = xirr_entity_results.get(key, 0)
                elif not has_ticker and total_avg_investment_accumulator.get(key, 0) != 0:
                    xirr_percent = xirr_entity_nt_results.get(key, 0)
                    # frappe.log_error("title:xirr", message=f"{xirr_percent}")
                else:
                    xirra = 0
                    xirr_percent = 0
                    # frappe.log_error(title="else out", message=f"ISIN: {key}, Total Avg Investment: {total_avg_investment_accumulator.get(isin, 0)}")    
                    pre_tax_return = 0
                    pre_tax_return_pct = 0
                    post_tax_return = 0
                    post_tax_return_pct = 0


                if isin == "Fixed Deposit HDFC":
                    xirr_percent = 0.035  # 7.5% for Fixed Deposit HDFC

                if xirr_percent is not None and total_avg_investment_accumulator.get(key, 0) != 0:
                    xirra = xirr_percent * total_avg_investment_accumulator.get(key, 0)
                else:
                    xirra = total_return
                    xirr_percent = xirra / total_avg_investment_accumulator.get(key, 0) if total_avg_investment_accumulator.get(key, 0) else 0

                xirr_accumulator[key] += xirra
                if xirra > 0:
                    pre_tax_return = (xirr_percent) * total_avg_investment_accumulator.get(key, 0) * (1 - security_tax_rate) / (1 - entity_rate)
                else:
                    pre_tax_return = xirra
                
                pre_tax_return_accumulator[key] += pre_tax_return
                pre_tax_return_pct = (pre_tax_return / total_avg_investment_accumulator.get(key, 0) * 100) if total_avg_investment_accumulator.get(key, 0) else 0 
                
                
                total_closing_value_accumulator[key] += closing_value
                # total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value
                total_return_accumulator[key] += total_return
                total_quantity_with_sign_accumulator[key] += quantity_with_sign_key_accumulator[key]
                # total_investment_accumulator[key] += abs(investment_only_accumulator.get(key, 0))

                notional_profit = 0
                notional_profitp = 0
                # realised_profit = 0
                # notional_profit = value_with_sign - closing_value
                notional_profit = (value_with_sign - closing_value)
                notional_profit_accumulator[key] = notional_profit
                notional_profitp = (value_with_sign - closing_value) + round(value_with_sign_opening_accumulator.get(key, 0) - closing_value_opening_accumulator.get(key, 0), 2)
                # + round(value_with_sign_opening_accumulator.get(key, 0) - closing_value_opening_accumulator.get(key, 0), 2)
                # frappe.log_error(title="Notional Profit Debug", message=f"ISIN: {isin}, Entity: {entity}, Value with Sign: {value_with_sign}, Closing Value: {closing_value}, value_with_sign_opening: {value_with_sign_opening_accumulator.get(key, 0)}, closing_value_opening: {closing_value_opening_accumulator.get(key, 0)}, Notional Profit: {notional_profit}")
                # frappe.log_error(title="Notional Profit Debug", message=f"ISIN: {isin}, Entity: {entity}, Value with Sign: {value_with_sign}, Closing Value: {closing_value}, Notional Profit: {notional_profit}")
                position_fully_sold = (quantity_with_sign_key_accumulator.get(key, 0) == 0)
                # if position_fully_sold:
                #     # No units held -> no unrealised profit at all.
                #     unrealised_profit = 0.0
                #     frappe.log_error(title="Unrealised Profit Debug", message=f"ISIN: {isin}, Entity: {entity}, Closing Value: {closing_value}, Value at Cost: {value_at_cost_key_accumulator.get(key, 0)}, Unrealised Profit: {unrealised_profit}") 
                # else:
                unrealised_profit = (closing_value -(-value_at_cost_key_accumulator.get(key, 0)))
                unrealised_profitp = (closing_value - value_at_cost_key_accumulator.get(key, 0)) + round(closing_value_opening_accumulator.get(key, 0) - value_at_cost_opening_accumulator.get(key, 0),2)
                # frappe.log_error(title="Unrealised Profit Debug", message=f"ISIN: {isin}, Entity: {entity}, Closing Value: {closing_value}, Value at Cost: {value_at_cost_key_accumulator.get(key, 0)}, Unrealised Profit: {unrealised_profit}") 
                    # + round(closing_value_opening_accumulator.get(key, 0) - value_at_cost_opening_accumulator.get(key, 0),2)
                # frappe.log_error(title="Unrealised Profit Debug", message=f"ISIN: {isin}, Entity: {entity}, Closing Value: {closing_value}, Value at Cost: {value_at_cost_key_accumulator.get(key, 0)}, closing_value_opening: {closing_value_opening_accumulator.get(key, 0)}, value_at_cost_opening: {value_at_cost_opening_accumulator.get(key, 0)}, Unrealised Profit: {unrealised_profit}")
                # realised_profit = value_with_sign_key_accumulator.get(key, 0) + value_at_cost_key_accumulator.get(key, 0)
                realised_income = 0
                realised_profit = 0
                total_gain = 0
                total_gain = (notional_profit + unrealised_profit + realised_profit + realised_income)
                # taxable_gain = total_gain if total_gain > 0 else 0.0
                tax_liability = total_gain * gain_tax_rate
                total_gainp = 0
                total_gainp = (notional_profitp + unrealised_profitp + realised_profit_accumulator.get(key, 0) + realised_income_accumulator.get(key, 0))
                tax_liabilityp = total_gainp * gain_tax_rate
                # frappe.log_error(title="Tax Liability Debug", message=f"ISIN: {isin}, Entity: {entity}, Unrealised Profit: {unrealised_profit}, Notional Profit: {notional_profit}, Gain Tax Rate: {gain_tax_rate}, Tax Liability: {tax_liability}")
                unrealised_profit_key_accumulator[key] = unrealised_profit
                tax_liability_key_accumulator[key] = tax_liability
                
                total_return_post_tax = 0
                post_tax_return_per = 0
                post_tax_return = 0
                post_tax_return_pct = 0
                if pre_tax_return != 0 and total_avg_investment_accumulator.get(key, 0) > 100:
                    if isin == "Fixed Deposit HDFC":
                        post_tax_return = 0.035 * (1 - entity_max_tax_rate)
                        post_tax_return_pct = (post_tax_return / total_avg_investment_accumulator.get(key, 0) * 100) if total_avg_investment_accumulator.get(key, 0) else 0
                    elif is_equity:
                        total_return_post_tax = total_return_accumulator.get(key, 0) - tax_liabilityp
                        # frappe.log_error(title="Post Tax Return Debug", message=f"ISIN: {isin}, Entity: {entity}, total return: {total_return_accumulator.get(key, 0)}, tax liability: {tax_liability}, notional profit: {notional_profit}, total return post tax: {total_return_post_tax}")
                        post_tax_return_per = total_return_post_tax / abs(investment_only_accumulator.get(key, 0)) if abs(investment_only_accumulator.get(key, 0)) else 0
                        # frappe.log_error(title="Post Tax Return Per Debug", message=f"ISIN: {isin}, Entity: {entity}, investment: {investment_only_accumulator.get(key, 0)}, Post Tax Return Per: {post_tax_return_per}")  
                        post_tax_return = post_tax_return_per * total_avg_investment_accumulator.get(key, 0)
                        # frappe.log_error(title="Post Tax Return Debug", message=f"ISIN: {isin}, Entity: {entity}, Post Tax Return: {post_tax_return}, Total Avg Investment: {total_avg_investment_accumulator.get(key, 0)}")    
                        post_tax_return_pct = (post_tax_return / total_avg_investment_accumulator.get(key, 0) * 100) if total_avg_investment_accumulator.get(key, 0) else 0
                        # frappe.log_error(title="Post Tax Return Pct Debug", message=f"ISIN: {isin}, Entity: {entity}, Post Tax Return Pct: {post_tax_return_pct}, Total Avg Investment: {total_avg_investment_accumulator.get(key, 0)}")
                    else:
                        # _pre_per = (pre_tax_return / total_avg_investment_accumulator.get(key, 0)) if total_avg_investment_accumulator.get(key, 0) else 0
                        # if pre_tax_return > 0:
                        #     post_tax_return_per = _pre_per * (1 - entity_max_tax_rate)
                        # else:
                        #     post_tax_return_per = _pre_per
                        post_tax_return_per = (pre_tax_return / total_avg_investment_accumulator.get(key, 0)) * (1 - entity_max_tax_rate)
                        post_tax_return = post_tax_return_per * total_avg_investment_accumulator.get(key, 0)
                        post_tax_return_pct = (post_tax_return / total_avg_investment_accumulator.get(key, 0) * 100) if total_avg_investment_accumulator.get(key, 0) else 0
                    
                    post_tax_return_accumulator[key] += post_tax_return
                    # bm_units = benchmark_units_accumulator[key]
                    # bm_price = bm_price_dates.get(end_date, 0)
                    # benchmark_value = bm_units * bm_price
                    # benchmark_value_accumulator[key] += benchmark_value
                    sensex_closing_units = 0
                    sensex_closing_value = 0
                    sensex_closing_units = sensex_units_accumulator[key]
                    sensex_price = _np2(price_map, sensext, end_date, 0, "p")
                    sensex_closing_value = sensex_closing_units * sensex_price
                    sensex_closing_value_accumulator[key] += sensex_closing_value
                    sensex_closing_units_accumulator[key] += sensex_closing_units
                    # sensex_cash_flows_map[key].append((end_date, sensex_closing_value))
                    sensex_xirr = 0
                    sensex_return = 0
                    sensex_pre_tax_return = 0
                    # current_key = (row.isin, row.entity)

                    # for xirr_key, flows in sensex_cash_flows_map.items():
                    #     flows_sorted = sorted(flows, key=lambda x: x[0])
                    #     sensex_xirr = calculate_xirr(flows_sorted)
                    #     sensex_xirr_results[xirr_key] = sensex_xirr
                    #     frappe.log_error(title="Sensex XIRR Debug", message=f"ISIN: {xirr_key[0]}, Entity: {xirr_key[1]}, Sensex Cash Flows: {flows_sorted}, Sensex XIRR: {sensex_xirr}")
                    if sensex_avg_accumulator.get(key, 0) > 100:
                        if not is_short_term:
                            sensex_xirr = sensex_xirr_results.get(key, 0)
                            # # frappe.log_error(title="Sensex XIRR Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Sensex XIRR: {sensex_xirr}, Sensex Avg: {sensex_avg_accumulator.get(key, 0)}")
                            # sensex_pre_tax_return = sensex_xirr * sensex_avg_accumulator.get(key, 0) if sensex_avg_accumulator.get(key, 0) else 0
                            # # frappe.log_error(title="Sensex Return Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Sensex XIRR: {sensex_xirr}, Sensex Avg: {sensex_avg_accumulator.get(key, 0)}, Sensex Return: {sensex_return}")
                            # sensex_pre_tax_return_accumulator[key] += sensex_pre_tax_return
                            # sensex_return = (sensex_pre_tax_return / sensex_avg_accumulator.get(key, 0) * 100) if sensex_avg_accumulator.get(key, 0) else 0
                            # sensex_return_accumulator[key] += sensex_return
                        else:
                            flows = sensex_cash_flows_map.get(key, [])
                            # Includes the closing value
                            total_value = sum(v for _, v in flows)
                            # Only investment cashflows (negative values)
                            total_sensex_investment = -sum(v for _, v in flows if v < 0)
                            if total_sensex_investment > 0:
                                sensex_xirr = total_value / total_sensex_investment
                            else:
                                sensex_xirr = 0
                    else:
                        sensex_return = 0
                        
                    
                    sensex_pre_tax_return = sensex_xirr * sensex_avg_accumulator.get(key, 0) if sensex_avg_accumulator.get(key, 0) else 0
                    # frappe.log_error(title="Sensex Return Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Sensex XIRR: {sensex_xirr}, Sensex Avg: {sensex_avg_accumulator.get(key, 0)}, Sensex Return: {sensex_return}")
                    sensex_pre_tax_return_accumulator[key] += sensex_pre_tax_return
                    sensex_return = (sensex_pre_tax_return / sensex_avg_accumulator.get(key, 0) * 100) if sensex_avg_accumulator.get(key, 0) else 0
                    sensex_return_accumulator[key] += sensex_return
            
                    # xirr_entity_results = {}
                    # for key, flows in cash_flows_map.items():
                    #     flows_sorted = sorted(flows, key=lambda x: x[0])
                    #     xirr_val = calculate_xirr(flows_sorted)
                    #     xirr_entity_results[key] = xirr_val
                    # if is_short_term:
                    #     sensex_return = sensex_value_accumulator.get(key, 0) / abs(investment_only_accumulator.get(key, 0)) if abs(investment_only_accumulator.get(key, 0)) else 0
                    # else:
                    #     sensex_xirr_results[key] = calculate_xirr(sorted(sensex_cash_flows_map[key],key=lambda x: x[0]))
                
                closing_row = {
                    "isin": row.isin,
                    "entity": row.entity,
                    "new_mis": new_mis,
                    "new_mis1": row.new_mis1,
                    "sub_cat": row.sub_cat,
                    "fund_name": row.fund_name,
                    "transaction_date": end_date,
                    "fifo_securities": round(fifo_securities_accumulator[key], 3),
                    "quantity_with_sign": abs(quantity_with_sign_key_accumulator[key]),
                    "value_with_sign": round(value_with_sign, 2),
                    "closing_value": round(closing_value, 2), #round(closing_value_isin_map.get(row.isin, 0),2),
                    "value_in_crores": round(closing_value / 1e7),
                    # "closing_value_isin": closing_value_isin_map.get(row.isin, 0),
                    "avg_investment": avg_investment,
                    "xirr": round(xirra, 2),
                    "xirr_percent": round(xirr_percent * 100, 2),
                    "pre_tax_return": round(pre_tax_return, 2),
                    "pre_tax_return_pct": round(pre_tax_return_pct, 2),
                    "post_tax_return": round(post_tax_return, 2),
                    "post_tax_return_pct": round(post_tax_return_pct, 2),
                    "unrealised_profit": round(unrealised_profit, 2),
                    "transaction_type": "Closing",
                    # "total_investment": abs(value_with_sign_isin_accumulator[isin]),
                    "total_investment": round(-(investment_only_accumulator[key]), 2),
                    "total_return": round(total_return, 2),
                    # Total Return Post Tax = sum of per-row Cashflows Post Tax (AD)
                    "total_return_post_tax": round(total_return_post_tax_accumulator.get(key, 0), 2),
                    # "total_return": closing_value_isin_map.get(row.isin, 0) + (value_with_sign_isin_accumulator[isin]),
                    "tax_liability": round(tax_liability, 2),
                    "ticker": ticker,
                    "value_at_cost": -(value_at_cost_key_accumulator[key]),
                    # "bm_units": benchmark_units_accumulator[key],
                    # "benchmark_value": benchmark_value,
                    # "avg_benchmark": avg_benchmark_accumulator[key],
                    "sensex_units": sensex_closing_units_accumulator[key],
                    "sensex_value": sensex_closing_value_accumulator[key],
                    "sensex_avg": sensex_avg_accumulator[key],
                    "sensex_pre_tax_return": round(sensex_pre_tax_return_accumulator.get(key, 0), 2),
                    "sensex_return": round(sensex_return_accumulator.get(key, 0), 2),
                    "sensex_outperformance": round(sensex_outperformance_accumulator.get(key, 0), 2),
                    "notional_profit": round(notional_profit, 2),
                    "realised_profit": round(realised_profit, 2),
                    "realised_income": round(realised_income, 2)
                }
                # data.append(closing_row)

                if closing_row["transaction_type"] == "Closing":
                    sub_cat = row.sub_cat or "OTHERS"
                    grouped[sub_cat].append({
                        "closing": closing_row, 
                        "data_rows": current_data_rows
                    })
                    current_data_rows = []

    except Exception as e:
        frappe.log_error(message=str(e), title="Report Execution Error")
        raise
                    # sub_cat → subtotal row
    
    for sub_cat, items in grouped.items():
        closing_rows = [i["closing"] for i in items]
        subtotal = {
            "isin": "",
            "entity": "",
            "new_mis1": "",
            "sub_cat": sub_cat,
            "fund_name": f"{sub_cat} TOTAL",
            "transaction_date": "",
            # "bm_units": round(sum(r.get("bm_units") or 0 for r in closing_rows), 3),
            # "benchmark_value": round(sum(r.get("benchmark_value") or 0 for r in closing_rows), 3),
            # "avg_benchmark": round(sum(r.get("avg_benchmark") or 0 for r in closing_rows), 2),
            "sensex_units": round(sum(r.get("sensex_units") or 0 for r in closing_rows), 3),
            "sensex_value": round(sum(r.get("sensex_value") or 0 for r in closing_rows), 3),
            "sensex_avg": round(sum(r.get("sensex_avg") or 0 for r in closing_rows), 2),
            "sensex_pre_tax_return": round(sum(r.get("sensex_pre_tax_return") or 0 for r in closing_rows), 2),
            "sensex_return": round(sum(r.get("sensex_pre_tax_return") or 0 for r in closing_rows), 2) / sum(r.get("sensex_avg") or 0 for r in closing_rows) * 100 if sum(r.get("sensex_avg") or 0 for r in closing_rows) > 100 else 0,
            "sensex_outperformance": round(sum(r.get("sensex_outperformance") or 0 for r in closing_rows), 2),
            "fifo_securities": round(sum(r.get("fifo_securities") or 0 for r in closing_rows), 3),
            "quantity_with_sign": sum(r["quantity_with_sign"] for r in closing_rows),
            "value_with_sign": sum(r["value_with_sign"] for r in closing_rows),
            "closing_value": sum(r["closing_value"] for r in closing_rows),
            "value_in_crores": round(sum(r["closing_value"] for r in closing_rows) / 1e7, 2),
            "avg_investment": sum(r["avg_investment"] for r in closing_rows),
            "xirr": sum(r["xirr"] for r in closing_rows) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "xirr_percent": round(sum(r["xirr"] for r in closing_rows) / sum(r["avg_investment"] for r in closing_rows) * 100, 2) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "pre_tax_return": round(sum(r["pre_tax_return"] for r in closing_rows), 2),
            "pre_tax_return_pct": round(sum(r["pre_tax_return"] for r in closing_rows) / sum(r["avg_investment"] for r in closing_rows) * 100, 2) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "post_tax_return": sum(r["post_tax_return"] for r in closing_rows),
            "post_tax_return_pct": round(sum(r["post_tax_return"] for r in closing_rows) / sum(r["avg_investment"] for r in closing_rows) * 100, 2) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "total_investment": sum(r["total_investment"] for r in closing_rows),
            "total_return": sum(r["total_return"] for r in closing_rows),
            "unrealised_profit": sum(r["unrealised_profit"] for r in closing_rows),
            "tax_liability": sum(r["tax_liability"] for r in closing_rows),
            "value_at_cost": sum(r["value_at_cost"] for r in closing_rows),
            "notional_profit": sum(r["notional_profit"] for r in closing_rows),
            "realised_profit": sum(r["realised_profit"] for r in closing_rows),
            "realised_income": sum(r["realised_income"] for r in closing_rows),
            "transaction_type": "",
            "indent": 0,
            "is_group": 1,
            "collapsed": True
        }
        subtotals[sub_cat] = subtotal

    final_data = []
    for sub_cat in sorted(grouped.keys()):
        sub_parent = subtotals[sub_cat]
        sub_parent.update({
            "indent": 0,
            "is_group": 1,
            "collapsed": 1
        })
        final_data.append(sub_parent)

        for block in grouped[sub_cat]:

            closing = block["closing"]
            closing.update({
                "indent": 1,
                "is_group": 1,
                "collapsed": 1
            })
            final_data.append(closing)

            for dr in block["data_rows"]:
                dr.update({
                    "indent": 2,
                    "is_group": 0
                })
                final_data.append(dr)
    grand_total_quanity_with_sign = 0
    grand_total_value_with_sign = 0
    for sub_cat, items in grouped.items():
        for block in items:
            closing = block["closing"]
            grand_total_quanity_with_sign += closing.get("quantity_with_sign", 0)
            grand_total_value_with_sign += closing.get("value_with_sign", 0)

    # grand_total_quanity_with_sign = sum(total_quantity_with_sign_accumulator.values())
    # grand_total_value_with_sign = sum(value_with_sign_accumulator.values())
    grand_total_investment = abs(sum(investment_only_accumulator.values()))
    grand_total_unrealised_profit = sum(unrealised_profit_key_accumulator.values())
    grand_total_tax_liability = sum(tax_liability_key_accumulator.values())
    grand_total_return = sum(total_return_accumulator.values())
    grand_total_post_tax_return = sum(post_tax_return_accumulator.values())
    grand_total_pre_tax_return = sum(pre_tax_return_accumulator.values())
    grand_total_xirr = sum(xirr_accumulator.values())
    grand_total_avg_investment = sum(total_avg_investment_accumulator.values())
    grand_total_closing_value = sum(total_closing_value_accumulator.values())
    grand_total_value_at_cost = sum(value_at_cost_key_accumulator.values())
    grand_total_fifo_securities = sum(fifo_securities_accumulator.values())
    # grand_total_bm_units = sum(benchmark_units_accumulator.values())
    # grand_total_benchmark_value = sum(benchmark_value_accumulator.values())
    # grand_total_avg_benchmark = sum(avg_benchmark_accumulator.values())
    grand_total_sensex_units = sum(sensex_closing_units_accumulator.values())
    grand_total_sensex_value = sum(sensex_closing_value_accumulator.values())
    grand_total_sensex_avg = sum(sensex_avg_accumulator.values())
    grand_total_sensex_pre_tax_return = sum(sensex_pre_tax_return_accumulator.values())
    grand_total_sensex_outperformance = sum(sensex_outperformance_accumulator.values())
    grand_total_notional_profit = sum(notional_profit_accumulator.values())
    grand_total_realised_profit = sum(realised_profit_accumulator.values()) 
    grand_total_realised_income = sum(realised_income_accumulator.values())

    total_xirr_percent_isin = grand_total_xirr / grand_total_avg_investment * 100 if grand_total_avg_investment else 0
    total_pre_tax_return_pct = grand_total_pre_tax_return / grand_total_avg_investment * 100 if grand_total_avg_investment else 0
    total_post_tax_return_pct = grand_total_post_tax_return / grand_total_avg_investment * 100 if grand_total_avg_investment else 0
    total_sensex_return = grand_total_sensex_pre_tax_return / grand_total_sensex_avg * 100 if grand_total_sensex_avg else 0 
    # frappe.log_error(title="Grand Total Debug", message=f"Grand Total Pre-Tax Return: {grand_total_pre_tax_return}, Grand Total Post-Tax Return: {grand_total_post_tax_return}, Grand Total Avg Investment: {grand_total_avg_investment}")
    total_row = {
        "isin": "TOTAL",
        "entity": "",
        "fund_name": "Grand Total",
        "transaction_date": "",
        "quantity": "",
        "unit_cost": "",
        "total_cost": "",
        "transaction_type": "TOTAL",
        "fifo_securities": round(grand_total_fifo_securities, 3),
        "quantity_with_sign": abs(grand_total_quanity_with_sign),
        "value_with_sign": round(grand_total_value_with_sign, 2),
        "closing_value": round(grand_total_closing_value, 2),
        "value_in_crores": round(grand_total_closing_value / 1e7),
        "total_investment": round(grand_total_investment, 2),
        "total_return": round(grand_total_return, 2),
        "avg_investment": round(grand_total_avg_investment, 0),
        "xirr": round(grand_total_xirr, 2),
        "xirr_percent": round(total_xirr_percent_isin, 2),
        "pre_tax_return": round(grand_total_pre_tax_return, 2),
        "pre_tax_return_pct": round(total_pre_tax_return_pct, 2),
        "post_tax_return": round(grand_total_post_tax_return, 2),
        "post_tax_return_pct": round(total_post_tax_return_pct, 2),
        "holding_days": "",
        "holding_years": "",
        "unrealised_profit": grand_total_unrealised_profit,
        "tax_liability": grand_total_tax_liability,
        "etr_pct": "",
        "ticker": "",
        "avg_investment_isin": "",
        "closing_value_isin": round(grand_total_closing_value, 2),
        # "quantity_with_sign_isin": grand_total_qty,
        "value_at_cost": round(grand_total_value_at_cost, 2),
        # "bm_units": round(grand_total_bm_units, 3),
        # "benchmark_value": round(grand_total_benchmark_value, 3),
        # "avg_benchmark": round(grand_total_avg_benchmark, 2),
        "sensex_units": round(grand_total_sensex_units, 3),
        "sensex_value": round(grand_total_sensex_value, 3),
        "sensex_avg": round(grand_total_sensex_avg, 2),
        "sensex_return": round(total_sensex_return, 2),
        "sensex_pre_tax_return": round(grand_total_sensex_pre_tax_return, 2),
        "sensex_outperformance": round(grand_total_sensex_outperformance, 2),
        "notional_profit": round(grand_total_notional_profit, 2),
        "realised_profit": round(grand_total_realised_profit, 2),
        "realised_income": round(grand_total_realised_income, 2),
        "indent": 0,
        "is_group": 1,
    }
    final_data.append(total_row)
    # data.append(total_row)
    # if show_closing_only:
    #     data = [d for d in data if (d.get("transaction_type")).upper() == "CLOSING" or (d.get("isin") == "TOTAL")]
    # return columns, data
    # if view_type == "Entity Pivot":
    #     return build_entity_pivot_view(grouped)
    # else:
    #     return columns, final_data
    pivot_map = {
    "MIS1 Summary": ["new_mis1"],
    "MIS1 → Sub Category": ["new_mis1", "sub_cat"],
    "MIS1 → Entity": ["new_mis1", "entity"],
    }

    if view_type == "Entity Pivot":
        return build_entity_pivot_view(grouped)

    elif view_type in pivot_map:
        return build_pivot_view(grouped, pivot_map[view_type], filters)

    else:
        return columns, final_data

def get_nearest_value(doctype, target_date):
    # `doctype` is interpolated into the table name (`tab{doctype}`), which
    # cannot be parameterized. Today all callers pass hardcoded literals
    # ("Sensextr", "CBI"), but validate defensively so a future caller can
    # never turn this into SQL injection. Only allow known benchmark tables.
    _ALLOWED_BENCHMARK_DOCTYPES = {"Sensextr", "CBI", "MIBOR"}
    if doctype not in _ALLOWED_BENCHMARK_DOCTYPES:
        frappe.throw(f"Unsupported benchmark doctype: {doctype}")

    row = frappe.db.sql(f"""
        SELECT value, date
        FROM `tab{doctype}`
        WHERE date <= %s
        ORDER BY date DESC
        LIMIT 1
    """, (target_date,), as_dict=True)

    return row[0]["value"] if row else None
def build_pivot_view(grouped, group_fields, filters=None):
    from collections import defaultdict

    try:
        filters = filters or {}

        start_date = to_date(getdate(filters.get("start_date")))
        end_date = to_date(getdate(filters.get("end_date")))

        # 🔴 HARD VALIDATION
        if not start_date or not end_date:
            frappe.throw("Start Date and End Date are required")

        frappe.log_error("DEBUG START", f"{start_date} → {end_date}")

        is_single_level = len(group_fields) == 1

        # ---------------------------
        # Collect closing rows
        # ---------------------------
        closing_rows = []
        for sub_cat, items in grouped.items():
            for block in items:
                closing_rows.append(block["closing"])

        frappe.log_error("STEP 1", f"Closing rows: {len(closing_rows)}")

        # ---------------------------
        # Aggregate
        # ---------------------------
        grouped_data = defaultdict(lambda: {
            "closing_value": 0,
            "avg_investment": 0,
            "pre_tax_return": 0
        })

        for r in closing_rows:
            key = tuple((r.get(f) or "OTHERS") for f in group_fields)

            grouped_data[key]["closing_value"] += r.get("closing_value", 0)
            grouped_data[key]["avg_investment"] += r.get("avg_investment", 0)
            grouped_data[key]["pre_tax_return"] += r.get("pre_tax_return", 0)

        frappe.log_error("STEP 2", f"Grouped keys: {len(grouped_data)}")

        total_closing = sum(v["closing_value"] for v in grouped_data.values())
        total_avg = sum(v["avg_investment"] for v in grouped_data.values())
        total_pre_tax = sum(v["pre_tax_return"] for v in grouped_data.values())

        # ---------------------------
        # BENCHMARK ENGINE (SAFE FALLBACK)
        # ---------------------------
        benchmark_map = {}

        # --- Equity (SensexTR)
        sensex_start = get_nearest_value("Sensextr", start_date)
        sensex_end = get_nearest_value("Sensextr", end_date)

        if sensex_start and sensex_end and sensex_start != 0:
            benchmark_map["EQUITY"] = (sensex_end / sensex_start) - 1
        else:
            benchmark_map["EQUITY"] = 0
            frappe.log_error("Benchmark Missing", f"Sensex fallback used or missing {start_date} → {end_date}")

        # --- Long Term Debt (CBI CAGR)
        bond_start = get_nearest_value("CBI", start_date)
        bond_end = get_nearest_value("CBI", end_date)

        if bond_start and bond_end and bond_start != 0:
            days = (end_date - start_date).days or 1
            benchmark_map["LONG TERM DEBT"] = (bond_end / bond_start) ** (365 / days) - 1
        else:
            benchmark_map["LONG TERM DEBT"] = 0
            frappe.log_error("Benchmark Missing", f"CBI fallback used or missing {start_date} → {end_date}")

        # --- Short Term Debt (MIBOR AVG SAFE)
        benchmark_map["SHORT TERM DEBT"] = 0

        if frappe.db.exists("DocType", "MIBOR"):
            mibor = frappe.get_all(
                "MIBOR",
                filters={"date": ["between", [start_date, end_date]]},
                fields=["value"]
            )

            if mibor:
                avg_mibor = sum(r["value"] for r in mibor) / len(mibor)
                benchmark_map["SHORT TERM DEBT"] = avg_mibor / 100
            else:
                frappe.log_error("Benchmark Missing", "MIBOR data empty")
        else:
            frappe.log_error("Benchmark Missing", "MIBOR DocType not found")

        # ---------------------------
        # Columns
        # ---------------------------
        columns = []

        for f in group_fields:
            columns.append({
                "label": f.replace("_", " ").title(),
                "fieldname": f,
                "fieldtype": "Data",
                "width": 180
            })

        columns += [
            {"label": "Value in Crores", "fieldname": "closing_value_cr", "fieldtype": "Float", "precision": 2},
            {"label": "% to Total", "fieldname": "avg_investment_pct", "fieldtype": "Percent"},
            {"label": "Annualized Return %", "fieldname": "pre_tax_return_pct", "fieldtype": "Percent"},
            {"label": "Benchmark %", "fieldname": "benchmark", "fieldtype": "Percent"}
        ]

        # ---------------------------
        # Build tree
        # ---------------------------
        if is_single_level:
            tree = {k[0]: [(k, v)] for k, v in grouped_data.items()}
        else:
            tree = defaultdict(list)
            for key, vals in grouped_data.items():
                tree[key[0]].append((key, vals))

        frappe.log_error("STEP 4", f"Tree Keys Sample: {list(tree.keys())[:5]}")

        data = []

        # ---------------------------
        # Build rows
        # ---------------------------
        for parent in sorted(tree.keys()):
            frappe.log_error("STEP 5", f"Processing: {parent}")

            # ---------- SINGLE LEVEL
            if is_single_level:
                vals = tree[parent][0][1]

                closing_cr = vals["closing_value"] / 1e7
                avg_pct = (vals["avg_investment"] / total_avg * 100) if total_avg else 0
                pre_tax_pct = (
                    vals["pre_tax_return"] / vals["avg_investment"] * 100
                    if vals["avg_investment"] else 0
                )

                benchmark = benchmark_map.get((parent or "").upper(), 0)

                data.append({
                    group_fields[0]: parent,
                    "closing_value_cr": round(closing_cr, 2),
                    "avg_investment_pct": round(avg_pct, 2),
                    "pre_tax_return_pct": round(pre_tax_pct, 2),
                    "benchmark": round(benchmark * 100, 2)
                })
                continue

            # ---------- MULTI LEVEL
            parent_closing = sum(v["closing_value"] for _, v in tree[parent])
            parent_avg = sum(v["avg_investment"] for _, v in tree[parent])
            parent_pre_tax = sum(v["pre_tax_return"] for _, v in tree[parent])

            parent_row = {
                group_fields[0]: f"{parent} TOTAL",
                "indent": 0,
                "is_group": 1,
                "collapsed": 1,
                "closing_value_cr": round(parent_closing / 1e7, 2),
                "avg_investment_pct": round((parent_avg / total_avg * 100), 2) if total_avg else 0,
                "pre_tax_return_pct": round((parent_pre_tax / parent_avg * 100), 2) if parent_avg else 0,
                "benchmark": round(benchmark_map.get((parent or "").upper(), 0) * 100, 2)
            }

            data.append(parent_row)

            for key, vals in tree[parent]:
                row = {"indent": 1}

                for i, f in enumerate(group_fields):
                    row[f] = key[i]

                closing_cr = vals["closing_value"] / 1e7
                avg_pct = (vals["avg_investment"] / total_avg * 100) if total_avg else 0
                pre_tax_pct = (
                    vals["pre_tax_return"] / vals["avg_investment"] * 100
                    if vals["avg_investment"] else 0
                )

                benchmark = benchmark_map.get((row[group_fields[0]] or "").upper(), 0)

                row.update({
                    "closing_value_cr": round(closing_cr, 2),
                    "avg_investment_pct": round(avg_pct, 2),
                    "pre_tax_return_pct": round(pre_tax_pct, 2),
                    "benchmark": round(benchmark * 100, 2)
                })

                data.append(row)

        # ---------------------------
        # GRAND TOTAL
        # ---------------------------
        weighted_benchmark = 0
        for key, vals in grouped_data.items():
            mis = (key[0] or "").upper()
            bench = benchmark_map.get(mis, 0)
            weight = vals["closing_value"] / total_closing if total_closing else 0
            weighted_benchmark += bench * weight

        total_row = {f: "" for f in group_fields}
        total_row[group_fields[0]] = "Grand Total"

        total_row.update({
            "closing_value_cr": round(total_closing / 1e7, 2),
            "avg_investment_pct": 100,
            "pre_tax_return_pct": round((total_pre_tax / total_avg * 100), 2) if total_avg else 0,
            "benchmark": round(weighted_benchmark * 100, 2)
        })

        data.append(total_row)

        frappe.log_error("STEP 6", f"Final rows: {len(data)}")

        return columns, data

    except Exception:
        frappe.log_error(
            title="PIVOT CRASH",
            message=frappe.get_traceback()
        )
        raise
    
def build_entity_pivot_view(grouped):
    from collections import defaultdict

    # --- Collect closing rows ---
    closing_rows = []
    for sub_cat, items in grouped.items():
        for block in items:
            closing_rows.append(block["closing"])

    # --- Entities (columns) ---
    entities = sorted({r["entity"] for r in closing_rows if r.get("entity")})

    # --- Pivot aggregation ---
    pivot = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    # pivot[new_mis][sub_cat][entity]

    for r in closing_rows:
        new_mis = (r.get("new_mis") or "OTHERS").upper()
        sub_cat = (r.get("sub_cat") or "OTHERS").upper()
        entity = r.get("entity")
        value = r.get("closing_value", 0)

        pivot[new_mis][sub_cat][entity] += value

    # --- Columns ---
    columns = [
        {"label": "New MIS", "fieldname": "new_mis", "fieldtype": "Data", "tree": True, "width": 160},
        {"label": "Sub Category", "fieldname": "sub_cat", "fieldtype": "Data", "width": 180},
    ]

    for e in entities:
        columns.append({
            "label": e,
            "fieldname": e,
            "fieldtype": "Currency",
            "precision": 2,
            "width": 150
        })

    columns.append({
        "label": "Total",
        "fieldname": "total",
        "fieldtype": "Currency",
        "precision": 2,
        "width": 160
    })

    data = []
    grand_total = defaultdict(float)

    # --- Build rows ---
    for new_mis in sorted(pivot.keys()):
        new_mis_total = defaultdict(float)

        # 🔽 New_MIS subtotal row (collapsed parent)
        parent_row = {
            "new_mis": f"{new_mis} TOTAL",
            "sub_cat": "",
            "indent": 0,
            "is_group": 1,
            "collapsed": 1
        }

        for e in entities:
            parent_row[e] = 0
        parent_row["total"] = 0

        data.append(parent_row)

        # --- Sub_cat rows ---
        for sub_cat in sorted(pivot[new_mis].keys()):
            row = {
                "new_mis": "",
                "sub_cat": sub_cat,
                "indent": 1,
                "is_group": 0,
                "total": 0
            }

            for e in entities:
                val = round(pivot[new_mis][sub_cat].get(e, 0), 2)
                row[e] = val
                row["total"] += val

                parent_row[e] += val
                parent_row["total"] += val
                grand_total[e] += val
                grand_total["total"] += val

            data.append(row)

    # --- Grand Total ---
    total_row = {
        "new_mis": "GRAND TOTAL",
        "sub_cat": "",
        "indent": 0,
        "is_group": 1,
        "collapsed": 0,
        "total": grand_total["total"]
    }

    for e in entities:
        total_row[e] = grand_total[e]

    data.append(total_row)

    return columns, data

#  Provides three endpoints called from endowment_dashboard.js:
#    1. get_distinct_transaction_values  → filter dropdown options
#    2. get_transaction_totals           → headline metrics (cards)
#    3. get_closing_rows                 → drilldown table data
#
#  All three are filter-cache-aware and permission-gated.
# ============================================================

import json
import hashlib
import frappe
from frappe.utils import getdate, flt


# ----------------------------------------------------------------------
#  Configuration
# ----------------------------------------------------------------------
CACHE_NAMESPACE = "endowment_dashboard"
CACHE_TTL_SECONDS = 300          # 5 minutes — drilldown feels instant,
                                 # data freshness within a few minutes.
CRORE = 10_000_000               # 1 crore — converts raw INR for the UI.

# Columns that may be exposed via get_distinct_transaction_values.
# Validated server-side so that arbitrary column reads aren't possible.
ALLOWED_FILTER_FIELDS = {
    "new_mis1",     # Category
    "entity",       # Entity
    "type",         # Type
    "new_mis",      # New MIS
    "sub_cat",      # Sub-Cat
    "fund_name",    # Fund Name
}


# ----------------------------------------------------------------------
#  Internal helpers
# ----------------------------------------------------------------------
def _normalize_multiselect(value):
    """Coerce any MultiSelectList payload into a clean list of strings.

    Frappe sends multi-select values in three different shapes depending
    on context: a real list, a JSON-encoded list string, or a comma /
    newline separated string. We collapse all three into a list[str].
    """
    if not value:
        return []

    if isinstance(value, list):
        return [str(v).strip() for v in value if v]

    if isinstance(value, str):
        value = value.strip()
        # JSON first — that's how the dashboard typically sends them.
        try:
            parsed = json.loads(value)
            if isinstance(parsed, list):
                return [str(v).strip() for v in parsed if v]
        except (ValueError, TypeError):
            pass
        # Fallback for hand-typed input.
        parts = value.replace("\n", ",").split(",")
        return [p.strip() for p in parts if p.strip()]

    return []


def _build_cache_key(*parts):
    """Stable hash of filter inputs into a short cache key.

    Lists are sorted so ['A','B'] and ['B','A'] hit the same entry.
    SHA-1 truncated to 16 chars — collisions are astronomically unlikely
    for our small filter space.
    """
    canonical = []
    for p in parts:
        if isinstance(p, list):
            canonical.append(sorted(str(x) for x in p))
        else:
            canonical.append(str(p) if p is not None else "")
    blob = json.dumps(canonical, sort_keys=True, default=str)
    digest = hashlib.sha1(blob.encode("utf-8")).hexdigest()[:16]
    return f"{CACHE_NAMESPACE}:{digest}"


def _safe_div_to_cr(value, precision=2):
    """Convert raw INR to crores. Tolerates None / empty / non-numeric."""
    if value is None or value == "":
        return 0.0
    try:
        return flt(flt(value) / CRORE, precision)
    except (TypeError, ValueError):
        return 0.0


# ======================================================================
#  1. FILTER DROPDOWN VALUES
# ======================================================================
@frappe.whitelist()
def get_distinct_transaction_values(fieldname, txt=None, page_length=20, filters=None):
    """Return distinct values from `Transactions` for a given column.

    Used by the endowment dashboard's filter dropdowns so users only see
    values that actually exist in the data, optionally narrowed by other
    currently-selected filters (cascading behaviour).

    Args:
        fieldname:   Column to read distinct values from. Must be in
                     ALLOWED_FILTER_FIELDS or an exception is raised.
        txt:         Optional substring filter for typeahead search.
        page_length: Max rows to return (capped at 100).
        filters:     JSON string or dict of {other_field: [values]}
                     used to narrow the result (cascade).

    Returns:
        List of [value, ""] pairs as expected by MultiSelectList.
    """
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("Not permitted")

    # Whitelist check — never trust `fieldname` straight into SQL.
    if fieldname not in ALLOWED_FILTER_FIELDS:
        frappe.throw(f"Field '{fieldname}' is not filterable")

    txt = (txt or "").strip()
    page_length = min(int(page_length or 20), 100)

    # Parse contextual filters (sent as JSON string from frontend)
    if filters and isinstance(filters, str):
        try:
            filters = json.loads(filters)
        except (ValueError, TypeError):
            filters = {}
    filters = filters or {}

    # WHERE clauses
    where_clauses = [
        f"`{fieldname}` IS NOT NULL",
        f"`{fieldname}` != ''",
    ]
    params = {"limit": page_length}

    if txt:
        where_clauses.append(f"`{fieldname}` LIKE %(txt)s")
        params["txt"] = f"%{txt}%"

    # Cascade: narrow by currently-selected values from OTHER filters
    for other_field, vals in filters.items():
        if other_field not in ALLOWED_FILTER_FIELDS or other_field == fieldname:
            continue
        if not vals:
            continue

        # Normalise — values may be a JSON string, comma-string, or list
        if isinstance(vals, str):
            try:
                parsed = json.loads(vals)
                vals = parsed if isinstance(parsed, list) else [vals]
            except (ValueError, TypeError):
                vals = [v.strip() for v in vals.split(",") if v.strip()]
        if not isinstance(vals, list) or not vals:
            continue

        placeholders = ",".join(
            f"%({other_field}_{i})s" for i in range(len(vals))
        )
        where_clauses.append(f"`{other_field}` IN ({placeholders})")
        for i, v in enumerate(vals):
            params[f"{other_field}_{i}"] = v

    rows = frappe.db.sql(f"""
        SELECT DISTINCT `{fieldname}` AS value
        FROM `tabTransactions`
        WHERE {' AND '.join(where_clauses)}
        ORDER BY `{fieldname}` ASC
        LIMIT %(limit)s
    """, params, as_dict=True)

    # MultiSelectList expects [value, description] pairs
    # return [[r["value"], ""] for r in rows]
    return [{"value": r["value"], "description": ""} for r in rows]


# ======================================================================
#  PRICE FRESHNESS — latest available price date per source
# ======================================================================
@frappe.whitelist()
def get_price_freshness():
    """Return the most recent price date available in each price source.

    Powers the dashboard's "prices as of <date>" freshness indicators for
    Mutual Fund, Other Investment (conc), Other Investment (isin/entity),
    and AIF valuation series. Cheap: one MAX(date) per source table.
    """
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("You are not permitted to view endowment data.")

    def _max_date(sql):
        try:
            row = frappe.db.sql(sql, as_dict=True)
            return str(row[0]["d"]) if row and row[0].get("d") else None
        except Exception:
            return None

    return {
        "mutual_fund": _max_date(
            "SELECT MAX(`date`) AS d FROM `tabMutual Fund Prices`"),
        "other_investment": _max_date(
            "SELECT MAX(`date`) AS d FROM `tabOther Investment Value`"),
        # oi_isin shares the same value table as other_investment
        # "oi_isin": _max_date(
        #     "SELECT MAX(`date`) AS d FROM `tabOther Investment Value`"),
        "aif": _max_date(
            "SELECT MAX(`date`) AS d FROM `tabAIF Value`"),
    }


# ======================================================================
#  2. HEADLINE TOTALS (dashboard cards)
# ======================================================================
@frappe.whitelist()
def get_transaction_totals(start_date=None, end_date=None,
                           category=None, entity=None,
                           type=None, new_mis=None,
                           sub_cat=None, fund_name=None,
                           bypass_cache=0):
    """Return aggregated dashboard totals for the given filter set.

    Wraps execute() and converts INR values to crores for the UI. Result
    is cached for CACHE_TTL_SECONDS — pass bypass_cache=1 to force a
    fresh computation (e.g., right after a data import).
    """
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("You are not permitted to view endowment data.")

    start_date = getdate(start_date) if start_date else None
    end_date   = getdate(end_date) if end_date else None

    # Normalize all multiselect filters
    category_list  = _normalize_multiselect(category)
    entity_list    = _normalize_multiselect(entity)
    type_list      = _normalize_multiselect(type)
    new_mis_list   = _normalize_multiselect(new_mis)
    sub_cat_list   = _normalize_multiselect(sub_cat)
    fund_name_list = _normalize_multiselect(fund_name)

    # Cache key includes every filter so the response is uniquely identified
    cache_key = _build_cache_key(
        "totals",
        start_date, end_date,
        category_list, entity_list, type_list,
        new_mis_list, sub_cat_list, fund_name_list,
    )

    if not int(bypass_cache or 0):
        cached = frappe.cache().get_value(cache_key)
        if cached is not None:
            return cached

    filters = {
        "start_date": start_date,
        "end_date":   end_date,
        "show_closing_only": 0,
        "category":   category_list,
        "entity":     entity_list,
        "type":       type_list,
        "new_mis":    new_mis_list,
        "sub_cat":    sub_cat_list,
        "fund_name":  fund_name_list,
    }

    columns, data = execute(filters)

    total_row = next(
        (row for row in data if row.get("isin") == "TOTAL"),
        {}
    )

    # Shape the response — convert raw INR to crores for the UI
    result = {
        "closing_value":      _safe_div_to_cr(total_row.get("closing_value")),
        "avg_investment":     _safe_div_to_cr(total_row.get("avg_investment")),
        "xirr":               _safe_div_to_cr(total_row.get("xirr")),
        "pre_tax_return":     _safe_div_to_cr(total_row.get("pre_tax_return")),
        "post_tax_return":    _safe_div_to_cr(total_row.get("post_tax_return")),
        "quantity_with_sign": _safe_div_to_cr(total_row.get("quantity_with_sign")),
        "value_with_sign":    _safe_div_to_cr(total_row.get("value_with_sign")),
        "total_investment":   _safe_div_to_cr(total_row.get("total_investment")),
        "total_return":       _safe_div_to_cr(total_row.get("total_return")),
        "unrealised_profit":  _safe_div_to_cr(total_row.get("unrealised_profit")),
        "tax_liability":      _safe_div_to_cr(total_row.get("tax_liability")),

        # Percentages and pre-converted fields don't get divided
        "xirr_percent":         flt(total_row.get("xirr_percent")),
        "pre_tax_return_pct":   flt(total_row.get("pre_tax_return_pct")),
        "post_tax_return_pct":  flt(total_row.get("post_tax_return_pct")),
        "value_in_crores":      flt(total_row.get("value_in_crores")),
    }

    frappe.cache().set_value(cache_key, result, expires_in_sec=CACHE_TTL_SECONDS)
    return result


# ======================================================================
#  3. DRILLDOWN ROWS (modal detail table)
# ======================================================================
@frappe.whitelist()
def get_closing_rows(start_date=None, end_date=None,
                     category=None, entity=None,
                     type=None, new_mis=None,
                     sub_cat=None, fund_name=None,
                     metric=None, bypass_cache=0):
    """Return the detail rows for the drilldown modal.

    Same filtering and caching strategy as get_transaction_totals. The
    `metric` parameter is currently informational only — the row set is
    not narrowed by which metric card was clicked.
    """
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("You are not permitted to view endowment data.")

    start_date = getdate(start_date) if start_date else None
    end_date   = getdate(end_date) if end_date else None

    category_list  = _normalize_multiselect(category)
    entity_list    = _normalize_multiselect(entity)
    type_list      = _normalize_multiselect(type)
    new_mis_list   = _normalize_multiselect(new_mis)
    sub_cat_list   = _normalize_multiselect(sub_cat)
    fund_name_list = _normalize_multiselect(fund_name)

    cache_key = _build_cache_key(
        "rows",
        start_date, end_date,
        category_list, entity_list, type_list,
        new_mis_list, sub_cat_list, fund_name_list,
    )

    if not int(bypass_cache or 0):
        cached = frappe.cache().get_value(cache_key)
        if cached is not None:
            return cached

    filters = {
        "start_date": start_date,
        "end_date":   end_date,
        "category":   category_list,
        "entity":     entity_list,
        "type":       type_list,
        "new_mis":    new_mis_list,
        "sub_cat":    sub_cat_list,
        "fund_name":  fund_name_list,
    }

    columns, data = execute(filters)
    rows = [d for d in data if d.get("isin") != "TOTAL"]

    frappe.cache().set_value(cache_key, rows, expires_in_sec=CACHE_TTL_SECONDS)
    return rows
@frappe.whitelist()
def get_closing_rows(start_date=None, end_date=None,
                     category=None, entity=None,
                     type=None, new_mis=None,
                     sub_cat=None, fund_name=None,
                     metric=None, bypass_cache=0):
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("You are not permitted to view endowment data.")

    start_date = getdate(start_date) if start_date else None
    end_date = getdate(end_date) if end_date else None

    category_list  = _normalize_multiselect(category)
    entity_list    = _normalize_multiselect(entity)
    type_list      = _normalize_multiselect(type)
    new_mis_list   = _normalize_multiselect(new_mis)
    sub_cat_list   = _normalize_multiselect(sub_cat)
    fund_name_list = _normalize_multiselect(fund_name)

    cache_key = _build_cache_key(
        "rows",
        start_date, end_date,
        category_list, entity_list, type_list,
        new_mis_list, sub_cat_list, fund_name_list,
    )

    if not int(bypass_cache or 0):
        cached = frappe.cache().get_value(cache_key)
        if cached is not None:
            return cached

    filters = {
        "start_date": start_date,
        "end_date":   end_date,
        "category":   category_list,
        "entity":     entity_list,
        "type":       type_list,
        "new_mis":    new_mis_list,
        "sub_cat":    sub_cat_list,
        "fund_name":  fund_name_list,
    }

    columns, data = execute(filters)

    # Pull TOTAL out, tag it, force tree-view-friendly indent, append it back
    total_row = next((d for d in data if d.get("isin") == "TOTAL"), None)
    rows = [d for d in data if d.get("isin") != "TOTAL"]
    if total_row:
        total_row["_is_total"] = 1
        total_row["indent"] = 0          # ← critical for treeView mode
        rows.append(total_row)

    frappe.cache().set_value(cache_key, rows, expires_in_sec=CACHE_TTL_SECONDS)
    return rows

# ======================================================================
#  4. CACHE MANAGEMENT (optional)
# ======================================================================
@frappe.whitelist()
def clear_dashboard_cache():
    """Manually flush the dashboard cache.

    Hook this up to:
      - A 'Refresh data' button in the UI, or
      - A doc event in hooks.py so cache auto-invalidates after imports:

        # In hooks.py:
        doc_events = {
            "Transactions": {
                "on_update": "endowments.endowments.report.transaction_report.transaction_report.clear_dashboard_cache",
                "on_trash":  "endowments.endowments.report.transaction_report.transaction_report.clear_dashboard_cache",
            }
        }
    """
    if not frappe.has_permission("Transactions", "write"):
        frappe.throw("Not permitted.")

    cache = frappe.cache()
    try:
        # Newer Frappe versions support prefix scan
        cache.delete_keys(f"{CACHE_NAMESPACE}:")
    except AttributeError:
        # Older versions — fall back to wildcard delete
        cache.delete_value(f"{CACHE_NAMESPACE}:*")

    return {"ok": True, "message": "Dashboard cache cleared."}
@frappe.whitelist()
def get_fund_detail(isin=None, entity=None, start_date=None, end_date=None):
    """
    Returns price history and transactions for a single (isin, entity) position.
    Used by the endowment dashboard fund detail view.
    """
    from frappe.utils import getdate, flt

    # Access control — this endpoint returns transaction-level financial
    # detail, so it must enforce the same read permission as every other
    # dashboard method. Without this, any authenticated user could enumerate
    # positions via /api/method/...get_fund_detail.
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("You are not permitted to view endowment data.")

    # Validate/normalise inputs before use.
    isin = (isin or "").strip()
    entity = (entity or "").strip()
    if not isin or not entity:
        frappe.throw("isin and entity are required.")

    start_date = to_date(getdate(start_date))
    end_date = to_date(getdate(end_date))
    days = (end_date - start_date).days

    # --- All transactions for this position ---
    txns = frappe.get_all(
        "Transactions",
        filters={"isin": isin, "entity": entity},
        fields=["transaction_date", "transaction_type", "quantity",
                "unit_cost", "total_cost", "ticker", "conc", "fund_name", "sub_cat"],
        order_by="transaction_date asc"
    )

    transactions = []
    for t in txns:
        ttype = (t.transaction_type or "").strip().upper()
        sign = -1 if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"] else 1
        transactions.append({
            "date": str(t.transaction_date),
            "type": t.transaction_type,
            "quantity": flt(t.quantity),
            "unit_cost": flt(t.unit_cost),
            "total_cost": flt(t.total_cost),
            "signed_value": sign * flt(t.total_cost),
            "fund_name": t.fund_name,
            "sub_cat": t.sub_cat,
        })

    # --- Determine ticker and conc ---
    ticker = None
    conc = None
    for t in txns:
        if t.ticker and not ticker:
            ticker = normalize_key(t.ticker)
        if t.conc and not conc:
            conc = normalize_key(t.conc)

    # --- Price history ---
    price_history = []

    # Sampling interval based on date range
    if days <= 366:
        interval = 7
    elif days <= 730:
        interval = 14
    else:
        interval = 30

    if ticker:
        prices = frappe.db.sql("""
            SELECT date, price
            FROM `tabMutual Fund Prices`
            WHERE UPPER(fund_name) = %s
              AND date BETWEEN %s AND %s
            ORDER BY date ASC
        """, (ticker, start_date, end_date), as_dict=True)

        last_included = None
        for p in prices:
            d = to_date(getdate(p["date"]))
            if last_included is None or (d - last_included).days >= interval:
                price_history.append({"date": str(d), "price": flt(p["price"])})
                last_included = d

        # Always include the last available price point
        if prices:
            last = prices[-1]
            last_d = str(to_date(getdate(last["date"])))
            if not price_history or price_history[-1]["date"] != last_d:
                price_history.append({"date": last_d, "price": flt(last["price"])})

    elif conc:
        # AIF periodic valuations
        aif_prices = frappe.db.sql("""
            SELECT aifv.date, aifv.value AS price
            FROM `tabAIF Value` aifv
            JOIN `tabAIF` aif ON aifv.AIF = aif.name
            WHERE UPPER(aif.conc) = %s
              AND aifv.date BETWEEN %s AND %s
            ORDER BY aifv.date ASC
        """, (conc, start_date, end_date), as_dict=True)

        for p in aif_prices:
            price_history.append({
                "date": str(to_date(getdate(p["date"]))),
                "price": flt(p["price"])
            })

        # Fallback: other investment value
        if not price_history:
            oi_prices = frappe.db.sql("""
                SELECT oiv.date, oiv.value AS price
                FROM `tabOther Investment Value` oiv
                JOIN `tabOther Investment` oi ON oiv.other_investment = oi.name
                WHERE UPPER(oi.isin) = %s
                  AND UPPER(oi.entity) = %s
                  AND oiv.date BETWEEN %s AND %s
                ORDER BY oiv.date ASC
            """, (
                (isin or "").upper(),
                (entity or "").upper(),
                start_date, end_date
            ), as_dict=True)

            for p in oi_prices:
                price_history.append({
                    "date": str(to_date(getdate(p["date"]))),
                    "price": flt(p["price"])
                })

    return {
        "transactions": transactions,
        "price_history": price_history,
        "ticker": ticker,
        "conc": conc,
        "isin": isin,
        "entity": entity,
    }