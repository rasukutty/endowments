frappe.listview_settings["Fund Document Category"] = {
	onload(listview) {
		// Counts can drift when Fund Documents are changed via raw SQL / db.set_value,
		// so resync on load and reload the list if anything changed.
		frappe.call({
			method: "endowments.endowments.doctype.fund_document_category.fund_document_category.refresh_file_counts",
			callback(r) {
				if (r.message) listview.refresh();
			},
		});
	},
};
