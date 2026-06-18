// Copyright (c) 2026, apf and contributors
// For license information, please see license.txt

frappe.ui.form.on("Pipeline", {
	refresh(frm) {
		// On existing records, key_persons are already saved — don't overwrite
	},

	fund(frm) {
		if (!frm.doc.fund) return;

		// Only auto-populate if no rows exist yet (new record)
		if (frm.doc.key_persons && frm.doc.key_persons.length > 0) return;

		frappe.db.get_doc("Fund Pipeline Master", frm.doc.fund).then(master => {
			const persons = (master.key_persons || []);
			if (!persons.length) return;

			// Clear and repopulate
			frm.set_value("key_persons", []);
			persons.forEach(p => {
				const row = frm.add_child("key_persons");
				row.key_person = p.key_person;
				row.contact    = p.contact;
				row.email      = p.email;
				row.status     = p.status;
			});
			frm.refresh_field("key_persons");
		});
	},
});
