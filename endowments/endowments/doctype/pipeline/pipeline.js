// Copyright (c) 2026, apf and contributors
// For license information, please see license.txt

frappe.ui.form.on("Pipeline", {
	fund(frm) {
		if (!frm.doc.fund) return;

		frappe.db.get_doc("Fund Pipeline Master", frm.doc.fund).then(master => {
			frm.set_value("key_person", master.name_of_the_key_person || "");
			frm.set_value("details", master.category || "");
		});
	}
});
