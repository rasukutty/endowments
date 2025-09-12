# File: /home/shadhin/frappe-bench/apps/endowments/endowments/utils/mutual_fund.py
import frappe
import os
import uuid
import pandas as pd
from frappe.utils import getdate


def import_mutual_fund_prices(file_path, batch_size=50000):
    """
    Bulk-inserts rows from a CSV or Excel file with headers `date`, `fund_name`, `price` and optional `ID`
    into the Mutual Fund Price database table in batches. If an `ID` column is provided,
    its value is used for the record name; otherwise a UUID is generated.
    Assumes the underlying SQL table is named `tabmutual fund price`.
    """
    if not os.path.exists(file_path):
        frappe.throw(f"File not found: {file_path}")

    # Use lowercase doctype name so bulk_insert targets `tabmutual fund price`
    doctype = 'mutual fund price'
    columns = ['name', 'date', 'fund_name', 'price']
    values = []
    total = 0

    # Load data from Excel or CSV
    ext = os.path.splitext(file_path)[1].lower()
    if ext in ('.xls', '.xlsx'):
        df = pd.read_excel(file_path)
    else:
        df = pd.read_csv(file_path)

    # Normalize column names to lowercase and strip whitespace
    df.rename(columns=lambda c: c.strip().lower(), inplace=True)

    # Validate required columns
    required = {'date', 'fund_name', 'price'}
    missing = required - set(df.columns)
    if missing:
        frappe.throw(f"Missing required columns in file: {', '.join(missing)}")

    for _, row in df.iterrows():
        # Convert date string or datetime to date object
        dt = getdate(row['date'])

        # Use provided ID for name if present, otherwise generate UUID
        provided_id = row.get('id')
        record_name = provided_id if provided_id else uuid.uuid4().hex

        values.append((record_name, dt, row['fund_name'], row['price']))
        total += 1

        # Insert in batches
        if total % batch_size == 0:
            frappe.db.bulk_insert(doctype, columns, values)
            values.clear()

    # Insert any remaining rows
    if values:
        frappe.db.bulk_insert(doctype, columns, values)

    frappe.db.commit()
    frappe.logger().info(f"Imported {total} records into {doctype}")


def run():
    # Adjust the file path and batch size as needed
    import_mutual_fund_prices(
        '/mnt/c/Users/APF/Desktop/endowment/unpivoted_mutual_fund_prices.xlsx',
        batch_size=50000
    )

