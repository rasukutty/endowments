frappe.listview_settings["Cashflow"] = {
	add_fields: ["review_status", "duplicate_status", "classification_status", "bank", "date"],

	get_indicator: function (doc) {
		if (doc.duplicate_status === "Confirmed Duplicate") {
			return [__("Confirmed Duplicate"), "red", "duplicate_status,=,Confirmed Duplicate"];
		}
		if (doc.duplicate_status === "Potential Duplicate") {
			return [__("Potential Duplicate"), "orange", "duplicate_status,=,Potential Duplicate"];
		}
		if (doc.review_status === "Pending") {
			return [__("Needs Review"), "yellow", "review_status,=,Pending"];
		}
		if (doc.review_status === "Rejected") {
			return [__("Rejected"), "red", "review_status,=,Rejected"];
		}
		return [__("Valid"), "green", "review_status,=,Approved"];
	},

	onload: function (listview) {
		listview.page.add_inner_button(__("All"), () => listview.filter_area.clear());
		listview.page.add_inner_button(__("Needs Review"), () =>
			frappe.set_route("cashflow-needs-review")
		);
		listview.page.add_inner_button(__("Duplicate Review"), () =>
			frappe.set_route("cashflow-duplicate-review")
		);
		listview.page.add_inner_button(__("Unclassified"), () =>
			listview.filter_area.add([["Cashflow", "classification_status", "=", "Unclassified"]])
		);

		listview.page.add_actions_menu_item(
			__("Approve selected (Needs Review)"),
			() => cashflow_bulk_action(listview, "approve_review"),
			false
		);
		listview.page.add_actions_menu_item(
			__("Reject selected (Needs Review)"),
			() => cashflow_bulk_action(listview, "reject_review"),
			false
		);
		listview.page.add_actions_menu_item(
			__("Mark selected as Not an Issue"),
			() => cashflow_bulk_action(listview, "mark_not_an_issue"),
			false
		);
		listview.page.add_actions_menu_item(
			__("Confirm selected as Duplicate"),
			() => cashflow_bulk_action(listview, "confirm_duplicate"),
			false
		);
		listview.page.add_actions_menu_item(
			__("Mark selected as Not a Duplicate"),
			() => cashflow_bulk_action(listview, "mark_not_a_duplicate"),
			false
		);
	},
};

function cashflow_bulk_action(listview, action) {
	const names = listview.get_checked_items(true);
	if (!names.length) {
		frappe.msgprint(__("Select one or more rows first."));
		return;
	}
	frappe.call({
		method: "endowments.endowments.cashflow_utils.api." + action,
		args: { names: JSON.stringify(names) },
		freeze: true,
		callback: () => {
			frappe.show_alert({
				message: __("Updated {0} record(s)", [names.length]),
				indicator: "green",
			});
			listview.refresh();
		},
	});
}
