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
    if len(cash_flows) < 2:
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
    if not cash_flows or len(cash_flows) < 2:
        return 0
    amounts = [cf[1] for cf in cash_flows]
    dates = [to_date(getdate(cf[0])) for cf in cash_flows]
    try:
        result = xirr(amounts, dates)
        return result if result is not None else 0
    except Exception:
        return 0

def calculate_xirr_nt(cash_flows):
    if not cash_flows or len(cash_flows) < 2:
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
    if not fund_name_filter_list and not sub_cat_filter_list:
        frappe.msgprint("Please select at least one Fund Name or Sub Category before running the report.", indicator='red', title='Error')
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
        {"label": "Fund name", "fieldname": "fund_name", "fieldtype": "Data", "width": 250},
        {"label": "Average invest.", "fieldname": "avg_investment", "fieldtype": "Float", "precision": 2},
        {"label": "Closing Value", "fieldname": "closing_value", "fieldtype": "Currency", "width": 180},
        {"label": "XIRR", "fieldname": "xirr_percent", "fieldtype": "Percent"},
        {"label": "Pre-Tax Return% ", "fieldname": "pre_tax_return_pct", "fieldtype": "Percent"},        
        {"label": "Post-Tax Return%", "fieldname": "post_tax_return_pct", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return_pct_isin", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "float","width": 140},
        {"label": "Entity", "fieldname": "entity", "fieldtype": "Data"},
        {"label": "ISIN", "fieldname": "isin", "fieldtype": "Data"},
        # {"label": "Fund name", "fieldname": "fund_name", "fieldtype": "Data"},
        {"label": "T Date", "fieldname": "transaction_date", "fieldtype": "Date"},
        # {"label": "Quantity", "fieldname": "quantity", "fieldtype": "Float", "precision": 2},
        # {"label": "Unit Cost", "fieldname": "unit_cost", "fieldtype": "Currency"},
        # {"label": "Total Cost", "fieldname": "total_cost", "fieldtype": "Currency"},
        # {"label": "Holding Days", "fieldname": "holding_days", "fieldtype": "Int"},
        # {"label": "Holding Years", "fieldname": "holding_years", "fieldtype": "Float", "precision": 2},
        {"label": "T Type", "fieldname": "transaction_type", "fieldtype": "Data"},
        {"label": "Signed QTY", "fieldname": "quantity_with_sign", "fieldtype": "Float", "precision": 2},
        # {"label": "Signed QTY_ISIN", "fieldname": "quantity_with_sign_isin", "fieldtype": "Float", "precision": 2},
        # {"label": "Closing Value-ISIN", "fieldname": "closing_value_isin", "fieldtype": "Currency"},
        # {"label": "xirr", "fieldname": "xirr", "fieldtype": "Float"},
        # {"label": "XIRR%", "fieldname": "xirr_per", "fieldtype": "Percent"},
        # {"label": "average invest.isin", "fieldname": "avg_investment_isin", "fieldtype": "Float", "precision": 2},
        # {"label": "Pre-Tax Return", "fieldname": "pre_tax_return", "fieldtype": "float", "width": 140},
        # {"label": "Total Return Pre-Tax", "fieldname": "total_return_pre_tax", "fieldtype": "Currency"},
        # {"label": "Total Return % ISIN", "fieldname": "total_return_pct_isin", "fieldtype": "Percent"},
        # {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "float"},
        # {"label": "Post-Tax Return %", "fieldname": "post_tax_return_pct", "fieldtype": "float"},
        {"label": "Value Cr", "fieldname": "value_in_crores", "fieldtype": "Int"},
        # {"label": "XIRR %", "fieldname": "xirr_percent", "fieldtype": "Float"},
        {"label": "Unrealized profit", "fieldname": "unrealized_profit", "fieldtype": "Float", "precision": 2},
       # {"label": "Cost basis", "fieldname": "cost_basis", "fieldtype": "Currency"},
        {"label": "Tax Liability", "fieldname": "tax_liability", "fieldtype": "Float", "precision": 2},
        {"label": "Signed Value", "fieldname": "value_with_sign", "fieldtype": "Currency"},
        {"label": "xirr", "fieldname": "xirr", "fieldtype": "Float", "precision": 2, "width": 140},
        {"label": "Pre-Tax Return", "fieldname": "pre_tax_return", "fieldtype": "float", "width": 140},
        {"label": "Total investment", "fieldname": "total_investment", "fieldtype": "Currency"},
        {"label": "Total return", "fieldname": "total_return", "fieldtype": "Currency"},
        # {"label": "ETR%", "fieldname": "etr_pct", "fieldtype": "Percent"},
        # {"label": "ticker", "fieldname": "ticker", "fieldtype": "Data"}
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
        oiv.date,
        oi.name1 AS fund_name,
        oi.conc as conc,                      
        oiv.value AS price
    FROM `tabother investment value` AS oiv
    LEFT JOIN `tabOther investment` AS oi
        ON oiv.other_investment = oi.name
    WHERE oiv.date BETWEEN %s AND %s
    ORDER BY oiv.date ASC
""", (start_date, end_date), as_dict=True)
    
    oi_price_map = defaultdict(lambda: defaultdict(dict))
    for p in oi_prices:
        fund = normalize_key(p["fund_name"])
        date = to_date(getdate(p["date"]))
        conc = normalize_key(p["conc"])
        oi_price_map[fund][date][conc] = flt(p["price"])
    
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
    previous_key = (None, None)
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
        ticker = normalize_key(row.get("ticker") or row.get("fund_name") or "")
        xirr_date = start_date if txn_date < start_date else txn_date
        # Get price for this transaction date
        price = price_map.get(ticker, {}).get(xirr_date, row.unit_cost)

        # if txt_date < start_date:
        if ttype in ["BUY", "DONATION FUNDS", "SB INTEREST"]:
            v_sign = -quantity * (row.unit_cost if xirr_date > start_date else price)
            # v_sign = row.get("value_at_cost")
            holding_qty_map[key] += quantity
            # Add purchase lot for FIFO
            fifo_lots_map[key].append([quantity, flt(row.unit_cost)])
        elif ttype in ["SELL", "INTEREST", "TDS", "EXPENSES", "APPLICATION OF FUNDS"]:
            v_sign = quantity * (row.unit_cost if xirr_date > start_date else price)
            # v_sign = row.get("value_at_cost")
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

    for row in rows:
        ttype = (row.transaction_type or "").strip().upper()
        txn_date = to_date(getdate(row.transaction_date))
        quantity = flt(row.get("quantity") or 0)
        unit_cost = flt(row.get("unit_cost") or 0)
        isin = row.isin
        entity = row.entity
        key = (isin, entity)
        ticker = normalize_key(row.get("ticker") or row.get("fund_name") or "")
        fund_name = normalize_key(row.get("fund_name") or "")
        conc = normalize_key(row.get("conc") or "")
        xirr_date = start_date if txn_date < start_date else txn_date
        if row.transaction_type in ["Buy", "Donation funds", "SB Interest"]:
            q_sign = -quantity
            if key != previous_key:
                if txn_date > start_date:
                    v_sign = row.get("value_at_cost") or 0
                else:
                    price = oi_isin_price_map.get(isin, {}).get(start_date, {}).get(conc, 0)
                    v_sign = -price
                    previous_key = key
            else:
                v_sign = 0
        elif row.transaction_type in ["Sell", "Interest", "TDS", "Expenses", "Application of funds"]:
                    q_sign = quantity
                    if txn_date < start_date:
                        v_sign = 0
                    if txn_date > start_date:
                        v_sign = flt(row.get("total_cost") or 0)
        else:
            v_sign = 0
                
        if abs(v_sign) > 0.01:
            nt_cash_flow_entries.append({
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
            nt_cash_flows_map[key].append((xirr_date, v_sign))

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
    
    # for key in nt_cash_flows_map:
    #     isin, entity = key
    #     closing_price = round(sum(oi_isin_price_map.get(isin, {}).get(end_date, {}).values()),2)
    #     closing_value = closing_price * 1  # assume 1000 quantity
    #     nt_cash_flows_map[key].append((end_date, closing_value))
    #     frappe.log_error(title="NT Closing Value Debug", message=f"ISIN: {isin}, Entity: {entity}, Closing Price: {closing_price}, Closing Value: {closing_value}")
    nt_isin_cash_flows_map = defaultdict(list)

    for (isin, entity), flows in nt_cash_flows_map.items():
        nt_isin_cash_flows_map[isin].extend(flows)

    for isin in nt_isin_cash_flows_map:
        closing_price = round(sum(oi_isin_price_map.get(isin, {}).get(end_date, {}).values()), 2)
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
    xirr_results = {}
    for key, flows in cash_flows_map.items():
        xirr_val = calculate_xirr(flows)
        xirr_results[key] = round(xirr_val * 100, 5) if xirr_val else 0
    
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
        # frappe.log_error(title="XIRR Calculation Debug", message=f"Calculating XIRR for ISIN {isin} with Flows: {flows_sorted} gives XIRR: {xirr_val}")
        xirr_isin_results[isin] = xirr_val
        # post_xirr_val = calculate_post_tax_xirr(flows, security_tax_rate=0.1794)
        # post_xirr_isin_results[isin] = post_xirr_val    

    xirr_isin_nt = {}
    for isin, flows in nt_isin_cash_flows_map.items():
        flows_sorted = sorted(flows, key=lambda x: x[0])
        # frappe.log_error(title="flows_sorted", message=f"Calculating NT XIRR for ISIN {isin} with Flows: {flows_sorted}")
        xirr_val = calculate_xirr_nt(flows_sorted)
        xirr_isin_nt[isin] = xirr_val
    
    avg_investment_accumulator = defaultdict(float)
    avgi_investment_accumulator = defaultdict(float)
    total_investment_accumulator = defaultdict(float)
    total_return_accumulator = defaultdict(float)
    total_investment_isin_accumulator = defaultdict(float)
    total_return__isin_accumulator = defaultdict(float)
    quantity_with_sign_isin_accumulator = defaultdict(float)
    value_with_sign_isin_accumulator = defaultdict(float)
    value_with_sign_key_accumulator = defaultdict(float)
    pre_tax_return_accumulator = defaultdict(float)
    value_at_cost_isin_accumulator = defaultdict(float)
    value_at_cost_key_accumulator = defaultdict(float)
    closing_value_key_accumulator = defaultdict(float)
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

    
    # 5. Build report data rows
    previous_key = (None, None)
    data = []
    try:
        for idx, row in enumerate(rows):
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
                if row.transaction_type in ["Buy", "Donation funds", "SB Interest"]:
                    q_sign = -quantity
                    v_sign = -quantity * price
                    total_investment = -quantity * price
                    if txn_date > start_date:
                        v_sign = row.get("value_at_cost") or 0
                        total_investment = row.get("value_at_cost") or 0
                    
                    # value_cost = row.get("value_at_cost") or 0
                    # if txn_date < start_date:
                    #     v_sign = -quantity * price
                    # elif txn_date > start_date:
                    #     v_sign = row.get("value_at_cost") or 0
                    # else:
                    #     v_sign = -quantity * price

                elif row.transaction_type in ["Sell", "Interest", "TDS", "Expenses", "Application of funds"]:
                    q_sign = quantity
                    v_sign = quantity * (row.unit_cost if txn_date > start_date else price)
                    if txn_date < start_date:
                        total_investment = quantity * (row.unit_cost if txn_date > start_date else price)
                    if txn_date > start_date:
                        v_sign = flt(row.get("total_cost") or 0)
                        # total_investment = flt(row.get("total_cost") or 0)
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
                if row.transaction_type in ["Buy", "Donation funds", "SB Interest"]:
                    q_sign = -quantity
                    # value_cost = row.get("value_at_cost") or 0
                    if key != previous_key:
                        if txn_date > start_date:
                            v_sign = row.get("value_at_cost") or 0
                            total_investment = row.get("value_at_cost") or 0
                        else:
                            price = oi_price_map.get(fund_name, {}).get(start_date, {}).get(conc, 0)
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
                elif row.transaction_type in ["Sell", "Interest", "TDS", "Expenses", "Application of funds"]:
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
            total_return_accumulator[key] += total_return
            total_investment_isin_accumulator[isin] += total_investment
            total_return__isin_accumulator[isin] += total_return
            quantity_with_sign_isin_accumulator[isin] += q_sign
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
                "ticker": row.ticker,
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
            data.append(data_row)
            if is_last_row:
                if fund_name == "FIXED DEPOSIT HDFCAPT":
                    xirr_percent = 3.5 / 100
                
                today = datetime.today().date()
                filter_date = start_date if txn_date < start_date else txn_date
                holding_days = (end_date - start_date).days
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
                isin_entity_map = defaultdict(set)
                for key in total_investment_accumulator.keys():
                    if isinstance(key, tuple) and len(key) == 2:
                        isin, entity = key
                        isin_entity_map[isin].add(entity)
                    else:
                        isin_entity_map[key].add("ALL")
                
                xirr_ar = 0
                xirra = 0
                total_avg_investment = 0
                xirr_percent = 0
                if ticker:
                    closing_value = round(closing_value_isin_map.get(row.isin, 0),2)
                    value_with_sign = round(value_with_sign_isin_accumulator[isin], 2)
                    avg_investment = avgi_investment_accumulator[isin]
                    if (row.get("sub_cat") or "").upper() == "AIF" or (row.get("sub_cat") or "").upper() == "PRIVATE EQUITY":
                        fund_name_key = normalize_key(row.fund_name)
                        closing_value = price_map.get(fund_name_key, {}).get(end_date, 0)
                        frappe.log_error(title="AIF/PE Closing Value Debug", message=f"ISIN: {isin}, Fund Name: {row.fund_name}, Closing Value from Price Map: {closing_value}")
                        closing_value_accumulator[isin] += closing_value
                        value_with_sign = closing_value
                        value_with_sign_accumulator[isin] += value_with_sign
                
                else:
                    total_avg_investment = 0
                    total_avg_return = 0
                    if len(isin_entity_map[isin]) > 1:
                        for entity in isin_entity_map[isin]:
                            total_return = 0
                            key = (isin, entity)
                            isin_key = normalize_key(isin)
                            entity_key = normalize_key(entity)
                            closing_value = oi_isin_price_map.get(isin_key, {}).get(end_date, {}).get(entity_key, 0)
                            total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value
                            avg_inv = avg_investment_accumulator.get(key, 0)
                            avg_investment = avg_inv + (total_return/ 2)
                            total_avg_investment += abs(avg_investment)
                            total_avg_return += abs(total_return/2)
                            avg_investment_accumulator[key] += abs(total_avg_return)
                            # frappe.log_error(title="avg_investment_accumulator Debug", message=f"ISIN: {isin}, Entity: {entity}, Avg Investment Accumulator: {avg_investment_accumulator[key]}")
                        
                        closing_value = round(sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()),2)
                        closing_value_accumulator[isin] += closing_value
                        value_with_sign = closing_value
                        value_with_sign_accumulator[isin] += value_with_sign
                        avg_investment = total_avg_investment
                        avgi_investment_accumulator[isin] += total_avg_return
                        
                    else:    
                        isin_key = normalize_key(isin)
                        closing_value = round(sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()),2)
                        closing_value_accumulator[isin] += closing_value
                        value_with_sign = closing_value
                        value_with_sign_accumulator[isin] += value_with_sign
                        avg_investment = avgi_investment_accumulator[isin] + ((sum(oi_isin_price_map.get(isin_key, {}).get(end_date, {}).values()) + value_with_sign_isin_accumulator[isin]) / 2)
                        avgi_investment_accumulator[isin] += avg_investment
                
                if (row.get("new_mis") or "").upper() == "EQUITY" and holding_days < 367 and avgi_investment_accumulator[isin] > 100:
                    # Step 2: Loop through each ISIN
                    for isin, entities in isin_entity_map.items():
                        xirr_ar = 0
                        total_avg_investment = 0
                        if len(entities) > 1:
                            for entity in entities:
                                key = (isin, entity) 
                                total_investment = abs(total_investment_accumulator.get(key, 0))
                                # frappe.log_error(title="total investment", message=f"total investment {total_investment}")
                                # total_return = total_return_accumulator.get(key, 0)
                                total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value_map.get(key, 0)
                                # frappe.log_error(title="total return", message=f"total return {total_return}")
                                avg_inv = avg_investment_accumulator.get(key, 0)
                                abs_return_pct = (total_return / total_investment) if total_investment else 0
                                xirra_local = abs_return_pct * avg_inv
                                xirr_ar += xirra_local
                                total_avg_investment += avg_inv
                            xirr_percent = (xirr_ar / total_avg_investment) if total_avg_investment else 0
                            
                        else:
                            # Single entity → calculate directly
                            key = (isin, list(entities)[0])
                            total_investment = abs(total_investment_accumulator.get(key, 0))
                            # frappe.log_error(title="total investment", message=f"total investment {total_investment}")
                            total_return = value_with_sign_key_accumulator.get(key, 0) + closing_value_map.get(key, 0)
                            # frappe.log_error(title="total return", message=f"total return {total_return}")
                            avg_inv = avg_investment_accumulator.get(key, 0)
                            abs_return_pct = (total_return / total_investment) if total_investment else 0
                            xirra_local = abs_return_pct * avg_inv
                            xirr_ar += xirra_local
                            total_avg_investment += avg_inv
                            xirr_percent = (xirr_ar / total_avg_investment) if total_avg_investment else 0
                            
                    xirra = xirr_ar
                    xirr_accumulator[isin] = xirr_ar
                    pre_tax_return = (xirr_percent) * avgi_investment_accumulator[isin] * (1 - security_tax_rate) / (1 - entity_rate)
                    pre_tax_return_accumulator[isin] += pre_tax_return
                    pre_tax_return_pct  = (pre_tax_return / avgi_investment_accumulator[isin] * 100) if avgi_investment_accumulator[isin] else 0 
                    post_tax_return = pre_tax_return * (1 - entity_max_tax_rate)
                    post_tax_return_pct = (post_tax_return / avgi_investment_accumulator[isin] * 100) if avgi_investment_accumulator[isin] else 0
                    post_tax_return_accumulator[isin] += post_tax_return
                
                elif avgi_investment_accumulator[isin] > 100:
                    if ticker:
                        xirr_percent = xirr_isin_results.get(isin, 0)
                        # frappe.log_error(title="XIRR Percent Debug", message=f"ISIN: {isin}, XIRR Percent: {xirr_isin_results.get(isin, 0)}")   
                        xirra = xirr_percent * avgi_investment_accumulator[isin]
                        xirr_accumulator[isin] += xirra
                        # xirr_percent = xirr_results.get(key, 0)
                        pre_tax_return = (xirr_isin_results.get(isin, 0) or 0) * avgi_investment_accumulator[isin] * (1 - security_tax_rate) / (1 - entity_rate)
                        pre_tax_return_accumulator[isin] += pre_tax_return
                        pre_tax_return_pct  = (pre_tax_return / avgi_investment_accumulator[isin] * 100) if avgi_investment_accumulator[isin] else 0 
                        post_tax_return = pre_tax_return * (1 - entity_max_tax_rate)
                        post_tax_return_pct = (post_tax_return / avgi_investment_accumulator[isin] * 100) if avgi_investment_accumulator[isin] else 0
                        post_tax_return_accumulator[isin] += post_tax_return
                    else:
                        xirr_percent = xirr_isin_nt.get(isin, 0)
                        # frappe.log_error(title="XIRR Percent Debug", message=f"ISIN: {isin}, XIRR Percent NT: {xirr_isin_nt.get(isin, 0)}") 
                        xirra = xirr_percent * avgi_investment_accumulator[isin]
                        xirr_accumulator[isin] += xirra
                        pre_tax_return = (xirr_isin_nt.get(isin, 0) or 0) * avgi_investment_accumulator[isin] * (1 - security_tax_rate) / (1 - entity_rate)
                        pre_tax_return_accumulator[isin] += pre_tax_return
                        pre_tax_return_pct  = (pre_tax_return / avgi_investment_accumulator[isin] * 100) if avgi_investment_accumulator[isin] else 0 
                        post_tax_return = pre_tax_return * (1 - entity_max_tax_rate)
                        post_tax_return_pct = (post_tax_return / avgi_investment_accumulator[isin] * 100) if avgi_investment_accumulator[isin] else 0
                        post_tax_return_accumulator[isin] += post_tax_return
                else:
                    xirra = 0
                    xirr_percent = 0
                    pre_tax_return = 0
                    pre_tax_return_pct = 0
                    post_tax_return = 0
                    post_tax_return_pct = 0
                
                closing_row = {
                    "isin": row.isin,
                    "entity": row.entity,
                    "fund_name": row.fund_name,
                    "transaction_date": end_date,
                    "quantity_with_sign": abs(quantity_with_sign_isin_accumulator[isin]),
                    "value_with_sign": value_with_sign,#value_with_sign_isin_accumulator[isin],
                    "closing_value": closing_value, #round(closing_value_isin_map.get(row.isin, 0),2),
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
                    "total_return": round(total_return__isin_accumulator[isin], 2),
                    # "total_return": closing_value_isin_map.get(row.isin, 0) + (value_with_sign_isin_accumulator[isin]),
                    "tax_liability": round(tax_liability_isin_accumulator[isin], 2),
                }
                data.append(closing_row)
            
    except Exception as e:
        frappe.log_error(message=str(e), title="Report Execution Error")
        raise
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
    # frappe.log_error(title="XIRR Grand Total Debug",message=f"Grand Total XIRR: {grand_total_xirr:.4f}\n\nAll XIRRs:\n{xirr_accumulator}"   )
    # frappe.log_error(title="grand_total_xirr Debug", message=f"Grand Total XIRR: {grand_total_xirr}, Grand Total Avg Investment: {grand_total_avg_investment}")
       
    
        # TOTAL row XIRR: weighted by avg_investment_isin or total investment
    total_xirr_numerator = 0
    total_xirr_denominator = 0
    total_pre_tax_return = 0
    total_pre_tax_return_pct = 0
    total_post_tax_return = 0
    total_post_tax_return_pct = 0
    gain_tax_rate = flt(row.get("gain_tax_rate") or 0) #0.1794
    security_tax_rate = flt(row.get("security_tax_rate") or 0) #0.1794 #0.1794 1495# security_tax_rate_pct / 100 
    entity_rate = flt(row.get("entity_rate") or 0) #0.3461 #0.3461 #entity_rate_pct / 100
    entity_max_tax_rate = 0.4274
    if(row.get("new_mis") or "").upper() == "EQUITY":
        xirr_isin_val = (grand_total_return / grand_total_investment) * 100 if grand_total_investment else 0
        total_xirr_percent_isin = xirr_isin_val / 100    
        # total_xirr_numerator += xirr_isin_val
        # total_xirr_denominator += avg_investment
        # total_investment = abs(grand_total_value_with_sign)
        # total_return = grand_total_closing_value + grand_total_value_with_sign
        # xirr_isin_val = total_return / total_investment * 100 if total_investment else 0
        # total_pre_tax_return += (xirr_isin_val * avg_investment) * (1 - security_tax_rate) / (1 - entity_rate)
        # total_post_tax_return += (xirr_isin_val) * (1 - gain_tax_rate)
        total_pre_tax_return_pct = (xirr_isin_val * grand_total_avg_investment) * (1 - security_tax_rate) / (1 - entity_rate)
        total_post_tax_return_pct = (xirr_isin_val * grand_total_avg_investment) * (1 - entity_max_tax_rate)
        
        # if total_xirr_denominator > 0:
        #     total_xirr_percent_isin = round(total_xirr_numerator / total_xirr_denominator, 2)
        # else:
        #     total_xirr_percent_isin = 0
        
        # total_pre_tax_return_pct = (round(total_pre_tax_return / total_xirr_denominator, 2) if total_xirr_denominator else 0)
        # total_post_tax_return_pct = (round((total_post_tax_return) / total_xirr_denominator, 2) if total_xirr_denominator else 0)
    else:
        for isin, avg_investment in avg_investment_accumulator.items():
            xirr_isin_val = xirr_isin_results.get(isin, 0) * 100  # already percentage
            total_xirr_numerator += xirr_isin_val * avg_investment
            total_xirr_denominator += avg_investment
            total_pre_tax_return += (xirr_isin_val * avg_investment) * (1 - security_tax_rate) / (1 - entity_rate)
            total_post_tax_return += (total_pre_tax_return) * (1 - entity_max_tax_rate)
            
            
            if total_xirr_denominator > 0:
                total_xirr_percent_isin = round(total_xirr_numerator / total_xirr_denominator, 2)
            else:
                total_xirr_percent_isin = 0
            
            total_pre_tax_return_pct = (round(total_pre_tax_return / total_xirr_denominator, 2) if total_xirr_denominator else 0)
            total_post_tax_return_pct = (round(total_post_tax_return / total_xirr_denominator, 2) if total_xirr_denominator else 0)
        # Append grand total row
    
    total_xirr_percent_isin = grand_total_xirr / grand_total_avg_investment * 100 if grand_total_avg_investment else 0
    total_pre_tax_return_pct = grand_total_pre_tax_return / grand_total_avg_investment * 100 if grand_total_avg_investment else 0
    total_post_tax_return_pct = grand_total_post_tax_return / grand_total_avg_investment * 100 if grand_total_avg_investment else 0
    # frappe.log_error(title="Grand Total Debug", message=f"Grand Total Pre-Tax Return: {grand_total_pre_tax_return}, Grand Total Post-Tax Return: {grand_total_post_tax_return}, Grand Total Avg Investment: {grand_total_avg_investment}")
    total_row = {
        "isin": "TOTAL",
        "entity": "",
        "fund_name": "",
        "transaction_date": "",
        "quantity": "",
        "unit_cost": "",
        "total_cost": "",
        "transaction_type": "",
        "quantity_with_sign": abs(grand_total_quanity_with_sign),
        "value_with_sign": round(grand_total_value_with_sign, 2),
        "closing_value": round(grand_total_closing_value, 2),
        "value_in_crores": round(grand_total_closing_value / 1e7),
        "total_investment": round(grand_total_investment, 2),
        "total_return": round(grand_total_return, 2),
        "avg_investment": round(grand_total_avg_investment, 2),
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
        "total_return_pct_isin": ""
        
    }
    
    data.append(total_row)
    if show_closing_only:
        data = [d for d in data if (d.get("transaction_type")).upper() == "CLOSING" or (d.get("isin") == "TOTAL")]
    return columns, data