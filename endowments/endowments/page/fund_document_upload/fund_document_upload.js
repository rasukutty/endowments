frappe.pages['fund-document-upload'].on_page_load = function(wrapper) {

/* ── Load Inter font from Google Fonts (if not already loaded) ── */
if (!document.getElementById('fdu-inter-font')) {
    $('<link id="fdu-inter-font" rel="stylesheet">')
        .attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap')
        .appendTo('head');
}

/* ── Override Frappe's container constraints for this page ── */
$('<style id="fdu-layout-override">').text(`
  .page-content-wrapper,
  .page-content-wrapper > .container,
  .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="fund-document-upload"] .page-content,
  [data-page-route="fund-document-upload"] .container {
    max-width: 100% !important;
    width: 100% !important;
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
`).appendTo('head');

$('<style id="fdu-styles">').text(`
  /* ── TOKENS ─────────────────────────────────────────── */
  :root {
    --blue:      #3b82f6;
    --blue-md:   #2563eb;
    --blue-dk:   #1d4ed8;
    --blue-lt:   #eff6ff;
    --blue-bd:   #bfdbfe;
    --teal:      #0d9488;
    --teal-lt:   #f0fdfa;
    --teal-bd:   #99f6e4;
    --amber:     #d97706;
    --amber-lt:  #fffbeb;
    --amber-bd:  #fde68a;
    --red:       #dc2626;
    --red-lt:    #fff1f2;
    --red-bd:    #fecaca;
    --green:     #16a34a;
    --green-lt:  #f0fdf4;
    --green-bd:  #bbf7d0;
    --gray-50:   #f9fafb;
    --gray-100:  #f3f4f6;
    --gray-200:  #e5e7eb;
    --gray-300:  #d1d5db;
    --gray-400:  #9ca3af;
    --gray-500:  #6b7280;
    --gray-600:  #4b5563;
    --gray-700:  #374151;
    --gray-800:  #1f2937;
    --gray-900:  #111827;
    --r-sm:  6px;
    --r:     10px;
    --r-lg:  14px;
    --sh-sm: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --sh:    0 4px 12px rgba(0,0,0,.07), 0 1px 3px rgba(0,0,0,.05);
    --sh-md: 0 8px 24px rgba(0,0,0,.09), 0 2px 6px rgba(0,0,0,.05);
    --gap: 24px;
  }

  /* ═══════════════════════════════════════════════════════
     GLOBAL FONT — Inter applied to the whole page
  ═══════════════════════════════════════════════════════ */
  body, body *,
  .frappe-app .page-head, .frappe-app .page-head *,
  .frappe-app .sidebar-menu, .frappe-app .sidebar-menu * {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-rendering: optimizeLegibility;
  }

  /* ═══════════════════════════════════════════════════════
     ROOT WRAPPER — full-width, no max-width restriction
  ═══════════════════════════════════════════════════════ */
  .fdu-wrap {
    width: 100%;
    box-sizing: border-box;
    padding: 24px 32px 64px;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: var(--gray-900);
    background: var(--gray-50);
    min-height: calc(100vh - 60px);
    line-height: 1.5;
  }

  /* ═══════════════════════════════════════════════════════
     PAGE HEADER
  ═══════════════════════════════════════════════════════ */
  .fdu-page-header {
    display: flex; align-items: flex-start; justify-content: space-between;
    margin-bottom: var(--gap); flex-wrap: wrap; gap: 12px;
    padding-bottom: 20px; border-bottom: 1px solid var(--gray-200);
  }
  .fdu-page-title {
    font-size: 24px; font-weight: 800; color: var(--gray-900);
    letter-spacing: -.4px; margin: 0 0 4px; line-height: 1.2;
  }
  .fdu-page-sub { font-size: 13px; color: var(--gray-500); margin: 0; }

  /* ═══════════════════════════════════════════════════════
     DROPZONE — full width
  ═══════════════════════════════════════════════════════ */
  .fdu-dropzone {
    width: 100%; box-sizing: border-box;
    border: 2px dashed var(--gray-300);
    border-radius: var(--r-lg);
    background: #fff;
    padding: 56px 40px;
    text-align: center;
    cursor: pointer;
    margin-bottom: var(--gap);
    transition: all .22s ease;
  }
  .fdu-dropzone:hover {
    border-color: var(--blue);
    background: var(--blue-lt);
    box-shadow: var(--sh);
    transform: translateY(-2px);
  }
  .fdu-dropzone.dragover {
    border-color: var(--teal);
    background: var(--teal-lt);
    box-shadow: 0 8px 24px rgba(13,148,136,.15);
    transform: translateY(-2px);
  }
  .fdu-dz-icon {
    font-size: 48px; display: block; margin-bottom: 16px;
    transition: transform .22s;
  }
  .fdu-dropzone:hover .fdu-dz-icon { transform: scale(1.1) translateY(-4px); }
  .fdu-dz-title {
    font-size: 17px; font-weight: 700; color: var(--gray-700); margin-bottom: 6px;
  }
  .fdu-dz-title span { color: var(--blue-md); }
  .fdu-dz-sub { font-size: 13px; color: var(--gray-400); margin-bottom: 18px; }
  .fdu-dz-chips { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
  .fdu-dz-chip {
    padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 600;
    background: var(--gray-50); color: var(--gray-500); border: 1.5px solid var(--gray-200);
  }
  .fdu-file-input { display: none; }

  /* ═══════════════════════════════════════════════════════
     PARSE LOADER — shown while filenames are being analysed
  ═══════════════════════════════════════════════════════ */
  .fdu-parse-loader {
    display: none; align-items: center; gap: 16px;
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 20px 26px;
    margin-bottom: var(--gap); box-shadow: var(--sh-sm);
    width: 100%; box-sizing: border-box;
  }
  .fdu-parse-loader.active { display: flex; }
  .fdu-parse-spin {
    width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
    border: 3px solid var(--blue-bd);
    border-top-color: var(--blue-md);
    animation: fduSpin .7s linear infinite;
  }
  @keyframes fduSpin { to { transform: rotate(360deg); } }
  .fdu-parse-info { flex: 1; }
  .fdu-parse-title {
    font-size: 14px; font-weight: 700; color: var(--gray-800); margin-bottom: 3px;
  }
  .fdu-parse-sub { font-size: 12px; color: var(--gray-500); }
  .fdu-parse-count {
    font-size: 22px; font-weight: 800; color: var(--blue-md); min-width: 52px; text-align: right;
  }

  /* ═══════════════════════════════════════════════════════
     PROGRESS — full width
  ═══════════════════════════════════════════════════════ */
  .fdu-progress {
    display: none; background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 22px 26px;
    margin-bottom: var(--gap); box-shadow: var(--sh-sm);
    width: 100%; box-sizing: border-box;
  }
  .fdu-progress-top { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  .fdu-progress-spin {
    width: 20px; height: 20px; border: 2.5px solid var(--gray-200);
    border-top-color: var(--blue-md); border-radius: 50%;
    animation: fdu-spin .7s linear infinite; flex-shrink: 0;
  }
  @keyframes fdu-spin { to { transform: rotate(360deg); } }
  .fdu-progress-label { font-size: 14px; font-weight: 600; color: var(--gray-700); }
  .fdu-progress-track {
    background: var(--gray-100); border-radius: 8px; height: 10px; overflow: hidden;
  }
  .fdu-progress-fill {
    height: 100%; border-radius: 8px;
    background: linear-gradient(90deg, var(--blue-md), var(--blue));
    transition: width .35s ease; width: 0%;
  }
  .fdu-progress-pct { font-size: 12px; color: var(--gray-400); margin-top: 8px; text-align: right; }

  /* ═══════════════════════════════════════════════════════
     CARDS — full width
  ═══════════════════════════════════════════════════════ */
  .fdu-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); box-shadow: var(--sh-sm);
    margin-bottom: var(--gap); overflow: hidden; display: none;
    width: 100%; box-sizing: border-box;
  }
  .fdu-card-header {
    padding: 18px 24px; border-bottom: 1.5px solid var(--gray-100);
    display: flex; align-items: center; gap: 14px; background: var(--gray-50);
  }
  .fdu-card-header-icon {
    width: 42px; height: 42px; border-radius: 10px; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center; font-size: 20px;
  }
  .fdu-card-header-icon.blue  { background: var(--blue-lt);  border: 1px solid var(--blue-bd);  }
  .fdu-card-header-icon.green { background: var(--green-lt); border: 1px solid var(--green-bd); }
  .fdu-card-header h3 { font-size: 15px; font-weight: 700; color: var(--gray-900); margin: 0 0 3px; }
  .fdu-card-header p  { font-size: 12px; color: var(--gray-500); margin: 0; }
  .fdu-card-body { padding: 24px; }

  /* ═══════════════════════════════════════════════════════
     STAT ROW — 4 equal cards, full width
  ═══════════════════════════════════════════════════════ */
  .fdu-stat-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: var(--gap);
    margin-bottom: var(--gap);
    width: 100%;
  }
  .fdu-stat {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 20px 22px;
    text-align: center; border-top: 3px solid transparent;
    box-shadow: var(--sh-sm); transition: box-shadow .18s, transform .18s;
  }
  .fdu-stat:hover { box-shadow: var(--sh-md); transform: translateY(-2px); }
  .fdu-stat.ok      { border-top-color: var(--green); }
  .fdu-stat.warn    { border-top-color: var(--amber); }
  .fdu-stat.bad     { border-top-color: var(--red);   }
  .fdu-stat.neutral { border-top-color: var(--blue);  }
  .fdu-stat-val { font-size: 32px; font-weight: 800; line-height: 1; margin-bottom: 6px; letter-spacing: -.5px; }
  .fdu-stat.ok      .fdu-stat-val { color: var(--green); }
  .fdu-stat.warn    .fdu-stat-val { color: var(--amber); }
  .fdu-stat.bad     .fdu-stat-val { color: var(--red);   }
  .fdu-stat.neutral .fdu-stat-val { color: var(--blue-md); }
  .fdu-stat-lbl {
    font-size: 11px; font-weight: 700; color: var(--gray-500);
    text-transform: uppercase; letter-spacing: .5px;
  }

  /* ═══════════════════════════════════════════════════════
     TABLES — full width
  ═══════════════════════════════════════════════════════ */
  .fdu-table-section { margin-bottom: 20px; width: 100%; }
  .fdu-table-label {
    font-size: 13.5px; font-weight: 700; margin-bottom: 10px;
    display: flex; align-items: center; gap: 8px;
  }
  .fdu-table-label.ok  { color: var(--green); }
  .fdu-table-label.bad { color: var(--red);   }
  .fdu-scroll {
    max-height: 320px; overflow-y: auto; overflow-x: auto;
    border: 1.5px solid var(--gray-200); border-radius: var(--r);
    width: 100%;
  }
  table.fdu-tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.fdu-tbl thead th {
    background: var(--gray-700); color: #fff; padding: 11px 14px;
    text-align: left; position: sticky; top: 0; z-index: 5;
    font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .4px;
    white-space: nowrap;
  }
  table.fdu-tbl td { padding: 10px 14px; border-bottom: 1px solid var(--gray-100); color: var(--gray-700); }
  table.fdu-tbl tbody tr:last-child td { border-bottom: none; }
  table.fdu-tbl tbody tr:hover { background: var(--gray-50); }
  table.fdu-tbl tr.valid-row   td { background: #f0fdf4; }
  table.fdu-tbl tr.invalid-row td { background: #fff1f2; }
  table.fdu-tbl tr.valid-row:hover   td { background: #dcfce7; }
  table.fdu-tbl tr.invalid-row:hover td { background: #fecaca; }
  .fdu-badge {
    display: inline-block; padding: 3px 10px; border-radius: 12px;
    font-size: 11px; font-weight: 700;
  }
  .fdu-badge-ok   { background: var(--green-lt); color: var(--green); border: 1px solid var(--green-bd); }
  .fdu-badge-bad  { background: var(--red-lt);   color: var(--red);   border: 1px solid var(--red-bd);   }
  .fdu-badge-warn { background: var(--amber-lt); color: var(--amber); border: 1px solid var(--amber-bd); }

  /* ═══════════════════════════════════════════════════════
     CATEGORY TABLE
  ═══════════════════════════════════════════════════════ */
  .fdu-cat-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .fdu-cat-table th {
    background: var(--gray-50); color: var(--gray-600);
    font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px;
    padding: 10px 16px; text-align: left; border-bottom: 1.5px solid var(--gray-200);
  }
  .fdu-cat-table td { padding: 10px 14px; border-bottom: 1px solid var(--gray-100); }
  .fdu-cat-table tbody tr:last-child td { border-bottom: none; }
  .fdu-cat-table tbody tr:hover td { background: var(--gray-50); }
  .fdu-cat-table input {
    width: 100%; border: 1.5px solid var(--gray-200); border-radius: var(--r-sm);
    padding: 8px 12px; font-size: 13px; color: var(--gray-700); background: var(--gray-50);
    box-sizing: border-box; transition: border-color .15s, background .15s;
  }
  .fdu-cat-table input:focus {
    outline: none; border-color: var(--blue-md); background: #fff;
    box-shadow: 0 0 0 3px var(--blue-lt);
  }
  .fdu-code-pill {
    display: inline-block; background: var(--blue-lt); color: var(--blue-md);
    border: 1px solid var(--blue-bd); border-radius: 5px;
    padding: 4px 12px; font-size: 12px; font-weight: 700;
  }

  /* ═══════════════════════════════════════════════════════
     BUTTONS
  ═══════════════════════════════════════════════════════ */
  .fdu-actions {
    display: flex; gap: 10px; flex-wrap: wrap;
    padding: 16px 24px; border-top: 1.5px solid var(--gray-100); background: var(--gray-50);
  }
  .fdu-btn {
    padding: 9px 22px; border-radius: var(--r-sm);
    font-size: 13px; font-weight: 600; cursor: pointer; border: none;
    transition: all .15s; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;
  }
  .fdu-btn-primary {
    background: var(--blue-md); color: #fff;
    box-shadow: 0 2px 6px rgba(37,99,235,.25);
  }
  .fdu-btn-primary:hover { background: var(--blue-dk); }
  .fdu-btn-primary:disabled { opacity: .5; cursor: not-allowed; }
  .fdu-btn-success {
    background: var(--green); color: #fff;
    box-shadow: 0 2px 6px rgba(22,163,74,.25);
  }
  .fdu-btn-success:hover { background: #15803d; }
  .fdu-btn-success:disabled { opacity: .5; cursor: not-allowed; }
  .fdu-btn-outline {
    background: #fff; color: var(--gray-600); border: 1.5px solid var(--gray-300);
  }
  .fdu-btn-outline:hover { background: var(--gray-50); }
  .fdu-btn-amber {
    background: var(--amber-lt); color: var(--amber); border: 1.5px solid var(--amber-bd);
  }
  .fdu-btn-amber:hover { background: #fef3c7; }

  /* ═══════════════════════════════════════════════════════
     UPLOAD HISTORY — session cards
  ═══════════════════════════════════════════════════════ */
  /* ── Upload History — compact table ─────────────────── */
  .fdu-history-wrap { width: 100%; margin-top: var(--gap); }
  .fdu-history-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); box-shadow: var(--sh-sm); overflow: hidden;
  }
  .fdu-history-card-hdr {
    display: flex; align-items: center; justify-content: space-between;
    padding: 14px 20px; border-bottom: 1.5px solid var(--gray-100);
    background: var(--gray-50); flex-wrap: wrap; gap: 10px;
  }
  .fdu-history-card-title {
    font-size: 14px; font-weight: 700; color: var(--gray-900);
    display: flex; align-items: center; gap: 8px;
  }
  .fdu-history-sub { font-size: 12px; color: var(--gray-400); }
  .fdu-refresh-btn {
    padding: 6px 14px; border-radius: var(--r-sm);
    font-size: 12px; font-weight: 600; cursor: pointer;
    background: #fff; color: var(--gray-600);
    border: 1.5px solid var(--gray-300); transition: all .12s;
    display: inline-flex; align-items: center; gap: 5px;
  }
  .fdu-refresh-btn:hover { background: var(--gray-50); border-color: var(--gray-400); }
  /* Table */
  .fdu-history-tbl-wrap { overflow-x: auto; }
  table.fdu-history-tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.fdu-history-tbl thead th {
    background: var(--gray-50); color: var(--gray-600);
    font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px;
    padding: 10px 14px; text-align: left; white-space: nowrap;
    border-bottom: 1.5px solid var(--gray-200);
  }
  table.fdu-history-tbl thead th.num { text-align: center; }
  table.fdu-history-tbl tbody tr { border-bottom: 1px solid var(--gray-100); transition: background .1s; }
  table.fdu-history-tbl tbody tr:last-child { border-bottom: none; }
  table.fdu-history-tbl tbody tr:hover { background: var(--gray-50); }
  table.fdu-history-tbl td { padding: 11px 14px; vertical-align: middle; color: var(--gray-700); }
  table.fdu-history-tbl td.num { text-align: center; }
  /* Avatar */
  .fdu-h-avatar {
    width: 28px; height: 28px; border-radius: 50%;
    background: linear-gradient(135deg, var(--blue-md), #60a5fa);
    color: #fff; font-size: 11px; font-weight: 800;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .fdu-h-user { display: flex; align-items: center; gap: 8px; }
  .fdu-h-name  { font-weight: 600; color: var(--gray-900); font-size: 13px; }
  .fdu-h-email { font-size: 11px; color: var(--gray-400); }
  /* Stat badges in table */
  .fdu-h-num {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 28px; height: 24px; border-radius: 6px;
    font-size: 13px; font-weight: 800; padding: 0 6px;
  }
  .fdu-h-num.total  { background: var(--blue-lt);  color: var(--blue-md); }
  .fdu-h-num.clean  { background: var(--green-lt); color: var(--green);   }
  .fdu-h-num.review { background: var(--amber-lt); color: var(--amber);   }
  .fdu-h-num.funds  { background: var(--violet-lt);color: var(--violet);  }
  /* Small chips */
  .fdu-chip-xs {
    display: inline-block; font-size: 10px; font-weight: 600;
    padding: 2px 7px; border-radius: 10px; margin: 1px;
    background: var(--gray-100); color: var(--gray-600);
  }
  .fdu-chip-xs.fund { background: #eff6ff; color: var(--blue-md); }
  .fdu-chip-xs.cat  { background: #f5f3ff; color: var(--violet);  }
  .fdu-chip-xs.fy   { background: var(--teal-lt); color: var(--teal); }
  /* Empty state */
  .fdu-history-empty {
    text-align: center; padding: 48px 20px; color: var(--gray-400); font-size: 13px;
  }
  .fdu-history-empty-icon { font-size: 36px; display: block; margin-bottom: 8px; }

  /* ── DataTables overrides — match our Inter/blue design ── */
  #fdu-history-tbl_wrapper {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  }
  /* Top controls: length + search */
  .fdu-history-card .dataTables_wrapper .dataTables_length,
  .fdu-history-card .dataTables_wrapper .dataTables_filter {
    padding: 12px 16px;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_length {
    float: left;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_filter {
    float: right;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_length label,
  .fdu-history-card .dataTables_wrapper .dataTables_filter label {
    font-size: 12.5px; font-weight: 500; color: var(--gray-600);
    display: flex; align-items: center; gap: 8px;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_length select {
    border: 1.5px solid var(--gray-200); border-radius: var(--r-sm);
    padding: 5px 10px; font-size: 12.5px; color: var(--gray-700);
    background: var(--gray-50); outline: none; cursor: pointer;
    font-family: inherit;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_filter input {
    border: 1.5px solid var(--gray-200); border-radius: var(--r-sm);
    padding: 6px 12px; font-size: 12.5px; color: var(--gray-700);
    background: var(--gray-50); outline: none; width: 220px;
    font-family: inherit; transition: border-color .15s;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_filter input:focus {
    border-color: var(--blue); background: #fff;
    box-shadow: 0 0 0 3px var(--blue-lt);
  }
  /* Table itself */
  #fdu-history-tbl.dataTable {
    border-collapse: collapse !important; width: 100% !important;
    font-size: 13px; margin: 0 !important;
  }
  #fdu-history-tbl.dataTable thead th {
    background: var(--gray-50) !important; color: var(--gray-600) !important;
    font-size: 11px !important; font-weight: 700 !important;
    text-transform: uppercase !important; letter-spacing: .5px !important;
    padding: 10px 14px !important; border-bottom: 1.5px solid var(--gray-200) !important;
    border-top: none !important;
  }
  /* Sort indicators — replace DataTables default with our arrows */
  #fdu-history-tbl.dataTable thead th.sorting::after,
  #fdu-history-tbl.dataTable thead th.sorting_asc::after,
  #fdu-history-tbl.dataTable thead th.sorting_desc::after {
    font-size: 10px; opacity: .5; margin-left: 4px;
  }
  #fdu-history-tbl.dataTable thead th.sorting::after        { content: ' ↕'; }
  #fdu-history-tbl.dataTable thead th.sorting_asc::after    { content: ' ↑'; opacity: 1; color: var(--blue-md); }
  #fdu-history-tbl.dataTable thead th.sorting_desc::after   { content: ' ↓'; opacity: 1; color: var(--blue-md); }
  #fdu-history-tbl.dataTable thead th.sorting_asc,
  #fdu-history-tbl.dataTable thead th.sorting_desc { color: var(--blue-md) !important; background: var(--blue-lt) !important; }
  /* Rows */
  #fdu-history-tbl.dataTable tbody tr { border-bottom: 1px solid var(--gray-100); }
  #fdu-history-tbl.dataTable tbody tr:last-child { border-bottom: none; }
  #fdu-history-tbl.dataTable tbody tr:hover td { background: var(--gray-50); }
  #fdu-history-tbl.dataTable tbody td {
    padding: 11px 14px !important; vertical-align: middle !important;
    color: var(--gray-700); border-top: none !important;
  }
  /* Bottom controls: info + pagination */
  .fdu-history-card .dataTables_wrapper .dataTables_info,
  .fdu-history-card .dataTables_wrapper .dataTables_paginate {
    padding: 12px 16px; font-size: 12.5px; color: var(--gray-500);
  }
  .fdu-history-card .dataTables_wrapper .dataTables_paginate {
    float: right;
  }
  .fdu-history-card .dataTables_wrapper .paginate_button {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 32px; height: 32px; border-radius: var(--r-sm);
    border: 1.5px solid var(--gray-200) !important; background: #fff !important;
    font-size: 12px; font-weight: 500; color: var(--gray-600) !important;
    cursor: pointer; margin: 0 2px; padding: 0 8px; transition: all .12s;
  }
  .fdu-history-card .dataTables_wrapper .paginate_button:hover {
    background: var(--gray-100) !important; color: var(--gray-800) !important;
    border-color: var(--gray-300) !important;
  }
  .fdu-history-card .dataTables_wrapper .paginate_button.current {
    background: var(--blue-md) !important; color: #fff !important;
    border-color: var(--blue-md) !important; font-weight: 700;
  }
  .fdu-history-card .dataTables_wrapper .paginate_button.disabled,
  .fdu-history-card .dataTables_wrapper .paginate_button.disabled:hover {
    opacity: .35; cursor: not-allowed; background: #fff !important;
  }
  /* Clear floats */
  .fdu-history-card .dataTables_wrapper::after {
    content: ''; display: table; clear: both;
  }
  .fdu-history-card .dataTables_wrapper .dataTables_length,
  .fdu-history-card .dataTables_wrapper .dataTables_filter,
  .fdu-history-card .dataTables_wrapper .dataTables_info,
  .fdu-history-card .dataTables_wrapper .dataTables_paginate {
    border-top: 1px solid var(--gray-100);
  }
  .fdu-history-card .dataTables_wrapper .dataTables_length,
  .fdu-history-card .dataTables_wrapper .dataTables_filter { border-top: none; border-bottom: 1px solid var(--gray-100); background: var(--gray-50); }

  /* ═══════════════════════════════════════════════════════
     RESPONSIVE
  ═══════════════════════════════════════════════════════ */
  @media (max-width: 1366px) {
    .fdu-wrap { padding: 16px 20px 48px; }
  }
  @media (max-width: 900px) {
    .fdu-stat-row { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 768px) {
    .fdu-wrap { padding: 12px 14px 40px; --gap: 16px; }
    .fdu-dropzone { padding: 40px 20px; }
    .fdu-page-title { font-size: 20px; }
  }
  @media (max-width: 480px) {
    .fdu-stat-row { grid-template-columns: 1fr 1fr; gap: 12px; }
    .fdu-actions { flex-direction: column; }
    .fdu-btn { justify-content: center; }
  }
`).appendTo('head');

/* ── Force parent wrappers to be full-width via JS ── */
$(wrapper).css({ 'max-width': '100%', 'padding': '0' });
$(wrapper).parents('.page-content, .container, .container-fluid').css({
    'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0'
});

const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Document Upload',
    single_column: true
});
page.add_action_item('View Dashboard', () => frappe.set_route('fund-document-dashboard'));

/* Also override after page renders */
setTimeout(() => {
    $(wrapper).parents('.page-content, .container, .container-fluid').css({
        'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0'
    });
}, 100);

page.main.html(`
<div class="fdu-wrap">

  <!-- PAGE HEADER -->
  <div class="fdu-page-header">
    <div>
      <h1 class="fdu-page-title">Upload Fund Documents</h1>
      <p class="fdu-page-sub">Select files — filenames are parsed automatically to extract fund, period, and category.</p>
    </div>
  </div>

  <!-- DROP ZONE -->
  <div class="fdu-dropzone" id="fdu-dropzone">
    <span class="fdu-dz-icon">📁</span>
    <div class="fdu-dz-title"><span>Click to select files</span> or drag and drop here</div>
    <div class="fdu-dz-sub">Quarter is auto-assigned from month · Duplicates are detected automatically</div>
    <div class="fdu-dz-chips">
      <span class="fdu-dz-chip">PDF</span>
      <span class="fdu-dz-chip">XLSX / XLS / XLSM</span>
      <span class="fdu-dz-chip">DOCX</span>
      <span class="fdu-dz-chip">PPTX</span>
      <span class="fdu-dz-chip">CSV</span>
      <span class="fdu-dz-chip">ZIP</span>
    </div>
    <input type="file" id="fdu-file-input" class="fdu-file-input" multiple
      accept=".pdf,.xlsx,.xls,.docx,.pptx,.csv,.msg,.zip,.xlsm">
  </div>

  <!-- PARSE LOADER — visible while filenames are being parsed/validated -->
  <div class="fdu-parse-loader" id="fdu-parse-loader">
    <div class="fdu-parse-spin"></div>
    <div class="fdu-parse-info">
      <div class="fdu-parse-title" id="fdu-parse-title">Analysing filenames…</div>
      <div class="fdu-parse-sub"  id="fdu-parse-sub">Parsing fields and checking for duplicates</div>
    </div>
    <div class="fdu-parse-count" id="fdu-parse-count"></div>
  </div>

  <!-- PROGRESS -->
  <div class="fdu-progress" id="fdu-progress">
    <div class="fdu-progress-top">
      <div class="fdu-progress-spin"></div>
      <div class="fdu-progress-label" id="fdu-progress-label">Uploading…</div>
    </div>
    <div class="fdu-progress-track">
      <div class="fdu-progress-fill" id="fdu-progress-bar"></div>
    </div>
    <div class="fdu-progress-pct" id="fdu-progress-pct">0%</div>
  </div>

  <!-- CATEGORY SETUP -->
  <div class="fdu-card" id="fdu-cat-section">
    <div class="fdu-card-header">
      <div class="fdu-card-header-icon blue">📋</div>
      <div>
        <h3>New Category Codes Found</h3>
        <p>Add English names for these codes (optional but recommended).</p>
      </div>
    </div>
    <div class="fdu-card-body">
      <table class="fdu-cat-table">
        <thead><tr><th>Code</th><th>English Name</th></tr></thead>
        <tbody id="fdu-cat-tbody"></tbody>
      </table>
    </div>
    <div class="fdu-actions">
      <button class="fdu-btn fdu-btn-primary" id="btn-save-cats">Save & Continue →</button>
    </div>
  </div>

  <!-- PREVIEW SECTION -->
  <div class="fdu-card" id="fdu-preview-section">
    <div class="fdu-card-header">
      <div class="fdu-card-header-icon green">👁</div>
      <div>
        <h3>Upload Preview</h3>
        <p>Review parsed results before importing.</p>
      </div>
    </div>
    <div class="fdu-card-body">

      <!-- Stat cards grid -->
      <div class="fdu-stat-row" id="fdu-summary-bar"></div>

      <!-- Valid files (fully parsed) -->
      <div class="fdu-table-section" id="valid-block">
        <div class="fdu-table-label ok" id="valid-title"></div>
        <div class="fdu-scroll">
          <table class="fdu-tbl">
            <thead><tr>
              <th>Filename</th><th>Status</th><th>Asset Class</th><th>Sub Asset Class</th>
              <th>Fund Name</th><th>FY</th><th>Quarter</th><th>Month</th><th>Category</th><th>File Ref</th>
            </tr></thead>
            <tbody id="fdu-valid-tbody"></tbody>
          </table>
        </div>
      </div>

      <!-- Needs Review: missing / invalid fields — full column display -->
      <div class="fdu-table-section" id="review-block" style="margin-top:20px;display:none">
        <div class="fdu-table-label warn" id="review-title"></div>
        <div class="fdu-scroll">
          <table class="fdu-tbl">
            <thead><tr>
              <th>Filename</th><th>Validation Message</th>
              <th>Status</th><th>Asset Class</th><th>Sub Asset Class</th>
              <th>Fund Name</th><th>FY</th><th>Month</th><th>Year</th>
              <th>Quarter</th><th>Category</th><th>File Ref</th>
            </tr></thead>
            <tbody id="fdu-review-tbody"></tbody>
          </table>
        </div>
      </div>

      <!-- Duplicates (skipped) — full column display -->
      <div class="fdu-table-section" id="invalid-block" style="margin-top:20px;display:none">
        <div class="fdu-table-label bad" id="invalid-title"></div>
        <div class="fdu-scroll">
          <table class="fdu-tbl">
            <thead><tr>
              <th>Filename</th><th>Validation Message</th>
              <th>Status</th><th>Asset Class</th><th>Sub Asset Class</th>
              <th>Fund Name</th><th>FY</th><th>Month</th><th>Year</th>
              <th>Quarter</th><th>Category</th><th>File Ref</th>
            </tr></thead>
            <tbody id="fdu-invalid-tbody"></tbody>
          </table>
        </div>
      </div>

    </div>
    <div class="fdu-actions">
      <button class="fdu-btn fdu-btn-success" id="btn-import">⬆ Import Valid Files</button>
      <button class="fdu-btn fdu-btn-amber" id="btn-download-rejects" style="display:none">⬇ Download Rejection List</button>
      <button class="fdu-btn fdu-btn-outline" id="btn-reset">✕ Start Over</button>
    </div>
  </div>

  <!-- UPLOAD HISTORY -->
  <div class="fdu-history-wrap" id="fdu-history-wrap">
    <div class="fdu-history-card">
      <div class="fdu-history-card-hdr">
        <div>
          <div class="fdu-history-card-title">🕒 Upload History</div>
          <div class="fdu-history-sub">Grouped by session — who imported, when, and how many files</div>
        </div>
        <button class="fdu-refresh-btn" id="btn-refresh-history">↻ Refresh</button>
      </div>
      <div class="fdu-history-tbl-wrap">
        <table id="fdu-history-tbl" class="fdu-history-tbl">
          <thead><tr>
            <th>Uploaded By</th>
            <th>When</th>
            <th class="num">📁 Total</th>
            <th class="num">✅ Clean</th>
            <th class="num">⚠️ Review</th>
            <th class="num">🏦 Funds</th>
            <th>FY Covered</th>
            <th>Funds &amp; Categories</th>
          </tr></thead>
          <tbody id="fdu-history-tbody">
            <tr><td colspan="8" class="fdu-history-empty">
              <span class="fdu-history-empty-icon">⏳</span>Loading…
            </td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>

</div><!-- /.fdu-wrap -->
`);

// ── STATE ────────────────────────────────────────────────────────────────────
let selectedFiles   = [];
let validFiles      = [];
let invalidFiles    = [];
let categoriesFound = [];

// ── FILE SELECTION ───────────────────────────────────────────────────────────
$('#fdu-dropzone').on('click', function(e) {
    if (e.target.id !== 'fdu-file-input') document.getElementById('fdu-file-input').click();
});
$('#fdu-file-input').on('change', function() {
    selectedFiles = Array.from(this.files);
    if (selectedFiles.length) parseAndValidate();
});

const dz = document.getElementById('fdu-dropzone');
dz.addEventListener('dragover',  e => { e.preventDefault(); $(dz).addClass('dragover'); });
dz.addEventListener('dragleave', ()  => $(dz).removeClass('dragover'));
dz.addEventListener('drop', e => {
    e.preventDefault(); $(dz).removeClass('dragover');
    selectedFiles = Array.from(e.dataTransfer.files);
    if (selectedFiles.length) parseAndValidate();
});

// ── PARSE & VALIDATE ─────────────────────────────────────────────────────────
const MONTH_TO_QUARTER = {
    'Jan':'Q4','Feb':'Q4','Mar':'Q4',
    'Apr':'Q1','May':'Q1','Jun':'Q1',
    'Jul':'Q2','Aug':'Q2','Sep':'Q2',
    'Oct':'Q3','Nov':'Q3','Dec':'Q3',
};

function _showParseLoader(title, sub) {
    $('#fdu-parse-loader').addClass('active');
    $('#fdu-parse-title').text(title || 'Analysing filenames…');
    $('#fdu-parse-sub').text(sub   || 'Parsing fields and checking for duplicates');
    $('#fdu-parse-count').text(selectedFiles.length.toLocaleString('en-IN'));
}
function _hideParseLoader() {
    $('#fdu-parse-loader').removeClass('active');
    $('#fdu-parse-count').text('');
}

function parseAndValidate() {
    _showParseLoader(
        `Parsing ${selectedFiles.length.toLocaleString('en-IN')} file${selectedFiles.length !== 1 ? 's' : ''}…`,
        'Extracting fund, period and category from filenames'
    );
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.parse_filenames',
        args: { filenames: JSON.stringify(selectedFiles.map(f => f.name)), assign_quarter: 1 },
        callback: r => {
            const results   = r.message.files;
            categoriesFound = r.message.categories_found;
            validFiles = []; invalidFiles = [];

            // Step 1: auto-derive quarter from month where missing
            results.forEach(p => {
                if (!p.quarter && p.month) {
                    const m = p.month.charAt(0).toUpperCase() + p.month.slice(1).toLowerCase();
                    p.quarter = MONTH_TO_QUARTER[m] || '';
                }
            });

            // Step 2: detect within-batch combination duplicates
            const batchKeys = {};
            results.forEach(p => {
                const key = [
                    p.current_fund_status||'', p.asset_head_shortcode||'',
                    p.sub_head_name||'', p.fund_name||'', p.financial_year||'',
                    p.quarter||'', p.month||'', p.category||'', p.file_reference||'',
                    (p.file_extension||'').toLowerCase()
                ].join('|');
                batchKeys[key] = (batchKeys[key] || 0) + 1;
            });

            // Step 3: check combination uniqueness against DB (single API call)
            _showParseLoader(
                'Checking for duplicates…',
                `Comparing ${results.length.toLocaleString('en-IN')} files against existing records`
            );
            frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.check_duplicate_combinations',
                args: { records: JSON.stringify(results) },
                callback: dr => {
                    const dbDuplicates = new Set(dr.message || []);

                    results.forEach((parsed, i) => {
                        const reasons     = [];
                        const reviewReasons = [];

                        // Combination key for within-batch duplicate check
                        const batchKey = [
                            parsed.current_fund_status||'', parsed.asset_head_shortcode||'',
                            parsed.sub_head_name||'', parsed.fund_name||'', parsed.financial_year||'',
                            parsed.quarter||'', parsed.month||'', parsed.category||'', parsed.file_reference||'',
                            (parsed.file_extension||'').toLowerCase()
                        ].join('|');

                        if (dbDuplicates.has(parsed.original_filename)) {
                            // Duplicate combination already exists in DB
                            reasons.push('Duplicate — a record with the same combination already exists');
                        } else if (batchKeys[batchKey] > 1) {
                            // Duplicate within this upload batch
                            reasons.push('Duplicate — same combination appears multiple times in this batch');
                        } else if (parsed.invalid_combination) {
                            // Invalid Asset Head ↔ Sub Head mapping → import as Needs Review automatically
                            reviewReasons.push(`Invalid mapping: ${parsed.invalid_combination_msg}`);
                        } else {
                            // Core required fields (must have to import at all)
                            if (!parsed.fund_name)      reasons.push('Missing fund name');
                            if (!parsed.financial_year) reasons.push('Missing financial year');
                            if (!parsed.month)          reasons.push('Missing month');
                            if (!parsed.category)       reasons.push('Missing category');

                            // New-format required fields — missing = import as Needs Review
                            if (!parsed.current_fund_status) reviewReasons.push('Missing status');
                            if (!parsed.asset_head_shortcode) reviewReasons.push('Missing asset head');
                            if (!parsed.sub_head_name)        reviewReasons.push('Missing sub head');
                            if (!parsed.file_reference)       reviewReasons.push('Missing file reference');
                        }

                        parsed._reviewReasons = reviewReasons;

                        if (!reasons.length) validFiles.push({ ...parsed, file: selectedFiles[i] });
                        else                 invalidFiles.push({ ...parsed, file: selectedFiles[i], reasons: reasons.join(', ') });
                    });

                    _hideParseLoader();
                    if (categoriesFound.length) showCategorySetup();
                    else                        showPreview();
                }
            });
        }
    });
}

// ── CATEGORY SETUP ───────────────────────────────────────────────────────────
function showCategorySetup() {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
        callback: r => {
            const existing = {};
            (r.message || []).forEach(c => existing[c.category_code] = c.category_name);
            const newCodes = categoriesFound.filter(c => !existing[c] || !existing[c].trim());
            if (!newCodes.length) { showPreview(); return; }
            const tbody = $('#fdu-cat-tbody');
            tbody.empty();
            newCodes.forEach(code => {
                tbody.append(`<tr>
                    <td><span class="fdu-code-pill">${code}</span></td>
                    <td><input type="text" data-code="${code}" placeholder="e.g. Statement of Account" value="${existing[code]||''}"></td>
                </tr>`);
            });
            $('#fdu-cat-section').show();
        }
    });
}

$('#btn-save-cats').on('click', () => {
    const promises = [];
    $('#fdu-cat-tbody input').each(function() {
        const val = $(this).val().trim();
        if (val) promises.push(frappe.call({
            method: 'endowments.endowments.page.fund_document_upload.fund_document_api.create_category',
            args: { category_code: $(this).data('code'), category_name: val },
        }));
    });
    Promise.all(promises).then(() => { $('#fdu-cat-section').hide(); showPreview(); });
});

// ── PREVIEW ──────────────────────────────────────────────────────────────────
function showPreview() {
    // Split valid files into fully-parsed vs needs-review (missing new-format fields)
    const fullyParsed  = validFiles.filter(f => !f._reviewReasons || !f._reviewReasons.length);
    const needsReview  = validFiles.filter(f =>  f._reviewReasons &&  f._reviewReasons.length);
    const dupCount  = invalidFiles.filter(f => f.reasons.includes('Duplicate')).length;
    const nonDupCnt = invalidFiles.filter(f => !f.reasons.includes('Duplicate')).length;
    const reviewCnt = needsReview.length + nonDupCnt;

    $('#fdu-summary-bar').html(`
      <div class="fdu-stat ok">
        <div class="fdu-stat-val">${fullyParsed.length}</div>
        <div class="fdu-stat-lbl">Fully Parsed</div>
      </div>
      <div class="fdu-stat warn">
        <div class="fdu-stat-val">${reviewCnt}</div>
        <div class="fdu-stat-lbl">Needs Review</div>
      </div>
      <div class="fdu-stat bad">
        <div class="fdu-stat-val">${dupCount}</div>
        <div class="fdu-stat-lbl">Duplicates</div>
      </div>
      <div class="fdu-stat neutral">
        <div class="fdu-stat-val">${selectedFiles.length}</div>
        <div class="fdu-stat-lbl">Total Selected</div>
      </div>
    `);

    // ── Fully parsed (green table) ──────────────────────────────────────────
    $('#valid-title').html(`✅ ${fullyParsed.length} file${fullyParsed.length!==1?'s':''} fully parsed`);
    const vtbody = $('#fdu-valid-tbody');
    vtbody.empty();
    fullyParsed.forEach(f => {
        vtbody.append(`<tr class="valid-row">
            <td title="${f.original_filename}">${f.original_filename}</td>
            <td>${f.current_fund_status||'—'}</td>
            <td>${f.asset_head_shortcode||'—'}</td>
            <td>${f.sub_head_name||'—'}</td>
            <td>${f.fund_name}</td><td>${f.financial_year}</td>
            <td>${f.quarter||''}</td><td>${f.month}</td>
            <td>${f.category||'—'}</td><td>${f.file_reference||'—'}</td>
        </tr>`);
    });

    // ── Helper: build a full-detail row ────────────────────────────────────────
    function _fullRow(f, badgeClass, label) {
        const calYear = f.calendar_year || '—';
        return `<tr class="invalid-row">
            <td title="${f.original_filename}" style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${f.original_filename}</td>
            <td><span class="fdu-badge ${badgeClass}" style="white-space:normal;max-width:280px">${label}</span></td>
            <td>${f.current_fund_status||'—'}</td>
            <td>${f.asset_head_shortcode||'—'}</td>
            <td>${f.sub_head_name||'—'}</td>
            <td>${f.fund_name||'—'}</td>
            <td>${f.financial_year||'—'}</td>
            <td>${f.month||'—'}</td>
            <td>${calYear}</td>
            <td>${f.quarter||'—'}</td>
            <td>${f.category||'—'}</td>
            <td>${f.file_reference||'—'}</td>
        </tr>`;
    }

    // ── Needs Review: missing/invalid fields ────────────────────────────────────
    const nonDupInvalid = invalidFiles.filter(f => !f.reasons.includes('Duplicate'));
    const allReviewFiles = [
        ...needsReview.map(f => ({ ...f, _missingLabel: f._reviewReasons.join(', ') })),
        ...nonDupInvalid.map(f => ({ ...f, _missingLabel: f.reasons })),
    ];
    const reviewTotal = allReviewFiles.length;

    if (reviewTotal) {
        $('#review-title').html(`⚠ ${reviewTotal} file${reviewTotal!==1?'s':''} will import as <b>Needs Review</b>`);
        const rtbody = $('#fdu-review-tbody');
        rtbody.empty();
        allReviewFiles.forEach(f => {
            rtbody.append(_fullRow(f, 'fdu-badge-warn', f._missingLabel));
        });
        $('#review-block').show();
    } else {
        $('#review-block').hide();
    }

    // ── Duplicates (skipped) ───────────────────────────────────────────────────
    const dupFiles = invalidFiles.filter(f => f.reasons.includes('Duplicate'));
    if (dupFiles.length) {
        $('#invalid-title').html(`🚫 ${dupFiles.length} duplicate${dupFiles.length!==1?'s':''} — same combination already exists, will be skipped`);
        const itbody = $('#fdu-invalid-tbody');
        itbody.empty();
        dupFiles.forEach(f => {
            itbody.append(_fullRow(f, 'fdu-badge-bad', f.reasons));
        });
        $('#invalid-block').show();
        $('#btn-download-rejects').show();
    } else {
        $('#invalid-block').hide();
        $('#btn-download-rejects').hide();
    }
    $('#fdu-preview-section').show();
}

// ── IMPORT ───────────────────────────────────────────────────────────────────
$('#btn-import').on('click', async () => {
    const allFilesToUpload = [
        ...validFiles,
        ...invalidFiles.filter(f => !f.reasons.includes('Duplicate')),
    ];
    if (!allFilesToUpload.length) {
        frappe.msgprint({ title: 'Nothing to import', message: 'All files are duplicates, invalid, or skipped.', indicator: 'orange' });
        return;
    }

    $('#btn-import').prop('disabled', true).text('Uploading…');
    $('#fdu-progress').show();

    const records = new Array(allFilesToUpload.length);
    const total   = allFilesToUpload.length;
    const BATCH   = 20;
    let completed = 0;

    for (let start = 0; start < total; start += BATCH) {
        const batch = allFilesToUpload.slice(start, start + BATCH);
        await Promise.all(batch.map(async (item, bi) => {
            const idx = start + bi;
            try {
                const fd = new FormData();
                fd.append('file', item.file, item.file.name);
                fd.append('is_private', '1');
                const resp   = await fetch('/api/method/upload_file', {
                    method: 'POST',
                    headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token },
                    body: fd
                });
                const result = await resp.json();
                const fileUrl = result.message?.file_url || result.message?.file_name || '';
                // parseable=0 if: core fields missing (reasons), OR new-format fields missing (_reviewReasons)
                const isFullyParsed = !item.reasons && (!item._reviewReasons || !item._reviewReasons.length);
                records[idx] = { ...item, file_url: fileUrl, file: undefined, parseable: isFullyParsed ? 1 : 0 };
            } catch(e) {
                records[idx] = { ...item, file_url: '', file: undefined };
            }
            completed++;
            setProgress(Math.round((completed / total) * 85), `Uploading ${completed} of ${total}…`);
        }));
    }

    setProgress(90, 'Saving records…');
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.save_fund_documents',
        args: { records: JSON.stringify(records) },
        callback: r => {
            setProgress(100, 'Done!');
            setTimeout(() => $('#fdu-progress').hide(), 1200);
            const saved  = r.message.saved;
            const errors = r.message.errors || [];
            frappe.msgprint({
                title: 'Import Complete',
                message: `✅ ${saved} records saved.${errors.length ? ' ⚠ ' + errors.length + ' errors.' : ''}`,
                indicator: errors.length ? 'orange' : 'green'
            });
            $('#btn-import').prop('disabled', false).text('⬆ Import Valid Files');
            $('#fdu-preview-section').hide();
            reset();
        }
    });
});

// ── DOWNLOAD REJECTS ─────────────────────────────────────────────────────────

$('#btn-download-rejects').on('click', () => {
    const cols = ['original_filename','reasons','current_fund_status','asset_head_shortcode','sub_head_name','fund_name','financial_year','month','calendar_year','quarter','category','file_reference'];
    const csv  = [cols.join(','), ...invalidFiles.map(f => cols.map(c => `"${(f[c]||'').toString().replace(/"/g,'""')}"`).join(','))].join('\n');
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'rejected_files.csv';
    a.click();
});

// ── HELPERS ──────────────────────────────────────────────────────────────────
function setProgress(pct, label) {
    $('#fdu-progress-bar').css('width', pct + '%');
    $('#fdu-progress-label').text(label);
    $('#fdu-progress-pct').text(pct + '%');
}

function reset() {
    selectedFiles = []; validFiles = []; invalidFiles = []; categoriesFound = [];
    _hideParseLoader();
    $('#fdu-file-input').val('');
}

$('#btn-reset').on('click', () => {
    reset();
    $('#fdu-cat-section, #fdu-preview-section').hide();
    $('#review-block, #invalid-block').hide();
    $('#fdu-review-tbody, #fdu-mapping-tbody, #fdu-invalid-tbody, #fdu-valid-tbody').empty();
});

// ── DATATABLES LOADER ────────────────────────────────────────────────────────
let _dtHistory = null;

function loadDataTablesCDN() {
    return new Promise(resolve => {
        if ($.fn && $.fn.DataTable) { resolve(); return; }
        // CSS
        if (!document.getElementById('fdu-dt-css')) {
            $('<link id="fdu-dt-css" rel="stylesheet">')
                .attr('href', 'https://cdn.datatables.net/1.13.7/css/jquery.dataTables.min.css')
                .appendTo('head');
        }
        // JS
        const s = document.createElement('script');
        s.src = 'https://cdn.datatables.net/1.13.7/js/jquery.dataTables.min.js';
        s.onload = resolve;
        s.onerror = resolve; // Fail gracefully — table still works without DT
        document.head.appendChild(s);
    });
}

async function initHistoryDataTable() {
    await loadDataTablesCDN();
    if (!$.fn || !$.fn.DataTable) return; // CDN unavailable

    if (_dtHistory) { _dtHistory.destroy(); _dtHistory = null; }

    _dtHistory = $('#fdu-history-tbl').DataTable({
        pageLength: 10,
        lengthMenu: [[5, 10, 25, -1], ['5', '10', '25', 'All']],
        order: [[1, 'desc']], // Sort by When descending
        autoWidth: false,
        language: {
            search:          '',
            searchPlaceholder: '🔍  Search sessions…',
            lengthMenu:      'Show _MENU_ sessions',
            info:            'Showing _START_–_END_ of _TOTAL_ sessions',
            infoEmpty:       'No sessions',
            infoFiltered:    '(filtered from _MAX_)',
            emptyTable:      'No upload sessions found',
            zeroRecords:     'No matching sessions',
            paginate: { first: '«', last: '»', next: '›', previous: '‹' }
        },
        columnDefs: [
            // Numeric sort for stat columns (strip HTML, sort by text = number)
            { type: 'num', targets: [2, 3, 4, 5] },
            // Not orderable: FY chips + Fund/Category chips columns
            { orderable: false, targets: [6, 7] },
            // Not searchable: stat badge columns
            { searchable: false, targets: [2, 3, 4, 5] },
        ]
    });
}

// ── UPLOAD HISTORY — session-based ──────────────────────────────────────────
const SESSION_GAP_MS = 15 * 60 * 1000; // 15 min gap = new session

function loadUploadHistory() {
    const tbody = document.getElementById('fdu-history-tbody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="fdu-history-empty"><span class="fdu-history-empty-icon">⏳</span>Loading…</td></tr>`;

    frappe.call({
        method: 'frappe.client.get_list',
        args: {
            doctype: 'Fund Document',
            fields: ['name','original_filename','current_fund_status','asset_head','sub_head',
                     'fund_name','financial_year','quarter','category','file_extension','parseable','creation','owner'],
            limit_page_length: 0,
            order_by: 'creation asc'
        },
        callback: r => renderUploadSessions(r.message || [])
    });
}

function groupIntoSessions(rows) {
    // rows arrive sorted creation asc
    const sessions = [];
    let cur = null;

    rows.forEach(row => {
        const t = new Date(row.creation).getTime();
        if (!cur || row.owner !== cur.owner || (t - cur.lastMs) > SESSION_GAP_MS) {
            cur = { owner: row.owner, startTs: row.creation, lastMs: t, docs: [] };
            sessions.push(cur);
        }
        cur.lastMs = t;
        cur.docs.push(row);
    });

    return sessions.reverse(); // most recent first
}

function renderUploadSessions(rows) {
    const tbody = document.getElementById('fdu-history-tbody');

    if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="8" class="fdu-history-empty">
            <span class="fdu-history-empty-icon">📭</span>
            No upload sessions yet. Start by dragging files above.
        </td></tr>`;
        return;
    }

    const sessions = groupIntoSessions(rows);

    const formatDate = ts => {
        const d    = new Date(ts);
        const now  = new Date();
        const ms   = now - d;
        const h    = ms / 3600000;
        const days = ms / 86400000;
        const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

        if (ms  < 60000) return 'Just now';
        if (h   < 1)     return `${Math.floor(ms/60000)}m ago`;
        if (h   < 24)    return `${Math.floor(h)}h ago · ${time}`;
        if (days < 2)    return `Yesterday · ${time}`;
        if (days < 7)    return d.toLocaleDateString('en-IN', { weekday: 'short' }) + ` · ${time}`;
        return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ` · ${time}`;
    };

    const avatarLetter = email => ((email||'').split('@')[0][0]||'?').toUpperCase();
    const displayName  = email => {
        const n = (email||'').split('@')[0];
        return n.replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    };

    tbody.innerHTML = sessions.map(s => {
        const clean  = s.docs.filter(d => d.parseable).length;
        const review = s.docs.length - clean;
        const funds  = [...new Set(s.docs.map(d => d.fund_name).filter(Boolean))];
        const cats   = [...new Set(s.docs.map(d => d.category).filter(Boolean))];
        const fys    = [...new Set(s.docs.map(d => d.financial_year).filter(Boolean))].sort().reverse();

        const fyChips = fys.slice(0,3).map(f =>
            `<span class="fdu-chip-xs fy">${f}</span>`).join('') +
            (fys.length > 3 ? `<span class="fdu-chip-xs">+${fys.length-3}</span>` : '');

        const fundChips = funds.slice(0,3).map(f =>
            `<span class="fdu-chip-xs fund">${f}</span>`).join('') +
            (funds.length > 3 ? `<span class="fdu-chip-xs">+${funds.length-3}</span>` : '');

        const catChips = cats.slice(0,4).map(c =>
            `<span class="fdu-chip-xs cat">${c}</span>`).join('') +
            (cats.length > 4 ? `<span class="fdu-chip-xs">+${cats.length-4}</span>` : '');

        // Use epoch ms as data-sort so DataTables sorts by real timestamp
        const epochMs = new Date(s.startTs).getTime();

        return `<tr>
          <td>
            <div class="fdu-h-user">
              <div class="fdu-h-avatar">${avatarLetter(s.owner)}</div>
              <div>
                <div class="fdu-h-name">${displayName(s.owner)}</div>
                <div class="fdu-h-email">${s.owner}</div>
              </div>
            </div>
          </td>
          <td data-sort="${epochMs}" style="white-space:nowrap;color:var(--gray-500);font-size:12px">${formatDate(s.startTs)}</td>
          <td class="num" data-sort="${s.docs.length}"><span class="fdu-h-num total">${s.docs.length}</span></td>
          <td class="num" data-sort="${clean}"><span class="fdu-h-num clean">${clean}</span></td>
          <td class="num" data-sort="${review}"><span class="fdu-h-num review">${review}</span></td>
          <td class="num" data-sort="${funds.length}"><span class="fdu-h-num funds">${funds.length}</span></td>
          <td style="white-space:nowrap">${fyChips || '—'}</td>
          <td>
            <div style="display:flex;flex-wrap:wrap;gap:3px;align-items:center">
              ${fundChips}
              ${funds.length && cats.length ? `<span style="color:var(--gray-300);margin:0 3px;font-size:11px">·</span>` : ''}
              ${catChips}
            </div>
          </td>
        </tr>`;
    }).join('');

    // Initialize DataTables after rows are in the DOM
    initHistoryDataTable();
}

// Refresh button
document.getElementById('btn-refresh-history').addEventListener('click', loadUploadHistory);

// Load on page open
loadUploadHistory();

// Auto-refresh after successful import
const _importBtn = document.getElementById('btn-import');
if (_importBtn) {
    new MutationObserver(() => {
        if (_importBtn.textContent.includes('Import Valid')) setTimeout(loadUploadHistory, 1500);
    }).observe(_importBtn, { childList: true, characterData: true, subtree: true });
}

};
