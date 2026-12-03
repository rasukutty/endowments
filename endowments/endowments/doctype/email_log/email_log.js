frappe.ui.form.on("Email Log", {
	refresh(frm) {
		// Link to Fund Documents button — only shown when there are unlinked attachments
		const hasUnlinked = (frm.doc.attachments || []).some((row) => !row.fund_document);

		if (hasUnlinked && !frm.doc.__islocal) {
			frm.add_custom_button(
				"Re-link to Fund Documents",
				() => {
					frappe.confirm(
						"This will attempt to auto-link all unlinked attachments to Fund Documents based on their filenames. Continue?",
						() => {
							frappe.call({
								method: "endowments.utils.fund_document_linker.relink_email_log",
								args: { email_log_name: frm.doc.name },
								freeze: true,
								freeze_message: "Linking attachments...",
								callback(r) {
									if (r.exc) {
										frappe.msgprint({
											title: "Error",
											message: r.exc,
											indicator: "red",
										});
									} else {
										const { created, linked, unlinked } = r.message;
										frappe.show_alert(
											{
												message: `Done — ${created} created, ${linked} linked to existing, ${unlinked} need manual mapping`,
												indicator:
													created + linked > 0 ? "green" : "orange",
											},
											6
										);
										frm.reload_doc();
									}
								},
							});
						}
					);
				},
				"Actions"
			);
		}

		// Open linked Fund Document shortcuts in the child table
		frm.fields_dict["attachments"].grid.wrapper.on("click", ".btn-open-ref", function () {
			const docname = $(this).data("docname");
			if (docname) {
				frappe.set_route("Form", "Fund Document", docname);
			}
		});
	},
});
