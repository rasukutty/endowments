"""
Migrate Fund Document asset_head and sub_head from autoincrement integer IDs
to plain text values (e.g. "Equity", "AIF – VD (Venture Debt)").

Safe to re-run: skips rows that already contain text values.
"""

import frappe


def execute():
    # Build ID → text maps from old tables (may still exist on some servers)
    ah_map = {}
    sh_map = {}

    try:
        for r in frappe.db.sql("SELECT name, asset_name FROM `tabAsset Head`", as_dict=True):
            ah_map[str(r["name"])] = r["asset_name"]
    except Exception:
        pass  # table already dropped

    try:
        for r in frappe.db.sql("SELECT name, name1 FROM `tabSub Head`", as_dict=True):
            sh_map[str(r["name"])] = r["name1"]
    except Exception:
        pass  # table already dropped

    if not ah_map and not sh_map:
        # Both tables gone — nothing to migrate
        return

    docs = frappe.db.sql(
        "SELECT name, asset_head, sub_head FROM `tabFund Document`",
        as_dict=True
    )

    updated = 0
    for doc in docs:
        ah = str(doc["asset_head"] or "").strip()
        sh = str(doc["sub_head"] or "").strip()

        # Only process rows that look like integer IDs
        if not ah.isdigit() and not sh.isdigit():
            continue

        new_ah = ah_map.get(ah, ah) if ah.isdigit() else ah
        new_sh = sh_map.get(sh, sh) if sh.isdigit() else sh

        frappe.db.sql(
            "UPDATE `tabFund Document` SET asset_head=%s, sub_head=%s WHERE name=%s",
            (new_ah or None, new_sh or None, doc["name"])
        )
        updated += 1

    if updated:
        frappe.db.commit()

    print(f"[migrate_asset_sub_head_ids_to_text] Updated {updated} of {len(docs)} Fund Documents.")
