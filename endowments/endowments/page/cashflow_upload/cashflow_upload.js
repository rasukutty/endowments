frappe.pages['cashflow-upload'].on_page_load = function (wrapper) {

/* ── Load Inter font ── */
if (!document.getElementById('cfu-inter-font')) {
	$('<link id="cfu-inter-font" rel="stylesheet">')
		.attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap')
		.appendTo('head');
}

/* ── Full-width layout override ── */
$('<style id="cfu-layout-override">').text(`
  .page-content-wrapper,
  .page-content-wrapper > .container,
  .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="cashflow-upload"] .page-content,
  [data-page-route="cashflow-upload"] .container {
    max-width: 100% !important;
    width: 100% !important;
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
`).appendTo('head');

$('<style id="cfu-styles">').text(`
  :root {
    --blue: #3b82f6; --blue-md: #2563eb; --blue-dk: #1d4ed8; --blue-lt: #eff6ff; --blue-bd: #bfdbfe;
    --teal: #0d9488; --teal-lt: #f0fdfa; --teal-bd: #99f6e4;
    --amber: #d97706; --amber-lt: #fffbeb; --amber-bd: #fde68a;
    --red: #dc2626; --red-lt: #fff1f2; --red-bd: #fecaca;
    --green: #16a34a; --green-lt: #f0fdf4; --green-bd: #bbf7d0;
    --gray-50: #f9fafb; --gray-100: #f3f4f6; --gray-200: #e5e7eb; --gray-300: #d1d5db;
    --gray-400: #9ca3af; --gray-500: #6b7280; --gray-600: #4b5563; --gray-700: #374151;
    --gray-800: #1f2937; --gray-900: #111827;
    --r-sm: 6px; --r: 10px; --r-lg: 14px;
    --sh-sm: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --sh: 0 4px 12px rgba(0,0,0,.07), 0 1px 3px rgba(0,0,0,.05);
    --gap: 22px;
  }

  body, body *,
  .frappe-app .page-head, .frappe-app .page-head *,
  .frappe-app .sidebar-menu, .frappe-app .sidebar-menu * {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }

  .cfu-wrap { width: 100%; box-sizing: border-box; padding: 20px 32px 60px; color: var(--gray-900); background: var(--gray-50); min-height: calc(100vh - 60px); }

  .cfu-page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: var(--gap); flex-wrap: wrap; gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--gray-200); }
  .cfu-page-title { font-size: 23px; font-weight: 800; color: var(--gray-900); letter-spacing: -.4px; margin: 0 0 4px; }
  .cfu-page-sub { font-size: 13px; color: var(--gray-500); margin: 0; }

  /* Upload-type toggle */
  .cfu-toggle-row { display: flex; gap: 12px; margin-bottom: var(--gap); }
  .cfu-toggle { flex: 1; max-width: 320px; border: 1.5px solid var(--gray-200); background: #fff; border-radius: var(--r-lg); padding: 14px 18px; cursor: pointer; display: flex; align-items: center; gap: 12px; transition: all .15s; box-shadow: var(--sh-sm); }
  .cfu-toggle:hover { border-color: var(--blue-bd); }
  .cfu-toggle.active { border-color: var(--blue-md); background: var(--blue-lt); box-shadow: 0 0 0 3px var(--blue-lt); }
  .cfu-toggle-icon { font-size: 22px; }
  .cfu-toggle-label { font-size: 13.5px; font-weight: 700; color: var(--gray-800); }
  .cfu-toggle-sub { font-size: 11.5px; color: var(--gray-500); }

  .cfu-option-row { display: flex; gap: 12px; flex-wrap: wrap; }
  .cfu-option { flex: 1; min-width: 220px; display: flex; align-items: flex-start; gap: 10px; cursor: pointer; border: 1.5px solid var(--gray-200); border-radius: var(--r); padding: 12px 14px; transition: all .15s; }
  .cfu-option:has(input:checked) { border-color: var(--blue-bd); background: var(--blue-lt); }
  .cfu-option input[type=checkbox] { margin-top: 3px; width: 16px; height: 16px; flex-shrink: 0; cursor: pointer; }
  .cfu-option-box b { display: block; font-size: 12.5px; color: var(--gray-800); margin-bottom: 2px; }
  .cfu-option-box small { display: block; font-size: 11px; color: var(--gray-500); line-height: 1.4; }

  .cfu-card { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  /* The Bank Statement card has a Link field (Bank) whose suggestion
     dropdown must be able to extend past the card - overflow:hidden above
     would otherwise clip it invisible. */
  #cfu-bank-statement-fields { overflow: visible; }
  .cfu-card-header { padding: 16px 22px; border-bottom: 1.5px solid var(--gray-100); display: flex; align-items: center; gap: 14px; background: var(--gray-50); }
  .cfu-card-header-icon { width: 38px; height: 38px; border-radius: 10px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; font-size: 18px; background: var(--blue-lt); border: 1px solid var(--blue-bd); }
  .cfu-card-header-icon.green { background: var(--green-lt); border-color: var(--green-bd); }
  .cfu-card-header h3 { font-size: 14.5px; font-weight: 700; color: var(--gray-900); margin: 0 0 2px; }
  .cfu-card-header p { font-size: 11.5px; color: var(--gray-500); margin: 0; }
  .cfu-card-body { padding: 20px 22px; }

  .cfu-dropzone { width: 100%; box-sizing: border-box; border: 2px dashed var(--gray-300); border-radius: var(--r-lg); background: #fff; padding: 44px 30px; text-align: center; cursor: pointer; margin-bottom: var(--gap); transition: all .2s ease; }
  .cfu-dropzone:hover { border-color: var(--blue); background: var(--blue-lt); box-shadow: var(--sh); }
  .cfu-dropzone.dragover { border-color: var(--teal); background: var(--teal-lt); }
  .cfu-dz-icon { font-size: 42px; display: block; margin-bottom: 12px; }
  .cfu-dz-title { font-size: 16px; font-weight: 700; color: var(--gray-700); margin-bottom: 6px; }
  .cfu-dz-title span { color: var(--blue-md); }
  .cfu-dz-sub { font-size: 12.5px; color: var(--gray-400); margin-bottom: 14px; }
  .cfu-dz-chips { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  .cfu-dz-chip { padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 600; background: var(--gray-50); color: var(--gray-500); border: 1.5px solid var(--gray-200); }
  .cfu-file-input { display: none; }
  .cfu-file-picked { font-size: 12.5px; color: var(--gray-600); margin-top: -10px; margin-bottom: var(--gap); }

  .cfu-stat-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 16px; margin-bottom: var(--gap); }
  .cfu-stat { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-lg); padding: 16px 14px; text-align: center; border-top: 3px solid transparent; box-shadow: var(--sh-sm); }
  .cfu-stat.ok { border-top-color: var(--green); }
  .cfu-stat.warn { border-top-color: var(--amber); }
  .cfu-stat.bad { border-top-color: var(--red); }
  .cfu-stat.neutral { border-top-color: var(--blue); }
  .cfu-stat-val { font-size: 24px; font-weight: 800; line-height: 1; margin-bottom: 5px; letter-spacing: -.5px; }
  .cfu-stat.ok .cfu-stat-val { color: var(--green); }
  .cfu-stat.warn .cfu-stat-val { color: var(--amber); }
  .cfu-stat.bad .cfu-stat-val { color: var(--red); }
  .cfu-stat.neutral .cfu-stat-val { color: var(--blue-md); }
  .cfu-stat-lbl { font-size: 10px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .4px; }

  .cfu-table-section { margin-bottom: 18px; width: 100%; }
  .cfu-table-label { font-size: 13px; font-weight: 700; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; }
  .cfu-table-label.bad { color: var(--red); }
  .cfu-table-label.warn { color: var(--amber); }
  .cfu-scroll { max-height: 280px; overflow-y: auto; overflow-x: auto; border: 1.5px solid var(--gray-200); border-radius: var(--r); }
  .cfu-tbl-scroll { overflow-x: auto; border: 1px solid var(--gray-200); border-radius: var(--r); }
  table.cfu-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.cfu-tbl thead th { background: var(--gray-700); color: #fff; padding: 9px 12px; text-align: left; position: sticky; top: 0; z-index: 5; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .3px; white-space: nowrap; }
  table.cfu-tbl td { padding: 8px 12px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
  table.cfu-tbl tbody tr:hover { background: var(--gray-50); }
  table.cfu-tbl tr.bad-row td { background: #fff1f2; }
  table.cfu-tbl tr.warn-row td { background: #fffbeb; }

  .cfu-actions { display: flex; gap: 10px; flex-wrap: wrap; padding: 14px 22px; border-top: 1.5px solid var(--gray-100); background: var(--gray-50); }
  .cfu-btn { padding: 9px 20px; border-radius: var(--r-sm); font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: all .15s; display: inline-flex; align-items: center; gap: 7px; }
  .cfu-btn-primary { background: var(--blue-md); color: #fff; box-shadow: 0 2px 6px rgba(37,99,235,.25); }
  .cfu-btn-primary:hover { background: var(--blue-dk); }
  .cfu-btn-primary:disabled { opacity: .5; cursor: not-allowed; }
  .cfu-btn-outline { background: #fff; color: var(--gray-600); border: 1.5px solid var(--gray-300); }
  .cfu-btn-outline:hover { background: var(--gray-100); }

  .cfu-progress { background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-lg); padding: 20px 24px; margin-bottom: var(--gap); box-shadow: var(--sh-sm); }
  .cfu-progress-top { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
  .cfu-progress-spin { width: 20px; height: 20px; border: 2.5px solid var(--gray-200); border-top-color: var(--blue-md); border-radius: 50%; animation: cfu-spin .7s linear infinite; }
  @keyframes cfu-spin { to { transform: rotate(360deg); } }
  .cfu-progress-label { font-size: 13.5px; font-weight: 600; color: var(--gray-700); }
  .cfu-progress-track { background: var(--gray-100); border-radius: 8px; height: 8px; overflow: hidden; }
  .cfu-progress-fill { height: 100%; border-radius: 8px; background: linear-gradient(90deg, var(--blue-md), var(--blue)); width: 55%; animation: cfu-indeterminate 1.4s ease-in-out infinite; }
  @keyframes cfu-indeterminate { 0% { margin-left: -55%; } 100% { margin-left: 100%; } }

  .cfu-history-tbl-wrap { overflow-x: auto; border: 1px solid var(--gray-200); border-radius: var(--r); margin: 0 22px 20px; }
  .cfu-history-tbl-wrap table.cfu-history-tbl { min-width: 760px; }
  table.cfu-history-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.cfu-history-tbl thead th { background: var(--gray-50); color: var(--gray-600); font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .4px; padding: 9px 12px; text-align: left; border-bottom: 1.5px solid var(--gray-200); white-space: nowrap; }
  table.cfu-history-tbl td { padding: 10px 12px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
  table.cfu-history-tbl tbody tr:hover { background: var(--gray-50); }
  .cfu-badge { display: inline-block; padding: 3px 9px; border-radius: 10px; font-size: 10.5px; font-weight: 700; }
  .cfu-badge-ok { background: var(--green-lt); color: var(--green); border: 1px solid var(--green-bd); }
  .cfu-badge-warn { background: var(--amber-lt); color: var(--amber); border: 1px solid var(--amber-bd); }
  .cfu-badge-bad { background: var(--red-lt); color: var(--red); border: 1px solid var(--red-bd); }
  .cfu-badge-blue { background: var(--blue-lt); color: var(--blue-md); border: 1px solid var(--blue-bd); }

  /* DataTables overrides to match the design tokens above */
  .cfu-card-body .dataTables_wrapper, .cfu-table-section .dataTables_wrapper { font-family: inherit; }
  .cfu-card-body .dataTables_length, .cfu-card-body .dataTables_filter,
  .cfu-table-section .dataTables_length, .cfu-table-section .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--gray-600); }
  .cfu-card-body .dataTables_filter input, .cfu-card-body .dataTables_length select,
  .cfu-table-section .dataTables_filter input, .cfu-table-section .dataTables_length select {
    border: 1.5px solid var(--gray-200); border-radius: 6px; padding: 4px 8px; font-size: 12px; outline: none;
  }
  .cfu-card-body .dataTables_info, .cfu-card-body .dataTables_paginate,
  .cfu-table-section .dataTables_info, .cfu-table-section .dataTables_paginate { padding: 8px 2px; font-size: 11.5px; color: var(--gray-500); }
  .paginate_button {
    display: inline-flex; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: 6px; border: 1.5px solid var(--gray-200) !important; background: #fff !important;
    font-size: 11.5px; color: var(--gray-600) !important; margin: 0 2px; padding: 0 6px; cursor: pointer;
  }
  .paginate_button.current { background: var(--blue-md) !important; color: #fff !important; border-color: var(--blue-md) !important; }
  .paginate_button.disabled { opacity: .35; cursor: not-allowed; }
  table.cfu-history-tbl.dataTable thead th, table.cfu-tbl.dataTable thead th { background: var(--gray-700) !important; color: #fff !important; }

  @media (max-width: 1100px) { .cfu-stat-row { grid-template-columns: repeat(3, 1fr); } }
  @media (max-width: 700px) { .cfu-wrap { padding: 14px 16px 40px; } .cfu-stat-row { grid-template-columns: repeat(2, 1fr); } .cfu-toggle-row { flex-direction: column; } .cfu-toggle { max-width: 100%; } }
`).appendTo('head');

const page = frappe.ui.make_app_page({ parent: wrapper, title: 'Cashflow Upload', single_column: true });
page.add_action_item('Dashboard', () => frappe.set_route('cashflow-management'));
page.add_action_item('Needs Review', () => frappe.set_route('cashflow-needs-review'));
page.add_action_item('Duplicate Review', () => frappe.set_route('cashflow-duplicate-review'));
page.add_action_item('Cashflow Summary', () => frappe.set_route('cashflow-summary'));
page.add_action_item('View All Cashflow', () => frappe.set_route('List', 'Cashflow'));

$(wrapper).css({ 'max-width': '100%', 'padding': '0' });
$(wrapper).parents('.page-content, .container, .container-fluid').css({ 'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0' });

page.main.html(`
<div class="cfu-wrap">

  <div class="cfu-page-header">
    <div>
      <h1 class="cfu-page-title">Cashflow Upload</h1>
      <p class="cfu-page-sub">Upload a completed APT Cashflow excel or a raw bank statement - duplicates and data-quality issues are flagged automatically, nothing is imported silently.</p>
    </div>
  </div>

  <div class="cfu-toggle-row">
    <div class="cfu-toggle active" id="cfu-toggle-direct">
      <div class="cfu-toggle-icon">📊</div>
      <div>
        <div class="cfu-toggle-label">Completed APT Cashflow Excel</div>
        <div class="cfu-toggle-sub">Already classified - validated &amp; imported directly</div>
      </div>
    </div>
    <div class="cfu-toggle" id="cfu-toggle-bank">
      <div class="cfu-toggle-icon">🏦</div>
      <div>
        <div class="cfu-toggle-label">Bank Statement</div>
        <div class="cfu-toggle-sub">Raw statement - staged for classification</div>
      </div>
    </div>
  </div>

  <div class="cfu-card" id="cfu-bank-statement-fields" style="display:none">
    <div class="cfu-card-header">
      <div class="cfu-card-header-icon">🏦</div>
      <div><h3>Bank Statement Details</h3><p>Used to tag the raw transactions once staged</p></div>
    </div>
    <div class="cfu-card-body">
      <div class="row">
        <div class="col-sm-4" id="cf-bank-field"></div>
        <div class="col-sm-4" id="cf-from-field"></div>
        <div class="col-sm-4" id="cf-to-field"></div>
      </div>
      <p class="text-muted" style="margin:10px 0 0;font-size:12.5px">Raw rows are staged for classification; add Cashflow Classification Rule records to auto-classify them.</p>
    </div>
  </div>

  <div class="cfu-card" id="cfu-options-card">
    <div class="cfu-card-header">
      <div class="cfu-card-header-icon">⚙️</div>
      <div><h3>Before you upload</h3><p>Choose what to run on this file - uncheck either to import rows as-is</p></div>
    </div>
    <div class="cfu-card-body">
      <div class="cfu-option-row">
        <label class="cfu-option">
          <input type="checkbox" id="cfu-opt-duplicates" checked>
          <span class="cfu-option-box"><b>Check for Duplicates</b><small>Run Level 1/2/3 duplicate detection on every row</small></span>
        </label>
        <label class="cfu-option">
          <input type="checkbox" id="cfu-opt-review" checked>
          <span class="cfu-option-box"><b>Flag Needs Review</b><small>Flag missing classification, amount mismatches, etc.</small></span>
        </label>
        <label class="cfu-option">
          <input type="checkbox" id="cfu-opt-raw">
          <span class="cfu-option-box"><b>Just Upload As-Is</b><small>Turns off both checks above - only Bank/Date are validated</small></span>
        </label>
      </div>
    </div>
  </div>

  <div class="cfu-dropzone" id="cfu-dropzone">
    <span class="cfu-dz-icon">📁</span>
    <div class="cfu-dz-title"><span>Click to select a file</span> or drag and drop here</div>
    <div class="cfu-dz-sub" id="cfu-dz-sub">Rows are validated, checked for duplicates, and classified automatically</div>
    <div class="cfu-dz-chips">
      <span class="cfu-dz-chip">XLSX</span>
      <span class="cfu-dz-chip">XLS</span>
      <span class="cfu-dz-chip">CSV</span>
    </div>
    <input type="file" id="cfu-file-input" class="cfu-file-input" accept=".xlsx,.xls,.csv">
  </div>
  <div class="cfu-file-picked" id="cfu-file-picked"></div>

  <div id="cfu-preview" style="display:none">
    <div class="cfu-card">
      <div class="cfu-card-header">
        <div class="cfu-card-header-icon green">👁</div>
        <div><h3>Import Preview</h3><p>Review before committing to the database</p></div>
      </div>
      <div class="cfu-card-body">
        <div class="cfu-stat-row" id="cfu-stat-row"></div>
        <div id="cfu-sample-tables"></div>
      </div>
      <div class="cfu-actions">
        <button class="cfu-btn cfu-btn-primary" id="cfu-proceed">⬆ Proceed with Import</button>
        <button class="cfu-btn cfu-btn-outline" id="cfu-cancel">✕ Cancel</button>
      </div>
    </div>
  </div>

  <div class="cfu-progress" id="cfu-progress" style="display:none">
    <div class="cfu-progress-top">
      <div class="cfu-progress-spin"></div>
      <div class="cfu-progress-label" id="cfu-progress-label">Importing... this can take a few minutes for large files.</div>
    </div>
    <div class="cfu-progress-track"><div class="cfu-progress-fill"></div></div>
  </div>

  <div class="cfu-card">
    <div class="cfu-card-header">
      <div class="cfu-card-header-icon">🕒</div>
      <div><h3>Recent Imports</h3><p>Every upload batch, with its final counts</p></div>
    </div>
    <div class="cfu-card-body" style="padding:0">
      <div class="cfu-history-tbl-wrap">
        <table class="cfu-history-tbl" id="cfu-history-tbl" style="width:100%">
          <thead><tr>
            <th>Import</th><th>Type</th><th>Status</th><th>When</th>
            <th>Total</th><th>Valid</th><th>Duplicate</th><th>Potential Dup.</th><th>Needs Review</th>
          </tr></thead>
          <tbody id="cfu-history-tbody"><tr><td colspan="9" style="text-align:center;padding:24px;color:var(--gray-400)">Loading…</td></tr></tbody>
        </table>
      </div>
    </div>
  </div>

</div>
`);

let uploadType = 'direct';
let currentImportName = null;

$(wrapper).find('#cfu-toggle-direct').on('click', function () {
	uploadType = 'direct';
	$(wrapper).find('#cfu-toggle-direct').addClass('active');
	$(wrapper).find('#cfu-toggle-bank').removeClass('active');
	$(wrapper).find('#cfu-bank-statement-fields').hide();
});
$(wrapper).find('#cfu-toggle-bank').on('click', function () {
	uploadType = 'bank_statement';
	$(wrapper).find('#cfu-toggle-bank').addClass('active');
	$(wrapper).find('#cfu-toggle-direct').removeClass('active');
	$(wrapper).find('#cfu-bank-statement-fields').show();
});

if (!$(wrapper).find('#cf-bank-field').children().length) {
	frappe.ui.form.make_control({ df: { fieldtype: 'Link', options: 'Cashflow Bank', label: 'Bank' }, parent: $(wrapper).find('#cf-bank-field'), render_input: true });
	frappe.ui.form.make_control({ df: { fieldtype: 'Date', label: 'Statement From' }, parent: $(wrapper).find('#cf-from-field'), render_input: true });
	frappe.ui.form.make_control({ df: { fieldtype: 'Date', label: 'Statement To' }, parent: $(wrapper).find('#cf-to-field'), render_input: true });
}

/* ── Validation options: "Just Upload As-Is" is mutually exclusive with the
   other two - checking it turns them both off, and checking either of them
   turns it back off. ── */
const $optDup = $(wrapper).find('#cfu-opt-duplicates');
const $optReview = $(wrapper).find('#cfu-opt-review');
const $optRaw = $(wrapper).find('#cfu-opt-raw');

function updateDzHint() {
	const parts = [];
	if ($optDup.prop('checked')) parts.push(__('checked for duplicates'));
	if ($optReview.prop('checked')) parts.push(__('flagged for review'));
	$(wrapper).find('#cfu-dz-sub').text(
		parts.length ? __('Rows will be validated, {0}, and classified automatically', [parts.join(' & ')])
			: __('Rows will only be structurally validated (Bank + Date) and imported as-is')
	);
}

$optRaw.on('change', function () {
	if (this.checked) {
		$optDup.prop('checked', false);
		$optReview.prop('checked', false);
	}
	updateDzHint();
});
$optDup.add($optReview).on('change', function () {
	if (this.checked) $optRaw.prop('checked', false);
	updateDzHint();
});

/* ── Drag & drop / file pick ── */
const dz = document.getElementById('cfu-dropzone');
$(wrapper).find('#cfu-dropzone').on('click', (e) => { if (e.target.id !== 'cfu-file-input') document.getElementById('cfu-file-input').click(); });
$(wrapper).find('#cfu-file-input').on('change', function () { if (this.files.length) handleFile(this.files[0]); });
dz.addEventListener('dragover', (e) => { e.preventDefault(); $(dz).addClass('dragover'); });
dz.addEventListener('dragleave', () => $(dz).removeClass('dragover'));
dz.addEventListener('drop', (e) => {
	e.preventDefault(); $(dz).removeClass('dragover');
	if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
});

async function handleFile(file) {
	$(wrapper).find('#cfu-file-picked').text(`Selected: ${file.name} (${(file.size / 1024).toFixed(0)} KB)`);
	if (uploadType !== 'direct') {
		frappe.msgprint(__('Bank Statement staging import is scaffolded on the backend but not wired to this uploader yet - use the Direct APT Cashflow Excel option for now.'));
		return;
	}
	frappe.dom.freeze(__('Uploading...'));
	const fd = new FormData();
	fd.append('file', file, file.name);
	fd.append('is_private', '1');
	try {
		const resp = await fetch('/api/method/upload_file', {
			method: 'POST',
			headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token },
			body: fd,
		});
		const result = await resp.json();
		const fileUrl = result.message?.file_url;
		frappe.dom.unfreeze();
		if (!fileUrl) { frappe.msgprint(__('Upload failed.')); return; }
		runPreview(fileUrl);
	} catch (e) {
		frappe.dom.unfreeze();
		frappe.msgprint(__('Upload failed: {0}', [e.message]));
	}
}

function runPreview(file_url) {
	frappe.dom.freeze(__('Parsing and validating...'));
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.preview_direct_excel_import',
		args: {
			file_url,
			check_duplicates: $optDup.prop('checked') ? 1 : 0,
			flag_needs_review: $optReview.prop('checked') ? 1 : 0,
		},
		callback: (r) => {
			frappe.dom.unfreeze();
			if (!r.message) return;
			currentImportName = r.message.import_name;
			renderPreview(r.message.summary, r.message.samples);
		},
		error: () => frappe.dom.unfreeze(),
	});
}

function fmtCurrency(v) {
	return (v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function statCard(label, value, cls) {
	return `<div class="cfu-stat ${cls || 'neutral'}"><div class="cfu-stat-val">${value}</div><div class="cfu-stat-lbl">${label}</div></div>`;
}

/* ── DataTables loader (same CDN pattern as Fund Document Upload) ── */
function loadDataTablesCDN() {
	return new Promise((resolve) => {
		if ($.fn && $.fn.DataTable) { resolve(); return; }
		if (!document.getElementById('cfu-dt-css')) {
			$('<link id="cfu-dt-css" rel="stylesheet">')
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
	}, opts));
}

function sampleTable(id, title, cls, rows, cols, totalCount) {
	if (!rows || !rows.length) return '';
	const head = cols.map((c) => `<th>${c.label}</th>`).join('');
	const body = rows.map((row) => {
		const cells = cols.map((c) => {
			let v = row[c.key];
			if (Array.isArray(v)) v = v.join(', ');
			return `<td>${v != null ? v : ''}</td>`;
		}).join('');
		return `<tr class="${cls}-row">${cells}</tr>`;
	}).join('');
	const countLabel = totalCount && totalCount > rows.length
		? `${rows.length} of ${totalCount} shown`
		: `${rows.length}`;
	return `<div class="cfu-table-section">
		<div class="cfu-table-label ${cls}">${title} (${countLabel})</div>
		<div class="cfu-tbl-scroll">
			<table class="cfu-tbl" id="${id}" style="width:100%;min-width:640px"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>
		</div>
	</div>`;
}

function renderPreview(summary, samples) {
	$(wrapper).find('#cfu-stat-row').html([
		statCard('Total Rows', summary.total_rows, 'neutral'),
		statCard('Valid', summary.valid_rows, 'ok'),
		statCard('Duplicate', summary.duplicate_rows, 'bad'),
		statCard('Needs Review', summary.needs_review_rows, 'warn'),
		statCard('Invalid', summary.invalid_rows, 'bad'),
		statCard('Debit / Credit', fmtCurrency(summary.total_debit) + ' / ' + fmtCurrency(summary.total_credit), 'neutral'),
	].join(''));

	const cols = [
		{ key: 'bank', label: 'Bank' }, { key: 'date', label: 'Date' },
		{ key: 'particulars', label: 'Particulars' },
		{ key: 'debit_amt', label: 'Debit' }, { key: 'credit_amt', label: 'Credit' },
	];
	const reviewCols = cols.concat([{ key: 'reasons', label: 'Reason' }]);

	$(wrapper).find('#cfu-sample-tables').html(
		sampleTable('cfu-dup-tbl', __('Duplicates'), 'bad', samples.duplicate, cols, summary.duplicate_rows) +
		sampleTable('cfu-review-tbl', __('Needs Review'), 'warn', samples.needs_review, reviewCols, summary.needs_review_rows) +
		sampleTable('cfu-invalid-tbl', __('Invalid'), 'bad', samples.invalid, cols, summary.invalid_rows)
	);
	applyDataTable('cfu-dup-tbl', {});
	applyDataTable('cfu-review-tbl', {});
	applyDataTable('cfu-invalid-tbl', {});

	$(wrapper).find('#cfu-preview').show();
	$(wrapper).find('#cfu-preview')[0].scrollIntoView({ behavior: 'smooth', block: 'start' });
}

$(wrapper).find('#cfu-proceed').on('click', () => {
	if (!currentImportName) return;
	$(wrapper).find('#cfu-preview').hide();
	$(wrapper).find('#cfu-progress').show();
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.start_direct_excel_import',
		args: { import_name: currentImportName },
		callback: () => pollImportStatus(),
	});
});

$(wrapper).find('#cfu-cancel').on('click', () => {
	$(wrapper).find('#cfu-preview').hide();
	currentImportName = null;
});

function pollImportStatus() {
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.get_import_status',
		args: { import_name: currentImportName },
		callback: (r) => {
			const s = r.message;
			if (!s) return;
			if (s.status === 'Processing') {
				setTimeout(pollImportStatus, 4000);
			} else {
				$(wrapper).find('#cfu-progress').hide();
				frappe.msgprint({
					title: __('Import Complete'),
					indicator: 'green',
					message: `${__('Status')}: ${s.status}<br>${__('Total')}: ${s.total_transactions}, ${__('Valid')}: ${s.valid_count}, ${__('Duplicates')}: ${s.duplicate_count}, ${__('Potential Duplicates')}: ${s.potential_duplicate_count}, ${__('Needs Review')}: ${s.needs_review_count}`,
				});
				loadHistory();
				frappe.set_route('List', 'Cashflow', { import_reference: currentImportName });
			}
		},
	});
}

/* ── History ── */
function statusBadge(status) {
	const map = { Completed: 'ok', 'Review Required': 'warn', Processing: 'blue', Draft: 'blue', Cancelled: 'bad' };
	return `<span class="cfu-badge cfu-badge-${map[status] || 'blue'}">${status}</span>`;
}

function loadHistory() {
	frappe.call({
		method: 'frappe.client.get_list',
		args: {
			doctype: 'Cashflow Import',
			fields: ['name', 'upload_type', 'status', 'creation', 'total_transactions', 'valid_count', 'duplicate_count', 'potential_duplicate_count', 'needs_review_count'],
			order_by: 'creation desc',
			limit_page_length: 20,
		},
		callback: (r) => {
			const rows = r.message || [];
			const tbody = $(wrapper).find('#cfu-history-tbody');
			if (!rows.length) {
				tbody.html('<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--gray-400)">No imports yet</td></tr>');
				return;
			}
			tbody.html(rows.map((row) => `
				<tr>
					<td><a href="/app/cashflow-import/${row.name}">${row.name}</a></td>
					<td>${row.upload_type}</td>
					<td>${statusBadge(row.status)}</td>
					<td data-order="${row.creation}">${comment_when(row.creation)}</td>
					<td>${row.total_transactions || 0}</td>
					<td>${row.valid_count || 0}</td>
					<td>${row.duplicate_count || 0}</td>
					<td>${row.potential_duplicate_count || 0}</td>
					<td>${row.needs_review_count || 0}</td>
				</tr>
			`).join(''));
			applyDataTable('cfu-history-tbl', { order: [[3, 'desc']] });
		},
	});
}

function comment_when(dt) {
	try { return frappe.datetime.comment_when(dt); } catch (e) { return dt; }
}

loadHistory();

};
