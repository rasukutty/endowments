from numpy import isin
import frappe
from frappe.utils import data, getdate, flt
from collections import defaultdict
from math import isclose
import math
from datetime import datetime, time
from decimal import Decimal, getcontext
from babel.numbers import format_currency, format_decimal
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
    start_date = to_date(getdate(filters.get("start_date")))
    end_date = to_date(getdate(filters.get("end_date")))
    show_closing_only = filters.get("show_closing_only") or 0

    fund_name_filter_list = filters.get("fund_name") or []   # from report
    sub_cat_filter_list = filters.get("sub_cat") or []       # from report
    isin_filter_list = []

    # --- If both filters are empty, stop early or restrict scope ---
    # if not fund_name_filter_list and not sub_cat_filter_list:
    #     frappe.msgprint("Please select at least one Fund Name or Sub Category before running the report.", indicator='red', title='Error')
    # --- Collect ISINs from Fund Name selections ---
    if fund_name_filter_list:
        isin_records = frappe.get_all(
            "Transactions",
            filters={"fund_name": ["in", fund_name_filter_list]},
            fields=["distinct isin"]
        )
        isin_filter_list.extend([rec.isin for rec in isin_records if rec.isin])

    # --- Collect ISINs from Sub-Cat selections ---
    if sub_cat_filter_list:
        isin_records_from_subcat = frappe.get_all(
            "fund name",
            filters={"sub_cat": ["in", sub_cat_filter_list]},
            fields=["distinct isin"]
        )
        isin_filter_list.extend([rec.isin for rec in isin_records_from_subcat if rec.isin])

    # --- Remove duplicates (union of both lists) ---
    isin_filter_list = list(set(isin_filter_list))

    # --- Build filters for frappe.get_all ---
    rows_filters = {
        "transaction_date": ["<=", to_date(getdate(filters.get("end_date")))]
    }

    if isin_filter_list:
        rows_filters["isin"] = ["in", isin_filter_list]


    columns = [
        {"label": "Sub-cat", "fieldname": "sub_cat", "fieldtype": "Data", "width": 180, "tree": True},
        {"label": "Fund name", "fieldname": "fund_name", "fieldtype": "Data", "width": 250},
        {"label": "Average invest.", "fieldname": "avg_investment", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "Closing Value", "fieldname": "closing_value", "fieldtype": "Float", "precision": 2, "width": 180},
        {"label": "XIRR", "fieldname": "xirr_percent", "fieldtype": "Percent", "width": 100},
        {"label": "Pre-Tax Return% ", "fieldname": "pre_tax_return_pct", "fieldtype": "Percent", "width": 140},
        {"label": "xirr", "fieldname": "xirr", "fieldtype": "Float", "precision": 2, "width": 140},
        # {"label": "Post-Tax Return%", "fieldname": "post_tax_return_pct", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return_pct_isin", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "float","width": 140},
    #     {"label": "Entity", "fieldname": "entity", "fieldtype": "Data"},
    #     {"label": "ISIN", "fieldname": "isin", "fieldtype": "Data"},
    #     # {"label": "Fund name", "fieldname": "fund_name", "fieldtype": "Data"},
    #     {"label": "T Date", "fieldname": "transaction_date", "fieldtype": "Date"},
    #     # {"label": "Quantity", "fieldname": "quantity", "fieldtype": "Float", "precision": 2},
    #     # {"label": "Unit Cost", "fieldname": "unit_cost", "fieldtype": "Currency"},
    #     # {"label": "Total Cost", "fieldname": "total_cost", "fieldtype": "Currency"},
    #     # {"label": "Holding Days", "fieldname": "holding_days", "fieldtype": "Int"},
    #     # {"label": "Holding Years", "fieldname": "holding_years", "fieldtype": "Float", "precision": 2},
    #     {"label": "T Type", "fieldname": "transaction_type", "fieldtype": "Data"},
        {"label": "Signed QTY", "fieldname": "quantity_with_sign", "fieldtype": "Float", "precision": 2},
    #     # {"label": "Signed QTY_ISIN", "fieldname": "quantity_with_sign_isin", "fieldtype": "Float", "precision": 2},
    #     # {"label": "Closing Value-ISIN", "fieldname": "closing_value_isin", "fieldtype": "Currency"},
    #     # {"label": "xirr", "fieldname": "xirr", "fieldtype": "Float"},
    #     # {"label": "XIRR%", "fieldname": "xirr_per", "fieldtype": "Percent"},
    #     # {"label": "average invest.isin", "fieldname": "avg_investment_isin", "fieldtype": "Float", "precision": 2},
    #     # {"label": "Pre-Tax Return", "fieldname": "pre_tax_return", "fieldtype": "float", "width": 140},
    #     # {"label": "Total Return Pre-Tax", "fieldname": "total_return_pre_tax", "fieldtype": "Currency"},
    #     # {"label": "Total Return % ISIN", "fieldname": "total_return_pct_isin", "fieldtype": "Percent"},
    #     # {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "float"},
    #     # {"label": "Post-Tax Return %", "fieldname": "post_tax_return_pct", "fieldtype": "float"},
    #     {"label": "Value Cr", "fieldname": "value_in_crores", "fieldtype": "Int"},
    #     # {"label": "XIRR %", "fieldname": "xirr_percent", "fieldtype": "Float"},
    #     {"label": "Unrealized profit", "fieldname": "unrealized_profit", "fieldtype": "Float", "precision": 2},
    #    # {"label": "Cost basis", "fieldname": "cost_basis", "fieldtype": "Currency"},
    #     {"label": "Tax Liability", "fieldname": "tax_liability", "fieldtype": "Float", "precision": 2},
        {"label": "Signed Value", "fieldname": "value_with_sign", "fieldtype": "Currency"},
    #     # {"label": "xirr", "fieldname": "xirr", "fieldtype": "Float", "precision": 2, "width": 140},
    #     {"label": "Pre-Tax Return", "fieldname": "pre_tax_return", "fieldtype": "float", "width": 140},
        {"label": "Total investment", "fieldname": "total_investment", "fieldtype": "Currency"},
        {"label": "Total return", "fieldname": "total_return", "fieldtype": "Currency"}
    #     # {"label": "ETR%", "fieldname": "etr_pct", "fieldtype": "Percent"},
    #     {"label": "ticker", "fieldname": "ticker", "fieldtype": "Data"}
    ]

    # Fetch prices and build price maps
    prices = frappe.get_all(
        "mutual fund prices",
        filters={"date": ["between", [start_date, end_date]]},
        fields=["date", "fund_name", "price"],
        order_by="date asc"
    )
    price_map = defaultdict(dict)
    for p in prices:
        fund = normalize_key(p["fund_name"])
        date = to_date(getdate(p["date"]))
        price_map[fund][date] = flt(p["price"])

    oi_prices = frappe.db.sql("""
    SELECT
        oi.conc as conc,
        oiv.date,
        oiv.value AS price
    FROM `tabother investment value` AS oiv
    LEFT JOIN `tabOther investment` AS oi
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
    FROM `tabother investment value` AS oiv
    LEFT JOIN `tabOther investment` AS oi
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
    FROM `tabAIF value` AS aifv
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
    holding_qty_map = defaultdict(float)
    closing_prices = {}
    closing_value_map = {}
    
    # Build cash flows
    nt_cash_flow_entries = []
    cash_flow_entries = []
    for row in rows:
        ttype = (row.transaction_type or "").strip().upper()
        txn_date = to_date(getdate(row.transaction_date))
        quantity = flt(row.get("quantity") or 0)
        unit_cost = flt(row.get("unit_cost") or 0)
        isin = row.isin
        entity = row.entity
        key = (isin, entity)
        ticker = normalize_key(row.get("ticker")) 
                            #    or row.get("fund_name") or "")
        xirr_date = start_date if txn_date < start_date else txn_date
        # Get price for this transaction date
        price = price_map.get(ticker, {}).get(xirr_date, row.unit_cost)
        v_sign = 0.0
        # if txt_date < start_date:
        if ticker:
            if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                v_sign = -quantity * (row.unit_cost if xirr_date > start_date else price)
                if txn_date > start_date:
                    v_sign = row.get("value_at_cost") or 0
                # v_sign = row.get("value_at_cost")
                holding_qty_map[key] += quantity
                # Add purchase lot for FIFO
                fifo_lots_map[key].append([quantity, flt(row.unit_cost)])
            elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                v_sign = quantity * (row.unit_cost if xirr_date > start_date else price)
                if txn_date > start_date:
                    v_sign = flt(row.get("total_cost") or 0) # v_sign = row.get("value_at_cost")
                
                holding_qty_map[key] -= quantity
                # Consume sell quantity from FIFO lots (oldest first)
                remaining_sell_qty = quantity
                lots = fifo_lots_map.get(key, [])
                i = 0
                while remaining_sell_qty > 0 and i < len(lots):
                    lot_qty, lot_cost = lots[i]
                    if lot_qty <= remaining_sell_qty:
                        remaining_sell_qty -= lot_qty
                        lots[i][0] = 0
                        i += 1
                    else:
                        lots[i][0] = lot_qty - remaining_sell_qty
                        remaining_sell_qty = 0
                # Remove fully consumed lots
                fifo_lots_map[key] = [lot for lot in lots if lot[0] > 0]
            else:
                v_sign = 0
        
        if abs(v_sign) > 0.01:
            cash_flow_entries.append({
                "key": key,
                "transaction_type": ttype,
                "transaction_date": str(txn_date),
                "xirr_date": str(xirr_date),
                "quantity": quantity,
                "unit_cost": unit_cost,
                "ticker": ticker,
                "fund_name": row.get("fund_name"),
                "v_sign": v_sign,
            })
            cash_flows_map[key].append((xirr_date, v_sign))
    
    # if cash_flow_entries:
    #     frappe.log_error(title="Cash Flow", message=cash_flow_entries)
    #     debug_lines = []
    #     for key, flows in cash_flows_map.items():
    #         isin, entity = key
    #         debug_lines.append(f"ISIN: {isin}, Entity: {entity}")
    #         for dt, amt in sorted(flows, key=lambda x: x[0]):
    #             debug_lines.append(f"   {dt} -> {amt:,.2f}")
    #         debug_lines.append("-" * 60)
        # frappe.log_error(title="Cash Flow Summary", message="\n".join(debug_lines))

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
        xirr_date = start_date if txn_date < start_date else txn_date
        v_sign = 0.0
        if not ticker:
            if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                q_sign = -quantity
                if key != previous_key:
                    if txn_date > start_date:
                        v_sign = row.get("value_at_cost") or 0
                    else:
                        # price = oi_isin_price_map.get(isin, {}).get(start_date, {}).get(conc, 0)
                        price = oi_price_map.get(conc, {}).get(start_date, 0)
                        v_sign = -price
                        previous_key = key
                elif txn_date > start_date:
                            v_sign = row.get("value_at_cost") or 0
                else:
                    v_sign = 0
                    q_sign = quantity
            elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                        q_sign = quantity
                        if txn_date < start_date:
                            v_sign = 0
                        if txn_date > start_date:
                            v_sign = flt(row.get("total_cost") or 0)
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
    for key in cash_flows_map:
        isin, entity = key
        fund = None
        for row in rows:
            if row.isin == isin and row.entity == entity:
                fund = normalize_key(row.get("ticker"))
                break
        latest_price = 0
        price_dates = price_map.get(fund, {})
        if price_dates:
            price_dates_sorted = sorted([d for d in price_dates if d <= end_date])
            if price_dates_sorted:
                latest_price = price_dates[price_dates_sorted[-1]]
        closing_prices[key] = latest_price

    # 3. Add closing value as last cash flow if there are remaining units # Closing value as CF
    for key in cash_flows_map:
        qty_left = holding_qty_map[key]
        closing_price = closing_prices.get(key, 0)
        if qty_left > 0 and closing_price > 0:
            closing_value = qty_left * closing_price
            cash_flows_map[key].append((end_date, closing_value))
            # frappe.log_error(title="Closing Value Debug", message=f"ISIN: {key[0]}, Entity: {key[1]}, Qty Left: {qty_left}, Closing Price: {closing_price}, Closing Value: {closing_value}")
    
    # for key in nt_cash_flows_map:
    #     isin, entity = key
    #     isin_key = normalize_key(isin)
    #     entity_key = normalize_key(entity)
    #     closing_price = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
    #     closing_value = closing_price * 1  # assume 1000 quantity
    #     nt_cash_flows_map[key].append((end_date, closing_value))
    
    nt_isin_cash_flows_map = defaultdict(list)
    for (isin, entity), flows in nt_cash_flows_map.items():
        nt_isin_cash_flows_map[isin].extend(flows)

    for isin in nt_isin_cash_flows_map:
        isin_key = normalize_key(isin)
        closing_price = round(sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()), 2)
        # frappe.log_error(title="NT Closing Price", message=f"ISIN: {isin}, Closing Price: {closing_price}")
        closing_value = closing_price * 1  # or actual quantity held
        nt_isin_cash_flows_map[isin].append((end_date, closing_value))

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
    
    closing_value_isin_map = defaultdict(float)
    for (isin, entity), closing_value in closing_value_map.items():
        closing_value_isin_map[isin] += closing_value
    
    # 4. Calculate XIRR per (ISIN, Entity)
    xirr_entity_results = {}
    for key, flows in cash_flows_map.items():
        flows_sorted = sorted(flows, key=lambda x: x[0])
        xirr_val = calculate_xirr(flows_sorted)
        xirr_entity_results[key] = xirr_val
    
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
        xirr_val = calculate_xirr(flows_sorted)
        xirr_isin_results[isin] = xirr_val

    xirr_isin_nt = {}
    for isin, flows in nt_isin_cash_flows_map.items():
        flows_sorted = sorted(flows, key=lambda x: x[0])
        # frappe.log_error(title="flows_sorted", message=f"Calculating NT XIRR for ISIN {isin} with Flows: {flows_sorted}")
        xirr_val = calculate_xirr_nt(flows_sorted)
        xirr_isin_nt[isin] = xirr_val
    
    # xirr_entity_nt_results = {}
    # for key, flows in nt_cash_flows_map.items():
    #     flows_sorted = sorted(flows, key=lambda x: x[0])
    #     # frappe.log_error(title="flows_sorted", message=f"Calculating NT XIRR for Key {key} with Flows: {flows_sorted}") 
    #     xirr_val = calculate_xirr_nt(flows_sorted)
    #     xirr_entity_nt_results[key] = xirr_val

    avg_investment_accumulator = defaultdict(float)
    investment_only_accumulator = defaultdict(float)
    total_avg_investment_accumulator = defaultdict(float)
    total_avg_investment_key_accumulator = defaultdict(float)
    avgi_investment_accumulator = defaultdict(float)
    total_investment_accumulator = defaultdict(float)
    total_return1_accumulator = defaultdict(float)
    total_investment_isin_accumulator = defaultdict(float)
    total_return_isin_accumulator = defaultdict(float)
    total_return_accumulator = defaultdict(float)
    quantity_with_sign_isin_accumulator = defaultdict(float)
    quantity_with_sign_key_accumulator = defaultdict(float)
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
    unrealised_profit_isin_accumulator = defaultdict(float)
    tax_liability_isin_accumulator = defaultdict(float)
    xirr_accumulator = defaultdict(float)
    closing_value_accumulator = defaultdict(float)
    value_with_sign_accumulator = defaultdict(float)
    # avg_investment_counts = defaultdict(int)

    isin_entity_map = defaultdict(set)
    for row in rows:
        isin_entity_map[row.isin].add(row.entity)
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
            ttype = (row.transaction_type or "").strip().upper()
            fund_name_raw = row.get("fund_name") or ""
            fund_name = normalize_key(fund_name_raw)
            ticker_raw = row.get("ticker") #or fund_name_raw
            ticker = normalize_key(ticker_raw)
            days_diff = (end_date - start_date).days or 1
            quantity = flt(row.get("quantity") or 0)
            closing_value = flt(row.get("value_at_cost") or 0)
            txn_date = to_date(getdate(row.transaction_date))
            conc_raw = row.get("conc") or ""
            conc = normalize_key(conc_raw)
            isin = row.isin
            entity = row.entity
            key = (isin, entity)
            total_investment = 0
            total_return = 0
            filter_date = start_date if txn_date < start_date else txn_date
            if ticker:
                price = price_map.get(ticker, {}).get(filter_date, 0)
                closing_value = closing_value_map.get(key, 0)
                if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                    q_sign = -quantity
                    v_sign = -quantity * price
                    total_investment = -quantity * price
                    if txn_date > start_date:
                        v_sign = row.get("value_at_cost") or 0
                        total_investment = row.get("value_at_cost") or 0

                elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                    q_sign = quantity
                    v_sign = quantity * (row.unit_cost if txn_date > start_date else price)
                    if txn_date < start_date:
                        total_investment = quantity * (row.unit_cost if txn_date > start_date else price)
                    if txn_date > start_date:
                        v_sign = flt(row.get("total_cost") or 0)
                        if(sub_cat == "DIRECT"):
                            total_investment = flt(row.get("total_cost") or 0)
                    # value_cost = row.get("value_at_cost") or 0
                else:
                    q_sign = quantity
                    v_sign = 0
                    total_investment = 0
                    # value_cost = row.get("value_at_cost") or 0
            else:
                # price = oi_price_map.get(fund_name, {}).get(filter_date, 0)
                # q_sign = quantity if row.transaction_type in ["Sell", "Interest", "TDS", "Expenses", "Application of funds"] else -quantity
                # v_sign = flt(row.get("value_at_cost") or 0)
                if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
                    q_sign = -quantity
                    # value_cost = row.get("value_at_cost") or 0
                    if key != previous_key:
                        if txn_date > start_date:
                            v_sign = row.get("value_at_cost") or 0
                            total_investment = row.get("value_at_cost") or 0
                        else:
                            price = oi_price_map.get(conc, {}).get(start_date, 0)
                            # frappe.log_error(title="Price Lookup Debug", message=f"Looking up price for Fund: {fund_name}, Date: {start_date}, Conc: {conc} gives Price: {price}")
                            v_sign = -price
                            total_investment = -price
                            previous_key = key
                    elif txn_date > start_date:
                        v_sign = row.get("value_at_cost") or 0
                        total_investment = row.get("value_at_cost") or 0
                    else:
                        v_sign = 0
                        q_sign = quantity
                        total_investment = 0
                elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
                    q_sign = quantity
                    if txn_date < start_date:
                        v_sign = 0
                    if txn_date > start_date:
                        v_sign = flt(row.get("total_cost") or 0)
                        total_investment = flt(row.get("total_cost") or 0)  
                else:
                    q_sign = quantity
                    v_sign = 0
                    total_investment = 0
                
            value_cost = row.get("value_at_cost") or 0
            v_sign = flt(v_sign)
            # closing_value = closing_value_map.get(key, 0)
            total_return = closing_value + v_sign
            value_in_crores = round(closing_value / 1e7, 2) if closing_value else 0
            

            if ticker:
                price_dates = price_map.get(ticker, {})
                avg_investment = 0
                if price_dates:
                    if row.transaction_type == "Buy":
                        filter_start = max(txn_date, start_date)
                        relevant_dates = [d for d in price_dates if filter_start < d <= end_date]
                        sum_prices = sum(price_dates[d] for d in relevant_dates)
                        avg_investment = (quantity * sum_prices) / days_diff if sum_prices else 0
                    elif row.transaction_type == "Sell":
                        filter_start = max(txn_date, start_date)
                        relevant_dates = [d for d in price_dates if filter_start < d <= end_date]
                        sum_prices = sum(price_dates[d] for d in relevant_dates)
                        avg_investment = -(quantity * sum_prices) / days_diff if sum_prices else 0
            else:
                avg_investment = -v_sign * (end_date - filter_date).days / ((end_date - start_date).days or 1)
                
            
            key = (row.isin, row.entity)
            avg_investment_accumulator[key] += avg_investment
            avgi_investment_accumulator[isin] += avg_investment
            total_investment_accumulator[key] += total_investment
            investment_only_accumulator[key] += total_investment
            total_return_accumulator[key] += total_return
            total_investment_isin_accumulator[isin] += total_investment
            total_return_isin_accumulator[isin] += total_return
            quantity_with_sign_isin_accumulator[isin] += q_sign
            quantity_with_sign_key_accumulator[key] += q_sign
            value_at_cost_isin_accumulator[isin] += value_cost
            value_with_sign_isin_accumulator[isin] += v_sign
            value_with_sign_key_accumulator[key] += v_sign
            closing_value_key_accumulator[key] += closing_value
            # value_at_cost_isin_accumulator[isin] += flt(row.get("value_at_cost") or 0)
            # closing_value_isin_accumulator[isin] += closing_value

            # avg_investment_counts[isin] += 1

            holding_days = (end_date - txn_date).days if txn_date and end_date else 0
            holding_years = holding_days / 365.25 if holding_days > 0 else 0
            
            # FIFO Unrealized Profit calculations
            lots = fifo_lots_map.get(key, [])
            qty_held = sum(lot[0] for lot in lots)
            cost_basis = sum(lot[0] * lot[1] for lot in lots)
            closing_price = closing_prices.get(key, 0)
            market_value = qty_held * closing_price
            unrealized_profit = market_value - cost_basis
            # unrealised_profit_isin_accumulator[isin] += unrealized_profit
            total_v_sign_sum = 0.0
            current_isin = None
            # Detect ISIN change to reset total_v_sign_sum
            if current_isin != isin:
                # If not first ISIN, you can output totals for previous ISIN here if needed
                total_v_sign_sum = 0.0
                current_isin = isin

            total_v_sign_sum += v_sign
            # Determine if this is the last row for this ISIN\
            is_last_row = (
                idx == len(rows) - 1 or
                (rows[idx + 1].isin != isin)
            )
            # Prepare data dict for this row
            data_row = {
                "isin": row.isin,
                "entity": row.entity,
                "sub_cat": row.sub_cat,
                "fund_name": fund_name_raw,
                "transaction_date": txn_date,
                "quantity": quantity,
                "unit_cost": row.unit_cost,
                "total_cost": row.total_cost,
                "transaction_type": row.transaction_type,
                "quantity_with_sign": q_sign,
                "value_with_sign": v_sign,
                "closing_value": round(closing_value, 2),
                "value_in_crores": round(value_in_crores),
                "total_investment": (round(total_investment, 2)),
                "total_return": round(total_return, 2),
                "avg_investment": round(avg_investment, 2),
                "xirr": '',
                "xirr_percent": "",
                "pre_tax_return": "",
                "pre_tax_return_pct": "",
                "post_tax_return": "",
                "post_tax_return_pct": "",
                "ticker": ticker,
                # "total_return_pre_tax": total_return_pre_tax,
                # "total_return_pct": total_return_pct,
                # "post_tax_return": post_tax_return,
                # "post_tax_return_pct": post_tax_return_pct,
                "holding_days": holding_days,
                "holding_years": holding_years,
                "unrealized_profit": "",
            #    "cost_basis": cost_basis,
                "tax_liability": "",
                # "xirr_percent_isin": "",
                "total_return_pct_isin": ''
                # "post_tax_return_pct_isin": '',
                
            }
            current_data_rows.append(data_row)
            # isin_active_entities = defaultdict(set)
            # isin = normalize_key(row.isin)
            # entity = normalize_key(row.entity)
            # isin_active_entities[isin].add(entity)
            if is_last_row:
                today = datetime.today().date()
                filter_date = start_date if txn_date < start_date else txn_date
                holding_days = (end_date - filter_date).days
                # frappe.log_error(title="Holding Days Debug", message=f"ISIN: {isin}, Holding Days: {holding_days}")
                first_txn_date = avg_investment_accumulator.get(isin, today)
                # holding_days1 = (today - (first_txn_date if isinstance(first_txn_date, datetime) else today)).days or 365
                gain_tax_rate = flt(row.get("gain_tax_rate") or 0) #0.1794
                security_tax_rate = flt(row.get("security_tax_rate") or 0) #0.1794 #0.1794 1495# security_tax_rate_pct / 100 
                entity_rate = flt(row.get("entity_rate") or 0)
                entity_max_tax_rate = flt(row.get("entity_max_tax_rate") or 0) #0.3461 #0.3461 #entity_rate_pct / 100
                unrealised_profit = closing_value_isin_map.get(row.isin, 0) - value_at_cost_isin_accumulator.get(row.isin, 0)
                # frappe.log_error(title="Unrealized Profit Debug", message=f"ISIN: {row.isin}, Closing Value: {closing_value_isin_map.get(row.isin, 0)}, Value at Cost: {value_at_cost_isin_accumulator.get(row.isin, 0)}, Unrealized Profit: {unrealised_profit}")
                # frappe.log_error(title="Unrealized Profit Debug", message=f"Unrealized Profit for ISIN {isin}: {unrealised_profit}")
                unrealised_profit_isin_accumulator[isin] = unrealised_profit
                tax_liability = unrealised_profit * gain_tax_rate if unrealised_profit > 0 else 0
                tax_liability_isin_accumulator[isin] = tax_liability
                isin = row.isin
                entity = row.entity
                key = (isin, entity)
                # Step 1: Build mapping of ISIN -> list of entities
                total_avg_investment = 0
                total_return1 = 0
                closing_value = 0
                avg_investment = 0
                
                is_aif_pe = sub_cat in ("AIF", "PRIVATE EQUITY")
                is_dsec_tf = sub_cat in ("Direct M2M - GSEC", "Taxfree")
                has_ticker = bool(ticker)
                entities = isin_entity_map.get(isin, set())
                isin_key = normalize_key(isin)
                if ticker:
                    if is_aif_pe:    
                            conc_key = normalize_key(row.conc)
                            closing_value = aif_price_map.get(conc_key, {}).get(end_date, 0)
                            closing_value_accumulator[isin] += closing_value                            
                            value_with_sign = closing_value_isin_map.get(row.isin, 0)
                            value_with_sign_accumulator[isin] += value_with_sign
                            # frappe.log_error(title="AIF/PE Closing Value Debug", message=f"ISIN: {isin}, Entity: {entity}, Closing Value: {closing_value}, Value with Sign: {value_with_sign}")
                            value_with_sign = value_with_sign_isin_accumulator[isin] + value_with_sign
                            total_return1 = value_with_sign_isin_accumulator[isin] + value_with_sign
                            # frappe.log_error(title="AIF/PE Total Return1 Debug", message=f"ISIN: {isin}, Entity: {entity}, Total Return1: {total_return1}")
                            avg_investment = avgi_investment_accumulator[isin]
                            total_avg_investment_accumulator[isin] += avg_investment
                            total_return1_accumulator[isin] = total_return1
                            # frappe.log_error(title="total_return1_accumulator Debug", message=f"ISIN: {isin}, Entity: {entity}, Total Return1 Accumulator: {total_return1_accumulator[key]}")   
                            
                    else:
                            closing_value = closing_value_isin_map.get(row.isin, 0)
                            value_with_sign = value_with_sign_isin_accumulator[isin]
                            avg_investment = avgi_investment_accumulator[isin]
                            total_avg_investment_accumulator[isin] += avg_investment
                            total_return1 = value_with_sign_isin_accumulator[isin] + value_with_sign
                            total_return1_accumulator[isin] += total_return1
                            value_with_sign_key_accumulator[isin] += value_with_sign
                            closing_value_accumulator[isin] += closing_value
                            # value_with_sign_key_accumulator[key] += value_with_sign
                else:
                    total_avg_investment = 0
                    total_avg_return = 0
                    total_return_nt = 0
                    if len(entities) > 1:
                        for entity in entities:
                            total_return_nt = 0
                            closing_value1 = 0
                            avg_investment = 0
                            avg_inv = 0
                            total_avg_return = 0
                            key = (isin, entity)
                            isin_key = normalize_key(isin)
                            entity_key = normalize_key(entity)
                            closing_value1 = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
                            # frappe.log_error(title="closing_value1 Debug", message=f"ISIN: {isin}, Entity: {entity}, Closing Value1: {closing_value1}")
                            total_return_nt = value_with_sign_key_accumulator.get(key, 0) + closing_value1
                            # frappe.log_error(title="total_return_nt Debug", message=f"ISIN: {isin}, Entity: {entity}, Total Return NT: {total_return_nt}")
                            avg_inv = avg_investment_accumulator.get(key, 0)
                            # frappe.log_error(title="avg_inv Debug", message=f"ISIN: {isin}, Entity: {entity}, Avg Investment: {avg_inv}")
                            # avg_investment = avg_investment_accumulator[key] + ((closing_value + value_with_sign_isin_accumulator[key]) / 2)
                            avg_investment = avg_inv + (total_return_nt / 2)
                            total_avg_investment += abs(avg_investment)
                            total_avg_return += abs(total_return_nt / 2)
                            avg_investment_accumulator[key] += total_avg_return
                            # frappe.log_error(title="avg_investment_accumulator Debug", message=f"ISIN: {isin}, Entity: {entity}, Avg Investment Accumulator: {avg_investment_accumulator[key]}")
                        
                        if is_aif_pe:    
                            conc_key = normalize_key(row.conc)
                            closing_value = aif_price_map.get(conc_key, {}).get(end_date, 0)
                        else:
                            closing_value = round(sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()),2)
                        
                        closing_value_accumulator[isin] += closing_value
                        value_with_sign = closing_value
                        value_with_sign_accumulator[isin] += value_with_sign
                        avg_investment = total_avg_investment
                        avgi_investment_accumulator[isin] += avg_investment
                        total_avg_investment_accumulator[isin] += avg_investment
                        total_avg_investment_key_accumulator[key] += avg_investment
                        total_return1 = value_with_sign_isin_accumulator[isin] + value_with_sign
                        total_return1_accumulator[isin] += total_return1
                    else:    
                        # isin_key = normalize_key(row.isin)
                        # entities = isin_active_entities.get(isin_key, set())
                        # if len(entities) == 1:
                        #     entity_key = normalize_key(row.entity)
                        #     entity_key = next(iter(entities))
                        #     closing_value = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
                        # else:
                        #     closing_value = round(sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()),2)
                        
                        closing_value = sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values())
                        value_with_sign = closing_value
                        value_with_sign_accumulator[isin] += value_with_sign
                        avg_investment = avgi_investment_accumulator[isin] + ((closing_value + value_with_sign_isin_accumulator[isin]) / 2)
                        avgi_investment_accumulator[isin] += avg_investment
                        total_avg_investment_accumulator[isin] += avg_investment
                        total_avg_investment_key_accumulator[key] += avg_investment
                        if is_aif_pe:    
                            conc_key = normalize_key(row.conc)
                            closing_value = aif_price_map.get(conc_key, {}).get(end_date, 0)
                        closing_value_accumulator[isin] += closing_value
                        total_return1 = value_with_sign_isin_accumulator[isin] + value_with_sign
                        total_return1_accumulator[isin] += total_return1
                        
                is_equity = (row.get("new_mis") or "").upper() == "EQUITY"
                is_non_equity = not is_equity
                xirr_ar = 0
                xirra = 0
                xirr_percent = 0
                # total_avg_investment = 0
                # total_investment = 0
                total_return = 0
                SPECIAL_ISINS = {"IN0020240126", "IN0020240019", "INE053F07629"} # Add special ISINs here, "INE733E07JM3"

                if fund_name == "FIXED DEPOSIT HDFCAPT":
                    xirr_percent = 3.5 / 100
                if is_equity and total_avg_investment_accumulator.get(isin, 0) > 100:
                    if holding_days < 367:
                        if len(entities) == 1:
                                entity = next(iter(entities))
                                key = (isin, entity)
                                total_investment = abs(investment_only_accumulator.get(key, 0))
                                # frappe.log_error(title="investment<367 1 en", message=f"ISIN: {isin}, Total Investment: {total_investment}")
                                # total_investment1 = abs(investment_only_accumulator.get(key, 0))
                                # frappe.log_error(title="investment<367 1 en", message=f"ISIN: {isin}, Total Investment1: {total_investment1}")
                                # total_investment1 = value_with_sign_key_accumulator.get(key, 0)
                                # frappe.log_error(title="investment<367 1 en", message=f"ISIN: {isin}, Total Investment1: {total_investment1}")
                                # frappe.log_error(title="investment<367 1 en", message=f"ISIN: {isin}, Total Investment: {total_investment}")
                                total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value_map.get(key, 0)
                                # frappe.log_error(title="value_with_sign_key_accumulator", message=f"ISIN: {isin}, Value with Sign: {value_with_sign_key_accumulator.get(key, 0)} {closing_value_map.get(key, 0)} {total_return}")
                                # frappe.log_error(title="return", message=f"total return {total_return}")
                                avg_inv = total_avg_investment_accumulator.get(isin, 0)
                                # frappe.log_error(title="avg inv", message=f"avg inv {avg_inv}")
                                abs_return_pct = (total_return / total_investment) if total_investment else 0
                                xirra_local = abs_return_pct * avg_inv
                                xirr_ar += xirra_local
                                total_avg_investment += avg_inv
                                xirr_percent = (xirr_ar / total_avg_investment) if total_avg_investment else 0
                                # frappe.log_error(title="xirr <367 1 en", message=f"ISIN: {isin}, XIRR Percent: {xirr_percent}")
                        else:
                                for entity in entities:
                                    key = (isin, entity) 
                                    total_investment = abs(investment_only_accumulator.get(key, 0))
                                    total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value_map.get(key, 0)
                                    # frappe.log_error(title="Total Return Debug", message=f"ISIN: {isin}, Entity: {entity}, Total Return: {total_return}")   
                                    # frappe.log_error(title="total return", message=f"total return {total_return}")
                                    avg_inv = avg_investment_accumulator.get(key, 0)
                                    abs_return_pct = (total_return / total_investment) if total_investment else 0
                                    xirra_local = abs_return_pct * avg_inv
                                    xirr_ar += xirra_local
                                    total_avg_investment += avg_inv
                                
                                xirr_percent = (xirr_ar / total_avg_investment) if total_avg_investment else 0
                    else:
                        if len(entities) == 1:
                                xirr_percent = xirr_isin_results.get(isin, 0)
                                # frappe.log_error(title=">=367 1 en", message=f"ISIN: {isin}, XIRR Percent: {xirr_percent}")
                        else: 
                            for entity in entities:
                                key = (isin, entity)
                                xirr_entity = xirr_entity_results.get(key, 0)
                                avg_inv = avg_investment_accumulator.get(key, 0)
                                if avg_inv <= 0 or xirr_entity == 0:
                                    continue
                                xirra_entity = xirr_entity * avg_inv
                                xirr_ar += xirra_entity
                                total_avg_investment += avg_inv
                            
                            if total_avg_investment > 0:
                                xirr_percent = xirr_ar / total_avg_investment
                            else:
                                    xirr_percent = 0
                elif has_ticker and total_avg_investment_accumulator.get(isin, 0) > 100:
                    if len(entities) == 1:
                        xirr_percent = xirr_isin_results.get(isin, 0)
                    else:
                        xirr_ar = 0.0
                        total_avg_investment = 0.0
                        for entity in entities:
                            key = (isin, entity)
                            xirr_entity = xirr_entity_results.get(key, 0)
                            avg_inv = avg_investment_accumulator.get(key, 0)
                            if avg_inv <= 0 or xirr_entity == 0:
                                continue
                            xirra_entity = xirr_entity * avg_inv
                            xirr_ar += xirra_entity
                            total_avg_investment += avg_inv
                        
                        if total_avg_investment > 0:
                            xirr_percent = xirr_ar / total_avg_investment      # decimal
                        else:
                            xirr_percent = 0
                elif not has_ticker and total_avg_investment_accumulator.get(isin, 0) > 100:
                    if isin in SPECIAL_ISINS:
                        #  STEP 1: Add closing values ONLY for these ISINs
                        for entity in entities:
                            key = (isin, entity)
                            if key in nt_cash_flows_map:  # Only if cash flows exist
                                isin_key = normalize_key(isin)
                                entity_key = normalize_key(entity)
                                closing_price_nt = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
                                closing_value_nt = closing_price_nt * 1  # Your quantity logic
                                nt_cash_flows_map[key].append((end_date, closing_value_nt))

                        # STEP 2: Recalculate XIRR for these entities (CRITICAL!)
                        xirr_entity_nt_results = {}
                        for key, flows in nt_cash_flows_map.items():
                            if isin in key[0]:  # Only this ISIN's entities
                                flows_sorted = sorted(flows, key=lambda x: x[0])
                                xirr_val = calculate_xirr_nt(flows_sorted)
                                xirr_entity_nt_results[key] = xirr_val
                        
                        xirr_ar = 0.0
                        total_avg_investment = 0.0
                        for entity in entities:
                            xirr_entity = 0.0
                            key = (isin, entity)
                            isin_key = normalize_key(isin)
                            entity_key = normalize_key(entity)
                            xirr_entity = xirr_entity_nt_results.get(key, 0)
                            # frappe.log_error(title="special isins xirr_entity", message=f"ISIN: {isin}, {key} XIRR Percent: {xirr_entity}")
                            # closing_value1 = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
                            # total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value1
                            # avg_inv = avg_investment_accumulator.get(key, 0)
                            # avg_investment_nt = avg_inv + (total_return/ 2)
                            xirra_entity = xirr_entity * avg_investment_accumulator[key]
                            # frappe.log_error(title="special isins xirra_entity", message=f"ISIN: {isin}, {key} xirra_entity: {xirra_entity}")
                            xirr_ar += xirra_entity
                            total_avg_investment += avg_investment_accumulator[key]
                            # frappe.log_error(title="special isins total_avg_investment", message=f"ISIN: {isin}, {key} total_avg_investment: {total_avg_investment}")
                        
                        if total_avg_investment > 0:
                            xirr_percent = xirr_ar / total_avg_investment      # decimal
                        else:
                            xirr_percent = 0
                    else:
                        if len(entities) > 1:
                            # for entity in entities:
                            #     key = (isin, entity)
                            #     if key in nt_cash_flows_map:  # Only if cash flows exist
                            #         isin_key = normalize_key(isin)
                            #         entity_key = normalize_key(entity)
                            #         closing_price_nt = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
                            #         closing_value_nt = closing_price_nt * 1  # Your quantity logic
                            #         nt_cash_flows_map[key].append((end_date, closing_value_nt))

                            # # STEP 2: Recalculate XIRR for these entities (CRITICAL!)
                            # xirr_entity_nt_results1 = {}
                            # for key, flows in nt_cash_flows_map.items():
                            #     if isin in key[0]:  # Only this ISIN's entities
                            #         flows_sorted = sorted(flows, key=lambda x: x[0])
                            #         xirr_val = calculate_xirr_nt(flows_sorted)
                            #         xirr_entity_nt_results1[key] = xirr_val
                            xirr_ar = 0.0
                            total_avg_investment = 0.0
                            for entity in entities:
                                key = (isin, entity)
                                xirr_entity = xirr_isin_nt.get(isin, 0)
                                # frappe.log_error(title="nt xirr", message=f"ISIN: {isin}, {key} XIRR Percent: {xirr_entity}")
                                # xirr_entity = xirr_entity_nt_results1.get(key, 0)
                                avg_inv = avg_investment_accumulator.get(key, 0)
                                # frappe.log_error(title="aver", message=f"ISIN: {isin}, {key} averag: {avg_inv}")
                                if avg_inv <= 0 or xirr_entity == 0:
                                    continue
                                xirra_entity = xirr_entity * avg_inv
                                # frappe.log_error(title="xirra_entity", message=f"ISIN: {isin}, {key} xirra_entity: {xirra_entity}")
                                xirr_ar += xirra_entity
                                # frappe.log_error(title="xirr_ar", message=f"ISIN: {isin}, {key} xirr_ar: {xirr_ar}")
                                total_avg_investment += avg_inv
                                # frappe.log_error(title="total_avg_investment", message=f"ISIN: {isin}, {key} total_avg_investment: {total_avg_investment}") 
                            if total_avg_investment > 0:
                                xirr_percent = xirr_ar / total_avg_investment      # decimal
                                
                            else:
                                xirr_percent = 0
                        else:
                            xirr_percent = xirr_isin_nt.get(isin, 0)
                            # frappe.log_error(title="nt single xirr", message=f"ISIN: {isin}, XIRR Percent: {xirr_percent}")
                                                        
                else:
                    xirra = 0
                    xirr_percent = 0
                    # frappe.log_error(title="else out", message=f"ISIN: {isin}, Total Avg Investment: {total_avg_investment_accumulator.get(isin, 0)}")    
                    pre_tax_return = 0
                    pre_tax_return_pct = 0
                    post_tax_return = 0
                    post_tax_return_pct = 0

                xirra = xirr_percent * total_avg_investment_accumulator.get(isin, 0)
                xirr_accumulator[isin] += xirra
                pre_tax_return = (xirr_percent) * total_avg_investment_accumulator.get(isin, 0) * (1 - security_tax_rate) / (1 - entity_rate)
                pre_tax_return_accumulator[isin] += pre_tax_return
                pre_tax_return_pct  = (pre_tax_return / total_avg_investment_accumulator.get(isin, 0) * 100) if total_avg_investment_accumulator.get(isin, 0) else 0 
                post_tax_return = pre_tax_return * (1 - entity_max_tax_rate)
                post_tax_return_pct = (post_tax_return / total_avg_investment_accumulator.get(isin, 0) * 100) if total_avg_investment_accumulator.get(isin, 0) else 0
                post_tax_return_accumulator[isin] += post_tax_return
                       
                
                total_closing_value_accumulator[isin] += closing_value
                closing_row = {
                    "isin": row.isin,
                    "entity": row.entity,
                    "sub_cat": row.sub_cat,
                    "fund_name": row.fund_name,
                    "transaction_date": end_date,
                    "quantity_with_sign": abs(quantity_with_sign_isin_accumulator[isin]),
                    "value_with_sign": value_with_sign,#value_with_sign_isin_accumulator[isin],
                    "closing_value": round(closing_value, 2), #round(closing_value_isin_map.get(row.isin, 0),2),
                    "value_in_crores": round(closing_value_isin_map.get(row.isin, 0)/ 1e7),
                    # "closing_value_isin": closing_value_isin_map.get(row.isin, 0),
                    "avg_investment": avg_investment,
                    "xirr": round(xirra, 2),
                    "xirr_percent": round(xirr_percent * 100, 2),
                    "pre_tax_return": round(pre_tax_return, 2),
                    "pre_tax_return_pct": round(pre_tax_return_pct, 2),
                    "post_tax_return": round(post_tax_return, 2),
                    "post_tax_return_pct": round(post_tax_return_pct, 2),
                    # "total_return_pct_isin": round(
                    #     (total_return_accumulator[isin] / avg_investment_accumulator[isin]) * 100, 2
                    # ) if avg_investment_accumulator[isin] else 0,
                    "total_return_pct_isin": "",
                    "unrealized_profit": round(unrealised_profit_isin_accumulator[isin], 2),
                    "transaction_type": "Closing",
                    # "total_investment": abs(value_with_sign_isin_accumulator[isin]),
                    "total_investment": round(total_investment_isin_accumulator[isin], 2),
                    "total_return": round(total_return_isin_accumulator[isin], 2),
                    # "total_return": closing_value_isin_map.get(row.isin, 0) + (value_with_sign_isin_accumulator[isin]),
                    "tax_liability": round(tax_liability_isin_accumulator[isin], 2),
                    "ticker": ticker
                }
                # data.append(closing_row)

                if closing_row["transaction_type"] == "Closing":
                    sub_cat = row.sub_cat or "OTHERS"
                    grouped[sub_cat].append({
                        "closing": closing_row, 
                        "data_rows": current_data_rows
                    })
                    current_data_rows = []
            
                    # grouped[sub_cat].append(closing_row)

                # else:
                #     data_row = row

    except Exception as e:
        frappe.log_error(message=str(e), title="Report Execution Error")
        raise
                    # sub_cat → subtotal row
    for sub_cat, items in grouped.items():
        closing_rows = [i["closing"] for i in items]
        subtotal = {
            "isin": "",
            "entity": "",
            "sub_cat": sub_cat,
            "fund_name": f"{sub_cat} TOTAL",
            "transaction_date": "",
            "quantity_with_sign": sum(r["quantity_with_sign"] for r in closing_rows),
            "value_with_sign": sum(r["value_with_sign"] for r in closing_rows),
            "closing_value": sum(r["closing_value"] for r in closing_rows),
            "value_in_crores": round(sum(r["closing_value"] for r in closing_rows) / 1e7, 2),
            "avg_investment": sum(r["avg_investment"] for r in closing_rows),
            "xirr": sum(r["xirr"] for r in closing_rows) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "xirr_percent": round(sum(r["xirr"] for r in closing_rows) / sum(r["avg_investment"] for r in closing_rows) * 100, 2) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "pre_tax_return": sum(r["pre_tax_return"] for r in closing_rows),
            "pre_tax_return_pct": round(sum(r["pre_tax_return"] for r in closing_rows) / sum(r["avg_investment"] for r in closing_rows) * 100, 2) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "post_tax_return": sum(r["post_tax_return"] for r in closing_rows),
            "post_tax_return_pct": round(sum(r["post_tax_return"] for r in closing_rows) / sum(r["avg_investment"] for r in closing_rows) * 100, 2) if sum(r["avg_investment"] for r in closing_rows) > 100 else 0,
            "total_investment": sum(r["total_investment"] for r in closing_rows),
            "total_return": sum(r["total_return"] for r in closing_rows),
            "unrealized_profit": sum(r["unrealized_profit"] for r in closing_rows),
            "tax_liability": sum(r["tax_liability"] for r in closing_rows),
            "transaction_type": "SUBTOTAL",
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
    # for sub_cat in sorted(grouped.keys()):
    #     # Parent (Subtotal)
    #     parent = subtotals[sub_cat]
    #     parent.update({"indent": 0, "is_group": 1, "collapsed": True,})
    #     final_data.append(parent)
    #     # Children (Closing rows)
    #     for item in grouped[sub_cat]:
    #         closing = item["closing"]
    #         data_rows = item["data_rows"]
    #         closing.update({"indent": 1, "is_group": 1, "collapsed": True,})
    #         for dr in data_rows:
    #             dr.update({"indent": 2, "is_group": 0,})
    #             final_data.append(dr)

        
    
    grand_total_quanity_with_sign = sum(quantity_with_sign_isin_accumulator.values())
    grand_total_value_with_sign = sum(value_with_sign_isin_accumulator.values())
    grand_total_avg_investment = sum(avgi_investment_accumulator.values())
    grand_total_investment = sum(total_investment_accumulator.values())
    grand_total_unrealized_profit = sum(unrealised_profit_isin_accumulator.values())
    grand_total_tax_liability = sum(tax_liability_isin_accumulator.values())
    grand_total_closing_value = sum(closing_value_isin_map.values()) + sum(closing_value_accumulator.values())
    grand_total_return = grand_total_closing_value + grand_total_value_with_sign
    grand_total_post_tax_return = sum(post_tax_return_accumulator.values())
    grand_total_pre_tax_return = sum(pre_tax_return_accumulator.values())
    grand_total_xirr = sum(xirr_accumulator.values())
    grand_total_avg_investment1 = sum(total_avg_investment_accumulator.values())
    grand_total_closing_value1 = sum(total_closing_value_accumulator.values())

    total_xirr_percent_isin = grand_total_xirr / grand_total_avg_investment1 * 100 if grand_total_avg_investment1 else 0
    total_pre_tax_return_pct = grand_total_pre_tax_return / grand_total_avg_investment1 * 100 if grand_total_avg_investment1 else 0
    total_post_tax_return_pct = grand_total_post_tax_return / grand_total_avg_investment1 * 100 if grand_total_avg_investment1 else 0
    # frappe.log_error(title="Grand Total Debug", message=f"Grand Total Pre-Tax Return: {grand_total_pre_tax_return}, Grand Total Post-Tax Return: {grand_total_post_tax_return}, Grand Total Avg Investment: {grand_total_avg_investment}")
    total_row = {
        "isin": "TOTAL",
        "entity": "",
        "fund_name": "Grand Total",
        "transaction_date": "",
        "quantity": "",
        "unit_cost": "",
        "total_cost": "",
        "transaction_type": "",
        "quantity_with_sign": abs(grand_total_quanity_with_sign),
        "value_with_sign": round(grand_total_value_with_sign, 2),
        "closing_value": round(grand_total_closing_value1, 2),
        "value_in_crores": round(grand_total_closing_value / 1e7),
        "total_investment": round(grand_total_investment, 2),
        "total_return": round(grand_total_return, 2),
        "avg_investment": round(grand_total_avg_investment1, 2),
        "xirr": round(grand_total_xirr, 2),
        "xirr_percent": round(total_xirr_percent_isin, 2),
        "pre_tax_return": round(grand_total_pre_tax_return, 2),
        "pre_tax_return_pct": round(total_pre_tax_return_pct, 2),
        "post_tax_return": round(grand_total_post_tax_return, 2),
        "post_tax_return_pct": round(total_post_tax_return_pct, 2),
        "holding_days": "",
        "holding_years": "",
        "unrealized_profit": grand_total_unrealized_profit,
        "tax_liability": grand_total_tax_liability,
        "etr_pct": "",
        "ticker": "",
        "avg_investment_isin": "",
        "closing_value_isin": round(grand_total_closing_value, 2),
        # "quantity_with_sign_isin": grand_total_qty,
        "total_return_pct_isin": "",
        "indent": 0,
        "is_group": 1,
    }
    final_data.append(total_row)
    # data.append(total_row)
    # if show_closing_only:
    #     data = [d for d in data if (d.get("transaction_type")).upper() == "CLOSING" or (d.get("isin") == "TOTAL")]
    # return columns, data
    return columns, final_data
