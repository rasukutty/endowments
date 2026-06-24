"""
The tabAsset Head Sub Head table was originally created with an autoincrement
integer `name` column. The DocType now uses format:{asset_head}-{sub_head}
naming which requires a varchar name column. Frappe does not alter primary key
column types automatically, so this patch does it explicitly.
"""

import frappe


def execute():
    col_type = frappe.db.sql(
        """
        SELECT DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'tabAsset Head Sub Head'
          AND COLUMN_NAME = 'name'
        """
    )
    if not col_type:
        return  # table doesn't exist yet — nothing to do

    if col_type[0][0].lower() in ("int", "bigint", "integer"):
        frappe.db.sql("DELETE FROM `tabAsset Head Sub Head`")
        frappe.db.commit()
        frappe.db.sql_ddl(
            "ALTER TABLE `tabAsset Head Sub Head` MODIFY COLUMN `name` VARCHAR(140) NOT NULL"
        )
        print("[fix_asset_head_sub_head_name_column] Converted name column from integer to varchar.")
