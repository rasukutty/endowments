"""One-time cleanup: rename thumbnail files to remove \r\n from filenames."""
import frappe
import re
import os
import shutil


def run():
    public_dir = frappe.get_site_path("public", "files")

    bad_files = frappe.get_all(
        "File",
        filters={"file_name": ["like", "%\r%"]},
        fields=["name", "file_url", "file_name"],
    )

    for f in bad_files:
        old_name = f["file_name"]
        new_name = re.sub(r'[\r\n]+\s*', ' ', old_name).strip()
        new_name = re.sub(r'  +', ' ', new_name)

        if new_name == old_name:
            continue

        old_path = os.path.join(public_dir, old_name)
        new_path = os.path.join(public_dir, new_name)
        new_url = '/files/' + new_name

        if os.path.exists(old_path):
            shutil.move(old_path, new_path)

        frappe.db.set_value("File", f["name"], {
            "file_name": new_name,
            "file_url":  new_url,
        })

        # Update Email Log Attachment pdf_thumbnail references
        frappe.db.sql(
            "UPDATE `tabEmail Log Attachment` SET pdf_thumbnail=%s WHERE pdf_thumbnail=%s",
            (new_url, f["file_url"])
        )

        frappe.logger().info(f"Renamed thumbnail: {repr(old_name)} → {new_name}")

    frappe.db.commit()
    return {"cleaned": len(bad_files)}
