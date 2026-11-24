// Cashflow.type/new_mis/sub_cat/transaction_category are Autocomplete fields
// (free text still allowed - picking a suggestion or typing a brand new
// value both just save as plain text, same as before). This fills their
// dropdown with values that already exist in the Transaction doctype, once
// per Desk session, by writing straight into the shared DocField objects
// in frappe.get_meta("Cashflow") - every Cashflow form AND the Quick Entry
// dialog read options from that same cached meta, so one fetch covers both.
// frappe.ready isn't a real API on this Frappe version (confirmed: no
// definition anywhere in frappe core, only a couple of call sites that
// were themselves broken by the same assumption) - calling it threw
// "frappe.ready is not a function" on EVERY Desk page load (this script is
// included globally via app_include_js), and that uncaught error was
// corrupting rendering elsewhere on the page (e.g. Transaction's form
// silently stopping partway through its field list). $(document).ready is
// the standard, always-available equivalent.
$(document).ready(function () {
	frappe.call({
		method: "endowments.endowments.cashflow_utils.api.get_cashflow_field_suggestions",
		callback: function (r) {
			const suggestions = r.message || {};
			// frappe.get_meta("Cashflow") is only populated once something on
			// the current page has already needed it - with_doctype fetches
			// it first (a no-op if it's already cached), so this works
			// whichever page the Desk session happens to load first.
			frappe.model.with_doctype("Cashflow", function () {
				const meta = frappe.get_meta("Cashflow");
				if (!meta) return;
				Object.keys(suggestions).forEach(function (fieldname) {
					const df = meta.get_field ? meta.get_field(fieldname) : null;
					if (df) df.options = suggestions[fieldname] || [];
				});
			});
		},
	});
});
