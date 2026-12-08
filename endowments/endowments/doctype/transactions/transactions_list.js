// Transactions list: the text filters at the top (Entity, Type, New MIS,
// Sub Cat, Fund Name, ...) get a dropdown of the values that actually exist,
// so users can pick instead of guessing what to type.
//   - picking a listed value filters on that exact value (=);
//   - typing anything else still does the usual "contains" (like) search.
// Options come from transactions.get_filter_options (permission-aware).

frappe.listview_settings["Transactions"] = Object.assign(
	frappe.listview_settings["Transactions"] || {},
	{
		onload(listview) {
			frappe
				.xcall(
					"endowments.endowments.doctype.transactions.transactions.get_filter_options",
					{},
					"GET"
				)
				.then((options) => cf_attach_filter_options(listview, options || {}))
				.catch(() => {}); // filters keep working as plain text boxes
		},
	}
);

function cf_attach_filter_options(listview, options, attempt = 0) {
	const fields = listview.page && listview.page.fields_dict;
	// Cashflow Reference: only offer Cashflow rows that were actually pushed
	// (an un-pushed row has no Transactions, so picking it always shows none).
	if (fields && fields.cashflow_reference && !fields.cashflow_reference.__cf_query) {
		fields.cashflow_reference.__cf_query = true;
		fields.cashflow_reference.get_query = () => ({ filters: { pushed_to_transaction: 1 } });
	}
	// Standard filters are built asynchronously, and Frappe wraps each text
	// box with its = / ≈ switch (an .input-group) ~100ms later. Attach only
	// after that, or the dropdown's wrapper pushes the switch below the box.
	const ready =
		fields &&
		Object.keys(options).some((f) => fields[f]) &&
		Object.keys(options).every(
			(f) =>
				!fields[f] || !fields[f].$input || fields[f].$input.closest(".input-group").length
		);
	if (!ready) {
		if (attempt < 40)
			setTimeout(() => cf_attach_filter_options(listview, options, attempt + 1), 150);
		return;
	}
	cf_filter_styles();
	Object.entries(options).forEach(([fieldname, values]) => {
		const control = fields[fieldname];
		if (!control || !control.$input || !values.length || control.__cf_options) return;
		control.__cf_options = true;
		const input = control.$input.get(0);
		const listed = new Set(values);
		const aw = new Awesomplete(input, {
			list: values,
			minChars: 0,
			maxItems: 200,
			autoFirst: false,
			filter: Awesomplete.FILTER_CONTAINS,
			sort: false,
		});
		// Exact match for a picked value, "contains" for free text. Frappe v16
		// reads df.match_type (its own = / ≈ switch beside each filter), so set
		// that - and its icon - before the list's debounced refresh runs.
		const sync_condition = () => {
			const val = control.$input.val();
			if (!val) return;
			const type = listed.has(val) ? "=" : "like";
			if (control.df.match_type === type) return;
			control.df.match_type = type;
			control.$wrapper
				.find(".match-type-dropdown-btn")
				.html(frappe.utils.icon(type === "=" ? "equal" : "equal-approximately"));
		};
		control.$input
			.on("focus click", () => {
				if (!control.$input.val()) aw.evaluate();
				aw.open();
			})
			.on("input", sync_condition)
			.on("awesomplete-selectcomplete", () => {
				sync_condition();
				control.$input.trigger("change");
			});
		sync_condition();
		control.$input.attr("placeholder", `${control.df.label || ""} ▾`);
	});
}

// Keep the dropdown and Frappe's = / ≈ switch on one line whichever wraps the other.
function cf_filter_styles() {
	if (document.getElementById("cf-filter-styles")) return;
	$('<style id="cf-filter-styles">')
		.text(
			`
  .standard-filter-section .input-group { flex-wrap: nowrap; }
  .standard-filter-section .input-group > .awesomplete { flex: 1 1 auto; width: 1%; min-width: 0; }
  .standard-filter-section .awesomplete > .input-group { width: 100%; }
`
		)
		.appendTo("head");
}
