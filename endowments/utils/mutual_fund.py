# File: /home/shadhin/frappe-bench/apps/endowments/endowments/utils/mutual_fund.py
import frappe
import os
import pandas as pd
from frappe.utils import getdate


def import_mutual_fund_prices(file_path, batch_size=5000):
    """
    Load a CSV or Excel file with headers `date`, `fund_name` (Bloomberg ticker), `price`
    into `mutual fund prices`. Manual fallback for the Bloomberg sync.

    Duplicate-safe: uses the same upsert as the Bloomberg sync, so an existing
    (date, fund_name) row is updated if the price changed and skipped otherwise.
    """
    from endowments.utils.bloomberg_prices import upsert_mutual_fund_prices

    if not os.path.exists(file_path):
        frappe.throw(f"File not found: {file_path}")

    ext = os.path.splitext(file_path)[1].lower()
    df = pd.read_excel(file_path) if ext in ('.xls', '.xlsx') else pd.read_csv(file_path)
    df.rename(columns=lambda c: str(c).strip().lower(), inplace=True)

    missing = {'date', 'fund_name', 'price'} - set(df.columns)
    if missing:
        frappe.throw(f"Missing required columns in file: {', '.join(sorted(missing))}")

    df = df.dropna(subset=['date', 'fund_name', 'price'])
    rows = [
        {'date': str(getdate(r.date)), 'fund_name': str(r.fund_name), 'price': float(r.price)}
        for r in df.itertuples(index=False)
    ]

    totals = {'inserted': 0, 'updated': 0, 'unchanged': 0, 'errors': []}
    for i in range(0, len(rows), batch_size):
        res = upsert_mutual_fund_prices(rows[i:i + batch_size])
        for k in ('inserted', 'updated', 'unchanged'):
            totals[k] += res[k]
        totals['errors'] += [{**e, 'row': e['row'] + i} for e in res['errors']]

    frappe.logger().info(f"import_mutual_fund_prices {file_path}: {totals}")
    return totals


def run(file_path, batch_size=5000):
    # bench --site <site> execute endowments.utils.mutual_fund.run --kwargs "{'file_path': '/path/prices.xlsx'}"
    return import_mutual_fund_prices(file_path, batch_size=batch_size)

