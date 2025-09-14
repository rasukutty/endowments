import frappe
from frappe.utils import getdate, flt
from collections import defaultdict
from datetime import datetime
from math import isclose
from datetime import datetime, time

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

def execute(filters=None):
    start_date = to_date(getdate(filters.get("start_date")))
    end_date = to_date(getdate(filters.get("end_date")))
    
    # fund_name_filter = filters.get("fund_name")
    # isin_filter = None
    # if fund_name_filter:
    #     isin_doc = frappe.get_value("Transaction", {"fund_name": fund_name_filter}, "isin")
    #     if isin_doc:
    #         isin_filter = isin_doc
    #     else:
    #         # Handle case if no ISIN found for fund_name
    #         isin_filter = None
    # else:
    #     # Default ISIN if fund_name not provided
    #     isin_filter = "INF109K016O4"
    # --- Process Multi-select Fund Name filter ---
    # fund_name_filter_str = filters.get("fund_name") or ""   # from report
    # isin_filter_list = []
    # if fund_name_filter_str and fund_name_filter_str.upper() != "ALL":
    #     # Convert comma-separated string to list (Frappe MultiSelect returns comma-separated)
    #     selected_funds = [f.strip() for f in fund_name_filter_str.split(",") if f.strip()]

    #     if selected_funds:
    #         # Get all unique ISINs for the selected funds
    #         isin_records = frappe.get_all(
    #             "Transaction",
    #             filters={"fund_name": ["in", selected_funds]},
    #             fields=["distinct isin"]
    #         )
    #         isin_filter_list = [rec.isin for rec in isin_records if rec.isin]
    fund_name_filter_list = filters.get("fund_name") or []   # from report
    isin_filter_list = []

    # fund_name_filter_list will already be a list in MultiSelectList
    if fund_name_filter_list and "ALL" not in [f.upper() for f in fund_name_filter_list]:
    # Get all unique ISINs for the selected funds
        isin_records = frappe.get_all(
            "Transaction",
            filters={"fund_name": ["in", fund_name_filter_list]},
            fields=["distinct isin"]
        )
        isin_filter_list = [rec.isin for rec in isin_records if rec.isin]

    else:
        # Either "ALL" or no selection — include everything (i.e., no ISIN filter)
        isin_filter_list = []  # empty means no filter applied

    # --- Build filters for frappe.get_all ---
    rows_filters = {
        "transaction_date": ["<=", to_date(getdate(filters.get("end_date")))]
    }

    if isin_filter_list:
        # If we have ISINs from selected funds
        rows_filters["isin"] = ["in", isin_filter_list]

    columns = [
        {"label": "ISIN", "fieldname": "isin", "fieldtype": "Data"},
        {"label": "Entity", "fieldname": "entity", "fieldtype": "Data"},
        {"label": "Fund name", "fieldname": "fund_name", "fieldtype": "Data"},
        {"label": "Transaction Date", "fieldname": "transaction_date", "fieldtype": "Date"},
        {"label": "Quantity", "fieldname": "quantity", "fieldtype": "Float", "precision": 2},
        {"label": "Unit Cost", "fieldname": "unit_cost", "fieldtype": "Currency"},
        {"label": "Total Cost", "fieldname": "total_cost", "fieldtype": "Currency"},
        {"label": "Holding Days", "fieldname": "holding_days", "fieldtype": "Int"},
        {"label": "Holding Years", "fieldname": "holding_years", "fieldtype": "Float", "precision": 2},
        {"label": "Value (Crores)", "fieldname": "value_in_crores", "fieldtype": "Float", "precision": 2},
        {"label": "Transaction Type", "fieldname": "transaction_type", "fieldtype": "Data"},
        {"label": "Signed QTY", "fieldname": "quantity_with_sign", "fieldtype": "Float", "precision": 2},
        {"label": "Signed QTY_ISIN", "fieldname": "quantity_with_sign_isin", "fieldtype": "Float", "precision": 2},
        {"label": "Signed Value", "fieldname": "value_with_sign", "fieldtype": "Currency"},
        {"label": "Closing Value", "fieldname": "closing_value", "fieldtype": "Currency"},
        {"label": "Closing Value-ISIN", "fieldname": "closing_value_isin", "fieldtype": "Currency"},
        {"label": "Total investment", "fieldname": "total_investment", "fieldtype": "Currency"},
        {"label": "Total return", "fieldname": "total_return", "fieldtype": "Currency"},
        {"label": "average invest.", "fieldname": "avg_investment", "fieldtype": "Currency"},
        {"label": "average invest.isin", "fieldname": "avg_investment_isin", "fieldtype": "Currency"},
        {"label": "Total Return Pre-Tax", "fieldname": "total_return_pre_tax", "fieldtype": "Currency"},
        {"label": "Pre-Tax Return % ", "fieldname": "total_return_pct", "fieldtype": "Percent"},
        {"label": "Total Return % ISIN", "fieldname": "total_return_pct_isin", "fieldtype": "Percent"},
        {"label": "Post-Tax Return", "fieldname": "post_tax_return", "fieldtype": "Currency"},
        {"label": "Post-Tax Return %", "fieldname": "post_tax_return_pct", "fieldtype": "Percent"},
        {"label": "Post Tax Return % ISIN", "fieldname": "post_tax_return_pct_isin", "fieldtype": "Percent"},
        {"label": "XIRR %", "fieldname": "xirr_percent", "fieldtype": "Percent"},
        {"label": "XIRR ISIN", "fieldname": "xirr_percent_isin", "fieldtype": "Percent"},
        {"label": "Unrealized profit", "fieldname": "unrealized_profit", "fieldtype": "Currency"},
       # {"label": "Cost basis", "fieldname": "cost_basis", "fieldtype": "Currency"},
        {"label": "Tax Liability", "fieldname": "tax_liability", "fieldtype": "Currency", "width": 140},
        {"label": "ETR%", "fieldname": "etr_pct", "fieldtype": "Percent"},
        {"label": "ticker", "fieldname": "ticker", "fieldtype": "Data"}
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

    # Fetch transactions filtered by ISIN
    #start_date = getdate(filters.get("start_date"))
    #raw_end_date = getdate(filters.get("end_date"))
    #end_date = datetime.combine(end_date, time.max)

    # rows = frappe.get_all(
    #     "Transaction",
    #     filters={
    #     "isin": isin_filter,
    #     "transaction_date": ["<=", to_date(getdate(filters.get("end_date")))]
    #     # "transaction_date": ["between", [
    #     #     to_date(getdate(filters.get("start_date"))),
    #     #     to_date(getdate(filters.get("end_date")))
    #     #     ]]
    #     },
    #     fields="*",
    #     order_by="entity asc, transaction_date asc"
    # )
    # --- Query transactions ---
    rows = frappe.get_all(
        "Transaction",
        filters=rows_filters,
        fields="*",
        order_by="isin asc, entity asc, transaction_date asc"
    )


    # 1. Build cash flows using Excel-style signed value logic per (ISIN, Entity)
    fifo_lots_map = defaultdict(list)  # key: (isin, entity) -> [[remaining_qty, unit_cost], ...]
    cash_flows_map = defaultdict(list)
    holding_qty_map = defaultdict(float)
    closing_prices = {}
    closing_value_map = {}
    
    # Build cash flows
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
            cash_flows_map[key].append((xirr_date, v_sign))
        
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
        xirr_results[key] = round(xirr_val * 100, 2) if xirr_val else 0
    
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
    for isin, flows in cash_flows_isin_map.items():
        # Sort flows by date for stability
        flows_sorted = sorted(flows, key=lambda x: x[0])
        xirr_val = calculate_xirr(flows_sorted)
        xirr_isin_results[isin] = round(xirr_val * 100, 2) if xirr_val else 0
    
        
    # ISIN-level accumulators
    avg_investment_accumulator = defaultdict(float)
    quantity_with_sign_isin_accumulator = defaultdict(float)
    total_return_pre_tax_accumulator = defaultdict(float)
    post_tax_return_accumulator = defaultdict(float)
    avg_investment_isin_for_return = defaultdict(float)
    unrealised_profit_isin_map = defaultdict(float)
    # avg_investment_counts = defaultdict(int)

    

    # 5. Build report data rows
    data = []
    try:
        for idx, row in enumerate(rows):
            fund_name_raw = row.get("fund_name") or ""
            fund_name = normalize_key(fund_name_raw)
            ticker_raw = row.get("ticker") or fund_name_raw
            ticker = normalize_key(ticker_raw)
            days_diff = (end_date - start_date).days or 1
            quantity = flt(row.get("quantity") or 0)
            closing_value = flt(row.get("value_at_cost") or 0)
            txn_date = to_date(getdate(row.transaction_date))

            filter_date = start_date if txn_date < start_date else txn_date

            price = price_map.get(ticker, {}).get(filter_date, 0)
            if price == 0:
                frappe.logger().info(f"Price missing for ticker '{ticker_raw}' normalized as '{ticker}' on date {start_date}")

            if row.transaction_type in ["Buy", "Donation funds", "SB Interest"]:
                q_sign = -quantity
                v_sign = -quantity * price
            elif row.transaction_type in ["Sell", "Interest", "TDS", "Expenses", "Application of funds"]:
                q_sign = quantity
                v_sign = quantity * (row.unit_cost if txn_date > start_date else price)
            else:
                q_sign = quantity
                v_sign = 0
            
            v_sign = flt(v_sign)
            total_return = v_sign
            closing_value = closing_value_map.get(key, 0)
            value_in_crores = round(closing_value / 1e7, 2) if closing_value else 0
            total_investment = v_sign if txn_date < start_date else 0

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

            isin = row.isin
            entity = row.entity
            key = (isin, entity)
            xirr_percent = xirr_results.get(key, 0)
            # Accumulate avg_investment per ISIN
            avg_investment_accumulator[isin] += avg_investment
            quantity_with_sign_isin_accumulator[isin] += q_sign
            # avg_investment_counts[isin] += 1

            holding_days = (end_date - txn_date).days if txn_date and end_date else 0
            holding_years = holding_days / 365.25 if holding_days > 0 else 0
            # Fetch Securitytaxrate and Entity Rate from transaction row
            # security_tax_rate_pct = flt(row.get("security_tax_rate") or 0)
            # entity_rate_pct = flt(row.get("entity_rate") or 0)
            security_tax_rate = 0.1794 #0.1794 1495# security_tax_rate_pct / 100 
            entity_rate = 0.3461 #0.3461 #entity_rate_pct / 100

            # Use calculated fields
            af = flt(total_return)         # AF: total_return (pre-tax, from your existing calculation)
            ag = flt(xirr_percent)         # AG: xirr_percent (from XIRR calculation)
            al = flt(avg_investment)       # AL: avg_investment

            # Compute base_value as per Excel logic
            base_value = af if ag == 0 else ag * al

            if base_value > 0:
                total_return_pre_tax = base_value * (1 - security_tax_rate) / (1 - entity_rate) if (1 - entity_rate) != 0 else 0
            else:
                total_return_pre_tax = base_value

            # Total return percentage
            if total_return_pre_tax > 0 and al:
                total_return_pct = round(total_return_pre_tax / al, 2)
            else:
                total_return_pct = ''  # or '' for blank

            # Calculate Post-Tax Return
            post_tax_return = base_value * (1 - security_tax_rate)
            if post_tax_return > 0 and al:
                post_tax_return_pct = round(post_tax_return / al, 2)
            else:
                post_tax_return_pct = ''
            
            # --- accumulate for ISIN-level pct ---
            total_return_pre_tax_accumulator[isin] += total_return_pre_tax if total_return_pre_tax != '' else 0
            post_tax_return_accumulator[isin] += post_tax_return if post_tax_return != '' else 0
            avg_investment_isin_for_return[isin] += al if al else 0
            # FIFO Unrealized Profit calculations
            lots = fifo_lots_map.get(key, [])
            qty_held = sum(lot[0] for lot in lots)
            cost_basis = sum(lot[0] * lot[1] for lot in lots)
            closing_price = closing_prices.get(key, 0)
            market_value = qty_held * closing_price
            unrealized_profit = market_value - cost_basis
            unrealised_profit_isin_map[isin] += unrealized_profit
            total_v_sign_sum = 0.0
            current_isin = None
            # Detect ISIN change to reset total_v_sign_sum
            if current_isin != isin:
                # If not first ISIN, you can output totals for previous ISIN here if needed
                total_v_sign_sum = 0.0
                current_isin = isin

            total_v_sign_sum += v_sign
            # Determine if this is the last row for this ISIN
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
                "closing_value": closing_value,
                "value_in_crores": value_in_crores,
                "total_investment": total_investment,
                "total_return": total_return,
                "avg_investment": avg_investment,
                "xirr_percent": xirr_percent,
                "ticker": row.ticker,
                "total_return_pre_tax": total_return_pre_tax,
                "total_return_pct": total_return_pct,
                "post_tax_return": post_tax_return,
                "post_tax_return_pct": post_tax_return_pct,
                "holding_days": holding_days,
                "holding_years": holding_years,
                "unrealized_profit": unrealized_profit,
            #    "cost_basis": cost_basis,
                "tax_liability": "",
                "tax_liability": "",
                "xirr_percent_isin": "",
                "total_return_pct_isin": '',
                "post_tax_return_pct_isin": ''
            }
            # If last row for ISIN, show gain tax rate and tax liability
            if is_last_row:
                gain_tax_rate = 0.1794
                tax_liability = unrealized_profit * gain_tax_rate
                if unrealized_profit and abs(unrealized_profit) > 1e-8:
                    etr_pct = round(100 * tax_liability / unrealized_profit, 2)
                else:
                    etr_pct = ""  # or "N/A" or 0, 
                

                # etr_pct = tax_liability / unrealized_profit * 100
                xirr_percent_isin = xirr_isin_results.get(isin, 0)
                # xirr_percent_isin = round(xirr_isin_results.get(isin, 0))
                avg_investment_isin = avg_investment_accumulator[isin]
                unrealised_profit_isin = unrealised_profit_isin_map[isin]
                closing_value_isin = closing_value_isin_map.get(row.isin, 0)
                quantity_with_sign_isin = abs(quantity_with_sign_isin_accumulator[isin])
                total_inv_sum = avg_investment_isin_for_return.get(isin, 0)
                tr_pre_sum = total_return_pre_tax_accumulator.get(isin, 0)
                post_tr_sum = post_tax_return_accumulator.get(isin, 0)
                if total_inv_sum and abs(total_inv_sum) > 1e-8:
                    total_return_pct_isin = round(tr_pre_sum / total_inv_sum, 4)
                    post_tax_return_pct_isin = round(post_tr_sum / total_inv_sum, 4)
                else:
                    total_return_pct_isin = ''
                    post_tax_return_pct_isin = ''
                data_row["unrealized_profit"] = unrealised_profit_isin
                data_row["tax_liability"] = round(tax_liability, 2)
                data_row["etr_pct"] = etr_pct
                data_row["xirr_percent_isin"] = xirr_percent_isin
                data_row["avg_investment_isin"] = avg_investment_isin
                data_row["closing_value_isin"] = closing_value_isin
                data_row["quantity_with_sign_isin"] = quantity_with_sign_isin
                data_row["total_return_pct_isin"] = total_return_pct_isin
                data_row["post_tax_return_pct_isin"] = post_tax_return_pct_isin
                
            
            data.append(data_row)

    except Exception as e:
        frappe.log_error(message=str(e), title="Report Execution Error")
        raise

    return columns, data