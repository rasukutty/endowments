frappe.pages['cashflow-upload'].on_page_load = function (wrapper) {

/* ── Load Inter font ── */
if (!document.getElementById('cfu-inter-font')) {
	$('<link id="cfu-inter-font" rel="stylesheet">')
		.attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap')
		.appendTo('head');
}

/* ── Small monochrome icon set (stroke="currentColor"), used instead of
   emoji - matches the icon set on the other three Cashflow pages. ── */
const ICONS = {
	chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
	bank: '<path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/>',
	settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
	folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
	eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>',
	upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
	x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
	clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
	alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
};
function icon(name, size) {
	size = size || 18;
	return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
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
    /* Restrained, mostly-grayscale palette with a single ink accent for
       interactive elements - matches the other three Cashflow pages.
       Status colors (amber/green/red) are used only as small text+tint
       accents, never as large fills. */
    --ink: #0f172a; --ink-700: #334155; --ink-500: #64748b;
    --accent-dk: #1e293b;
    --line: #e2e8f0; --line-soft: #eef1f5;
    --surface: #ffffff; --canvas: #f8fafc; --canvas-alt: #f1f5f9;
    --amber: #b45309; --amber-tint: #fef3e2; --amber-line: #fde6bf;
    --green: #15803d; --green-tint: #eefcf3; --green-line: #c8ecd6;
    --red: #b91c1c; --red-tint: #fdeeee; --red-line: #f5caca;
    --slate: #475569; --slate-tint: #f1f5f9; --slate-line: #e2e8f0;
    --r-sm: 5px; --r: 8px; --r-lg: 10px;
    --sh-sm: 0 1px 2px rgba(15,23,42,.05);
    --sh: 0 4px 16px rgba(15,23,42,.08);
    --gap: 18px;
  }

  body, body *,
  .frappe-app .page-head, .frappe-app .page-head *,
  .frappe-app .sidebar-menu, .frappe-app .sidebar-menu * {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }

  .cfu-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; color: var(--ink-700); background: var(--canvas); min-height: calc(100vh - 60px); }

  .cfu-page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: var(--gap); flex-wrap: wrap; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
  .cfu-page-title { font-size: 19px; font-weight: 700; color: var(--ink); letter-spacing: -.2px; margin: 0 0 2px; }
  .cfu-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  /* Upload-type toggle */
  .cfu-toggle-row { display: flex; gap: 12px; margin-bottom: var(--gap); }
  .cfu-toggle { flex: 1; max-width: 320px; border: 1px solid var(--line); background: var(--surface); border-radius: var(--r-lg); padding: 14px 18px; cursor: pointer; display: flex; align-items: center; gap: 12px; transition: all .15s; box-shadow: var(--sh-sm); }
  .cfu-toggle:hover { border-color: var(--ink-500); }
  .cfu-toggle.active { border-color: var(--ink); background: var(--canvas-alt); box-shadow: inset 0 0 0 1px var(--ink); }
  .cfu-toggle-icon { color: var(--ink-500); display: flex; align-items: center; }
  .cfu-toggle-label { font-size: 13px; font-weight: 600; color: var(--ink); }
  .cfu-toggle-sub { font-size: 11px; color: var(--ink-500); }

  .cfu-option-row { display: flex; gap: 12px; flex-wrap: wrap; }
  .cfu-option { flex: 1; min-width: 220px; display: flex; align-items: flex-start; gap: 10px; cursor: pointer; border: 1px solid var(--line); border-radius: var(--r); padding: 12px 14px; transition: all .15s; }
  .cfu-option:has(input:checked) { border-color: var(--ink-500); background: var(--canvas-alt); }
  .cfu-option input[type=checkbox] { margin-top: 3px; width: 16px; height: 16px; flex-shrink: 0; cursor: pointer; }
  .cfu-option-box b { display: block; font-size: 12.5px; color: var(--ink); margin-bottom: 2px; font-weight: 600; }
  .cfu-option-box small { display: block; font-size: 11px; color: var(--ink-500); line-height: 1.4; }

  .cfu-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  /* The Bank Statement card has a Link field (Bank) whose suggestion
     dropdown must be able to extend past the card - overflow:hidden above
     would otherwise clip it invisible. */
  #cfu-bank-statement-fields { overflow: visible; }
  .cfu-card-header { padding: 12px 18px; border-bottom: 1px solid var(--line-soft); display: flex; align-items: center; gap: 10px; background: var(--canvas-alt); }
  .cfu-card-header-icon { color: var(--ink-500); display: flex; align-items: center; flex-shrink: 0; }
  .cfu-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .cfu-card-header p { font-size: 11.5px; color: var(--ink-500); margin: 2px 0 0; text-transform: none; letter-spacing: normal; }
  .cfu-card-body { padding: 18px; }

  .cfu-dropzone { width: 100%; box-sizing: border-box; border: 2px dashed var(--line); border-radius: var(--r-lg); background: var(--surface); padding: 40px 30px; text-align: center; cursor: pointer; margin-bottom: var(--gap); transition: all .2s ease; }
  .cfu-dropzone:hover { border-color: var(--ink-500); background: var(--canvas-alt); }
  .cfu-dropzone.dragover { border-color: var(--ink); background: var(--canvas-alt); }
  .cfu-dz-icon { color: var(--ink-500); display: flex; justify-content: center; margin-bottom: 10px; }
  .cfu-dz-title { font-size: 14.5px; font-weight: 600; color: var(--ink-700); margin-bottom: 6px; }
  .cfu-dz-title span { color: var(--ink); text-decoration: underline; }
  .cfu-dz-sub { font-size: 12px; color: var(--ink-500); margin-bottom: 14px; }
  .cfu-dz-chips { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  .cfu-dz-chip { padding: 3px 11px; border-radius: 20px; font-size: 10.5px; font-weight: 600; background: var(--canvas); color: var(--ink-500); border: 1px solid var(--line); }
  .cfu-file-input { display: none; }
  .cfu-file-picked { font-size: 12px; color: var(--ink-700); margin-top: -10px; margin-bottom: var(--gap); }

  .cfu-stat-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-bottom: var(--gap); }
  .cfu-stat { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 12px; text-align: center; border-left: 3px solid var(--line); box-shadow: var(--sh-sm); }
  .cfu-stat.ok { border-left-color: var(--green); }
  .cfu-stat.warn { border-left-color: var(--amber); }
  .cfu-stat.bad { border-left-color: var(--red); }
  .cfu-stat.neutral { border-left-color: var(--slate); }
  .cfu-stat-val { font-size: 22px; font-weight: 700; line-height: 1; margin-bottom: 6px; letter-spacing: -.3px; }
  .cfu-stat.ok .cfu-stat-val { color: var(--green); }
  .cfu-stat.warn .cfu-stat-val { color: var(--amber); }
  .cfu-stat.bad .cfu-stat-val { color: var(--red); }
  .cfu-stat.neutral .cfu-stat-val { color: var(--ink); }
  .cfu-stat-lbl { font-size: 10px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; }

  .cfu-table-section { margin-bottom: 16px; width: 100%; }
  .cfu-table-label { font-size: 12.5px; font-weight: 600; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; color: var(--ink); }
  .cfu-table-label.bad { color: var(--red); }
  .cfu-table-label.warn { color: var(--amber); }
  .cfu-scroll { max-height: 280px; overflow-y: auto; overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  .cfu-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.cfu-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.cfu-tbl thead th { background: var(--accent-dk); color: #fff; padding: 9px 12px; text-align: left; position: sticky; top: 0; z-index: 5; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; white-space: nowrap; }
  table.cfu-tbl td { padding: 8px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); }
  table.cfu-tbl tbody tr:hover { background: var(--canvas-alt); }
  table.cfu-tbl tr.bad-row td { background: var(--red-tint); }
  table.cfu-tbl tr.warn-row td { background: var(--amber-tint); }

  .cfu-actions { display: flex; gap: 10px; flex-wrap: wrap; padding: 12px 18px; border-top: 1px solid var(--line-soft); background: var(--canvas-alt); }
  .cfu-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); transition: all .15s; display: inline-flex; align-items: center; gap: 6px; background: var(--surface); color: var(--ink-700); }
  .cfu-btn-primary { background: var(--ink); color: #fff; border-color: var(--ink); }
  .cfu-btn-primary:hover { background: var(--accent-dk); }
  .cfu-btn-primary:disabled { opacity: .5; cursor: not-allowed; }
  .cfu-btn-outline { background: var(--surface); color: var(--ink-500); border: 1px solid var(--line); }
  .cfu-btn-outline:hover { background: var(--canvas-alt); }

  .cfu-progress { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 18px 22px; margin-bottom: var(--gap); box-shadow: var(--sh-sm); }
  .cfu-progress-top { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; }
  .cfu-progress-spin { width: 18px; height: 18px; border: 2.5px solid var(--line); border-top-color: var(--ink); border-radius: 50%; animation: cfu-spin .7s linear infinite; }
  @keyframes cfu-spin { to { transform: rotate(360deg); } }
  .cfu-progress-label { font-size: 13px; font-weight: 600; color: var(--ink-700); }
  .cfu-progress-track { background: var(--canvas-alt); border-radius: 8px; height: 6px; overflow: hidden; }
  .cfu-progress-fill { height: 100%; border-radius: 8px; background: var(--ink); width: 55%; animation: cfu-indeterminate 1.4s ease-in-out infinite; }
  @keyframes cfu-indeterminate { 0% { margin-left: -55%; } 100% { margin-left: 100%; } }

  .cfu-history-tbl-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); margin: 0 18px 18px; }
  .cfu-history-tbl-wrap table.cfu-history-tbl { min-width: 760px; }
  table.cfu-history-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.cfu-history-tbl thead th { background: var(--accent-dk); color: #fff; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; padding: 9px 12px; text-align: left; white-space: nowrap; }
  table.cfu-history-tbl td { padding: 10px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); }
  table.cfu-history-tbl tbody tr:hover { background: var(--canvas-alt); }
  .cfu-badge { display: inline-block; padding: 2px 8px; border-radius: var(--r-sm); font-size: 10.5px; font-weight: 600; }
  .cfu-badge-ok { background: var(--green-tint); color: var(--green); border: 1px solid var(--green-line); }
  .cfu-badge-warn { background: var(--amber-tint); color: var(--amber); border: 1px solid var(--amber-line); }
  .cfu-badge-bad { background: var(--red-tint); color: var(--red); border: 1px solid var(--red-line); }
  .cfu-badge-blue { background: var(--slate-tint); color: var(--ink-500); border: 1px solid var(--slate-line); }

  /* DataTables overrides to match the design tokens above */
  .cfu-card-body .dataTables_wrapper, .cfu-table-section .dataTables_wrapper { font-family: inherit; }
  .cfu-card-body .dataTables_length, .cfu-card-body .dataTables_filter,
  .cfu-table-section .dataTables_length, .cfu-table-section .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--ink-500); }
  .cfu-card-body .dataTables_filter input, .cfu-card-body .dataTables_length select,
  .cfu-table-section .dataTables_filter input, .cfu-table-section .dataTables_length select {
    border: 1px solid var(--line); border-radius: var(--r-sm); padding: 4px 8px; font-size: 12px; outline: none;
  }
  .cfu-card-body .dataTables_info, .cfu-card-body .dataTables_paginate,
  .cfu-table-section .dataTables_info, .cfu-table-section .dataTables_paginate { padding: 8px 2px; font-size: 11.5px; color: var(--ink-500); }
  .paginate_button {
    display: inline-flex; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: var(--r-sm); border: 1px solid var(--line) !important; background: var(--surface) !important;
    font-size: 11.5px; color: var(--ink-700) !important; margin: 0 2px; padding: 0 6px; cursor: pointer;
  }
  .paginate_button.current { background: var(--ink) !important; color: #fff !important; border-color: var(--ink) !important; }
  .paginate_button.disabled { opacity: .35; cursor: not-allowed; }
  table.cfu-history-tbl.dataTable thead th, table.cfu-tbl.dataTable thead th { background: var(--accent-dk) !important; color: #fff !important; }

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
      <div class="cfu-toggle-icon">${icon('chart', 20)}</div>
      <div>
        <div class="cfu-toggle-label">Completed APT Cashflow Excel</div>
        <div class="cfu-toggle-sub">Already classified - validated &amp; imported directly</div>
      </div>
    </div>
    <div class="cfu-toggle" id="cfu-toggle-bank">
      <div class="cfu-toggle-icon">${icon('bank', 20)}</div>
      <div>
        <div class="cfu-toggle-label">Bank Statement</div>
        <div class="cfu-toggle-sub">Raw statement - staged for classification</div>
      </div>
    </div>
  </div>

  <div class="cfu-card" id="cfu-bank-statement-fields" style="display:none">
    <div class="cfu-card-header">
      <div class="cfu-card-header-icon">${icon('bank', 15)}</div>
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
      <div class="cfu-card-header-icon">${icon('settings', 15)}</div>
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
    <span class="cfu-dz-icon">${icon('folder', 36)}</span>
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
        <div class="cfu-card-header-icon">${icon('eye', 15)}</div>
        <div><h3>Import Preview</h3><p>Review before committing to the database</p></div>
      </div>
      <div class="cfu-card-body">
        <div class="cfu-stat-row" id="cfu-stat-row"></div>
        <div id="cfu-sample-tables"></div>
      </div>
      <div class="cfu-actions">
        <button class="cfu-btn cfu-btn-primary" id="cfu-proceed">${icon('upload', 14)} Proceed with Import</button>
        <button class="cfu-btn cfu-btn-outline" id="cfu-cancel">${icon('x', 14)} Cancel</button>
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
      <div class="cfu-card-header-icon">${icon('clock', 15)}</div>
      <div><h3>Recent Imports</h3><p>Every upload batch, with its final counts</p></div>
    </div>
    <div class="cfu-card-body" style="padding:0">
      <div class="cfu-history-tbl-wrap">
        <table class="cfu-history-tbl" id="cfu-history-tbl" style="width:100%">
          <thead><tr>
            <th>Import</th><th>Type</th><th>Status</th><th>When</th>
            <th>Total</th><th>Valid</th><th>Duplicate</th><th>Potential Dup.</th><th>Needs Review</th>
          </tr></thead>
          <tbody id="cfu-history-tbody"><tr><td colspan="9" style="text-align:center;padding:24px;color:var(--ink-500)">Loading…</td></tr></tbody>
        </table>
      </div>
    </div>
  </div>

</div>
`);

let uploadType = 'direct';
let currentImportName = null;
let currentImportType = 'direct';
let bankField, fromField, toField;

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
	bankField = frappe.ui.form.make_control({ df: { fieldtype: 'Link', options: 'Cashflow Bank', label: 'Bank', reqd: 1 }, parent: $(wrapper).find('#cf-bank-field'), render_input: true });
	fromField = frappe.ui.form.make_control({ df: { fieldtype: 'Date', label: 'Statement From' }, parent: $(wrapper).find('#cf-from-field'), render_input: true });
	toField = frappe.ui.form.make_control({ df: { fieldtype: 'Date', label: 'Statement To' }, parent: $(wrapper).find('#cf-to-field'), render_input: true });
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
	if (uploadType === 'bank_statement' && !bankField.get_value()) {
		frappe.msgprint(__('Please select a Bank before uploading a Bank Statement.'));
		return;
	}
	$(wrapper).find('#cfu-file-picked').text(`Selected: ${file.name} (${(file.size / 1024).toFixed(0)} KB)`);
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
	currentImportType = uploadType;
	const args = {
		file_url,
		check_duplicates: $optDup.prop('checked') ? 1 : 0,
		flag_needs_review: $optReview.prop('checked') ? 1 : 0,
	};
	let method = 'endowments.endowments.cashflow_utils.api.preview_direct_excel_import';
	if (uploadType === 'bank_statement') {
		method = 'endowments.endowments.cashflow_utils.api.preview_bank_statement_import';
		args.bank = bankField.get_value();
		args.statement_from = fromField.get_value();
		args.statement_to = toField.get_value();
	}
	frappe.call({
		method,
		args,
		callback: (r) => {
			frappe.dom.unfreeze();
			if (!r.message) return;
			try {
				currentImportName = r.message.import_name;
				renderPreview(r.message.summary, r.message.samples);
			} catch (e) {
				console.error('renderPreview failed', e);
				frappe.msgprint({
					title: __('Preview failed to render'),
					indicator: 'red',
					message: `${__('The import was processed (see Recent Imports below), but the preview screen hit an error')}: ${e.message}`,
				});
			}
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
	const method = currentImportType === 'bank_statement'
		? 'endowments.endowments.cashflow_utils.api.start_bank_statement_import'
		: 'endowments.endowments.cashflow_utils.api.start_direct_excel_import';
	frappe.call({
		method,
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
				const hasErrors = !!s.error_summary;
				frappe.msgprint({
					title: hasErrors ? __('Import Finished With Errors') : __('Import Complete'),
					indicator: hasErrors ? 'red' : 'green',
					message: `${__('Status')}: ${s.status}<br>${__('Total')}: ${s.total_transactions}, ${__('Valid')}: ${s.valid_count}, ${__('Duplicates')}: ${s.duplicate_count}, ${__('Potential Duplicates')}: ${s.potential_duplicate_count}, ${__('Needs Review')}: ${s.needs_review_count}`
						+ (hasErrors ? `<pre style="white-space:pre-wrap;margin-top:10px;color:#b91c1c">${frappe.utils.escape_html(s.error_summary)}</pre>` : ''),
				});
				loadHistory();
				if (!hasErrors) frappe.set_route('List', 'Cashflow', { import_reference: currentImportName });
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
			fields: ['name', 'upload_type', 'status', 'creation', 'total_transactions', 'valid_count', 'duplicate_count', 'potential_duplicate_count', 'needs_review_count', 'error_summary'],
			order_by: 'creation desc',
			limit_page_length: 20,
		},
		callback: (r) => {
			const rows = r.message || [];
			const tbody = $(wrapper).find('#cfu-history-tbody');
			if (!rows.length) {
				tbody.html('<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--ink-500)">No imports yet</td></tr>');
				return;
			}
			tbody.html(rows.map((row) => `
				<tr>
					<td><a href="/app/cashflow-import/${row.name}">${row.name}</a></td>
					<td>${row.upload_type}</td>
					<td>${statusBadge(row.status)}${row.error_summary ? ` <span title="${frappe.utils.escape_html(row.error_summary)}" style="color:#b91c1c;cursor:help">${icon('alert', 13)}</span>` : ''}</td>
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
