// Copyright (c) 2026, apf and contributors
// For license information, please see license.txt

frappe.ui.form.on("Fund Pipeline Master", {
	refresh(frm) {
		highlightInactiveRows(frm);
	},
});

frappe.ui.form.on("Fund Pipeline Key Person", {
	status(frm, cdt, cdn) {
		highlightInactiveRows(frm);
	},

	key_persons_add(frm, cdt, cdn) {
		// Default new rows to Active
		frappe.model.set_value(cdt, cdn, "status", "Active");
	},

	before_key_persons_remove(frm, cdt, cdn) {
		const row = locals[cdt][cdn];
		if (row.status === "Active") {
			frappe.msgprint(
				__("Tip: Mark the person as Inactive instead of deleting, to preserve history.")
			);
		}
	},
});

function highlightInactiveRows(frm) {
	frm.fields_dict.key_persons?.grid?.grid_rows?.forEach((row) => {
		const data = row.doc;
		if (!data) return;
		const $row = row.row;
		if (data.status === "Inactive") {
			$row.css({ opacity: "0.45", "text-decoration": "line-through" });
			$row.find(".grid-row-check").prop("disabled", true);
		} else {
			$row.css({ opacity: "", "text-decoration": "" });
		}
	});
}
