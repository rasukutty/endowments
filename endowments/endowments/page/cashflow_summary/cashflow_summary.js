frappe.pages['cashflow-summary'].on_page_load = function (wrapper) {

if (!document.getElementById('cfs-inter-font')) {
	$('<link id="cfs-inter-font" rel="stylesheet">')
		.attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap')
		.appendTo('head');
}

$('<style id="cfs-layout-override">').text(`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="cashflow-summary"] .page-content, [data-page-route="cashflow-summary"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`).appendTo('head');

$('<style id="cfs-styles">').text(`
  :root {
    --primary: #4f46e5; --primary-dk: #4338ca; --primary-lt: #eef2ff; --primary-bd: #c7d2fe;
    --blue: #3b82f6; --blue-md: #2563eb; --blue-dk: #1d4ed8; --blue-lt: #eff6ff; --blue-bd: #bfdbfe;
    --teal: #0d9488; --teal-lt: #f0fdfa; --teal-bd: #99f6e4;
    --green: #16a34a; --green-lt: #f0fdf4; --green-bd: #bbf7d0;
    --amber: #d97706; --amber-lt: #fffbeb; --amber-bd: #fde68a;
    --red: #dc2626; --red-lt: #fff1f2; --red-bd: #fecaca;
    --violet: #7c3aed; --violet-lt: #f5f3ff; --violet-bd: #ddd6fe;
    --pink: #db2777; --pink-lt: #fdf2f8; --pink-bd: #fbcfe8;
    --gray-50: #f9fafb; --gray-100: #f3f4f6; --gray-200: #e5e7eb; --gray-300: #d1d5db;
    --gray-400: #9ca3af; --gray-500: #6b7280; --gray-600: #4b5563; --gray-700: #374151; --gray-800: #1f2937; --gray-900: #111827;
    --r-sm: 6px; --r: 10px; --r-lg: 14px;
    --sh-sm: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --sh: 0 8px 20px rgba(17,24,39,.09), 0 2px 6px rgba(17,24,39,.05);
    --gap: 22px;
  }
  body, body *, .frappe-app .page-head, .frappe-app .page-head * {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }
  .cfs-wrap { width: 100%; box-sizing: border-box; padding: 20px 32px 60px; background: var(--gray-50); min-height: calc(100vh - 60px); }
  .cfs-page-header { padding-bottom: 18px; border-bottom: 1px solid var(--gray-200); margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .cfs-page-header-icon { width: 44px; height: 44px; border-radius: 12px; background: var(--primary-lt); border: 1px solid var(--primary-bd); display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
  .cfs-page-title { font-size: 22px; font-weight: 800; color: var(--gray-900); margin: 0 0 3px; letter-spacing: -.4px; }
  .cfs-page-sub { font-size: 13px; color: var(--gray-500); margin: 0; }

  .cfs-card { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; border-top: 3px solid var(--gray-200); }
  .cfs-card.filters { overflow: visible; border-top-color: var(--primary); }
  .cfs-card.overall { border-top-color: var(--green); }
  .cfs-card.bank { border-top-color: var(--blue-md); }
  .cfs-card.asset { border-top-color: var(--amber); }
  .cfs-card.mis { border-top-color: var(--violet); }
  .cfs-card.monthly { border-top-color: var(--teal); }
  .cfs-card-header { padding: 14px 20px; border-bottom: 1.5px solid var(--gray-100); background: var(--gray-50); display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .cfs-card-header-icon { width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 16px; flex-shrink: 0; }
  .cfs-card.filters .cfs-card-header-icon { background: var(--primary-lt); border: 1px solid var(--primary-bd); }
  .cfs-card.overall .cfs-card-header-icon { background: var(--green-lt); border: 1px solid var(--green-bd); }
  .cfs-card.bank .cfs-card-header-icon { background: var(--blue-lt); border: 1px solid var(--blue-bd); }
  .cfs-card.asset .cfs-card-header-icon { background: var(--amber-lt); border: 1px solid var(--amber-bd); }
  .cfs-card.mis .cfs-card-header-icon { background: var(--violet-lt); border: 1px solid var(--violet-bd); }
  .cfs-card.monthly .cfs-card-header-icon { background: var(--teal-lt); border: 1px solid var(--teal-bd); }
  .cfs-card-header-text { flex: 1; min-width: 140px; }
  .cfs-card-header h3 { font-size: 13.5px; font-weight: 700; color: var(--gray-900); margin: 0; }
  .cfs-card-header .cfs-hint { font-size: 11.5px; color: var(--gray-500); font-weight: 500; margin-top: 1px; }
  .cfs-card-body { padding: 20px; }

  /* align-items: start (not end) - Frappe's own control widgets (Bank,
     From Date, etc) reserve invisible space below the input for a
     help-text row even when empty, making them taller than our plain
     Years dropdown block; bottom-aligning would then push Years down
     below the others' label line, which is exactly the misalignment
     this was fixed from. */
  .cfs-filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px; align-items: start; }
  .cfs-filter-grid > div { padding-top: 0; }
  .cfs-filter-actions { margin-top: 18px; padding-top: 16px; border-top: 1.5px dashed var(--gray-200); display: flex; gap: 10px; }

  .cfs-yearselect { position: relative; display: flex; flex-direction: column; }
  .cfs-yearselect label { font-size: 12px; color: var(--gray-700); margin-bottom: 4px; font-weight: 500; }
  .cfs-yearselect-btn {
    height: 30px; padding: 0 10px; border: 1px solid var(--gray-300); border-radius: 6px; background: #fff;
    text-align: left; font-size: 13px; color: var(--gray-700); cursor: pointer; white-space: nowrap;
  }
  .cfs-yearselect-btn:hover { border-color: var(--primary); }
  .cfs-yearselect-panel {
    display: none; position: absolute; top: 100%; left: 0; margin-top: 6px; z-index: 500;
    background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-sm); box-shadow: var(--sh);
    width: 240px; max-height: 260px; overflow-y: auto; padding: 10px;
  }
  .cfs-yearselect-actions { display: flex; gap: 6px; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--gray-100); }
  .cfs-yearselect-action {
    flex: 1; border: 1px solid var(--gray-300); background: var(--gray-50); border-radius: 4px;
    font-size: 11.5px; padding: 5px 6px; cursor: pointer; color: var(--gray-700);
  }
  .cfs-yearselect-action:hover { background: var(--gray-100); }
  .cfs-yearselect-item { display: flex; align-items: center; gap: 8px; padding: 6px 4px; font-size: 13px; color: var(--gray-700); cursor: pointer; border-radius: 4px; }
  .cfs-yearselect-item:hover { background: var(--gray-50); }
  .cfs-yearselect-item input { cursor: pointer; }
  .cfs-btn { padding: 8px 18px; border-radius: var(--r-sm); font-size: 13px; font-weight: 600; cursor: pointer; border: none; background: var(--primary); color: #fff; height: 34px; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(79,70,229,.3); }
  .cfs-btn:hover { background: var(--primary-dk); }
  .cfs-btn-outline { background: #fff; color: var(--gray-600); border: 1.5px solid var(--gray-300); box-shadow: none; }
  .cfs-btn-outline:hover { background: var(--gray-100); }

  .cfs-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
  .cfs-stat { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r); padding: 16px 18px; border-top: 3px solid var(--primary); box-shadow: var(--sh-sm); transition: box-shadow .15s, transform .15s; }
  .cfs-stat:hover { box-shadow: var(--sh); transform: translateY(-1px); }
  .cfs-stat.red { border-top-color: var(--red); } .cfs-stat.red .cfs-stat-val { color: var(--red); }
  .cfs-stat.green { border-top-color: var(--green); } .cfs-stat.green .cfs-stat-val { color: var(--green); }
  .cfs-stat.blue { border-top-color: var(--primary); } .cfs-stat.blue .cfs-stat-val { color: var(--primary); }
  .cfs-stat.grey { border-top-color: var(--gray-400); } .cfs-stat.grey .cfs-stat-val { color: var(--gray-800); }
  .cfs-stat-lbl { font-size: 10.5px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 7px; }
  .cfs-stat-val { font-size: 22px; font-weight: 800; color: var(--gray-900); letter-spacing: -.3px; }

  .cfs-tbl-scroll { overflow-x: auto; border: 1px solid var(--gray-200); border-radius: var(--r); }
  table.cfs-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.cfs-tbl thead th { background: var(--gray-800); color: #fff; padding: 11px 14px; text-align: left; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .35px; white-space: nowrap; }
  table.cfs-tbl thead th:first-child { border-top-left-radius: var(--r-sm); }
  table.cfs-tbl td { padding: 11px 14px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); white-space: nowrap; }
  table.cfs-tbl tbody tr:nth-child(even) td { background: var(--gray-50); }
  table.cfs-tbl tbody tr:hover td { background: var(--primary-lt) !important; }
  table.cfs-tbl tr.cfs-parent-row td { background: var(--violet-lt) !important; font-weight: 600; }
  table.cfs-tbl tr.cfs-drill-row { cursor: pointer; }
  table.cfs-tbl td.cfs-drill-cell { cursor: pointer; }
  table.cfs-tbl td.cfs-drill-cell:hover { text-decoration: underline; color: var(--primary-dk); }

  .cfs-drill-hint { font-size: 11.5px; color: var(--gray-600); margin-bottom: 12px; display: flex; align-items: center; gap: 6px; background: var(--primary-lt); border: 1px solid var(--primary-bd); border-radius: var(--r-sm); padding: 8px 12px; }

  /* Drill-down dialog table: cap the Particulars column so one long bank
     narration can't stretch the whole table (and the modal) past its box. */
  table.cfs-drill-tbl td, table.cfs-drill-tbl th { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  table.cfs-drill-tbl td.cfs-particulars-cell { max-width: 260px; cursor: help; }
  .modal-dialog.modal-xl, .modal-dialog.modal-lg { max-width: min(1200px, 92vw); }
  .modal-content { background: #fff !important; }

  .cfs-drill-totals { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
  .cfs-drill-totals > div { background: var(--gray-50); border: 1px solid var(--gray-200); border-radius: var(--r-sm); padding: 10px 14px; }
  .cfs-drill-totals-lbl { display: block; font-size: 10.5px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
  .cfs-drill-totals-val { display: block; font-size: 16px; font-weight: 800; color: var(--gray-900); }
  .cfs-drill-totals-val.red { color: var(--red); }
  .cfs-drill-totals-val.green { color: var(--green); }
  .cfs-drill-totals-val.blue { color: var(--blue-md); }

  /* DataTables overrides */
  .cfs-card .dataTables_wrapper { font-family: inherit; }
  .cfs-card .dataTables_length, .cfs-card .dataTables_filter { padding: 8px 2px; font-size: 12.5px; color: var(--gray-600); }
  .cfs-card .dataTables_filter input, .cfs-card .dataTables_length select {
    border: 1.5px solid var(--gray-200); border-radius: var(--r-sm); padding: 5px 10px; font-size: 12.5px; outline: none; background: var(--gray-50);
  }
  .cfs-card .dataTables_filter input:focus { border-color: var(--blue); background: #fff; }
  .cfs-card .dataTables_info, .cfs-card .dataTables_paginate { padding: 10px 2px; font-size: 12px; color: var(--gray-500); }
  .cfs-card table.dataTable { border: 1px solid var(--gray-200); border-radius: var(--r); overflow: hidden; }
  .cfs-card .paginate_button {
    display: inline-flex !important; align-items: center; justify-content: center; min-width: 28px; height: 28px;
    border-radius: var(--r-sm); border: 1.5px solid var(--gray-200) !important; background: #fff !important;
    font-size: 12px; color: var(--gray-600) !important; margin: 0 2px; padding: 0 8px !important; cursor: pointer; box-shadow: none !important;
  }
  .cfs-card .paginate_button:hover { background: var(--gray-100) !important; color: var(--gray-800) !important; }
  .cfs-card .paginate_button.current, .cfs-card .paginate_button.current:hover {
    background: var(--primary) !important; color: #fff !important; border-color: var(--primary) !important;
  }
  .cfs-card .paginate_button.disabled, .cfs-card .paginate_button.disabled:hover { opacity: .35; cursor: not-allowed; background: #fff !important; color: var(--gray-600) !important; }

  @media (max-width: 1100px) { .cfs-filter-grid { grid-template-columns: repeat(3, 1fr); } .cfs-stat-row { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 600px) { .cfs-wrap { padding: 14px 16px 40px; } .cfs-filter-grid { grid-template-columns: 1fr; } .cfs-stat-row { grid-template-columns: 1fr; } }
`).appendTo('head');

const page = frappe.ui.make_app_page({ parent: wrapper, title: 'Cashflow Summary', single_column: true });
page.add_action_item('Dashboard', () => frappe.set_route('cashflow-management'));
page.add_action_item('Needs Review', () => frappe.set_route('cashflow-needs-review'));
page.add_action_item('Duplicate Review', () => frappe.set_route('cashflow-duplicate-review'));
page.add_action_item('Upload Cashflow', () => frappe.set_route('cashflow-upload'));

$(wrapper).css({ 'max-width': '100%', 'padding': '0' });
$(wrapper).parents('.page-content, .container, .container-fluid').css({ 'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0' });

const filters = {};

// Every categorical field gets the same multiselect-with-Select-All/Clear
// widget as Years; fetchMethod is the whitelisted API that returns its list
// of possible values (get_available_years for years, get_filter_values for
// the rest - see api.py). From/To Date stay as plain native date pickers
// since a date is a range, not a list of discrete choices.
const MULTISELECT_FIELDS = [
	{ key: 'years', label: 'Years', fetchMethod: 'endowments.endowments.cashflow_utils.api.get_available_years', fetchArgs: {} },
	{ key: 'bank', label: 'Bank', fetchMethod: 'endowments.endowments.cashflow_utils.api.get_filter_values', fetchArgs: { fieldname: 'bank' } },
	{ key: 'asset_nature', label: 'Asset Nature', fetchMethod: 'endowments.endowments.cashflow_utils.api.get_filter_values', fetchArgs: { fieldname: 'asset_nature' } },
	{ key: 'category', label: 'Category', fetchMethod: 'endowments.endowments.cashflow_utils.api.get_filter_values', fetchArgs: { fieldname: 'category' } },
	{ key: 'new_mis', label: 'New MIS', fetchMethod: 'endowments.endowments.cashflow_utils.api.get_filter_values', fetchArgs: { fieldname: 'new_mis' } },
	{ key: 'type', label: 'Type', fetchMethod: 'endowments.endowments.cashflow_utils.api.get_filter_values', fetchArgs: { fieldname: 'type' } },
];
const DATE_FIELDS = [
	['from_date', 'Date', null, 'From Date'],
	['to_date', 'Date', null, 'To Date'],
];

page.main.html(`
<div class="cfs-wrap">
  <div class="cfs-page-header">
    <div class="cfs-page-header-icon">📊</div>
    <div>
      <h1 class="cfs-page-title">Cashflow Summary</h1>
      <p class="cfs-page-sub">Calculated live from Cashflow records - confirmed duplicates are always excluded.</p>
    </div>
  </div>

  <div class="cfs-card filters">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">🔍</div>
      <div class="cfs-card-header-text"><h3>Filters</h3></div>
    </div>
    <div class="cfs-card-body">
      <div class="cfs-filter-grid" id="cf-summary-filters"></div>
      <div class="cfs-filter-actions">
        <button class="cfs-btn" id="cf-apply-filters">⟳ ${__('Apply Filters')}</button>
        <button class="cfs-btn cfs-btn-outline" id="cf-clear-filters">✕ ${__('Clear Filters')}</button>
      </div>
    </div>
  </div>

  <div class="cfs-card overall">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">💵</div>
      <div class="cfs-card-header-text"><h3>Overall Summary</h3></div>
    </div>
    <div class="cfs-card-body"><div class="cfs-stat-row" id="cf-overall"></div></div>
  </div>

  <div class="cfs-card bank">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">🏦</div>
      <div class="cfs-card-header-text"><h3>Bank Summary</h3><div class="cfs-hint">How much cashflow moved through each bank</div></div>
    </div>
    <div class="cfs-card-body" id="cf-bank-summary"></div>
  </div>

  <div class="cfs-card asset">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">📁</div>
      <div class="cfs-card-header-text"><h3>Asset Summary</h3><div class="cfs-hint">Asset Nature → Category</div></div>
    </div>
    <div class="cfs-card-body" id="cf-asset-summary"></div>
  </div>

  <div class="cfs-card mis">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">🗂️</div>
      <div class="cfs-card-header-text"><h3>MIS Summary</h3><div class="cfs-hint">New MIS → Type</div></div>
    </div>
    <div class="cfs-card-body" id="cf-mis-summary"></div>
  </div>

  <div class="cfs-card monthly">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">📅</div>
      <div class="cfs-card-header-text"><h3>Monthly Summary</h3><div class="cfs-hint">New MIS → Type, matching the original APT Summary pivot</div></div>
    </div>
    <div class="cfs-card-body" id="cf-monthly-summary"></div>
  </div>
</div>
`);

/* ── Generic multiselect-with-Select-All/Clear, used for every categorical
   filter (Years, Bank, Asset Nature, Category, New MIS, Type). Each one
   gets its own dropdown panel with its own Select All/Clear buttons,
   independent of the page-wide "Clear Filters" button below. ── */
const multiselectState = {}; // { bank: ['1 - CITI APT', ...], years: [2021, ...], ... }

function multiselectLabel(key, values) {
	if (!values.length) return __('All');
	if (values.length === 1) return String(values[0]);
	return __('{0} selected', [values.length]);
}

function refreshMultiselectButton(key) {
	const values = multiselectState[key] || [];
	$(wrapper).find(`#cfs-ms-btn-${key}`).text(`${multiselectLabel(key, values)} ▾`);
}

function buildMultiselect(field) {
	multiselectState[field.key] = [];
	const $container = $(`
		<div class="cfs-yearselect" id="cfs-ms-${field.key}">
			<label class="control-label">${__(field.label)}</label>
			<button type="button" class="cfs-yearselect-btn" id="cfs-ms-btn-${field.key}">${__('All')} ▾</button>
			<div class="cfs-yearselect-panel" id="cfs-ms-panel-${field.key}">
				<div class="cfs-yearselect-actions">
					<button type="button" class="cfs-yearselect-action cfs-ms-selectall" data-key="${field.key}">${__('Select All')}</button>
					<button type="button" class="cfs-yearselect-action cfs-ms-clear" data-key="${field.key}">${__('Clear')}</button>
				</div>
				<div class="cfs-yearselect-list" id="cfs-ms-list-${field.key}"></div>
			</div>
		</div>
	`).appendTo($(wrapper).find('#cf-summary-filters'));

	frappe.call({
		method: field.fetchMethod,
		args: field.fetchArgs,
		callback: (r) => {
			const values = r.message || [];
			$container.find(`#cfs-ms-list-${field.key}`).html(values.map((v) => `
				<label class="cfs-yearselect-item">
					<input type="checkbox" class="cfs-ms-cb" data-key="${field.key}" value="${frappe.utils.escape_html(String(v))}"> ${frappe.utils.escape_html(String(v))}
				</label>
			`).join(''));
		},
	});

	$container.find(`#cfs-ms-btn-${field.key}`).on('click', function (e) {
		e.stopPropagation();
		// Close any other open panel before opening this one.
		$(wrapper).find('.cfs-yearselect-panel').not(`#cfs-ms-panel-${field.key}`).hide();
		$(wrapper).find(`#cfs-ms-panel-${field.key}`).toggle();
	});
}

MULTISELECT_FIELDS.forEach(buildMultiselect);

$(document).off('click.cfsms').on('click.cfsms', function (e) {
	if (!$(e.target).closest('.cfs-yearselect').length) {
		$(wrapper).find('.cfs-yearselect-panel').hide();
	}
});

$(wrapper).on('change', '.cfs-ms-cb', function () {
	const key = $(this).data('key');
	multiselectState[key] = $(wrapper).find(`.cfs-ms-cb[data-key="${key}"]:checked`).map(function () { return $(this).val(); }).get();
	refreshMultiselectButton(key);
});
$(wrapper).on('click', '.cfs-ms-selectall', function () {
	const key = $(this).data('key');
	$(wrapper).find(`.cfs-ms-cb[data-key="${key}"]`).prop('checked', true);
	multiselectState[key] = $(wrapper).find(`.cfs-ms-cb[data-key="${key}"]`).map(function () { return $(this).val(); }).get();
	refreshMultiselectButton(key);
});
$(wrapper).on('click', '.cfs-ms-clear', function () {
	const key = $(this).data('key');
	$(wrapper).find(`.cfs-ms-cb[data-key="${key}"]`).prop('checked', false);
	multiselectState[key] = [];
	refreshMultiselectButton(key);
});

/* ── From/To Date: plain native date pickers, appended after the
   multiselects since a date range isn't a discrete list of choices. ── */
const dateControls = {};
DATE_FIELDS.forEach(([fieldname, fieldtype, options, label]) => {
	const div = $(`<div></div>`).appendTo($(wrapper).find('#cf-summary-filters'));
	const ctrl = frappe.ui.form.make_control({ df: { fieldname, fieldtype, options, label }, parent: div, render_input: true, only_input: false });
	dateControls[fieldname] = ctrl;
	ctrl.$wrapper.find('input').on('change', function () {
		filters[fieldname] = $(this).val();
	});
});

$(wrapper).find('#cf-apply-filters').on('click', () => {
	MULTISELECT_FIELDS.forEach((f) => { filters[f.key] = multiselectState[f.key]; });
	loadSummary();
});

$(wrapper).find('#cf-clear-filters').on('click', () => {
	Object.keys(filters).forEach((k) => delete filters[k]);
	Object.values(dateControls).forEach((ctrl) => ctrl.set_value(''));
	MULTISELECT_FIELDS.forEach((f) => {
		multiselectState[f.key] = [];
		$(wrapper).find(`.cfs-ms-cb[data-key="${f.key}"]`).prop('checked', false);
		refreshMultiselectButton(f.key);
	});
	loadSummary();
});

loadSummary();

function fmt(v) {
	v = v || 0;
	return v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function loadSummary() {
	frappe.dom.freeze(__('Loading...'));
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.cashflow_summary',
		args: { filters: JSON.stringify(filters) },
		callback: (r) => { frappe.dom.unfreeze(); renderSummary(r.message); },
		error: () => frappe.dom.unfreeze(),
	});
}

/* ── DataTables loader (same CDN pattern as Fund Document Upload) ── */
function loadDataTablesCDN() {
	return new Promise((resolve) => {
		if ($.fn && $.fn.DataTable) { resolve(); return; }
		if (!document.getElementById('cfs-dt-css')) {
			$('<link id="cfs-dt-css" rel="stylesheet">')
				.attr('href', 'https://cdn.datatables.net/1.13.7/css/jquery.dataTables.min.css')
				.appendTo('head');
		}
		const s = document.createElement('script');
		s.src = 'https://cdn.datatables.net/1.13.7/js/jquery.dataTables.min.js';
		s.onload = resolve;
		s.onerror = resolve;
		document.head.appendChild(s);
	});
}

const _dtInstances = {};

async function applyDataTable(id, opts) {
	await loadDataTablesCDN();
	if (!$.fn || !$.fn.DataTable) return;
	if (_dtInstances[id]) { _dtInstances[id].destroy(); _dtInstances[id] = null; }
	if (!$(wrapper).find('#' + id).length) return;
	_dtInstances[id] = $(wrapper).find('#' + id).DataTable(Object.assign({
		pageLength: 10,
		lengthMenu: [[10, 25, 50, -1], [10, 25, 50, 'All']],
		autoWidth: false,
		language: { search: '', searchPlaceholder: __('Search...'), paginate: { first: '«', last: '»', next: '›', previous: '‹' } },
		// Belt-and-suspenders: force the active page button's color inline,
		// in case the site theme's own CSS out-specifies our stylesheet.
		drawCallback: function () {
			$(this).closest('.dataTables_wrapper').find('.paginate_button.current').css({
				background: '#4f46e5', color: '#fff', 'border-color': '#4f46e5',
			});
		},
	}, opts));
}

/* Month header: "1 - Apr-21" (sequence number, short month, 2-digit year) */
function monthLabel(period, idx) {
	const d = new Date(period);
	const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const yy = String(d.getFullYear()).slice(2);
	return `${idx + 1} - ${months[d.getMonth()]}-${yy}`;
}

function buildDrillFilters(extraFilters) {
	const out = Object.assign({}, extraFilters);
	if (!out.period) {
		if (filters.from_date && filters.to_date) out.date = ['between', [filters.from_date, filters.to_date]];
		else if (filters.from_date) out.date = ['>=', filters.from_date];
		else if (filters.to_date) out.date = ['<=', filters.to_date];
	}
	// filters.bank is now a multiselect array (possibly several banks) - a
	// frappe filter needs the "in" operator for that, not a raw array.
	if (filters.bank && filters.bank.length && !out.bank) {
		out.bank = filters.bank.length === 1 ? filters.bank[0] : ['in', filters.bank];
	}
	Object.keys(out).forEach((k) => { if (out[k] === '' || out[k] == null) delete out[k]; });
	return out;
}

/* ── Drill-down: inline dialog instead of navigating away ── */
function drillDown(extraFilters) {
	const listFilters = buildDrillFilters(extraFilters);
	frappe.dom.freeze(__('Loading transactions...'));
	frappe.call({
		method: 'frappe.client.get_list',
		args: {
			doctype: 'Cashflow',
			filters: listFilters,
			fields: ['name', 'bank', 'date', 'particulars', 'debit_amt', 'credit_amt', 'total',
				'asset_nature', 'category', 'new_mis', 'type', 'duplicate_status', 'review_status'],
			order_by: 'date desc',
			limit_page_length: 500,
		},
		callback: (r) => { frappe.dom.unfreeze(); showDrillDownDialog(r.message || [], listFilters); },
		error: () => frappe.dom.unfreeze(),
	});
}

function showDrillDownDialog(rows, listFilters) {
	const d = new frappe.ui.Dialog({
		title: __('Cashflow Transactions ({0})', [rows.length >= 500 ? '500+' : rows.length]),
		size: 'extra-large',
		fields: [{ fieldname: 'cfs_drill_area', fieldtype: 'HTML' }],
		primary_action_label: __('Open Full List View'),
		primary_action: () => { d.hide(); frappe.set_route('List', 'Cashflow', listFilters); },
	});

	const cols = [
		{ key: 'date', label: 'Date', width: '9%' }, { key: 'bank', label: 'Bank', width: '13%' },
		{ key: 'particulars', label: 'Particulars', width: '30%' },
		{ key: 'debit_amt', label: 'Debit', width: '11%' }, { key: 'credit_amt', label: 'Credit', width: '11%' }, { key: 'total', label: 'Total', width: '11%' },
		{ key: 'asset_nature', label: 'Asset Nature', width: '8%' }, { key: 'category', label: 'Category', width: '7%' },
	];
	const head = cols.map((c) => `<th style="width:${c.width}">${c.label}</th>`).join('');
	const body = rows.map((row) => {
		const cells = cols.map((c) => {
			let v = row[c.key];
			if (['debit_amt', 'credit_amt', 'total'].includes(c.key)) v = fmt(v);
			if (c.key === 'particulars') {
				const full = frappe.utils.escape_html(v || '');
				return `<td class="cfs-particulars-cell" title="${full}">${full}</td>`;
			}
			return `<td>${v != null ? v : ''}</td>`;
		}).join('');
		return `<tr>${cells}</tr>`;
	}).join('');

	const sumDebit = rows.reduce((s, r) => s + (r.debit_amt || 0), 0);
	const sumCredit = rows.reduce((s, r) => s + (r.credit_amt || 0), 0);
	const sumTotal = rows.reduce((s, r) => s + (r.total || 0), 0);
	const totalsCaveat = rows.length >= 500 ? ` <span style="color:var(--amber)">(${__('first 500 rows only')})</span>` : '';
	const totalsBar = `
		<div class="cfs-drill-totals">
			<div><span class="cfs-drill-totals-lbl">${__('Total Debit')}</span><span class="cfs-drill-totals-val red">${fmt(sumDebit)}</span></div>
			<div><span class="cfs-drill-totals-lbl">${__('Total Credit')}</span><span class="cfs-drill-totals-val green">${fmt(sumCredit)}</span></div>
			<div><span class="cfs-drill-totals-lbl">${__('Net')}</span><span class="cfs-drill-totals-val blue">${fmt(sumTotal)}</span></div>
			<div><span class="cfs-drill-totals-lbl">${__('Rows')}</span><span class="cfs-drill-totals-val">${rows.length}${totalsCaveat}</span></div>
		</div>`;

	const tableId = 'cfs-drill-dialog-tbl';
	const note = rows.length >= 500
		? `<div class="cfs-drill-hint">ℹ️ ${__('Showing the most recent 500 matching rows - totals below are for these 500 rows only. Use "Open Full List View" for the complete set.')}</div>` : '';
	// Fixed layout + a capped Particulars column keep the table from
	// stretching past the dialog's width (raw bank narrations can be 150+
	// characters long) - the horizontal scrollbar on the wrapper below
	// handles anything that still doesn't fit.
	d.fields_dict.cfs_drill_area.$wrapper.html(
		`${note}${totalsBar}<div style="overflow-x:auto;max-width:100%">
			<table class="cfs-tbl cfs-drill-tbl" id="${tableId}" style="width:100%;table-layout:fixed">
				<thead><tr>${head}</tr></thead><tbody>${body}</tbody>
			</table>
		</div>`
	);
	d.show();
	applyDataTable(tableId, { pageLength: 10, order: [[0, 'desc']], scrollX: false, autoWidth: false });
}

function renderSummary(data) {
	const o = data.overall;
	$(wrapper).find('#cf-overall').html(`
		<div class="cfs-stat red"><div class="cfs-stat-lbl">${__('Total Debit')}</div><div class="cfs-stat-val">${fmt(o.total_debit)}</div></div>
		<div class="cfs-stat green"><div class="cfs-stat-lbl">${__('Total Credit')}</div><div class="cfs-stat-val">${fmt(o.total_credit)}</div></div>
		<div class="cfs-stat blue"><div class="cfs-stat-lbl">${__('Net Cashflow')}</div><div class="cfs-stat-val">${fmt(o.net_cashflow)}</div></div>
		<div class="cfs-stat grey"><div class="cfs-stat-lbl">${__('Transactions')}</div><div class="cfs-stat-val">${o.transaction_count}</div></div>
	`);

	renderBankSummary(data.bank_summary);
	renderAssetSummary(data.asset_summary.filter(nonZero1));
	renderMisSummary(data.mis_summary.filter(nonZero1));
	renderMonthlyPivot(data.monthly_summary);
}

// Drop rows whose total is exactly zero - these are placeholder/junk
// classification codes in the source data (literal "0" values) and just
// add noise to the table.
function nonZero1(r) { return (r.total || 0) !== 0; }

function drillHint() {
	return `<div class="cfs-drill-hint">👆 ${__('Click a row to see the underlying Cashflow transactions here - it will not leave this page')}</div>`;
}

function renderBankSummary(rows) {
	const body = rows.map((r) => {
		const net = (r.debit || 0) + (r.credit || 0);
		return `<tr class="cfs-drill-row" data-bank="${frappe.utils.escape_html(r.bank || '')}">
			<td>${r.bank}</td><td>${fmt(r.debit)}</td><td>${fmt(r.credit)}</td><td>${fmt(net)}</td><td>${r.cnt}</td>
		</tr>`;
	}).join('');
	$(wrapper).find('#cf-bank-summary').html(drillHint() + `
		<div class="cfs-tbl-scroll">
			<table class="cfs-tbl" id="cf-bank-summary-tbl" style="width:100%;min-width:560px">
				<thead><tr><th>Bank</th><th>Debit</th><th>Credit</th><th>Net</th><th>Transactions</th></tr></thead>
				<tbody>${body}</tbody>
			</table>
		</div>`);
	applyDataTable('cf-bank-summary-tbl', { order: [[4, 'desc']] });
	$(wrapper).find('#cf-bank-summary-tbl tbody').off('click').on('click', 'tr', function () {
		drillDown({ bank: $(this).data('bank') });
	});
}

function renderAssetSummary(rows) {
	const body = rows.map((r) => `<tr class="cfs-drill-row"
			data-asset-nature="${frappe.utils.escape_html(r.asset_nature || '')}"
			data-category="${frappe.utils.escape_html(r.category || '')}">
			<td>${r.asset_nature || '—'}</td><td>${r.category || '—'}</td><td>${fmt(r.total)}</td><td>${r.cnt}</td>
		</tr>`).join('');
	$(wrapper).find('#cf-asset-summary').html(drillHint() + `
		<div class="cfs-tbl-scroll">
			<table class="cfs-tbl" id="cf-asset-summary-tbl" style="width:100%;min-width:560px">
				<thead><tr><th>Asset Nature</th><th>Category</th><th>Total</th><th>Transactions</th></tr></thead>
				<tbody>${body}</tbody>
			</table>
		</div>`);
	applyDataTable('cf-asset-summary-tbl', { order: [[3, 'desc']] });
	$(wrapper).find('#cf-asset-summary-tbl tbody').off('click').on('click', 'tr', function () {
		drillDown({ asset_nature: $(this).data('asset-nature'), category: $(this).data('category') });
	});
}

function renderMisSummary(rows) {
	const body = rows.map((r) => `<tr class="cfs-drill-row"
			data-new-mis="${frappe.utils.escape_html(r.new_mis || '')}"
			data-type="${frappe.utils.escape_html(r.type || '')}">
			<td>${r.new_mis || '—'}</td><td>${r.type || '—'}</td><td>${fmt(r.total)}</td><td>${r.cnt}</td>
		</tr>`).join('');
	$(wrapper).find('#cf-mis-summary').html(drillHint() + `
		<div class="cfs-tbl-scroll">
			<table class="cfs-tbl" id="cf-mis-summary-tbl" style="width:100%;min-width:560px">
				<thead><tr><th>New MIS</th><th>Type</th><th>Total</th><th>Transactions</th></tr></thead>
				<tbody>${body}</tbody>
			</table>
		</div>`);
	applyDataTable('cf-mis-summary-tbl', { order: [[2, 'desc']] });
	$(wrapper).find('#cf-mis-summary-tbl tbody').off('click').on('click', 'tr', function () {
		drillDown({ new_mis: $(this).data('new-mis'), type: $(this).data('type') });
	});
}

function renderMonthlyPivot(rows) {
	const months = [...new Set(rows.map((r) => r.period))].sort();

	// mis -> type -> period -> total, and mis -> grand total (to drop all-zero rows)
	const tree = {};
	const misTotal = {};
	rows.forEach((r) => {
		const mis = r.new_mis || '(Unclassified)';
		const type = r.type || '(Unclassified)';
		if (!tree[mis]) tree[mis] = {};
		if (!tree[mis][type]) tree[mis][type] = {};
		tree[mis][type][r.period] = (tree[mis][type][r.period] || 0) + (r.total || 0);
		misTotal[mis] = (misTotal[mis] || 0) + (r.total || 0);
	});

	// Placeholder/junk classification codes ("0") in the source data sum to
	// zero across the whole range - drop them instead of showing empty rows.
	const misKeys = Object.keys(tree).filter((mis) => misTotal[mis] !== 0).sort();

	const head = `<th>${__('Row Labels')}</th>` + months.map((m, i) => `<th>${monthLabel(m, i)}</th>`).join('') + `<th>${__('Grand Total')}</th>`;

	let body = '';
	let grandTotal = 0;
	const colTotals = {};
	months.forEach((m) => (colTotals[m] = 0));

	misKeys.forEach((mis) => {
		const types = Object.keys(tree[mis]).filter((t) => {
			const total = months.reduce((s, m) => s + (tree[mis][t][m] || 0), 0);
			return total !== 0;
		}).sort();

		let misRowTotal = 0;
		const misCells = months.map((m) => {
			const v = types.reduce((s, t) => s + (tree[mis][t][m] || 0), 0);
			misRowTotal += v;
			colTotals[m] += v;
			return `<td data-period="${m}" data-new-mis="${frappe.utils.escape_html(mis)}" class="cfs-drill-cell">${fmt(v)}</td>`;
		}).join('');
		grandTotal += misRowTotal;
		body += `<tr class="cfs-parent-row"><td data-new-mis="${frappe.utils.escape_html(mis)}" class="cfs-drill-cell">${mis}</td>${misCells}<td><b>${fmt(misRowTotal)}</b></td></tr>`;

		types.forEach((type) => {
			let typeRowTotal = 0;
			const typeCells = months.map((m) => {
				const v = tree[mis][type][m] || 0;
				typeRowTotal += v;
				return `<td data-period="${m}" data-new-mis="${frappe.utils.escape_html(mis)}" data-type="${frappe.utils.escape_html(type)}" class="cfs-drill-cell">${fmt(v)}</td>`;
			}).join('');
			body += `<tr><td data-new-mis="${frappe.utils.escape_html(mis)}" data-type="${frappe.utils.escape_html(type)}" class="cfs-drill-cell" style="padding-left:28px">${type}</td>${typeCells}<td>${fmt(typeRowTotal)}</td></tr>`;
		});
	});

	const colTotalsRow = months.map((m) => `<td><b>${fmt(colTotals[m])}</b></td>`).join('');
	const footer = `<tr class="cfs-parent-row"><td><b>${__('Grand Total')}</b></td>${colTotalsRow}<td><b>${fmt(grandTotal)}</b></td></tr>`;

	$(wrapper).find('#cf-monthly-summary').html(drillHint() +
		`<div class="cfs-tbl-scroll"><table class="cfs-tbl" id="cf-monthly-summary-tbl" style="width:100%"><thead><tr>${head}</tr></thead><tbody>${body}${footer}</tbody></table></div>`);

	applyDataTable('cf-monthly-summary-tbl', { scrollX: true, ordering: false, searching: true });

	$(wrapper).find('#cf-monthly-summary-tbl tbody').off('click').on('click', '.cfs-drill-cell', function (e) {
		e.stopPropagation();
		const $t = $(this);
		const df = { new_mis: $t.data('new-mis') };
		if ($t.data('type')) df.type = $t.data('type');
		if ($t.data('period')) df.period = $t.data('period');
		drillDown(df);
	});
}

};
