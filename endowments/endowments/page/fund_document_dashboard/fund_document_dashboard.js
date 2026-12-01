frappe.pages['fund-document-dashboard'].on_page_load = function(wrapper) {

/* ── Load Inter font from Google Fonts (if not already loaded) ── */
if (!document.getElementById('fdd-inter-font')) {
    $('<link id="fdd-inter-font" rel="stylesheet">')
        .attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap')
        .appendTo('head');
}

/* ── Override Frappe's container constraints for this page ── */
$('<style id="fdd-layout-override">').text(`
  /* Force the Frappe page content area to be full-width */
  .page-content-wrapper,
  .page-content-wrapper > .container,
  .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="fund-document-dashboard"] .page-content,
  [data-page-route="fund-document-dashboard"] .container {
    max-width: 100% !important;
    width: 100% !important;
    padding-left: 0 !important;
    padding-right: 0 !important;
  }
`).appendTo('head');

$('<style id="fdd-styles">').text(`
  /* ═══════════════════════════════════════════════════════
     DESIGN TOKENS
  ═══════════════════════════════════════════════════════ */
  :root {
    --blue:      #3b82f6;
    --blue-md:   #2563eb;
    --blue-dk:   #1d4ed8;
    --blue-lt:   #eff6ff;
    --blue-bd:   #bfdbfe;
    --teal:      #335FFF;
    --teal-lt:   #f0fdfa;
    --teal-bd:   #99f6e4;
    --violet:    #7c3aed;
    --violet-lt: #f5f3ff;
    --violet-bd: #ddd6fe;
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
    --sh-xs: 0 1px 2px rgba(0,0,0,.05);
    --sh-sm: 0 1px 3px rgba(0,0,0,.06), 0 1px 2px rgba(0,0,0,.04);
    --sh:    0 4px 12px rgba(0,0,0,.07), 0 1px 3px rgba(0,0,0,.05);
    --sh-md: 0 8px 24px rgba(0,0,0,.09), 0 2px 6px rgba(0,0,0,.05);
    --gap:   14px;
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
  .fdd-wrap {
    width: 100%;
    box-sizing: border-box;
    padding: 14px 24px 32px;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: var(--gray-900);
    background: var(--gray-50);
    min-height: calc(100vh - 60px);
    line-height: 1.5;
  }

  /* ═══════════════════════════════════════════════════════
     PAGE HEADER
  ═══════════════════════════════════════════════════════ */
  .fdd-page-header {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 14px; flex-wrap: wrap; gap: 12px;
    padding-bottom: 12px; border-bottom: 1px solid var(--gray-200);
  }
  .fdd-page-title {
    font-size: 20px; font-weight: 800; color: var(--gray-900);
    letter-spacing: -.4px; margin: 0 0 3px; line-height: 1.2;
  }
  .fdd-page-sub { font-size: 13px; color: var(--gray-500); margin: 0; }

  /* ═══════════════════════════════════════════════════════
     KPI GRID — 5 cards, equal width, full row
  ═══════════════════════════════════════════════════════ */
  .fdd-kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: var(--gap);
    margin-bottom: var(--gap);
    width: 100%;
  }
  .fdd-kpi-card {
    background: #fff;
    border: 1px solid var(--gray-200);
    border-radius: var(--r-lg);
    padding: 12px 14px 10px;
    box-shadow: var(--sh-sm);
    border-top: 3px solid transparent;
    transition: box-shadow .2s, transform .2s;
    position: relative; overflow: hidden;
    display: flex; flex-direction: column;
  }
  .fdd-kpi-card:hover { box-shadow: var(--sh-md); transform: translateY(-2px); }
  .fdd-kpi-card.c-blue   { border-top-color: var(--blue); }
  .fdd-kpi-card.c-teal   { border-top-color: var(--teal); }
  .fdd-kpi-card.c-violet { border-top-color: var(--violet); }
  .fdd-kpi-card.c-amber  { border-top-color: var(--amber); }
  .fdd-kpi-card.c-green  { border-top-color: var(--green); }
  .fdd-kpi-card-top {
    display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 8px;
  }
  .fdd-kpi-icon {
    width: 30px; height: 30px; border-radius: 8px;
    display: flex; align-items: center; justify-content: center; font-size: 15px; flex-shrink: 0;
  }
  .c-blue   .fdd-kpi-icon { background: var(--blue-lt);   }
  .c-teal   .fdd-kpi-icon { background: var(--teal-lt);   }
  .c-violet .fdd-kpi-icon { background: var(--violet-lt); }
  .c-amber  .fdd-kpi-icon { background: var(--amber-lt);  }
  .c-green  .fdd-kpi-icon { background: var(--green-lt);  }
  .fdd-kpi-trend {
    font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 20px;
  }
  .fdd-kpi-val {
    font-size: 23px; font-weight: 800; line-height: 1;
    color: var(--gray-900); margin-bottom: 3px; display: block;
    letter-spacing: -.5px;
  }
  .fdd-kpi-val.sm { font-size: 17px; letter-spacing: 0; padding-top: 2px; }
  .fdd-kpi-lbl {
    font-size: 12px; font-weight: 600; color: var(--gray-500);
    text-transform: uppercase; letter-spacing: .6px;
  }
  .fdd-kpi-sub {
    font-size: 11px; color: var(--gray-400); margin-top: 6px;
    display: flex; align-items: center; gap: 4px;
  }
  .fdd-kpi-sub.warn { color: var(--amber); font-weight: 600; }
  .fdd-kpi-sub.ok   { color: var(--green); font-weight: 600; }

  /* ═══════════════════════════════════════════════════════
     SECTION DIVIDER
  ═══════════════════════════════════════════════════════ */
  .fdd-section-label {
    font-size: 11px; font-weight: 700; color: var(--gray-500);
    text-transform: uppercase; letter-spacing: .7px;
    margin-bottom: 12px; display: flex; align-items: center; gap: 8px;
  }
  .fdd-section-label::after {
    content: ''; flex: 1; height: 1px; background: var(--gray-200);
  }

  /* ═══════════════════════════════════════════════════════
     TABS
  ═══════════════════════════════════════════════════════ */
  /* ── TABS — segmented pill control ──────────────────── */
  .fdd-tabs-bar {
    display: flex; gap: 3px;
    background: var(--gray-100);
    border: 1.5px solid var(--gray-200);
    border-radius: var(--r-lg);
    padding: 4px;
    margin-bottom: 14px;
    width: fit-content;
    box-shadow: var(--sh-xs);
  }
  .fdd-tab {
    padding: 6px 16px;
    font-size: 13px; font-weight: 600;
    cursor: pointer; color: var(--gray-500);
    border-radius: var(--r-sm);
    display: inline-flex; align-items: center; gap: 8px;
    transition: all .18s ease;
    background: transparent; border: none;
    white-space: nowrap; outline: none; line-height: 1.4;
    position: relative;
  }
  .fdd-tab:hover {
    color: var(--gray-800);
    background: rgba(255,255,255,.7);
  }
  .fdd-tab.active {
    color: var(--blue-md);
    background: #fff;
    box-shadow: 0 1px 4px rgba(0,0,0,.1), 0 0 0 1px rgba(0,0,0,.04);
    font-weight: 700;
  }
  /* Badge — neutral on inactive, colored + opaque on active */
  .fdd-tab-badge {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 20px; height: 20px; border-radius: 10px;
    font-size: 11px; font-weight: 700; padding: 0 6px;
    background: var(--gray-200); color: var(--gray-500);
    transition: all .18s;
  }
  /* Active tab — badge becomes colored */
  .fdd-tab.active .fdd-tab-badge.teal  { background: var(--teal-lt);  color: var(--teal);   border: 1px solid var(--teal-bd); }
  .fdd-tab.active .fdd-tab-badge.amber { background: var(--amber-lt); color: var(--amber);  border: 1px solid var(--amber-bd); }
  .fdd-tab.active .fdd-tab-badge.blue  { background: var(--blue-lt);  color: var(--blue-md);border: 1px solid var(--blue-bd); }

  /* ═══════════════════════════════════════════════════════
     FILTER BAR — full width
  ═══════════════════════════════════════════════════════ */
  .fdd-filter-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 10px 16px;
    margin-bottom: var(--gap); box-shadow: var(--sh-sm);
    width: 100%; box-sizing: border-box;
  }
  .fdd-filter-row {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 10px;
    width: 100%;
  }
  .fdd-filter-btns-row {
    display: flex; gap: 8px; align-items: center;
    margin-top: 8px; padding-top: 8px;
    border-top: 1px solid var(--gray-100);
  }
  .fdd-filter-group {
    display: flex; flex-direction: column; gap: 5px;
    position: relative; min-width: 0;
  }
  .fdd-filter-group label {
    font-size: 10.5px; font-weight: 700; color: var(--gray-600);
    text-transform: uppercase; letter-spacing: .6px;
  }
  .fdd-ms-trigger {
    border: 1.5px solid var(--gray-200); border-radius: var(--r-sm);
    padding: 8px 28px 8px 11px; font-size: 13px; color: var(--gray-700);
    background: var(--gray-50) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 11 11'%3E%3Cpath fill='%236b7280' d='M5.5 7.5L1 3h9z'/%3E%3C/svg%3E") no-repeat right 9px center;
    cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    user-select: none; transition: all .15s; width: 100%; box-sizing: border-box;
  }
  .fdd-ms-trigger:hover { border-color: var(--blue); background-color: #fff; }
  /* Selected state — blue tint + blue arrow */
  .fdd-ms-trigger.has-sel {
    color: var(--blue-md); font-weight: 600;
    border-color: var(--blue-bd);
    background-color: var(--blue-lt);
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 11 11'%3E%3Cpath fill='%232563eb' d='M5.5 7.5L1 3h9z'/%3E%3C/svg%3E");
  }
  .fdd-ms-trigger.has-sel:hover { background-color: #dbeafe; border-color: var(--blue-md); }
  .fdd-ms-dropdown {
    position: absolute; top: calc(100% + 4px); left: 0; z-index: 1000;
    background: #fff; border: 1.5px solid var(--gray-200);
    border-radius: var(--r); box-shadow: var(--sh-md);
    max-height: 240px; overflow-y: auto; display: none; min-width: 220px;
  }
  .fdd-ms-dropdown.open { display: block; animation: dropFade .13s ease-out; }
  @keyframes dropFade { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:none; } }
  .fdd-ms-item {
    display: flex; align-items: center; gap: 9px;
    padding: 9px 13px; font-size: 13px; cursor: pointer; color: var(--gray-700);
    transition: background .1s;
  }
  .fdd-ms-item:hover { background: var(--blue-lt); }
  .fdd-ms-item input[type=checkbox] { cursor: pointer; flex-shrink: 0; accent-color: var(--blue-md); width:14px; height:14px; }
  .fdd-ms-search {
    width: 100%; border: none; border-bottom: 1.5px solid var(--gray-100);
    padding: 9px 13px; font-size: 13px; outline: none; box-sizing: border-box; color: var(--gray-700);
  }
  .fdd-ms-actions {
    display: flex; align-items: center; gap: 14px;
    padding: 8px 13px; border-bottom: 1.5px solid var(--gray-100);
    position: sticky; top: 0; background: #fff; z-index: 1;
  }
  .fdd-ms-actions button {
    border: none; background: none; cursor: pointer; padding: 0;
    font-size: 12px; font-weight: 700;
  }
  .fdd-ms-selectall { color: var(--blue-md); }
  .fdd-ms-clearall  { color: var(--gray-600); }
  .fdd-ms-actions button:hover { text-decoration: underline; }
  .fdd-filter-btns { display: none; } /* buttons moved to fdd-filter-btns-row */
  .fdd-btn {
    padding: 8px 20px; border-radius: var(--r-sm);
    font-size: 13px; font-weight: 600; cursor: pointer; border: none;
    transition: all .15s; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
  }
  .fdd-btn-primary {
    background: var(--blue-md); color: #fff;
    box-shadow: 0 2px 6px rgba(37,99,235,.25);
  }
  .fdd-btn-primary:hover { background: var(--blue-dk); }
  .fdd-btn-ghost {
    background: #fff; color: var(--gray-600); border: 1.5px solid var(--gray-300);
  }
  .fdd-btn-ghost:hover { background: var(--gray-50); }

  /* ═══════════════════════════════════════════════════════
     CHART STRIP — 3 equal columns, full width
  ═══════════════════════════════════════════════════════ */
  .fdd-chart-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--gap);
    margin-bottom: var(--gap);
    width: 100%;
    align-items: start;
  }
  .fdd-chart-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 14px 16px;
    box-shadow: var(--sh-sm); min-height: 140px;
  }
  .fdd-chart-head {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 10px;
  }
  .fdd-chart-title {
    font-size: 13px; font-weight: 700; color: var(--gray-800);
    display: flex; align-items: center; gap: 7px;
  }
  .fdd-chart-total {
    font-size: 11px; font-weight: 600; color: var(--gray-400);
    background: var(--gray-100); border-radius: 20px; padding: 2px 8px;
  }
  .fdd-bar-group { display: flex; flex-direction: column; gap: 7px; }
  .fdd-bar-row { display: flex; align-items: center; gap: 10px; }
  .fdd-bar-label {
    font-size: 12px; color: var(--gray-600); font-weight: 500;
    min-width: 70px; text-align: right; flex-shrink: 0;
  }
  .fdd-bar-track {
    flex: 1; background: var(--gray-100); border-radius: 6px;
    height: 9px; overflow: hidden; min-width: 0;
  }
  .fdd-bar-fill {
    height: 100%; border-radius: 6px;
    transition: width .6s cubic-bezier(.4,0,.2,1);
  }
  .fdd-bar-fill.blue   { background: linear-gradient(90deg,#2563eb,#60a5fa); }
  .fdd-bar-fill.teal   { background: linear-gradient(90deg,#335FFF,#F5AB00); }
  .fdd-bar-fill.violet { background: linear-gradient(90deg,#7c3aed,#a78bfa); }
  .fdd-bar-count {
    font-size: 12px; font-weight: 700; color: var(--gray-700); min-width: 28px; text-align: right;
  }
  .fdd-chart-empty {
    text-align: center; padding: 32px 0; color: var(--gray-300); font-size: 13px;
  }

  /* ═══════════════════════════════════════════════════════
     RESULTS TABLE — full width
  ═══════════════════════════════════════════════════════ */
  .fdd-table-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); box-shadow: var(--sh-sm);
    overflow: hidden; width: 100%;
  }
  .fdd-table-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 10px 16px; border-bottom: 1.5px solid var(--gray-100);
    flex-wrap: wrap; gap: 12px;
  }
  .fdd-table-title {
    font-size: 15px; font-weight: 700; color: var(--gray-900);
    display: flex; align-items: center; gap: 10px;
  }
  .fdd-count-chip {
    background: var(--blue-lt); color: var(--blue-md); border: 1px solid var(--blue-bd);
    font-size: 11px; font-weight: 700; border-radius: 20px; padding: 2px 10px;
  }
  .fdd-table-actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .fdd-search-wrap { position: relative; }
  .fdd-search-ico {
    position: absolute; left: 10px; top: 50%; transform: translateY(-50%);
    color: var(--gray-400); font-size: 13px; pointer-events: none;
  }
  .fdd-search {
    padding: 8px 14px 8px 34px; border: 1.5px solid var(--gray-200);
    border-radius: var(--r-sm); font-size: 13px; outline: none;
    width: 260px; background: var(--gray-50); color: var(--gray-700);
    transition: border-color .15s, background .15s;
  }
  .fdd-search:focus { border-color: var(--blue); background: #fff; box-shadow: 0 0 0 3px var(--blue-lt); }
  .fdd-table-wrap { overflow-x: auto; width: 100%; }
  table.fdd-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  table.fdd-table thead th {
    background: var(--gray-50); color: var(--gray-600);
    font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px;
    padding: 12px 16px; text-align: left; white-space: nowrap;
    border-bottom: 2px solid var(--gray-200); cursor: pointer; user-select: none;
    transition: background .12s, color .12s;
  }
  table.fdd-table thead th:hover { background: var(--gray-100); color: var(--blue-md); }
  table.fdd-table thead th.sorted { color: var(--blue-md); background: var(--blue-lt); }
  .sort-icon { font-size: 9px; margin-left: 3px; opacity: .4; }
  table.fdd-table thead th.sorted .sort-icon { opacity: 1; }
  table.fdd-table tbody tr { border-bottom: 1px solid var(--gray-100); transition: background .1s; }
  table.fdd-table tbody tr:last-child { border-bottom: none; }
  table.fdd-table tbody tr:hover { background: #f0f7ff; }
  table.fdd-table td { padding: 13px 16px; color: var(--gray-700); white-space: nowrap; }
  td.fund-name {
    font-weight: 600; color: var(--gray-900);
    max-width: 280px; overflow: hidden; text-overflow: ellipsis;
  }
  .fdd-fy-chip {
    display: inline-block; background: var(--blue-lt); color: var(--blue-md);
    border: 1px solid var(--blue-bd); border-radius: 5px; padding: 3px 9px;
    font-size: 11px; font-weight: 700;
  }
  .fdd-qtr-chip {
    display: inline-block; background: var(--teal-lt); color: var(--teal);
    border: 1px solid var(--teal-bd); border-radius: 5px; padding: 3px 9px;
    font-size: 11px; font-weight: 700;
  }
  .fdd-cat-chip {
    display: inline-block; background: var(--violet-lt); color: var(--violet);
    border: 1px solid var(--violet-bd); border-radius: 5px; padding: 3px 9px;
    font-size: 11px; font-weight: 600;
  }
  td.file-link a { color: var(--blue-md); text-decoration: none; font-weight: 500; }
  td.file-link a:hover { text-decoration: underline; }
  td.c-file { text-align: center; width: 56px; }
  td.c-file a { text-decoration: none; cursor: pointer; }
  td.c-file a:hover .fdd-ext { opacity: 0.75; }
  .fdd-ext {
    display: inline-block; padding: 2px 6px; border-radius: 4px;
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    margin-left: 4px; vertical-align: middle;
  }
  td.c-file .fdd-ext { margin-left: 0; }
  .fdd-ext-pdf  { background: #fef2f2; color: var(--red);   border: 1px solid var(--red-bd); }
  .fdd-ext-xlsx,.fdd-ext-xls,.fdd-ext-xlsm
                { background: var(--green-lt); color: var(--green); border: 1px solid var(--green-bd); }
  .fdd-ext-other{ background: var(--gray-100); color: var(--gray-500); border: 1px solid var(--gray-200); }
  .fdd-empty { text-align: center; padding: 72px 20px; color: var(--gray-400); font-size: 14px; }
  .fdd-empty-icon { font-size: 40px; display: block; margin-bottom: 10px; }
  .fdd-pagination {
    display: flex; justify-content: space-between; align-items: center;
    padding: 14px 22px; border-top: 1.5px solid var(--gray-100);
    font-size: 12.5px; color: var(--gray-500); background: var(--gray-50);
    flex-wrap: wrap; gap: 10px;
  }
  .fdd-page-btns { display: flex; gap: 4px; }
  .fdd-page-btn {
    padding: 6px 13px; border: 1.5px solid var(--gray-200);
    border-radius: var(--r-sm); background: #fff; cursor: pointer;
    font-size: 12px; font-weight: 500; color: var(--gray-600); transition: all .12s;
  }
  .fdd-page-btn:hover:not(:disabled) { background: var(--gray-100); border-color: var(--gray-300); }
  .fdd-page-btn:disabled { opacity: .35; cursor: not-allowed; }
  .fdd-page-btn.active { background: var(--blue-md); color: #fff; border-color: var(--blue-md); }

  /* ═══════════════════════════════════════════════════════
     REVIEW v2 — Summary cards
  ═══════════════════════════════════════════════════════ */
  .fdd-rv-cards {
    display: grid; grid-template-columns: repeat(4,1fr);
    gap: var(--gap); margin-bottom: var(--gap);
  }
  .fdd-rv-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 18px 20px; box-shadow: var(--sh-sm);
    border-left: 4px solid var(--gray-300); cursor: pointer;
    transition: box-shadow .15s, transform .15s;
  }
  .fdd-rv-card:hover { box-shadow: var(--sh); transform: translateY(-1px); }
  .fdd-rv-card.rv-active { box-shadow: var(--sh-md); }
  .fdd-rv-card.c-total { border-left-color: var(--gray-400); }
  .fdd-rv-card.c-ready { border-left-color: var(--green);    }
  .fdd-rv-card.c-needs { border-left-color: var(--amber);    }
  .fdd-rv-card.c-sel   { border-left-color: var(--blue-md);  }
  .fdd-rv-card.rv-active.c-total { background: var(--gray-100); }
  .fdd-rv-card.rv-active.c-ready { background: var(--green-lt); }
  .fdd-rv-card.rv-active.c-needs { background: var(--amber-lt); }
  .fdd-rv-card.rv-active.c-sel   { background: var(--blue-lt);  }
  .fdd-rv-card-icon { font-size: 20px; margin-bottom: 10px; display: block; }
  .fdd-rv-card-val  { font-size: 32px; font-weight: 800; line-height: 1; letter-spacing: -.5px; margin-bottom: 5px; }
  .c-total .fdd-rv-card-val { color: var(--gray-800); }
  .c-ready .fdd-rv-card-val { color: var(--green);    }
  .c-needs .fdd-rv-card-val { color: var(--amber);    }
  .c-sel   .fdd-rv-card-val { color: var(--blue-md);  }
  .fdd-rv-card-lbl { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .5px; }
  .fdd-rv-card-sub { font-size: 11px; color: var(--gray-400); margin-top: 4px; }

  /* Controls bar */
  .fdd-rv-controls { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
  .fdd-rv-search-wrap { position: relative; flex: 1; min-width: 220px; }
  .fdd-rv-search-ico {
    position: absolute; left: 11px; top: 50%; transform: translateY(-50%);
    color: var(--gray-400); font-size: 13px; pointer-events: none;
  }
  .fdd-rv-search {
    width: 100%; padding: 9px 13px 9px 34px; border: 1.5px solid var(--gray-200);
    border-radius: var(--r-sm); font-size: 13px; outline: none;
    color: var(--gray-700); background: #fff; box-sizing: border-box; transition: border-color .15s;
  }
  .fdd-rv-search:focus { border-color: var(--blue); box-shadow: 0 0 0 3px var(--blue-lt); }

  /* Bulk action bar */
  .fdd-rv-bulk {
    background: var(--blue-md); border-radius: var(--r-lg);
    padding: 11px 18px; display: flex; align-items: center; gap: 10px;
    margin-bottom: 14px; flex-wrap: wrap;
    animation: rvBulkIn .18s ease-out;
  }
  @keyframes rvBulkIn { from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:none} }
  .fdd-rv-bulk-count  { font-size: 13px; font-weight: 700; color: #fff; margin-right: 2px; }
  .fdd-rv-bulk-div    { width:1px; height:18px; background:rgba(255,255,255,.3); flex-shrink:0; }
  .fdd-btn-bulk-rename {
    background:#fff; color:var(--blue-md); font-size:12px; font-weight:700;
    padding:6px 14px; border-radius:var(--r-sm); border:none; cursor:pointer; transition:background .12s;
  }
  .fdd-btn-bulk-rename:hover { background: var(--blue-lt); }
  .fdd-btn-bulk-delete {
    background:var(--red-lt); color:var(--red); font-size:12px; font-weight:700;
    padding:6px 14px; border-radius:var(--r-sm); border:none; cursor:pointer; transition:background .12s;
  }
  .fdd-btn-bulk-delete:hover { background: var(--red-bd); }
  .fdd-btn-bulk-clear {
    background:transparent; color:rgba(255,255,255,.85);
    border:1.5px solid rgba(255,255,255,.35); font-size:12px; font-weight:600;
    padding:5px 13px; border-radius:var(--r-sm); cursor:pointer; transition:all .12s;
  }
  .fdd-btn-bulk-clear:hover { background:rgba(255,255,255,.15); color:#fff; }

  /* Status badges */
  .fdd-status-pill {
    display:inline-flex; align-items:center; gap:5px; padding:3px 9px; border-radius:20px;
    font-size:11px; font-weight:700; white-space:nowrap;
  }
  .fdd-status-pill.ready   { background:var(--green-lt); color:var(--green);  border:1px solid var(--green-bd); }
  .fdd-status-pill.partial { background:var(--amber-lt); color:var(--amber);  border:1px solid var(--amber-bd); }
  .fdd-status-pill.missing { background:var(--red-lt);   color:var(--red);    border:1px solid var(--red-bd);   }

  /* ── DataTable — matches Clean Documents table style exactly ── */
  .fdd-review-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); box-shadow: var(--sh-sm); overflow: hidden; width: 100%;
  }
  .fdd-edit-table-wrap { overflow-x: auto; max-height: 560px; overflow-y: auto; }
  table.fdd-edit-tbl { width: 100%; border-collapse: collapse; font-size: 13.5px; }

  /* Sticky header — same style as fdd-table */
  table.fdd-edit-tbl thead { position: sticky; top: 0; z-index: 10; }
  table.fdd-edit-tbl thead th {
    background: var(--gray-50); color: var(--gray-600);
    font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px;
    padding: 12px 14px; text-align: left; white-space: nowrap;
    border-bottom: 2px solid var(--gray-200); user-select: none;
  }
  table.fdd-edit-tbl thead th.th-sort { cursor: pointer; }
  table.fdd-edit-tbl thead th.th-sort:hover { background: var(--gray-100); color: var(--blue-md); }
  table.fdd-edit-tbl thead th.th-sorted { color: var(--blue-md); background: var(--blue-lt); }
  .rv-sort-ico { font-size: 9px; opacity: .4; margin-left: 2px; }
  table.fdd-edit-tbl thead th.th-sorted .rv-sort-ico { opacity: 1; }

  /* Body rows — same as fdd-table */
  table.fdd-edit-tbl tbody tr { border-bottom: 1px solid var(--gray-100); transition: background .1s; }
  table.fdd-edit-tbl tbody tr:last-child { border-bottom: none; }
  table.fdd-edit-tbl tbody tr:hover           { background: #f0f7ff !important; }
  table.fdd-edit-tbl tbody tr.rv-row-selected { background: #dbeafe !important; }
  table.fdd-edit-tbl tbody tr.rv-row-selected:hover { background: #bfdbfe !important; }

  /* Cells — same padding as fdd-table */
  table.fdd-edit-tbl td { padding: 11px 14px; vertical-align: middle; color: var(--gray-700); }
  .col-rv-cb     { width: 40px; padding: 11px 8px 11px 18px !important; }
  .col-rv-status { width: 112px; }
  .rv-row-cb, .rv-head-cb { width: 15px; height: 15px; cursor: pointer; accent-color: var(--blue-md); }

  /* Filename — same style as td.fund-name */
  .fdd-fname-cell {
    max-width: 220px; overflow: hidden; text-overflow: ellipsis;
    color: var(--gray-900); font-size: 13px; white-space: nowrap; font-weight: 600;
  }

  /* Inputs — transparent at rest, styled only on hover/focus (Notion-style) */
  table.fdd-edit-tbl input[type=text],
  table.fdd-edit-tbl input[type=number] {
    width: 100%; border: 1.5px solid transparent; border-radius: var(--r-sm);
    padding: 6px 8px; font-size: 13px; box-sizing: border-box;
    color: var(--gray-700); background: transparent;
    transition: border-color .15s, background .15s; font-family: inherit;
  }
  table.fdd-edit-tbl input[type=text]:hover,
  table.fdd-edit-tbl input[type=number]:hover {
    border-color: var(--gray-300); background: #fff;
  }
  table.fdd-edit-tbl input[type=text]:focus,
  table.fdd-edit-tbl input[type=number]:focus {
    outline: none; border-color: var(--blue); background: #fff;
    box-shadow: 0 0 0 3px var(--blue-lt);
  }

  /* Selects — same transparent-at-rest treatment */
  table.fdd-edit-tbl select {
    width: 100%; border: 1.5px solid transparent; border-radius: var(--r-sm);
    padding: 6px 24px 6px 8px; font-size: 13px; box-sizing: border-box;
    color: var(--gray-700); background: transparent;
    appearance: none; -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 11 11'%3E%3Cpath fill='%236b7280' d='M5.5 7.5L1 3h9z'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 7px center;
    cursor: pointer; transition: border-color .15s, background .15s; font-family: inherit;
  }
  table.fdd-edit-tbl select:hover {
    border-color: var(--gray-300); background-color: #fff;
  }
  table.fdd-edit-tbl select:focus {
    outline: none; border-color: var(--blue); background-color: #fff;
    box-shadow: 0 0 0 3px var(--blue-lt);
  }
  /* Placeholder-style for empty selects */
  table.fdd-edit-tbl select.rv-empty { color: var(--gray-400); }

  /* Row action buttons */
  .fdd-row-actions { display: flex; gap: 4px; align-items: center; white-space: nowrap; }
  .btn-row-rename {
    background: var(--blue-lt); border: 1.5px solid var(--blue-bd); cursor: pointer;
    color: var(--blue-md); font-size: 11px; font-weight: 600;
    padding: 5px 11px; border-radius: var(--r-sm); transition: all .12s; white-space: nowrap;
  }
  .btn-row-rename:hover { background: #dbeafe; border-color: #93c5fd; }
  .btn-row-delete {
    background: none; border: none; cursor: pointer; color: var(--red);
    font-size: 15px; padding: 5px 7px; border-radius: var(--r-sm); transition: background .12s;
  }
  .btn-row-delete:hover { background: var(--red-lt); }

  /* Footer */
  .fdd-review-footer {
    display: flex; gap: 12px; padding: 14px 22px;
    border-top: 1.5px solid var(--gray-100); background: var(--gray-50); align-items: center;
  }
  .fdd-review-footer-info { font-size: 12px; color: var(--gray-400); margin-left: auto; }
  .fdd-btn-success { background: var(--green); color: #fff; box-shadow: 0 2px 6px rgba(22,163,74,.25); }
  .fdd-btn-success:hover { background: #15803d; }

  /* KPI drill-down popup */
  .fdd-drill-overlay {
    position:fixed; inset:0; background:rgba(15,23,42,.55);
    z-index:9999; display:flex; align-items:center; justify-content:center;
    animation:pmFade .15s ease-out;
  }
  .fdd-drill-modal {
    background:#fff; border-radius:var(--r-lg); padding:0;
    width:min(600px,92vw); height:min(72vh,640px);
    box-shadow:0 24px 80px rgba(0,0,0,.25); display:flex; flex-direction:column;
    animation:pmUp .2s ease-out;
  }
  .fdd-drill-hdr {
    display:flex; align-items:center; justify-content:space-between;
    padding:18px 22px 14px; border-bottom:1px solid var(--gray-200); flex-shrink:0;
  }
  .fdd-drill-title { font-size:16px; font-weight:800; color:var(--gray-900); }
  .fdd-drill-close {
    width:30px; height:30px; border-radius:50%; border:none; background:var(--gray-100);
    cursor:pointer; font-size:16px; color:var(--gray-500); display:flex; align-items:center; justify-content:center;
  }
  .fdd-drill-close:hover { background:var(--gray-200); color:var(--gray-900); }
  .fdd-drill-dl {
    padding:5px 12px; border:1.5px solid var(--blue-md); border-radius:7px;
    background:#fff; color:var(--blue-md); font-size:12px; font-weight:600;
    cursor:pointer; white-space:nowrap; margin-right:8px;
  }
  .fdd-drill-dl:hover { background:var(--blue-lt); }
  .fdd-drill-search {
    padding:10px 22px 8px; border-bottom:1px solid var(--gray-100); flex-shrink:0;
  }
  .fdd-drill-search input {
    width:100%; box-sizing:border-box; padding:7px 12px; border:1px solid var(--gray-200);
    border-radius:8px; font-size:13px; outline:none;
  }
  .fdd-drill-search input:focus { border-color:var(--blue-md); }
  .fdd-drill-body { flex:1; overflow-y:auto; }
  .fdd-drill-row {
    display:flex; align-items:center; justify-content:space-between;
    padding:10px 22px; font-size:13px; color:var(--gray-700);
    border-bottom:1px solid var(--gray-100); gap:12px;
  }
  .fdd-drill-row:last-child { border-bottom:none; }
  .fdd-drill-row:hover { background:var(--gray-50); }
  .fdd-drill-idx { font-size:11px; color:var(--gray-400); min-width:22px; }
  .fdd-drill-name { font-weight:600; flex:1; }
  .fdd-drill-sub   { font-size:11px; color:var(--gray-400); margin-top:2px; }
  .fdd-drill-count { font-size:12px; font-weight:700; background:var(--blue-lt); color:var(--blue-md); padding:3px 12px; border-radius:20px; white-space:nowrap; flex-shrink:0; }
  .fdd-drill-empty { text-align:center; padding:40px 20px; color:var(--gray-400); font-size:13px; }
  .fdd-kpi-card.clickable { cursor:pointer; }
  .fdd-kpi-card.clickable:hover { box-shadow:var(--sh-md); transform:translateY(-2px); }

  /* Progress overlay */
  .fdd-pm-overlay {
    position:fixed; inset:0; background:rgba(15,23,42,.55);
    z-index:9999; display:flex; align-items:center; justify-content:center;
    animation:pmFade .15s ease-out;
  }
  @keyframes pmFade { from{opacity:0} to{opacity:1} }
  .fdd-pm-modal {
    background:#fff; border-radius:var(--r-lg); padding:32px 36px;
    min-width:380px; max-width:480px; box-shadow:0 20px 60px rgba(0,0,0,.2);
    animation:pmUp .2s ease-out;
  }
  @keyframes pmUp { from{transform:translateY(12px);opacity:0} to{transform:none;opacity:1} }
  .fdd-pm-title { font-size:16px; font-weight:800; color:var(--gray-900); margin:0 0 4px; }
  .fdd-pm-sub   { font-size:13px; color:var(--gray-500); margin:0 0 20px; }
  .fdd-pm-track { background:var(--gray-100); border-radius:8px; height:10px; overflow:hidden; margin-bottom:14px; }
  .fdd-pm-fill  { height:100%; border-radius:8px; background:linear-gradient(90deg,var(--blue-md),var(--blue)); transition:width .3s ease; width:0%; }
  .fdd-pm-stats { display:flex; gap:18px; font-size:12.5px; font-weight:600; flex-wrap:wrap; }
  .fdd-pm-ok   { color:var(--green); }
  .fdd-pm-err  { color:var(--red);   }
  .fdd-pm-skip { color:var(--amber); }
  .fdd-pm-pct  { margin-left:auto; color:var(--gray-400); font-size:12px; }

  /* Empty state */
  .fdd-rv-empty       { text-align:center; padding:72px 20px; }
  .fdd-rv-empty-icon  { font-size:48px; display:block; margin-bottom:14px; }
  .fdd-rv-empty-title { font-size:16px; font-weight:700; color:var(--gray-700); margin-bottom:6px; }
  .fdd-rv-empty-sub   { font-size:13px; color:var(--gray-400); }

  @media (max-width: 900px) { .fdd-rv-cards { grid-template-columns: repeat(2,1fr); } }
  @media (max-width: 480px) { .fdd-rv-cards { grid-template-columns: 1fr 1fr; gap:12px; } }

  /* ═══════════════════════════════════════════════════════
     FEATURE: SAVED FILTERS
  ═══════════════════════════════════════════════════════ */
  .fdd-saved-row {
    display: flex; gap: 8px; align-items: center;
    margin-bottom: 12px; flex-wrap: wrap;
  }
  .fdd-saved-label { font-size: 12px; font-weight: 700; color: var(--gray-500); flex-shrink: 0; }
  .fdd-saved-chip {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 8px 4px 12px; border-radius: 20px;
    background: var(--blue-lt); border: 1.5px solid var(--blue-bd);
    color: var(--blue-md); font-size: 12px; font-weight: 600;
    cursor: pointer; transition: all .12s; user-select: none;
  }
  .fdd-saved-chip:hover { background: #dbeafe; }
  .fdd-saved-del {
    background: none; border: none; cursor: pointer;
    color: var(--blue-md); font-size: 14px; line-height: 1; padding: 0 2px;
    opacity: .55; transition: opacity .12s; font-weight: 400;
  }
  .fdd-saved-del:hover { opacity: 1; }
  .fdd-btn-save-filter {
    padding: 7px 14px; border-radius: var(--r-sm);
    font-size: 12px; font-weight: 600; cursor: pointer;
    background: #fff; color: var(--gray-600);
    border: 1.5px solid var(--gray-300); transition: all .12s;
    display: inline-flex; align-items: center; gap: 5px;
  }
  .fdd-btn-save-filter:hover { background: var(--gray-50); border-color: var(--gray-400); }

  /* ═══════════════════════════════════════════════════════
     FEATURE: EXPORT BUTTONS & COLUMN TOGGLE
  ═══════════════════════════════════════════════════════ */
  .fdd-btn-sm {
    padding: 7px 13px; border-radius: var(--r-sm);
    font-size: 12px; font-weight: 600; cursor: pointer;
    background: #fff; color: var(--gray-600);
    border: 1.5px solid var(--gray-200); transition: all .12s;
    display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
  }
  .fdd-btn-sm:hover { background: var(--gray-50); border-color: var(--gray-300); }
  .fdd-btn-sm.sm-active { background: var(--blue-lt); border-color: var(--blue-bd); color: var(--blue-md); }
  .fdd-tbl-actions { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
  .fdd-col-wrap { position: relative; }
  .fdd-col-menu {
    position: absolute; top: calc(100% + 6px); right: 0; z-index: 200;
    background: #fff; border: 1.5px solid var(--gray-200);
    border-radius: var(--r); box-shadow: var(--sh-md);
    padding: 8px 0; min-width: 170px; display: none;
  }
  .fdd-col-menu.open { display: block; animation: dropFade .13s ease-out; }
  .fdd-col-opt {
    display: flex; align-items: center; gap: 10px;
    padding: 8px 14px; font-size: 13px; color: var(--gray-700);
    cursor: pointer; transition: background .1s;
  }
  .fdd-col-opt:hover { background: var(--gray-50); }
  .fdd-col-opt input { accent-color: var(--blue-md); width: 14px; height: 14px; cursor: pointer; }
  /* Column hiding via wrapper classes */
  .fdd-table-wrap.hide-status th.c-status, .fdd-table-wrap.hide-status td.c-status { display: none; }
  .fdd-table-wrap.hide-ah  th.c-ah,  .fdd-table-wrap.hide-ah  td.c-ah  { display: none; }
  .fdd-table-wrap.hide-sh  th.c-sh,  .fdd-table-wrap.hide-sh  td.c-sh  { display: none; }
  .fdd-table-wrap.hide-fy  th.c-fy,  .fdd-table-wrap.hide-fy  td.c-fy  { display: none; }
  .fdd-table-wrap.hide-qtr th.c-qtr, .fdd-table-wrap.hide-qtr td.c-qtr { display: none; }
  .fdd-table-wrap.hide-mon th.c-mon, .fdd-table-wrap.hide-mon td.c-mon { display: none; }
  .fdd-table-wrap.hide-cat th.c-cat, .fdd-table-wrap.hide-cat td.c-cat { display: none; }
  .fdd-table-wrap.hide-ref th.c-ref, .fdd-table-wrap.hide-ref td.c-ref { display: none; }

  /* ═══════════════════════════════════════════════════════
     FEATURE: MAIN TABLE ROW SELECTION
  ═══════════════════════════════════════════════════════ */
  .fdd-main-cb-col { width: 40px; padding: 11px 8px 11px 18px !important; }
  .fdd-main-row-cb, .fdd-main-head-cb { width: 15px; height: 15px; accent-color: var(--blue-md); cursor: pointer; }
  table.fdd-table tbody tr.fdd-row-sel { background: #dbeafe !important; }
  table.fdd-table tbody tr.fdd-row-sel:hover { background: #bfdbfe !important; }
  .fdd-main-bulk {
    background: var(--blue-md); border-radius: var(--r-lg);
    padding: 11px 20px; display: flex; align-items: center; gap: 10px;
    margin-bottom: 14px; flex-wrap: wrap;
    animation: rvBulkIn .18s ease-out;
  }
  .fdd-main-bulk-count { font-size: 13px; font-weight: 700; color: #fff; }
  .fdd-main-sel-all {
    background: none; border: none; padding: 0; cursor: pointer;
    font-size: 12px; font-weight: 700; color: #fff; text-decoration: underline;
  }
  .fdd-main-bulk-div   { width: 1px; height: 18px; background: rgba(255,255,255,.3); flex-shrink: 0; }
  .fdd-btn-mbulk {
    padding: 6px 14px; border-radius: var(--r-sm);
    font-size: 12px; font-weight: 700; cursor: pointer; border: none; transition: all .12s;
  }
  .fdd-btn-mbulk.export { background: #fff; color: var(--blue-md); }
  .fdd-btn-mbulk.export:hover { background: var(--blue-lt); }
  .fdd-btn-mbulk.zip    { background: var(--green-lt); color: var(--green); }
  .fdd-btn-mbulk.zip:hover { background: var(--green-bd); }
  .fdd-btn-mbulk.del    { background: var(--red-lt); color: var(--red); }
  .fdd-btn-mbulk.del:hover { background: var(--red-bd); }
  .fdd-main-row-edit {
    padding: 3px 9px; border-radius: 4px; font-size: 11px; font-weight: 700;
    cursor: pointer; border: 1.5px solid var(--gray-300);
    background: var(--gray-50); color: var(--gray-600); white-space: nowrap;
    transition: all .12s;
  }
  .fdd-main-row-edit:hover { background: var(--gray-200); color: var(--gray-900); }
  tr.fdd-row-editing { background: #fffbeb !important; }
  tr.fdd-row-editing td input,
  tr.fdd-row-editing td select {
    font-size: 12px; padding: 3px 6px; border: 1.5px solid var(--gray-300);
    border-radius: 4px; background: #fff; width: 100%; box-sizing: border-box;
  }
  tr.fdd-row-editing td input:focus,
  tr.fdd-row-editing td select:focus { border-color: var(--blue); outline: none; }
  .fdd-main-row-save   {
    padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 700;
    cursor: pointer; border: none; background: var(--teal); color: #fff;
    white-space: nowrap; transition: all .12s; margin-right: 3px;
  }
  .fdd-main-row-save:hover   { background: var(--teal-md, #335FFF); }
  .fdd-main-row-cancel {
    padding: 3px 7px; border-radius: 4px; font-size: 11px; font-weight: 700;
    cursor: pointer; border: 1.5px solid var(--gray-300);
    background: transparent; color: var(--gray-500); white-space: nowrap;
  }
  .fdd-main-row-cancel:hover { background: var(--gray-100); }
  .fdd-btn-mbulk.clear  { background: transparent; color: rgba(255,255,255,.85); border: 1.5px solid rgba(255,255,255,.35); }
  .fdd-btn-mbulk.clear:hover { background: rgba(255,255,255,.15); color: #fff; }

  /* ═══════════════════════════════════════════════════════
     FEATURE: COMPLIANCE TAB
  ═══════════════════════════════════════════════════════ */
  .fdd-comp-summary {
    display: grid; grid-template-columns: repeat(5, 1fr);
    gap: var(--gap); margin-bottom: var(--gap);
  }
  .fdd-comp-kpi {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); padding: 20px 22px;
    box-shadow: var(--sh-sm); border-top: 3px solid transparent;
  }
  .fdd-comp-kpi.ck-blue   { border-top-color: var(--blue-md); }
  .fdd-comp-kpi.ck-green  { border-top-color: var(--green);   }
  .fdd-comp-kpi.ck-red    { border-top-color: var(--red);     }
  .fdd-comp-kpi.ck-teal   { border-top-color: var(--teal);    }
  .fdd-comp-kval { font-size: 32px; font-weight: 800; letter-spacing: -.5px; margin-bottom: 5px; }
  .ck-blue  .fdd-comp-kval { color: var(--blue-md); }
  .ck-green .fdd-comp-kval { color: var(--green);   }
  .ck-red   .fdd-comp-kval { color: var(--red);     }
  .ck-teal  .fdd-comp-kval { color: var(--teal);    }
  .fdd-comp-klbl { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .5px; }
  .fdd-comp-ksub { font-size: 11px; color: var(--gray-400); margin-top: 4px; }
  .fdd-comp-card {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-lg); box-shadow: var(--sh-sm); overflow: hidden;
  }
  .fdd-comp-hdr {
    display: flex; align-items: center; justify-content: space-between;
    padding: 16px 22px; border-bottom: 1.5px solid var(--gray-100); flex-wrap: wrap; gap: 10px;
  }
  .fdd-comp-hdr-left { display: flex; align-items: center; gap: 12px; }
  .fdd-comp-hdr-title { font-size: 15px; font-weight: 700; color: var(--gray-900); }
  .fdd-comp-fy-sel {
    border: 1.5px solid var(--gray-200); border-radius: var(--r-sm);
    padding: 6px 28px 6px 10px; font-size: 13px; color: var(--gray-700);
    background: var(--gray-50) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='11' height='11' viewBox='0 0 11 11'%3E%3Cpath fill='%236b7280' d='M5.5 7.5L1 3h9z'/%3E%3C/svg%3E") no-repeat right 8px center;
    appearance: none; -webkit-appearance: none; cursor: pointer; min-width: 110px;
    transition: border-color .15s;
  }
  .fdd-comp-fy-sel:focus { outline: none; border-color: var(--blue); }
  .fdd-comp-legend { display: flex; gap: 14px; font-size: 12px; color: var(--gray-500); }
  .fdd-comp-legend span { display: flex; align-items: center; gap: 5px; }
  .fdd-comp-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
  .fdd-comp-tbl-wrap { overflow-x: auto; }
  table.fdd-comp-tbl {
    width: 100%; border-collapse: collapse; font-size: 12.5px;
    table-layout: fixed;
  }
  /* Column widths: Fund Name | Category | Q1 | Q2 | Q3 | Q4 | Coverage */
  table.fdd-comp-tbl col.c-fund  { width: 20%; }
  table.fdd-comp-tbl col.c-cat   { width: 18%; }
  table.fdd-comp-tbl col.c-qtr   { width: 8%; }
  table.fdd-comp-tbl col.c-cov   { width: 14%; }
  table.fdd-comp-tbl thead th {
    background: var(--gray-50); color: var(--gray-600);
    padding: 9px 10px; font-size: 11px; font-weight: 700;
    text-transform: uppercase; letter-spacing: .5px;
    border-bottom: 2px solid var(--gray-200); white-space: nowrap; text-align: center;
  }
  table.fdd-comp-tbl thead th { text-align: center; }
  table.fdd-comp-tbl thead th.th-fund { text-align: left; }
  table.fdd-comp-tbl tbody tr { border-bottom: 1px solid var(--gray-100); }
  table.fdd-comp-tbl tbody tr:hover td { background: var(--blue-lt); }
  table.fdd-comp-tbl td {
    padding: 8px 10px; text-align: center; vertical-align: middle;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  table.fdd-comp-tbl td.td-fund {
    text-align: left; font-weight: 700; color: var(--gray-800); font-size: 12px;
    border-right: 1px solid var(--gray-200); white-space: normal; word-break: break-word;
  }
  table.fdd-comp-tbl td.td-cat {
    text-align: center; font-weight: normal;
    white-space: normal; word-break: break-word;
  }
  .fdd-comp-ok {
    display: inline-flex; flex-wrap: wrap; gap: 3px; justify-content: center;
    background: var(--green-lt); border: 1px solid var(--green-bd);
    border-radius: var(--r-sm); padding: 4px 8px;
  }
  .fdd-comp-ok-cat { font-size: 10px; font-weight: 700; color: var(--green); }
  .fdd-comp-miss { color: var(--gray-300); font-size: 20px; }
  .fdd-comp-partial {
    background: var(--amber-lt); border: 1px solid var(--amber-bd);
    border-radius: var(--r-sm); padding: 4px 8px;
    font-size: 10px; font-weight: 700; color: var(--amber);
    display: inline-flex; flex-wrap: wrap; gap: 3px; justify-content: center;
  }
  .fdd-comp-empty { text-align: center; padding: 60px; color: var(--gray-400); font-size: 14px; }

  /* ═══════════════════════════════════════════════════════
     FEATURE: DOCUMENT QUICK PREVIEW PANEL
  ═══════════════════════════════════════════════════════ */
  .fdd-preview-overlay {
    position: fixed; inset: 0; z-index: 2100; /* above fund modal (2000) */
    background: rgba(15,23,42,.35);
    opacity: 0; pointer-events: none;
    transition: opacity .25s ease;
    backdrop-filter: blur(2px);
  }
  .fdd-preview-overlay.open { opacity: 1; pointer-events: auto; }
  .fdd-preview-panel {
    position: fixed; top: 50%; left: 50%;
    width: min(1300px, 95vw); height: min(92vh, 1100px);
    background: #fff; z-index: 2101;
    border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0,0,0,.25);
    display: flex; flex-direction: column;
    transform: translate(-50%, -50%) scale(.96);
    opacity: 0; pointer-events: none;
    transition: transform .22s cubic-bezier(.4,0,.2,1), opacity .22s ease;
  }
  .fdd-preview-panel.open { transform: translate(-50%, -50%) scale(1); opacity: 1; pointer-events: auto; }
  .fdd-preview-hdr {
    display: flex; align-items: flex-start; justify-content: space-between;
    gap: 12px; padding: 18px 20px 14px;
    border-bottom: 1.5px solid var(--gray-100); flex-shrink: 0;
    background: var(--gray-50);
  }
  .fdd-preview-fname {
    font-size: 13px; font-weight: 700; color: var(--gray-900);
    word-break: break-all; line-height: 1.4; max-width: 300px;
  }
  .fdd-preview-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
  .fdd-preview-hdr-actions { display: flex; gap: 6px; align-items: center; flex-shrink: 0; }
  .fdd-preview-close {
    width: 30px; height: 30px; border-radius: 50%;
    background: var(--gray-100); border: none; cursor: pointer;
    font-size: 15px; color: var(--gray-500); display: flex;
    align-items: center; justify-content: center; transition: all .12s;
  }
  .fdd-preview-close:hover { background: var(--gray-200); color: var(--gray-800); }
  .fdd-preview-body {
    flex: 1; overflow: hidden; display: flex;
    flex-direction: column; position: relative;
  }
  .fdd-preview-body iframe, .fdd-preview-body embed {
    width: 100%; height: 100%; border: none; flex: 1;
  }
  .fdd-preview-body img {
    max-width: 100%; max-height: 100%; object-fit: contain;
    margin: auto; display: block; padding: 20px;
  }
  .fdd-preview-loading {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; height: 100%; gap: 14px; color: var(--gray-400);
  }
  .fdd-preview-spin {
    width: 32px; height: 32px;
    border: 3px solid var(--gray-200); border-top-color: var(--blue);
    border-radius: 50%; animation: fdu-spin .7s linear infinite;
  }
  .fdd-preview-no-preview {
    display: flex; flex-direction: column; align-items: center;
    justify-content: center; height: 100%; gap: 12px; padding: 32px; text-align: center;
  }
  .fdd-preview-no-icon  { font-size: 56px; }
  .fdd-preview-no-title { font-size: 16px; font-weight: 700; color: var(--gray-700); }
  .fdd-preview-no-sub   { font-size: 13px; color: var(--gray-400); }
  .fdd-preview-docx {
    height: 100%; overflow-y: auto; padding: 24px 28px; font-size: 13.5px;
    color: var(--gray-800); line-height: 1.6;
  }
  .fdd-preview-docx img { max-width: 100%; }
  .fdd-preview-img-fallback {
    display: inline-block; padding: 3px 9px; margin: 2px 0; font-size: 11.5px;
    color: var(--gray-400); background: var(--gray-50); border: 1px dashed var(--gray-200);
    border-radius: var(--r-sm);
  }
  .fdd-preview-docx table { border-collapse: collapse; margin: 8px 0; }
  .fdd-preview-docx table td, .fdd-preview-docx table th { border: 1px solid var(--gray-200); padding: 4px 8px; }
  .fdd-preview-pptx { height: 100%; overflow-y: auto; padding: 20px; }
  .fdd-preview-slide {
    background: var(--gray-50); border: 1px solid var(--gray-100); border-radius: var(--r-sm);
    padding: 14px 16px; margin-bottom: 12px; font-size: 13px; color: var(--gray-800);
  }
  .fdd-preview-slide-num { font-weight: 700; font-size: 11px; color: var(--gray-400); text-transform: uppercase; margin-bottom: 8px; }
  .fdd-preview-slide ul { margin: 0; padding-left: 18px; }
  .fdd-preview-slide li { padding: 2px 0; }
  .fdd-preview-msg { height: 100%; overflow-y: auto; padding: 20px; }
  .fdd-preview-msg-header {
    padding-bottom: 14px; margin-bottom: 14px;
    border-bottom: 1.5px solid var(--gray-100); font-size: 13px; color: var(--gray-700);
    display: flex; flex-direction: column; gap: 4px;
  }
  .fdd-preview-msg-body { font-size: 13px; color: var(--gray-800); line-height: 1.6; white-space: pre-wrap; }
  .fdd-preview-msg-attachments { margin-top: 18px; padding-top: 14px; border-top: 1.5px solid var(--gray-100); font-size: 12.5px; color: var(--gray-600); }
  .fdd-preview-msg-attachments ul { margin: 6px 0 0; padding-left: 4px; list-style: none; }
  .fdd-preview-msg-attachments li { padding: 3px 0; }
  /* Clickable fund name */
  td.fund-name.fdd-fund-link {
    cursor: pointer; transition: color .12s;
  }
  td.fund-name.fdd-fund-link:hover { color: var(--blue-md); text-decoration: underline; }

  /* ═══════════════════════════════════════════════════════
     FEATURE: FUND-LEVEL DETAIL VIEW (modal)
  ═══════════════════════════════════════════════════════ */
  .fdd-fund-overlay {
    position: fixed; inset: 0; z-index: 2000;
    background: rgba(15,23,42,.5); overflow-y: auto;
    display: flex; align-items: flex-start; justify-content: center;
    padding: 28px 20px;
    animation: pmFade .2s ease;
  }
  .fdd-fund-modal {
    background: #fff; border-radius: var(--r-lg);
    width: 100%; max-width: 1140px;
    min-height: 560px; display: flex; flex-direction: column;
    box-shadow: 0 24px 64px rgba(0,0,0,.22);
    animation: pmUp .22s ease; margin: auto;
  }
  .fdd-fund-modal-hdr {
    display: flex; align-items: flex-start; justify-content: space-between;
    padding: 22px 28px 18px; border-bottom: 1.5px solid var(--gray-100);
    background: var(--gray-50); border-radius: var(--r-lg) var(--r-lg) 0 0; flex-shrink: 0;
  }
  .fdd-fund-modal-title { font-size: 20px; font-weight: 800; color: var(--gray-900); margin-bottom: 4px; }
  .fdd-fund-modal-meta  { display: flex; gap: 10px; flex-wrap: wrap; }
  .fdd-fund-modal-close {
    width: 32px; height: 32px; border-radius: 50%;
    background: var(--gray-200); border: none; cursor: pointer;
    font-size: 16px; color: var(--gray-600); display: flex;
    align-items: center; justify-content: center; transition: all .12s; flex-shrink: 0;
  }
  .fdd-fund-modal-close:hover { background: var(--gray-300); color: var(--gray-900); }
  .fdd-fund-modal-tabs {
    display: flex; gap: 2px; padding: 12px 28px 0;
    border-bottom: 1.5px solid var(--gray-200); flex-shrink: 0;
  }
  .fdd-fund-mtab {
    padding: 8px 18px; font-size: 13px; font-weight: 600;
    cursor: pointer; color: var(--gray-500);
    border-bottom: 2.5px solid transparent; margin-bottom: -1.5px;
    background: transparent; border-top: none; border-left: none; border-right: none;
    transition: color .12s; outline: none;
  }
  .fdd-fund-mtab:hover  { color: var(--blue-md); }
  .fdd-fund-mtab.active { color: var(--blue-md); border-bottom-color: var(--blue-md); }
  .fdd-fund-modal-body  { flex: 1; overflow-y: auto; padding: 24px 28px; }
  /* Fund stats bar */
  .fdd-fund-stats {
    display: grid; grid-template-columns: repeat(4,1fr);
    gap: 14px; margin-bottom: 22px;
  }
  .fdd-fund-stat {
    background: var(--gray-50); border: 1px solid var(--gray-200);
    border-radius: var(--r); padding: 14px 16px;
  }
  .fdd-fund-stat-val { font-size: 26px; font-weight: 800; color: var(--gray-900); margin-bottom: 3px; }
  .fdd-fund-stat-lbl { font-size: 11px; font-weight: 700; color: var(--gray-500); text-transform: uppercase; letter-spacing: .5px; }
  /* Fund document list */
  .fdd-fund-doc-group { margin-bottom: 20px; }
  .fdd-fund-doc-group-title {
    font-size: 13px; font-weight: 700; color: var(--gray-600);
    margin-bottom: 10px; display: flex; align-items: center; gap: 8px;
    padding-bottom: 7px; border-bottom: 1px solid var(--gray-200);
  }
  .fdd-fund-doc-row {
    display: flex; align-items: center; gap: 12px; padding: 10px 14px;
    border-radius: var(--r-sm); border: 1px solid var(--gray-200);
    margin-bottom: 6px; background: #fff; transition: all .12s;
  }
  .fdd-fund-doc-row:hover { background: var(--blue-lt); border-color: var(--blue-bd); }
  .fdd-fund-doc-qtr  { font-size: 11px; font-weight: 700; flex-shrink: 0; }
  .fdd-fund-doc-name { font-size: 13px; color: var(--gray-700); flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .fdd-fund-doc-name a { color: var(--blue-md); text-decoration: none; font-weight: 500; }
  .fdd-fund-doc-name a:hover { text-decoration: underline; }
  /* Fund compliance grid inside modal */
  .fdd-fund-comp-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .fdd-fund-comp-table th {
    background: var(--gray-50); color: var(--gray-600);
    padding: 10px 14px; font-size: 11px; font-weight: 700;
    text-transform: uppercase; border-bottom: 2px solid var(--gray-200); text-align: center;
  }
  .fdd-fund-comp-table th:first-child { text-align: left; min-width: 100px; }
  .fdd-fund-comp-table td { padding: 10px 14px; border-bottom: 1px solid var(--gray-100); text-align: center; vertical-align: middle; }
  .fdd-fund-comp-table td:first-child { font-weight: 700; color: var(--gray-800); text-align: left; }
  .fdd-fund-comp-table tbody tr:hover { background: var(--gray-50); }

  /* ═══════════════════════════════════════════════════════
     RESPONSIVE BREAKPOINTS
  ═══════════════════════════════════════════════════════ */
  @media (max-width: 1366px) {
    .fdd-wrap { padding: 16px 20px 48px; }
    .fdd-kpi-val { font-size: 28px; }
    .fdd-search { width: 220px; }
  }
  @media (max-width: 1200px) {
    .fdd-filter-row { grid-template-columns: repeat(4, 1fr); }
  }
  @media (max-width: 1100px) {
    .fdd-kpi-grid { grid-template-columns: repeat(2, 1fr); }
    .fdd-chart-row { grid-template-columns: repeat(2, 1fr); }
    .fdd-filter-row { grid-template-columns: repeat(3, 1fr); }
  }
  @media (max-width: 768px) {
    .fdd-wrap { padding: 12px 14px 40px; }
    --gap: 16px;
    .fdd-kpi-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .fdd-chart-row { grid-template-columns: 1fr; }
    .fdd-filter-row { grid-template-columns: repeat(2, 1fr); }
    .fdd-search { width: 180px; }
    .fdd-page-title { font-size: 20px; }
  }
  @media (max-width: 480px) {
    .fdd-kpi-grid { grid-template-columns: 1fr 1fr; }
    .fdd-tabs-bar { overflow-x: auto; max-width: 100%; }
    .fdd-table-header { flex-direction: column; align-items: flex-start; }
    .fdd-search { width: 100%; }
    .fdd-pagination { flex-direction: column; align-items: flex-start; }
  }

  /* ═══════════════════════════════════════════════════════
     EMAIL LOG PANEL
  ═══════════════════════════════════════════════════════ */
  .fdd-el-kpi-row {
    display: grid; grid-template-columns: repeat(5,1fr); gap: 16px;
    margin-bottom: 20px;
  }
  .fdd-el-kpi {
    background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-lg);
    padding: 18px 20px; box-shadow: var(--sh-sm); border-top: 3px solid transparent;
  }
  .fdd-el-kpi.c-blue   { border-top-color: var(--blue); }
  .fdd-el-kpi.c-green  { border-top-color: var(--green); }
  .fdd-el-kpi.c-amber  { border-top-color: var(--amber); }
  .fdd-el-kpi.c-red    { border-top-color: var(--red); }
  .fdd-el-kpi.c-violet { border-top-color: var(--violet); }
  .fdd-el-kpi-val {
    font-size: 28px; font-weight: 800; color: var(--gray-900);
    line-height: 1; margin-bottom: 6px;
  }
  .fdd-el-kpi-lbl { font-size: 11px; font-weight: 600; color: var(--gray-500); text-transform: uppercase; letter-spacing: .5px; }

  .fdd-el-controls {
    display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
    margin-bottom: 20px;
  }
  .fdd-el-search-wrap {
    display: flex; align-items: center; gap: 8px;
    background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r);
    padding: 8px 14px; flex: 1; min-width: 200px; max-width: 380px;
    box-shadow: var(--sh-xs);
  }
  .fdd-el-search { border: none; outline: none; font-size: 13px; width: 100%; background: transparent; }
  .fdd-el-status-filter {
    border: 1px solid var(--gray-200); border-radius: var(--r); padding: 8px 12px;
    font-size: 13px; background: #fff; box-shadow: var(--sh-xs); cursor: pointer;
  }
  .fdd-el-last-fetch { font-size: 12px; color: var(--gray-400); }

  /* Status badges in email table */
  .el-badge {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700;
    white-space: nowrap;
  }
  .el-badge.processed       { background: var(--green-lt);  color: var(--green);  border: 1px solid var(--green-bd); }
  .el-badge.partial         { background: var(--amber-lt);  color: var(--amber);  border: 1px solid var(--amber-bd); }
  .el-badge.pwd             { background: var(--red-lt);    color: var(--red);    border: 1px solid var(--red-bd); }
  .el-badge.new             { background: var(--blue-lt);   color: var(--blue-md);border: 1px solid var(--blue-bd); }
  .el-badge.failed          { background: var(--gray-100);  color: var(--gray-600);border: 1px solid var(--gray-300); }

  /* View button in email table */
  .el-view-btn {
    padding: 4px 12px; font-size: 12px; font-weight: 600;
    border: 1px solid var(--blue-bd); border-radius: var(--r-sm);
    background: var(--blue-lt); color: var(--blue-md); cursor: pointer;
    transition: background .15s;
  }
  .el-view-btn:hover { background: var(--blue-bd); }

  /* Email detail modal */
  .fdd-el-modal-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,.45);
    z-index: 1100; backdrop-filter: blur(2px);
  }
  .fdd-el-modal {
    position: fixed; top: 5vh; left: 50%; transform: translateX(-50%);
    width: min(860px, 95vw); max-height: 88vh; overflow-y: auto;
    background: #fff; border-radius: var(--r-lg); box-shadow: var(--sh-md);
    z-index: 1101; display: flex; flex-direction: column;
  }
  .fdd-el-modal-hdr {
    display: flex; align-items: flex-start; justify-content: space-between;
    padding: 20px 24px 16px; border-bottom: 1px solid var(--gray-200);
    position: sticky; top: 0; background: #fff; z-index: 1;
  }
  .fdd-el-modal-subject { font-size: 17px; font-weight: 700; color: var(--gray-900); margin-bottom: 4px; }
  .fdd-el-modal-meta { font-size: 12px; color: var(--gray-500); }
  .fdd-el-modal-close {
    background: var(--gray-100); border: none; border-radius: 50%;
    width: 30px; height: 30px; cursor: pointer; font-size: 14px;
    display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    color: var(--gray-600); transition: background .15s;
  }
  .fdd-el-modal-close:hover { background: var(--gray-200); }
  .fdd-el-modal-body { padding: 20px 24px 24px; }
  .fdd-el-modal-section { margin-bottom: 20px; }

  /* Attachment cards inside modal */
  .el-attach-list { display: flex; flex-direction: column; gap: 10px; }
  .el-attach-card {
    display: flex; align-items: center; gap: 14px;
    background: var(--gray-50); border: 1px solid var(--gray-200);
    border-radius: var(--r); padding: 12px 16px;
  }
  .el-attach-icon { font-size: 22px; flex-shrink: 0; }
  .el-attach-info { flex: 1; min-width: 0; }
  .el-attach-name { font-size: 13px; font-weight: 600; color: var(--gray-800); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .el-attach-sub  { font-size: 11px; color: var(--gray-400); margin-top: 2px; }
  .el-attach-fd   { font-size: 11px; color: var(--blue-md); font-weight: 600; margin-top: 3px; cursor: pointer; text-decoration: underline; }
  .el-attach-actions { display: flex; gap: 8px; flex-shrink: 0; }

  /* Simplified attachment row */
  .el-attach-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 14px; border: 1px solid var(--gray-200); border-radius: var(--r);
    background: var(--gray-50); margin-bottom: 8px; gap: 12px;
  }
  .el-attach-row:last-child { margin-bottom: 0; }
  .el-attach-row-left {
    display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;
  }
  .el-attach-row-icon { font-size: 18px; flex-shrink: 0; }
  .el-attach-row-name {
    font-size: 13px; font-weight: 600; color: var(--gray-800);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    max-width: 340px;
  }
  .el-attach-row-right {
    display: flex; align-items: center; gap: 10px; flex-shrink: 0;
  }
  /* Status badges for attachment rows */
  .el-status-badge {
    display: inline-flex; align-items: center; gap: 5px;
    padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700;
    white-space: nowrap;
  }
  .el-status-badge.clean     { background: var(--green-lt);  color: var(--green);  border: 1px solid var(--green-bd); }
  .el-status-badge.duplicate { background: var(--amber-lt);  color: var(--amber);  border: 1px solid var(--amber-bd); }
  .el-status-badge.review    { background: var(--blue-lt);   color: var(--blue-md);border: 1px solid var(--blue-bd); }
  .el-status-badge.pwd       { background: var(--red-lt);    color: var(--red);    border: 1px solid var(--red-bd); }
  .el-status-badge.unlinked  { background: var(--gray-100);  color: var(--gray-500);border: 1px solid var(--gray-300); }
  .el-attach-dl {
    padding: 5px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
    border: 1px solid var(--gray-300); border-radius: var(--r-sm);
    background: #fff; color: var(--gray-700); transition: background .15s;
    text-decoration: none;
  }
  .el-attach-dl:hover { background: var(--gray-100); }

  /* Link action buttons */
  .el-link-actions { display: flex; gap: 6px; flex-wrap: wrap; }
  .el-link-btn {
    padding: 5px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
    border: 1px solid var(--blue-bd); border-radius: var(--r-sm);
    background: var(--blue-lt); color: var(--blue-md); transition: background .15s;
    white-space: nowrap;
  }
  .el-link-btn:hover { background: var(--blue-bd); }
  .el-review-btn {
    padding: 5px 12px; font-size: 12px; font-weight: 600; cursor: pointer;
    border: 1px solid var(--amber-bd); border-radius: var(--r-sm);
    background: var(--amber-lt); color: var(--amber); transition: background .15s;
    white-space: nowrap;
  }
  .el-review-btn:hover { background: var(--amber-bd); }
  .el-unlink-btn {
    padding: 5px 10px; font-size: 11px; font-weight: 600; cursor: pointer;
    border: 1px solid var(--gray-300); border-radius: var(--r-sm);
    background: #fff; color: var(--gray-500); transition: background .15s;
    white-space: nowrap;
  }
  .el-unlink-btn:hover { background: var(--gray-100); color: var(--red); border-color: var(--red-bd); }

  /* Inline link picker dropdown */
  .el-link-picker { margin-top: 8px; }
  .el-link-picker-input {
    width: 100%; box-sizing: border-box;
    border: 1.5px solid var(--blue-bd); border-radius: var(--r-sm);
    padding: 8px 12px; font-size: 13px; outline: none;
    background: #fff;
  }
  .el-link-picker-input:focus { border-color: var(--blue-md); box-shadow: 0 0 0 2px rgba(59,130,246,.15); }
  .el-link-results {
    background: #fff; border: 1px solid var(--gray-200);
    border-radius: var(--r-sm); box-shadow: var(--sh);
    max-height: 220px; overflow-y: auto; margin-top: 4px;
  }
  .el-link-result-item {
    padding: 9px 14px; cursor: pointer; border-bottom: 1px solid var(--gray-100);
    transition: background .1s;
  }
  .el-link-result-item:last-child { border-bottom: none; }
  .el-link-result-item:hover { background: var(--blue-lt); }
  .el-link-result-main { font-size: 13px; font-weight: 600; color: var(--gray-800); }
  .el-link-result-sub  { font-size: 11px; color: var(--gray-400); margin-top: 2px; }
  .el-link-picker-cancel {
    display: block; width: 100%; margin-top: 6px;
    padding: 6px; font-size: 12px; font-weight: 600;
    border: 1px solid var(--gray-200); border-radius: var(--r-sm);
    background: #fff; color: var(--gray-500); cursor: pointer; text-align: center;
  }
  .el-link-picker-cancel:hover { background: var(--gray-100); }

  .fdd-el-modal-email-body {
    background: var(--gray-50); border: 1px solid var(--gray-200);
    border-radius: var(--r); padding: 16px; font-size: 13px;
    color: var(--gray-700); white-space: pre-wrap; max-height: 260px;
    overflow-y: auto; word-break: break-word; line-height: 1.6;
  }

  @media (max-width: 768px) {
    .fdd-el-kpi-row { grid-template-columns: 1fr 1fr; }
    .fdd-el-controls { flex-direction: column; align-items: stretch; }
  }

  /* ── Duplicate confirmation modal ─────────────────────── */
  .fdd-dup-overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,.5);
    z-index: 1200; backdrop-filter: blur(2px);
  }
  .fdd-dup-modal {
    position: fixed; top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    background: #fff; border-radius: var(--r-lg);
    box-shadow: var(--sh-md); z-index: 1201;
    width: min(440px, 92vw); padding: 28px 28px 22px;
    text-align: center;
  }
  .fdd-dup-icon  { font-size: 36px; margin-bottom: 10px; }
  .fdd-dup-title { font-size: 16px; font-weight: 700; color: var(--gray-900); margin-bottom: 8px; }
  .fdd-dup-msg   { font-size: 13px; color: var(--gray-600); margin-bottom: 20px; line-height: 1.5; }
  .fdd-dup-btns  { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
  .fdd-dup-btn {
    padding: 10px 16px; border-radius: var(--r); font-size: 13px; font-weight: 600;
    cursor: pointer; border: none; transition: opacity .15s;
  }
  .fdd-dup-btn:hover { opacity: .85; }
  .fdd-dup-btn.primary { background: var(--blue-md);  color: #fff; }
  .fdd-dup-btn.warning { background: var(--amber);    color: #fff; }
  .fdd-dup-btn.ghost   { background: var(--gray-100); color: var(--gray-700); border: 1px solid var(--gray-200); }
  .fdd-dup-hint { font-size: 11px; color: var(--gray-400); line-height: 1.5; }

  /* ═══════════════════════════════════════════════════════
     COMPACT LAYOUT - keeps the documents table near the top
  ═══════════════════════════════════════════════════════ */
  .fdd-page-header { margin-bottom: 10px; padding-bottom: 8px; }
  /* KPI cards: one slim row - icon, number and label side by side */
  .fdd-kpi-grid { gap: 12px; margin-bottom: 12px; }
  .fdd-kpi-card { flex-direction: row; align-items: center; gap: 10px; padding: 8px 12px; border-top-width: 2px; }
  .fdd-kpi-card:hover { transform: none; }
  .fdd-kpi-card-top { margin: 0; }
  .fdd-kpi-icon { width: 28px; height: 28px; font-size: 14px; }
  .fdd-kpi-val, .fdd-kpi-val.sm { font-size: 20px !important; margin: 0; }
  .fdd-kpi-lbl { font-size: 11px; letter-spacing: .4px; line-height: 1.25; }
  .fdd-tabs-bar { margin-bottom: 10px; }
  .fdd-filter-card { padding: 8px 14px; margin-bottom: 12px; }
  .fdd-filter-group { gap: 3px; }
  .fdd-filter-btns-row { margin-top: 6px; padding-top: 6px; }
  /* Charts sit behind a one-line toggle (closed by default) */
  .fdd-charts-toggle { display: flex; align-items: center; gap: 8px; width: 100%; margin: 0 0 12px;
    padding: 7px 14px; background: #fff; border: 1px solid var(--gray-200); border-radius: var(--r-lg);
    font-size: 12.5px; font-weight: 600; color: var(--gray-700); cursor: pointer; text-align: left; }
  .fdd-charts-toggle:hover { background: var(--gray-50); }
  .fdd-charts-toggle .fdd-charts-chev { margin-left: auto; transition: transform .15s; }
  .fdd-charts-toggle[aria-expanded="true"] .fdd-charts-chev { transform: rotate(180deg); }
  .fdd-chart-row.fdd-charts-closed { display: none !important; }
  .fdd-chart-card { min-height: 0; padding: 10px 14px; }
  .fdd-bar-group { gap: 5px; }
`).appendTo('head');

/* ── Force parent wrappers to be full-width via JS ── */
$(wrapper).css({ 'max-width': '100%', 'padding': '0' });
$(wrapper).parents('.page-content, .container, .container-fluid').css({
    'max-width': '100%',
    'width': '100%',
    'padding-left': '0',
    'padding-right': '0'
});

const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Documents',
    single_column: true
});
page.add_action_item('Upload Documents', () => frappe.set_route('fund-document-upload'));
if (frappe.user.has_role('System Manager')) {
    page.add_action_item('Fix File Names', () => openFixFileNames());
    page.add_action_item('Fix No-Extension Files', () => openNoExtFiles());
}

// Lists Clean documents whose filenames aren't standard (old format, long sub head,
// or an old category code left by a category merge); the user ticks which to rename.
function openFixFileNames(view = 'rename') {
    const API = 'endowments.endowments.page.fund_document_upload.fund_document_api.fix_nonstandard_filenames';
    const KEEP_API = 'endowments.endowments.page.fund_document_upload.fund_document_api.set_keep_filename';
    frappe.call({
        method: API, args: { dry_run: 1 }, freeze: true, freeze_message: 'Checking file names…',
        callback: r => {
            const plan = r.message || [];
            if (!plan.length) { frappe.msgprint('All Clean documents already have standard file names.'); return; }

            const esc = v => frappe.utils.escape_html(v || '');
            const canRename = p => p.action === 'rename';
            const isKept    = p => p.action === 'kept';
            const canSelect = p => canRename(p) || isKept(p);
            const selected = new Set();
            const renameable = plan.filter(canRename).length;
            const keptCount  = plan.filter(isKept).length;
            const blocked    = plan.length - renameable - keptCount;

            const d = new frappe.ui.Dialog({
                title: 'Fix File Names',
                size: 'extra-large',
                fields: [{ fieldtype: 'HTML', fieldname: 'body' }],
                primary_action_label: 'Rename 0 selected',
                primary_action: () => {
                    const names = [...selected].filter(n => canRename(byName[n]));
                    if (!names.length) { frappe.show_alert({ message: 'Tick the files to rename', indicator: 'orange' }); return; }
                    frappe.confirm(`Rename ${names.length} selected file(s)? This runs in the background.`, () =>
                        frappe.call({ method: API, args: { dry_run: 0, names: JSON.stringify(names) }, callback: () => {
                            d.hide();
                            frappe.msgprint('Renaming started in the background. You will get a message when it finishes.');
                        }}));
                },
                secondary_action_label: 'Download CSV',
                secondary_action: () => {
                    const q = v => `"${String(v || '').replace(/"/g, '""')}"`;
                    const csv = ['Fund Document,Current name,New name,Auto File Ref,Action']
                        .concat(plan.map(p => [p.name, p.current, p.new, p.auto_file_reference, p.action].map(q).join(',')))
                        .join('\n');
                    const a = document.createElement('a');
                    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
                    a.download = 'file-name-fixes.csv';
                    a.click();
                },
            });

            const byName = Object.fromEntries(plan.map(p => [p.name, p]));
            // Skip = keep the current name and hide from this list; Unskip brings it back
            const setKeep = keep => {
                const names = [...selected].filter(n => keep ? canRename(byName[n]) : isKept(byName[n]));
                if (!names.length) { frappe.show_alert({ message: 'Tick the files first', indicator: 'orange' }); return; }
                frappe.call({ method: KEEP_API, args: { names: JSON.stringify(names), keep: keep ? 1 : 0 }, callback: () => {
                    frappe.show_alert({ message: `${names.length} file(s) ${keep ? 'skipped — they keep their current name' : 'moved back to the rename list'}`, indicator: 'green' });
                    d.hide();
                    openFixFileNames(keep ? 'rename' : 'kept');
                }});
            };
            d.add_custom_action('Skip selected', () => setKeep(true), 'ffn-skip');
            d.add_custom_action('Unskip selected', () => setKeep(false), 'ffn-unskip');
            const $skipBtn   = d.custom_actions.find('.ffn-skip');
            const $unskipBtn = d.custom_actions.find('.ffn-unskip');

            const $body = d.fields_dict.body.$wrapper;
            $body.html(`
                <p><b>${renameable}</b> can be renamed · <b>${keptCount}</b> skipped (keep current name) ·
                   <b>${blocked}</b> can't be renamed (reason in red — fix from Needs Review).<br>
                   Tick files, then <b>Rename</b> them or <b>Skip</b> them to keep their current name.</p>
                <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap">
                  <input type="text" class="form-control ffn-search" placeholder="Search current or new name…" style="flex:1;min-width:220px">
                  <select class="form-control ffn-show" style="width:auto">
                    <option value="rename">Can be renamed</option>
                    <option value="kept">Skipped</option>
                    <option value="blocked">Can't be renamed</option>
                    <option value="all">All</option>
                  </select>
                  <span class="ffn-count text-muted"></span>
                </div>
                <div style="max-height:55vh;overflow:auto">
                <table class="table table-bordered" style="font-size:12px;margin:0">
                  <thead style="position:sticky;top:0;background:var(--card-bg, #fff);z-index:1"><tr>
                    <th style="width:32px"><input type="checkbox" class="ffn-all" title="Select all shown"></th>
                    <th>Current name</th><th>New name</th><th style="width:120px">Auto File Ref</th></tr></thead>
                  <tbody class="ffn-rows"></tbody></table></div>`);

            const shown = () => {
                const q = ($body.find('.ffn-search').val() || '').toLowerCase().trim();
                const mode = $body.find('.ffn-show').val();
                const inView = p => mode === 'all' || (mode === 'rename' && canRename(p))
                    || (mode === 'kept' && isKept(p)) || (mode === 'blocked' && !canSelect(p));
                return plan.filter(p => inView(p) &&
                    (!q || (p.current || '').toLowerCase().includes(q) || (p.new || '').toLowerCase().includes(q)));
            };
            const refresh = () => {
                const rows = shown();
                const selectable = rows.filter(canSelect);
                const allOn = selectable.length && selectable.every(p => selected.has(p.name));
                $body.find('.ffn-all').prop('checked', !!allOn).prop('disabled', !selectable.length);
                const nRename = [...selected].filter(n => canRename(byName[n])).length;
                const nKept   = [...selected].filter(n => isKept(byName[n])).length;
                $body.find('.ffn-count').text(`${rows.length} shown · ${selected.size} selected`);
                d.get_primary_btn().text(`Rename ${nRename} selected`).prop('disabled', !nRename);
                $skipBtn.text(`Skip ${nRename} selected`).prop('disabled', !nRename);
                $unskipBtn.text(`Unskip ${nKept} selected`).prop('disabled', !nKept).toggle(keptCount > 0);
            };
            const render = () => {
                $body.find('.ffn-rows').html(shown().map(p => `<tr>
                    <td><input type="checkbox" class="ffn-cb" data-name="${esc(p.name)}"
                        ${selected.has(p.name) ? 'checked' : ''} ${canSelect(p) ? '' : 'disabled'}></td>
                    <td style="word-break:break-all">${esc(p.current)}</td>
                    <td style="word-break:break-all">${canRename(p) ? esc(p.new)
                        : isKept(p) ? '<span class="text-muted">Skipped — keeps current name</span>'
                        : `<span style="color:var(--red-600)">${esc(p.action)}</span>`}</td>
                    <td>${esc(p.auto_file_reference)}</td></tr>`).join('')
                    || '<tr><td colspan="4" class="text-muted text-center">No matching files</td></tr>');
                refresh();
            };

            $body.on('input', '.ffn-search', render);
            $body.on('change', '.ffn-show', () => { selected.clear(); render(); });
            $body.on('change', '.ffn-cb', e => {
                const n = e.target.dataset.name;
                e.target.checked ? selected.add(n) : selected.delete(n);
                refresh();
            });
            $body.on('change', '.ffn-all', e => {
                shown().filter(canSelect).forEach(p => e.target.checked ? selected.add(p.name) : selected.delete(p.name));
                render();
            });

            $body.find('.ffn-show').val(view);
            d.show();
            render();
        }
    });
}

// Files with no extension can't be previewed. The server detects the real type
// from the content; the user verifies (preview / change type) and fixes one
// file at a time or all ticked files in bulk.
function openNoExtFiles() {
    const API = 'endowments.endowments.page.fund_document_upload.fund_document_api';
    const TYPES = ['pdf', 'xlsx', 'xls', 'xlsm', 'docx', 'doc', 'pptx', 'csv', 'png', 'jpg', 'gif', 'webp', 'zip'];
    const PAGE_LEN = 20;
    const esc = v => frappe.utils.escape_html(v == null ? '' : String(v));
    const state = { page: 1, total: 0, rows: [], search: '' };
    const selected = new Map();     // name -> chosen ext (kept across pages)
    const chosen = {};              // name -> ext picked in the dropdown

    const d = new frappe.ui.Dialog({
        title: 'Files with No Extension',
        size: 'extra-large',
        fields: [{ fieldtype: 'HTML', fieldname: 'body' }],
        primary_action_label: 'Update 0 selected',
        primary_action: () => {
            const items = [...selected].map(([name, ext]) => ({ name, ext }));
            if (!items.length) { frappe.show_alert({ message: 'Tick the files to update', indicator: 'orange' }); return; }
            const missing = items.filter(i => !i.ext).length;
            if (missing) {
                frappe.msgprint(`${missing} selected file(s) have no type chosen. Pick a type for them or untick them.`);
                return;
            }
            frappe.confirm(`Add the chosen extension to ${items.length} selected file(s)?`, () => runFix(items));
        },
    });
    // Esc / backdrop while the preview is open should close only the preview
    d.$wrapper.on('hide.bs.modal', e => {
        if (document.getElementById('fdd-preview-panel').classList.contains('open')) e.preventDefault();
    });

    const $body = d.fields_dict.body.$wrapper;
    $body.html(`
        <p class="text-muted" style="margin-bottom:8px">
          These files have no extension, so they can't be previewed. <b>Detected type</b> is read from the
          file's content. Preview to verify, change the type if needed, then <b>Update</b> one file or tick
          several and use <b>Update selected</b>.</p>
        <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap">
          <input type="text" class="form-control nex-search" placeholder="Search file or fund name…" style="flex:1;min-width:220px">
          <span class="nex-count text-muted"></span>
        </div>
        <div style="max-height:55vh;overflow:auto">
        <table class="table table-bordered" style="font-size:12px;margin:0">
          <thead style="position:sticky;top:0;background:var(--card-bg, #fff);z-index:1"><tr>
            <th style="width:32px"><input type="checkbox" class="nex-all" title="Select all on this page"></th>
            <th>File name</th><th style="width:170px">Fund</th><th style="width:90px">FY / Qtr</th>
            <th style="width:70px">Category</th><th style="width:110px">Type</th><th style="width:150px"></th>
          </tr></thead>
          <tbody class="nex-rows"><tr><td colspan="7" class="text-center text-muted">Loading…</td></tr></tbody>
        </table></div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px">
          <span class="nex-pageinfo text-muted"></span>
          <div style="display:flex;gap:6px">
            <button class="btn btn-default btn-xs nex-prev">‹ Prev</button>
            <button class="btn btn-default btn-xs nex-next">Next ›</button>
          </div>
        </div>`);

    const typeSelect = r => {
        const cur = chosen[r.name] ?? r.detected ?? '';
        const opts = ['<option value="">— choose —</option>']
            .concat(TYPES.map(t => `<option value="${t}" ${t === cur ? 'selected' : ''}>${t.toUpperCase()}</option>`));
        return `<select class="form-control input-xs nex-type" data-name="${esc(r.name)}" style="height:26px;padding:2px 4px;font-size:12px">${opts.join('')}</select>`;
    };

    const refreshCounts = () => {
        const pages = Math.max(1, Math.ceil(state.total / PAGE_LEN));
        $body.find('.nex-count').text(`${state.total} file(s) · ${selected.size} selected`);
        $body.find('.nex-pageinfo').text(`Page ${state.page} of ${pages}`);
        $body.find('.nex-prev').prop('disabled', state.page <= 1);
        $body.find('.nex-next').prop('disabled', state.page >= pages);
        const onPage = state.rows.filter(r => !r.file_missing);
        $body.find('.nex-all').prop('checked', onPage.length && onPage.every(r => selected.has(r.name)));
        d.get_primary_btn().text(`Update ${selected.size} selected`).prop('disabled', !selected.size);
    };

    const render = () => {
        $body.find('.nex-rows').html(state.rows.map(r => {
            const typeNow = chosen[r.name] ?? r.detected ?? '';
            const detectedNote = r.file_missing ? '<div style="color:var(--red-600)">File missing</div>'
                : r.detected ? `<div class="text-muted" style="font-size:10px">detected: ${esc(r.detected.toUpperCase())}</div>`
                : '<div style="color:var(--orange-600);font-size:10px">not detected</div>';
            return `<tr>
              <td><input type="checkbox" class="nex-cb" data-name="${esc(r.name)}"
                  ${selected.has(r.name) ? 'checked' : ''} ${r.file_missing ? 'disabled' : ''}></td>
              <td style="word-break:break-all">${esc(r.original_filename || r.file)}
                  <div class="text-muted" style="font-size:10px">${esc(r.name)} · ${esc(r.source || '')}${r.parseable ? '' : ' · Needs Review'}</div></td>
              <td>${esc(r.fund_name)}</td>
              <td>${esc(r.financial_year)} ${esc(r.quarter)}</td>
              <td>${esc(r.category)}</td>
              <td>${r.file_missing ? '' : typeSelect(r)}${detectedNote}</td>
              <td style="white-space:nowrap">
                <button class="btn btn-default btn-xs nex-preview" data-name="${esc(r.name)}"
                    ${r.file_missing || !typeNow ? 'disabled' : ''}>👁 Preview</button>
                <button class="btn btn-primary btn-xs nex-one" data-name="${esc(r.name)}"
                    ${r.file_missing || !typeNow ? 'disabled' : ''}>Update</button>
              </td></tr>`;
        }).join('') || '<tr><td colspan="7" class="text-center text-muted">No files without an extension 🎉</td></tr>');
        refreshCounts();
    };

    const load = () => {
        $body.find('.nex-rows').html('<tr><td colspan="7" class="text-center text-muted">Loading…</td></tr>');
        frappe.call({
            method: `${API}.get_no_extension_documents`,
            args: { page: state.page, page_length: PAGE_LEN, search: state.search },
            callback: r => {
                const m = r.message || {};
                state.total = m.total || 0;
                state.rows = m.rows || [];
                // Went past the last page (e.g. after fixing its last files) → step back
                if (!state.rows.length && state.page > 1 && state.total) { state.page--; load(); return; }
                render();
            },
        });
    };

    const runFix = items => {
        frappe.call({
            method: `${API}.fix_document_extensions`,
            args: { items: JSON.stringify(items) },
            freeze: true, freeze_message: 'Updating files…',
            callback: r => {
                const m = r.message || {};
                items.forEach(i => { selected.delete(i.name); delete chosen[i.name]; });
                (m.failed || []).length
                    ? frappe.msgprint({
                        title: `${m.fixed} updated, ${m.failed.length} failed`, indicator: 'orange',
                        message: m.failed.map(f => `<div><b>${esc(f.name)}</b>: ${esc(f.error)}</div>`).join(''),
                    })
                    : frappe.show_alert({ message: `${m.fixed} file(s) updated`, indicator: 'green' });
                load();
                if (typeof fetchDocuments === 'function') fetchDocuments();   // refresh dashboard list
            },
        });
    };

    const rowBy = name => state.rows.find(r => r.name === name);
    let searchTimer;
    $body.on('input', '.nex-search', e => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => { state.search = e.target.value.trim(); state.page = 1; load(); }, 350);
    });
    $body.on('change', '.nex-type', e => {
        const name = e.target.dataset.name;
        chosen[name] = e.target.value;
        if (selected.has(name)) selected.set(name, e.target.value);
        render();
    });
    $body.on('change', '.nex-cb', e => {
        const r = rowBy(e.target.dataset.name);
        e.target.checked ? selected.set(r.name, chosen[r.name] ?? r.detected ?? '') : selected.delete(r.name);
        refreshCounts();
    });
    $body.on('change', '.nex-all', e => {
        state.rows.filter(r => !r.file_missing).forEach(r =>
            e.target.checked ? selected.set(r.name, chosen[r.name] ?? r.detected ?? '') : selected.delete(r.name));
        render();
    });
    $body.on('click', '.nex-one', e => {
        const r = rowBy(e.currentTarget.dataset.name);
        const ext = chosen[r.name] ?? r.detected;
        frappe.confirm(`Save <b>${esc(r.original_filename || r.name)}</b> as <b>.${esc(ext)}</b>?`,
            () => runFix([{ name: r.name, ext }]));
    });
    $body.on('click', '.nex-preview', e => {
        const r = rowBy(e.currentTarget.dataset.name);
        openPreviewPanel(r.file, r.original_filename || r.name, {
            fund: r.fund_name, fy: r.financial_year, qtr: r.quarter, cat: r.category,
            ext: chosen[r.name] ?? r.detected,
        });
    });
    $body.on('click', '.nex-prev', () => { if (state.page > 1) { state.page--; load(); } });
    $body.on('click', '.nex-next', () => { state.page++; load(); });

    d.show();
    load();
}

/* Also override after page renders */
setTimeout(() => {
    $(wrapper).parents('.page-content, .container, .container-fluid').css({
        'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0'
    });
}, 100);

page.main.html(`
<div class="fdd-wrap">

  <!-- PAGE HEADER -->
  <div class="fdd-page-header">
    <div>
      <h1 class="fdd-page-title">Fund Documents</h1>
      <p class="fdd-page-sub">Track, review, and manage all fund-related documents across portfolios</p>
    </div>
  </div>

  <!-- KPI CARDS -->
  <div class="fdd-kpi-grid">
    <div class="fdd-kpi-card c-blue">
      <div class="fdd-kpi-card-top">
        <div class="fdd-kpi-icon">📄</div>
      </div>
      <span class="fdd-kpi-val" id="kpi-total">—</span>
      <div class="fdd-kpi-lbl">Total Documents</div>
    </div>
    <div class="fdd-kpi-card c-teal clickable" id="kpi-funds-card">
      <div class="fdd-kpi-card-top">
        <div class="fdd-kpi-icon">🏦</div>
      </div>
      <span class="fdd-kpi-val" id="kpi-funds">—</span>
      <div class="fdd-kpi-lbl">No of Funds</div>
    </div>
    <div class="fdd-kpi-card c-violet clickable" id="kpi-house-card">
      <div class="fdd-kpi-card-top">
        <div class="fdd-kpi-icon">🏢</div>
      </div>
      <span class="fdd-kpi-val" id="kpi-house">—</span>
      <div class="fdd-kpi-lbl">Unique Fund House</div>
    </div>
    <div class="fdd-kpi-card c-amber">
      <div class="fdd-kpi-card-top">
        <div class="fdd-kpi-icon">🕐</div>
      </div>
      <span class="fdd-kpi-val" id="kpi-lastweek">—</span>
      <div class="fdd-kpi-lbl">Docs Added Last Week</div>
    </div>
  </div>

  <!-- TABS -->
  <div class="fdd-tabs-bar">
    <button class="fdd-tab active" data-tab="clean">
      <span>✅ Clean</span>
      <span class="fdd-tab-badge teal" id="tab-badge-clean">0</span>
    </button>
    <button class="fdd-tab" data-tab="review">
      <span>⚠️ Needs Review</span>
      <span class="fdd-tab-badge amber" id="tab-badge-review">0</span>
    </button>
    <button class="fdd-tab" data-tab="all">
      <span>📄 All Documents</span>
      <span class="fdd-tab-badge blue" id="tab-badge-all">0</span>
    </button>
    <button class="fdd-tab" data-tab="compliance">
      <span>📋 Compliance</span>
    </button>
    <button class="fdd-tab" data-tab="email">
      <span>📧 Email Log</span>
      <span class="fdd-tab-badge" id="tab-badge-email" style="background:var(--blue-lt);color:var(--blue-md);">0</span>
    </button>
  </div>

  <!-- FILTER BAR -->
  <div id="fdd-filter-bar">
    <!-- Saved filter chips -->
    <div class="fdd-saved-row" id="fdd-saved-row" style="display:none"></div>
    <div class="fdd-filter-card">
      <div class="fdd-filter-row">
        <div class="fdd-filter-group">
          <label>Asset Class</label>
          <div class="fdd-ms-trigger" id="ms-ah-trigger">All Asset Classes</div>
          <div class="fdd-ms-dropdown" id="ms-ah-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-ah-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-ah-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Sub Asset Class</label>
          <div class="fdd-ms-trigger" id="ms-sh-trigger">All Sub Asset Classes</div>
          <div class="fdd-ms-dropdown" id="ms-sh-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-sh-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-sh-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Fund Name</label>
          <div class="fdd-ms-trigger" id="ms-fund-trigger">All Funds</div>
          <div class="fdd-ms-dropdown" id="ms-fund-drop">
            <input class="fdd-ms-search" placeholder="Search funds…" id="ms-fund-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-fund-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Financial Year</label>
          <div class="fdd-ms-trigger" id="ms-fy-trigger">All Years</div>
          <div class="fdd-ms-dropdown" id="ms-fy-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-fy-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-fy-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Quarter</label>
          <div class="fdd-ms-trigger" id="ms-qtr-trigger">All Quarters</div>
          <div class="fdd-ms-dropdown" id="ms-qtr-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-qtr-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-qtr-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Month</label>
          <div class="fdd-ms-trigger" id="ms-mon-trigger">All Months</div>
          <div class="fdd-ms-dropdown" id="ms-mon-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-mon-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-mon-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Category</label>
          <div class="fdd-ms-trigger" id="ms-cat-trigger">All Categories</div>
          <div class="fdd-ms-dropdown" id="ms-cat-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-cat-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-cat-items"></div>
          </div>
        </div>
        <div class="fdd-filter-group">
          <label>Extension</label>
          <div class="fdd-ms-trigger" id="ms-ext-trigger">All Extensions</div>
          <div class="fdd-ms-dropdown" id="ms-ext-drop">
            <input class="fdd-ms-search" placeholder="Search…" id="ms-ext-search">
            <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
            <div id="ms-ext-items"></div>
          </div>
        </div>
      </div>
      <div class="fdd-filter-btns-row">
        <button class="fdd-btn fdd-btn-primary" id="btn-search">🔍 Search</button>
        <button class="fdd-btn fdd-btn-ghost"   id="btn-clear">Clear</button>
        <button class="fdd-btn-save-filter"      id="btn-save-filter">💾 Save</button>
      </div>
    </div>
  </div>

  <!-- MAIN TABLE BULK BAR (row selection) -->
  <div class="fdd-main-bulk" id="fdd-main-bulk" style="display:none">
    <span class="fdd-main-bulk-count" id="fdd-main-bulk-count">0 selected</span>
    <button class="fdd-main-sel-all" id="btn-main-sel-all" style="display:none"></button>
    <div class="fdd-main-bulk-div"></div>
    <div class="fdd-main-bulk-div"></div>
    <button class="fdd-btn-mbulk export" id="btn-main-export-sel">⬇ Export Selected</button>
    <button class="fdd-btn-mbulk export" id="btn-main-dl-sel">⬇ Download Files</button>
    <button class="fdd-btn-mbulk zip"    id="btn-main-zip">⬇ Download ZIP</button>
    <div class="fdd-main-bulk-div"></div>
    <button class="fdd-btn-mbulk clear"  id="btn-main-clear-sel">✕ Clear</button>
  </div>

  <!-- CHART STRIP (behind a toggle so the table stays near the top) -->
  <button type="button" class="fdd-charts-toggle" id="fdd-charts-toggle" style="display:none" aria-expanded="false" aria-controls="fdd-charts">
    📊 <span id="fdd-charts-toggle-label">Show charts</span>
    <span style="font-weight:500;color:var(--gray-400)">By Quarter · Top Funds · By Category</span>
    <span class="fdd-charts-chev">▾</span>
  </button>
  <div class="fdd-chart-row fdd-charts-closed" id="fdd-charts" style="display:none">
    <div class="fdd-chart-card">
      <div class="fdd-chart-head">
        <div class="fdd-chart-title">📊 By Quarter</div>
        <span class="fdd-chart-total" id="chart-qtr-total"></span>
      </div>
      <div class="fdd-bar-group" id="chart-qtr"></div>
    </div>
    <div class="fdd-chart-card">
      <div class="fdd-chart-head">
        <div class="fdd-chart-title">🏦 Top Funds</div>
        <span class="fdd-chart-total" id="chart-fund-total"></span>
      </div>
      <div class="fdd-bar-group" id="chart-fund"></div>
    </div>
    <div class="fdd-chart-card">
      <div class="fdd-chart-head">
        <div class="fdd-chart-title">🗂 By Category</div>
        <span class="fdd-chart-total" id="chart-cat-total"></span>
      </div>
      <div class="fdd-bar-group" id="chart-cat"></div>
    </div>
  </div>

  <!-- RESULTS TABLE -->
  <div class="fdd-table-card" id="fdd-results-panel">
    <div class="fdd-table-header">
      <div class="fdd-table-title">
        <span id="fdd-results-title">Documents</span>
        <span class="fdd-count-chip" id="fdd-count-chip">0</span>
      </div>
      <div class="fdd-tbl-actions">
        <div class="fdd-search-wrap">
          <span class="fdd-search-ico">🔍</span>
          <input class="fdd-search" id="fdd-search" placeholder="Search within results…">
        </div>
        <button class="fdd-btn-sm" id="btn-export-csv" title="Export current view to CSV">⬇ CSV</button>
        <button class="fdd-btn-sm" id="btn-export-excel" title="Export current view to Excel">⬇ Excel</button>
        <div class="fdd-col-wrap">
          <button class="fdd-btn-sm" id="btn-col-toggle">⊞ Columns</button>
          <div class="fdd-col-menu" id="fdd-col-menu">
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="status" checked> Status</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="ah"  checked> Asset Class</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="sh"  checked> Sub Asset Class</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="fy"  checked> Financial Year</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="qtr" checked> Quarter</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="mon" checked> Month</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="cat" checked> Category</label>
            <label class="fdd-col-opt"><input type="checkbox" data-col-key="ref" checked> File Ref</label>
          </div>
        </div>
      </div>
    </div>
    <div class="fdd-table-wrap" id="fdd-table-wrap">
      <table class="fdd-table">
        <thead><tr>
          <th class="fdd-main-cb-col"><input type="checkbox" class="fdd-main-head-cb" id="fdd-head-cb" title="Select all"></th>
          <th class="c-file">File</th>
          <th data-col="fund_name">Fund Name <span class="sort-icon">↕</span></th>
          <th data-col="financial_year" class="c-fy">FY <span class="sort-icon">↕</span></th>
          <th data-col="quarter" class="c-qtr">Quarter <span class="sort-icon">↕</span></th>
          <th data-col="month" class="c-mon">Month <span class="sort-icon">↕</span></th>
          <th data-col="category" class="c-cat">Category <span class="sort-icon">↕</span></th>
          <th data-col="current_fund_status" class="c-status">Status <span class="sort-icon">↕</span></th>
          <th data-col="asset_head" class="c-ah">Asset Class <span class="sort-icon">↕</span></th>
          <th data-col="sub_head" class="c-sh">Sub Asset Class <span class="sort-icon">↕</span></th>
          <th data-col="file_reference" class="c-ref">File Ref <span class="sort-icon">↕</span></th>
          <th class="c-action-col" style="width:80px">Action</th>
        </tr></thead>
        <tbody id="fdd-tbody">
          <tr><td colspan="12" class="fdd-empty"><span class="fdd-empty-icon">⏳</span>Loading…</td></tr>
        </tbody>
      </table>
    </div>
    <div class="fdd-pagination" id="fdd-pagination" style="display:none">
      <div id="fdd-page-info"></div>
      <div class="fdd-page-btns" id="fdd-page-btns"></div>
    </div>
  </div>

  <!-- COMPLIANCE PANEL -->
  <div id="fdd-compliance-panel" style="display:none">
    <!-- Summary KPIs -->
    <div class="fdd-comp-summary">
      <div class="fdd-comp-kpi ck-blue">
        <div class="fdd-comp-kval" id="comp-k-funds">—</div>
        <div class="fdd-comp-klbl">Funds Tracked</div>
      </div>
      <div class="fdd-comp-kpi ck-teal">
        <div class="fdd-comp-kval" id="comp-k-total">—</div>
        <div class="fdd-comp-klbl">Total Quarters</div>
        <div class="fdd-comp-ksub">Covered + Missing</div>
      </div>
      <div class="fdd-comp-kpi ck-green">
        <div class="fdd-comp-kval" id="comp-k-filled">—</div>
        <div class="fdd-comp-klbl">Covered</div>
        <div class="fdd-comp-ksub">Has ≥1 document</div>
      </div>
      <div class="fdd-comp-kpi ck-red">
        <div class="fdd-comp-kval" id="comp-k-missing">—</div>
        <div class="fdd-comp-klbl">Missing</div>
        <div class="fdd-comp-ksub">No documents found</div>
      </div>
      <div class="fdd-comp-kpi ck-teal">
        <div class="fdd-comp-kval" id="comp-k-pct">—</div>
        <div class="fdd-comp-klbl">Coverage</div>
        <div class="fdd-comp-ksub">Across all quarters</div>
      </div>
    </div>
    <!-- Grid card -->
    <div class="fdd-comp-card">
      <div class="fdd-comp-hdr">
        <div class="fdd-comp-hdr-left">
          <div class="fdd-comp-hdr-title">📋 Fund × Category × Quarter</div>
          <!-- FY multi-select -->
          <div class="fdd-filter-group" style="position:relative">
            <div class="fdd-ms-trigger" id="comp-ms-fy-trigger" style="min-width:110px">All Years</div>
            <div class="fdd-ms-dropdown" id="comp-ms-fy-drop">
              <input class="fdd-ms-search" placeholder="Search…" id="comp-ms-fy-search">
              <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
              <div id="comp-ms-fy-items"></div>
            </div>
          </div>
          <!-- Fund multi-select -->
          <div class="fdd-filter-group" style="position:relative">
            <div class="fdd-ms-trigger" id="comp-ms-fund-trigger" style="min-width:180px">All Funds</div>
            <div class="fdd-ms-dropdown" id="comp-ms-fund-drop">
              <input class="fdd-ms-search" placeholder="Search funds…" id="comp-ms-fund-search">
              <div class="fdd-ms-actions"><button type="button" class="fdd-ms-selectall">Select all</button><button type="button" class="fdd-ms-clearall">Clear</button></div>
              <div id="comp-ms-fund-items"></div>
            </div>
          </div>
          <button class="fdd-btn fdd-btn-ghost" id="comp-clear-btn" style="font-size:12px;padding:6px 10px">Clear</button>
        </div>
        <div class="fdd-comp-legend">
          <span><span class="fdd-comp-dot" style="background:var(--green)"></span> Covered</span>
          <span><span class="fdd-comp-dot" style="background:var(--amber)"></span> Partial</span>
          <span><span class="fdd-comp-dot" style="background:var(--gray-200)"></span> Missing</span>
        </div>
      </div>
      <div class="fdd-comp-tbl-wrap">
        <table class="fdd-comp-tbl">
          <colgroup>
            <col class="c-fund"><col class="c-cat">
            <col class="c-qtr"><col class="c-qtr"><col class="c-qtr"><col class="c-qtr">
            <col class="c-cov">
          </colgroup>
          <thead id="comp-thead"></thead>
          <tbody id="comp-tbody"></tbody>
        </table>
      </div>
    </div>
  </div>

  <!-- NEEDS REVIEW PANEL -->
  <div id="fdd-review-panel" style="display:none">

    <!-- Summary cards -->
    <div class="fdd-rv-cards">
      <div class="fdd-rv-card c-total" data-rv-filter="all">
        <span class="fdd-rv-card-icon">📋</span>
        <div class="fdd-rv-card-val" id="rv-c-total">—</div>
        <div class="fdd-rv-card-lbl">Total Files</div>
        <div class="fdd-rv-card-sub">Click to show all</div>
      </div>
      <div class="fdd-rv-card c-ready" data-rv-filter="ready">
        <span class="fdd-rv-card-icon">✅</span>
        <div class="fdd-rv-card-val" id="rv-c-ready">—</div>
        <div class="fdd-rv-card-lbl">Ready to Rename</div>
        <div class="fdd-rv-card-sub">All required fields filled</div>
      </div>
      <div class="fdd-rv-card c-needs" data-rv-filter="partial">
        <span class="fdd-rv-card-icon">⚠️</span>
        <div class="fdd-rv-card-val" id="rv-c-needs">—</div>
        <div class="fdd-rv-card-lbl">Needs Attention</div>
        <div class="fdd-rv-card-sub">Missing required fields</div>
      </div>
      <div class="fdd-rv-card c-sel" data-rv-filter="selected">
        <span class="fdd-rv-card-icon">☑️</span>
        <div class="fdd-rv-card-val" id="rv-c-sel">0</div>
        <div class="fdd-rv-card-lbl">Selected</div>
        <div class="fdd-rv-card-sub">Click rows to select</div>
      </div>
    </div>

    <!-- Controls bar -->
    <div class="fdd-rv-controls">
      <div class="fdd-rv-search-wrap">
        <span class="fdd-rv-search-ico">🔍</span>
        <input class="fdd-rv-search" id="rv-search" placeholder="Search by filename, status, asset head, sub head, fund, FY, category, file ref…">
      </div>
      <button class="fdd-btn fdd-btn-primary" id="btn-rename-valid">↩ Rename All Valid</button>
    </div>

    <!-- Bulk action bar (shown when ≥1 row selected) -->
    <div class="fdd-rv-bulk" id="rv-bulk" style="display:none">
      <span class="fdd-rv-bulk-count" id="rv-bulk-count">0 files selected</span>
      <div class="fdd-rv-bulk-div"></div>
      <button class="fdd-btn-bulk-rename" id="btn-rename-sel">↩ Rename Selected</button>
      <button class="fdd-btn-bulk-delete" id="btn-delete-sel">🗑 Delete Selected</button>
      <div class="fdd-rv-bulk-div"></div>
      <button class="fdd-btn-bulk-clear"  id="btn-clear-sel">✕ Clear Selection</button>
    </div>

    <!-- DataTable -->
    <div class="fdd-review-card">
      <div class="fdd-edit-table-wrap">
        <table class="fdd-edit-tbl" id="rv-table">
          <thead><tr>
            <th class="col-rv-cb"><input type="checkbox" class="rv-head-cb" id="rv-check-all" title="Select all"></th>
            <th class="c-file">File</th>
            <th class="col-rv-status">Status</th>
            <th class="th-sort" data-rv-sort="filename">Filename <span class="rv-sort-ico">↕</span></th>
            <th class="th-sort" data-rv-sort="sender">Sender Email <span class="rv-sort-ico">↕</span></th>
            <th>Cur. Status</th>
            <th>Asset Class</th>
            <th>Sub Asset Class</th>
            <th class="th-sort" data-rv-sort="fund">Fund Name <span class="rv-sort-ico">↕</span></th>
            <th class="th-sort" data-rv-sort="fy">FY <span class="rv-sort-ico">↕</span></th>
            <th>Quarter</th>
            <th>Month</th>
            <th>Cal Year</th>
            <th>Category</th>
            <th>File Ref</th>
            <th>Notes</th>
            <th>Actions</th>
          </tr></thead>
          <tbody id="fdd-review-tbody">
            <tr><td colspan="17" class="fdd-empty"><span class="fdd-empty-icon">⏳</span>Loading…</td></tr>
          </tbody>
        </table>
      </div>
      <div class="fdd-pagination" id="rv-pagination" style="display:none">
        <div id="rv-page-info"></div>
        <div class="fdd-page-btns" id="rv-page-btns"></div>
      </div>
      <div class="fdd-review-footer">
        <span id="review-footer-info" class="fdd-review-footer-info">Status, Asset Class, Sub Asset Class, Fund Name, FY, Month and Category are all required before renaming.</span>
      </div>
    </div>

  </div><!-- /#fdd-review-panel -->

  <!-- ── EMAIL LOG PANEL ── -->
  <div id="fdd-email-panel" style="display:none">

    <!-- KPI row -->
    <div class="fdd-el-kpi-row" id="el-kpi-row">
      <div class="fdd-el-kpi c-blue">
        <div class="fdd-el-kpi-val" id="el-k-total">—</div>
        <div class="fdd-el-kpi-lbl">Total Emails</div>
      </div>
      <div class="fdd-el-kpi c-green">
        <div class="fdd-el-kpi-val" id="el-k-processed">—</div>
        <div class="fdd-el-kpi-lbl">Processed</div>
      </div>
      <div class="fdd-el-kpi c-amber">
        <div class="fdd-el-kpi-val" id="el-k-partial">—</div>
        <div class="fdd-el-kpi-lbl">Partially Processed</div>
      </div>
      <div class="fdd-el-kpi c-red">
        <div class="fdd-el-kpi-val" id="el-k-pwd">—</div>
        <div class="fdd-el-kpi-lbl">Password Required</div>
      </div>
      <div class="fdd-el-kpi c-violet">
        <div class="fdd-el-kpi-val" id="el-k-new">—</div>
        <div class="fdd-el-kpi-lbl">New / Unprocessed</div>
      </div>
    </div>

    <!-- Controls bar -->
    <div class="fdd-el-controls">
      <div class="fdd-el-search-wrap">
        <span>🔍</span>
        <input class="fdd-el-search" id="el-search" placeholder="Search by subject, sender…">
      </div>
      <select class="fdd-el-status-filter" id="el-status-filter">
        <option value="All">All Statuses</option>
        <option value="New">New</option>
        <option value="Processed">Processed</option>
        <option value="Partially Processed">Partially Processed</option>
        <option value="Password Required">Password Required</option>
        <option value="Failed">Failed</option>
      </select>
      <button class="fdd-btn fdd-btn-primary" id="el-btn-fetch">⬇ Fetch Now</button>
      <button class="fdd-btn fdd-btn-ghost" id="el-btn-fix-access" title="Repair File records so Fund Document role users can preview files">🔧 Fix File Access</button>
      <div class="fdd-el-last-fetch" id="el-last-fetch"></div>
    </div>

    <!-- Email table -->
    <div class="fdd-table-card">
      <div class="fdd-table-header">
        <div class="fdd-table-title">
          <span>Emails</span>
          <span class="fdd-count-chip" id="el-count-chip">0</span>
        </div>
      </div>
      <div class="fdd-table-wrap">
        <table class="fdd-table">
          <thead><tr>
            <th>Received</th>
            <th>From</th>
            <th>Subject</th>
            <th style="text-align:center">Attachments</th>
            <th style="text-align:center">Status</th>
            <th style="text-align:center">Action</th>
          </tr></thead>
          <tbody id="el-tbody">
            <tr><td colspan="6" class="fdd-empty"><span class="fdd-empty-icon">📧</span>No emails yet</td></tr>
          </tbody>
        </table>
      </div>
      <div class="fdd-pagination" id="el-pagination" style="display:none">
        <div id="el-page-info"></div>
        <div class="fdd-page-btns" id="el-page-btns"></div>
      </div>
    </div>

  </div><!-- /#fdd-email-panel -->

  <!-- EMAIL DETAIL MODAL -->
  <div class="fdd-el-modal-overlay" id="el-modal-overlay" style="display:none"></div>
  <div class="fdd-el-modal" id="el-modal" style="display:none">
    <div class="fdd-el-modal-hdr">
      <div>
        <div class="fdd-el-modal-subject" id="el-modal-subject">—</div>
        <div class="fdd-el-modal-meta" id="el-modal-meta"></div>
      </div>
      <button class="fdd-el-modal-close" id="el-modal-close">✕</button>
    </div>
    <div class="fdd-el-modal-body">
      <!-- Email body -->
      <div class="fdd-el-modal-section" id="el-modal-body-section">
        <div class="fdd-section-label">✉️ Email Body</div>
        <div class="fdd-el-modal-email-body" id="el-modal-email-body"></div>
      </div>
      <!-- Simplified attachments list: filename + status badge + action -->
      <div class="fdd-el-modal-section">
        <div class="fdd-section-label">📎 Attachments</div>
        <div id="el-modal-attachments"></div>
      </div>
    </div>
  </div>

  <!-- ── DUPLICATE CONFIRMATION MODAL ── -->
  <div class="fdd-dup-overlay" id="dup-overlay" style="display:none"></div>
  <div class="fdd-dup-modal" id="dup-modal" style="display:none">
    <div class="fdd-dup-icon">⚠️</div>
    <div class="fdd-dup-title">File Already Exists in Clean Documents</div>
    <div class="fdd-dup-msg"  id="dup-msg"></div>
    <div class="fdd-dup-btns">
      <button class="fdd-dup-btn warning" id="dup-btn-replace">🔄 Replace Existing File</button>
      <button class="fdd-dup-btn primary" id="dup-btn-new">📄 Add as New File with Email Content &amp; Date</button>
      <button class="fdd-dup-btn ghost"   id="dup-btn-cancel">✕ Cancel</button>
    </div>
    <div class="fdd-dup-hint" id="dup-hint"></div>
  </div>

  <!-- ── DOCUMENT QUICK PREVIEW PANEL ── -->
  <div class="fdd-preview-overlay" id="fdd-preview-overlay"></div>
  <div class="fdd-preview-panel" id="fdd-preview-panel">
    <div class="fdd-preview-hdr">
      <div style="min-width:0">
        <div class="fdd-preview-fname" id="fdd-preview-fname">Document Preview</div>
        <div class="fdd-preview-chips" id="fdd-preview-chips"></div>
      </div>
      <div class="fdd-preview-hdr-actions">
        <button class="fdd-btn-sm" id="btn-preview-download" title="Download with the name shown">⬇ Download</button>
        <button class="fdd-btn-sm" id="btn-preview-newtab" title="Open in new tab">⬀ New Tab</button>
        <button class="fdd-preview-close" id="btn-preview-close" title="Close">✕</button>
      </div>
    </div>
    <div class="fdd-preview-body" id="fdd-preview-body">
      <div class="fdd-preview-loading">
        <div class="fdd-preview-spin"></div>
        <span>Loading preview…</span>
      </div>
    </div>
  </div>

  <!-- ── FUND DETAIL MODAL ── -->
  <div class="fdd-fund-overlay" id="fdd-fund-overlay" style="display:none">
    <div class="fdd-fund-modal">
      <div class="fdd-fund-modal-hdr">
        <div>
          <div class="fdd-fund-modal-title" id="fund-modal-title">Fund</div>
          <div class="fdd-fund-modal-meta" id="fund-modal-meta"></div>
        </div>
        <button class="fdd-fund-modal-close" id="btn-fund-close" title="Close">✕</button>
      </div>
      <div class="fdd-fund-modal-tabs">
        <button class="fdd-fund-mtab active" data-ftab="docs">📄 Documents</button>
        <button class="fdd-fund-mtab" data-ftab="compliance">📋 Compliance</button>
      </div>
      <div class="fdd-fund-modal-body" id="fund-modal-body">
        <div class="fdd-preview-loading"><div class="fdd-preview-spin"></div><span>Loading…</span></div>
      </div>
    </div>
  </div>

</div><!-- /.fdd-wrap -->
`);

// ── STATE ─────────────────────────────────────────────────────────────────────
let allRows = [], filteredRows = [], reviewRows = [];
let allCats = [];


// Returns "CODE — Name" if a category name exists (even if same as code when user updates it)
// Once the user sets a proper name in Document Category, it will show automatically.
function _catLabel(code) {
    if (!code) return '';
    const doc = allCats.find(c => c.category_code === code);
    if (doc && doc.category_name && doc.category_name.trim() && doc.category_name !== code) {
        return `${code} — ${doc.category_name}`;
    }
    return code;
}
let allAssetHeads = [];           // [{id, label, shortcode}]
let subHeadCache  = {};           // { asset_head_id: [{id, label}] }
let sortCol = 'creation', sortAsc = false;
let currentPage = 1, currentTab = 'clean';
const PAGE_SIZE   = 50;
const MONTH_ORDER = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'];
const QTR_ORDER   = ['Q1','Q2','Q3','Q4'];
const selections  = { ah: new Set(), sh: new Set(), fund: new Set(), fy: new Set(), qtr: new Set(), mon: new Set(), cat: new Set(), ext: new Set(), 'comp-fy': new Set(), 'comp-fund': new Set(), 'comp-cat': new Set() };

// ── TABS ──────────────────────────────────────────────────────────────────────
document.querySelectorAll('.fdd-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        document.querySelectorAll('.fdd-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        currentTab = tab.dataset.tab;
        switchTab();
    });
});

function switchTab() {
    const isReview     = currentTab === 'review';
    const isCompliance = currentTab === 'compliance';
    const isEmail      = currentTab === 'email';
    const isData       = !isReview && !isCompliance && !isEmail;
    const isAll        = currentTab === 'all';

    document.getElementById('fdd-filter-bar').style.display       = isData ? '' : 'none';
    document.getElementById('fdd-main-bulk').style.display         = (isData && mainSelected.size) ? 'flex' : 'none';
    document.getElementById('fdd-results-panel').style.display     = isData ? '' : 'none';
    document.getElementById('fdd-charts').style.display            = isData && filteredRows.length ? 'grid' : 'none';
    document.getElementById('fdd-charts-toggle').style.display     = isData && filteredRows.length ? 'flex' : 'none';
    document.getElementById('fdd-review-panel').style.display      = isReview ? '' : 'none';
    document.getElementById('fdd-compliance-panel').style.display  = isCompliance ? '' : 'none';
    document.getElementById('fdd-email-panel').style.display       = isEmail ? '' : 'none';
    // Show Action column only on All Documents tab
    document.querySelectorAll('.c-action-col').forEach(el => el.style.display = isAll ? '' : 'none');

    if (isReview)          renderReviewTable();
    else if (isCompliance) renderComplianceTab();
    else if (isEmail)      renderEmailLog();
    else                   applyFilters();
}

// ── TRIGGER LABEL — canvas-based smart truncation ─────────────────────────────
// Uses OffscreenCanvas when available, falls back to a hidden <canvas>.
const _ms_canvas = (typeof OffscreenCanvas !== 'undefined')
    ? new OffscreenCanvas(0, 0)
    : document.createElement('canvas');
const _ms_ctx = _ms_canvas.getContext('2d');

function _measureText(text) {
    _ms_ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif';
    return _ms_ctx.measureText(text).width;
}

/**
 * Writes the smartest possible label into `trigger`:
 *  - 0 selected  → defaultLabel (gray)
 *  - 1 selected  → the value itself
 *  - N selected  → "Val1, Val2 +N more" — as many values as fit the trigger width,
 *                  with a "+N more" suffix reserving space in the measurement loop.
 * Always sets `title` to the full comma-separated list for native tooltip.
 */
function _buildTriggerLabel(trigger, values, defaultLabel) {
    if (!values.length) {
        trigger.textContent = defaultLabel;
        trigger.classList.remove('has-sel');
        trigger.removeAttribute('title');
        return;
    }

    values = values.map(v => v === NO_EXT ? 'No Extension' : v);
    trigger.classList.add('has-sel');
    trigger.title = values.join(', ');   // native hover tooltip shows everything

    if (values.length === 1) {
        trigger.textContent = values[0];
        return;
    }

    // Available px inside the trigger.
    // Trigger has: padding-left 11px + padding-right 28px (arrow) + 6px buffer = 45px overhead.
    const avail = (trigger.offsetWidth || 180) - 45;

    let shown   = 0;
    let runW    = 0;

    for (let i = 0; i < values.length; i++) {
        const sep    = i === 0 ? '' : ', ';
        const chunk  = sep + values[i];
        const chunkW = _measureText(chunk);
        const left   = values.length - i - 1;
        // Pre-measure the "+N more" suffix that would appear after this item
        const moreW  = left > 0 ? _measureText(` +${left} more`) : 0;

        if (runW + chunkW + moreW <= avail) {
            runW += chunkW;
            shown = i + 1;
        } else {
            break;
        }
    }

    // Always display at least the first value even if it overflows
    if (shown === 0) shown = 1;

    const hidden = values.length - shown;
    trigger.textContent = values.slice(0, shown).join(', ') + (hidden > 0 ? ` +${hidden} more` : '');
}

// ── MULTISELECT ───────────────────────────────────────────────────────────────
function makeMultiselect(triggerId, dropId, itemsId, key, searchId) {
    const trigger = document.getElementById(triggerId);
    const drop    = document.getElementById(dropId);
    const itemsEl = document.getElementById(itemsId);

    trigger.addEventListener('click', e => {
        e.stopPropagation();
        document.querySelectorAll('.fdd-ms-dropdown.open').forEach(d => { if (d !== drop) d.classList.remove('open'); });
        drop.classList.toggle('open');
    });
    drop.addEventListener('click', e => e.stopPropagation());

    // Current search text is kept here so it can be reapplied after every
    // populate() rebuild (populate() wipes and recreates the item nodes on
    // each filter change, which used to silently drop the active search).
    let searchQuery = '';
    const applySearchFilter = () => {
        if (!searchId) return;
        itemsEl.querySelectorAll('.fdd-ms-item').forEach(item => {
            item.style.display = item.dataset.val.toLowerCase().includes(searchQuery) ? '' : 'none';
        });
    };
    if (searchId) {
        document.getElementById(searchId).addEventListener('input', function() {
            searchQuery = this.value.toLowerCase();
            applySearchFilter();
        });
    }

    const labels = { ah:'All Asset Classes', sh:'All Sub Asset Classes', fund:'All Funds', fy:'All Years', qtr:'All Quarters', mon:'All Months', cat:'All Categories', ext:'All Extensions', 'comp-fy':'All Years', 'comp-fund':'All Funds', 'comp-cat':'All Categories' };

    // Central refresh — called after every toggle, clear, and window-resize
    const refresh = () => _buildTriggerLabel(trigger, [...selections[key]], labels[key]);

    const selectAllBtn = drop.querySelector('.fdd-ms-selectall');
    const clearAllBtn  = drop.querySelector('.fdd-ms-clearall');
    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', () => {
            itemsEl.querySelectorAll('.fdd-ms-item').forEach(item => {
                if (item.style.display === 'none') return; // respect active search filter
                selections[key].add(item.dataset.val);
                const cb = item.querySelector('input');
                if (cb) cb.checked = true;
            });
            refresh();
            cascadeFilters();
        });
    }
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', () => {
            selections[key].clear();
            itemsEl.querySelectorAll('input').forEach(cb => cb.checked = false);
            refresh();
            cascadeFilters();
        });
    }

    return {
        populate(values) {
            itemsEl.innerHTML = '';
            values.forEach(v => {
                // Support both plain strings and {value, label} objects
                const val   = (v && typeof v === 'object') ? v.value : v;
                const label = (v && typeof v === 'object') ? v.label  : v;
                const item = document.createElement('div');
                item.className = 'fdd-ms-item'; item.dataset.val = val;
                const cb = document.createElement('input');
                cb.type = 'checkbox'; cb.checked = selections[key].has(val);
                cb.addEventListener('change', () => {
                    if (cb.checked) selections[key].add(val); else selections[key].delete(val);
                    refresh();
                    cascadeFilters();
                });
                item.appendChild(cb);
                item.appendChild(document.createTextNode(label));
                item.addEventListener('click', e => { if (e.target !== cb) cb.click(); });
                itemsEl.appendChild(item);
            });
            applySearchFilter(); // keep the dropdown filtered after a rebuild
            refresh(); // re-render label after options change (e.g. tab switch)
        },
        clear() {
            selections[key].clear();
            itemsEl.querySelectorAll('input').forEach(cb => cb.checked = false);
            _buildTriggerLabel(trigger, [], labels[key]);
        },
        refresh // exposed so window-resize can recompute all triggers
    };
}

document.addEventListener('click', () => document.querySelectorAll('.fdd-ms-dropdown.open').forEach(d => d.classList.remove('open')));

const msAh   = makeMultiselect('ms-ah-trigger','ms-ah-drop','ms-ah-items','ah','ms-ah-search');
const msSh   = makeMultiselect('ms-sh-trigger','ms-sh-drop','ms-sh-items','sh','ms-sh-search');
const msFund = makeMultiselect('ms-fund-trigger','ms-fund-drop','ms-fund-items','fund','ms-fund-search');
const msFy   = makeMultiselect('ms-fy-trigger','ms-fy-drop','ms-fy-items','fy','ms-fy-search');
const msQtr  = makeMultiselect('ms-qtr-trigger','ms-qtr-drop','ms-qtr-items','qtr','ms-qtr-search');
const msMon  = makeMultiselect('ms-mon-trigger','ms-mon-drop','ms-mon-items','mon','ms-mon-search');
const msCat  = makeMultiselect('ms-cat-trigger','ms-cat-drop','ms-cat-items','cat','ms-cat-search');
const msExt  = makeMultiselect('ms-ext-trigger','ms-ext-drop','ms-ext-items','ext','ms-ext-search');

// Recompute "+N more" truncation whenever the viewport is resized
window.addEventListener('resize', () => {
    [msAh, msSh, msFund, msFy, msQtr, msMon, msCat, msExt].forEach(ms => ms.refresh());
});

// ── FETCH ─────────────────────────────────────────────────────────────────────
function fetchDocuments() {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_all_fund_documents',
        callback: r => {
            allRows    = r.message || [];
            reviewRows = allRows.filter(x => !x.parseable);
            updateKPICards();
            updateTabBadges();
            populateFilters();
            applyFilters();
        }
    });
}

function fetchCategories(cb) {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
        callback: r => { allCats = r.message || []; if (cb) cb(); }
    });
}

function fetchAssetHeads(cb) {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_asset_heads',
        callback: r => { allAssetHeads = r.message || []; if (cb) cb(); }
    });
}

function fetchSubHeads(assetHeadId, cb) {
    if (!assetHeadId) { cb([]); return; }
    if (subHeadCache[assetHeadId]) { cb(subHeadCache[assetHeadId]); return; }
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_valid_sub_heads',
        args: { asset_head_id: assetHeadId },
        callback: r => {
            subHeadCache[assetHeadId] = r.message || [];
            cb(subHeadCache[assetHeadId]);
        }
    });
}

let allFundStatuses = [];   // loaded from Current Fund Status doctype

function fetchFundStatuses(cb) {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_fund_statuses',
        callback: r => { allFundStatuses = r.message || []; if (cb) cb(); }
    });
}

function buildStatusSelect(selected, style) {
    const opts = [{ name: '', shortcode: '' }, ...allFundStatuses].map(s =>
        `<option value="${_esc(s.name)}" ${s.name === selected ? 'selected' : ''}>${s.name || '— Status —'}</option>`
    ).join('');
    return `<select name="current_fund_status" style="${style||'width:110px'}">${opts}</select>`;
}

function buildAhSelect(selectedId) {
    const opts = allAssetHeads.map(ah =>
        `<option value="${_esc(ah.id)}" ${ah.id == selectedId ? 'selected' : ''}>${_esc(ah.label)}</option>`
    ).join('');
    return `<option value="">— Asset Class —</option>${opts}`;
}

function buildShSelect(shList, selectedId) {
    const opts = shList.map(sh =>
        `<option value="${_esc(sh.id)}" ${sh.id == selectedId ? 'selected' : ''}>${_esc(sh.label)}</option>`
    ).join('');
    return `<option value="">— Sub Asset Class —</option>${opts}`;
}

// ── KPI CARDS ─────────────────────────────────────────────────────────────────
function updateKPICards() {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const lastWeek = allRows.filter(r => r.creation && new Date(r.creation) >= weekAgo).length;

    document.getElementById('kpi-total').textContent    = allRows.length.toLocaleString('en-IN');
    document.getElementById('kpi-funds').textContent    = new Set(allRows.map(r => r.fund_name).filter(Boolean)).size;
    document.getElementById('kpi-house').textContent    = new Set(allRows.map(r => (r.fund_name || '').split(' ')[0]).filter(Boolean)).size;
    document.getElementById('kpi-lastweek').textContent = lastWeek.toLocaleString('en-IN');
}

function showKpiDrillDown(title, rows) {
    const overlay = document.createElement('div');
    overlay.className = 'fdd-drill-overlay';
    let visibleRows = rows;

    function buildRows(list) {
        if (!list.length) return `<div class="fdd-drill-empty">No results found</div>`;
        return list.map((r, i) => `
            <div class="fdd-drill-row">
              <span class="fdd-drill-idx">${i + 1}</span>
              <div style="flex:1;min-width:0">
                <div class="fdd-drill-name">${_esc(r.name)}</div>
                ${r.sub ? `<div class="fdd-drill-sub">${_esc(r.sub)}</div>` : ''}
              </div>
              <span class="fdd-drill-count">${r.count} doc${r.count !== 1 ? 's' : ''}</span>
            </div>`).join('');
    }

    const hasSub = rows.some(r => r.sub);

    overlay.innerHTML = `
      <div class="fdd-drill-modal">
        <div class="fdd-drill-hdr">
          <span class="fdd-drill-title">${title}</span>
          <div style="display:flex;align-items:center">
            <button class="fdd-drill-dl" id="fdd-drill-dl-btn">⬇ Download CSV</button>
            <button class="fdd-drill-close">✕</button>
          </div>
        </div>
        <div class="fdd-drill-search">
          <input type="text" placeholder="Search…" id="fdd-drill-search-input">
        </div>
        <div class="fdd-drill-body" id="fdd-drill-body">${buildRows(rows)}</div>
      </div>`;

    document.body.appendChild(overlay);

    overlay.querySelector('.fdd-drill-close').addEventListener('click', () => overlay.remove());
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    overlay.querySelector('#fdd-drill-search-input').addEventListener('input', function() {
        const q = this.value.toLowerCase();
        visibleRows = q ? rows.filter(r => r.name.toLowerCase().includes(q) || (r.sub||'').toLowerCase().includes(q)) : rows;
        overlay.querySelector('#fdd-drill-body').innerHTML = buildRows(visibleRows);
    });

    overlay.querySelector('#fdd-drill-dl-btn').addEventListener('click', () => {
        const headers = hasSub ? ['#','Name','Sub','Docs'] : ['#','Name','Docs'];
        const csvRows = [
            headers.join(','),
            ...visibleRows.map((r, i) => {
                const cells = hasSub
                    ? [i+1, `"${(r.name||'').replace(/"/g,'""')}"`, `"${(r.sub||'').replace(/"/g,'""')}"`, r.count]
                    : [i+1, `"${(r.name||'').replace(/"/g,'""')}"`, r.count];
                return cells.join(',');
            })
        ];
        const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement('a');
        a.href     = url;
        a.download = `${title.replace(/[^a-z0-9]/gi,'_')}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    });
}

function updateTabBadges() {
    const clean = allRows.filter(r => r.parseable);
    document.getElementById('tab-badge-clean').textContent  = clean.length;
    document.getElementById('tab-badge-review').textContent = reviewRows.length;
    document.getElementById('tab-badge-all').textContent    = allRows.length;
}

// ── FILTERS ───────────────────────────────────────────────────────────────────
function populateFilters() {
    cascadeFilters();
}

function cascadeFilters() {
    const src = currentTab === 'all' ? allRows : allRows.filter(r => r.parseable);

    // Returns true if row satisfies all active selections except the one named by exceptKey
    function matchExcept(r, exceptKey) {
        if (exceptKey !== 'ah'   && selections.ah.size   && !selections.ah.has(r.asset_head_name))  return false;
        if (exceptKey !== 'sh'   && selections.sh.size   && !selections.sh.has(r.sub_head_name))    return false;
        if (exceptKey !== 'fund' && selections.fund.size && !selections.fund.has(r.fund_name))      return false;
        if (exceptKey !== 'fy'   && selections.fy.size   && !selections.fy.has(r.financial_year))   return false;
        if (exceptKey !== 'qtr'  && selections.qtr.size  && !selections.qtr.has(r.quarter))        return false;
        if (exceptKey !== 'mon'  && selections.mon.size  && !selections.mon.has(r.month))           return false;
        if (exceptKey !== 'cat'  && selections.cat.size  && !selections.cat.has(r.category))        return false;
        if (exceptKey !== 'ext'  && selections.ext.size  && !selections.ext.has(extKey(r))) return false;
        return true;
    }

    const ahVals   = [...new Set(src.filter(r => matchExcept(r,'ah')).map(r => r.asset_head_name).filter(Boolean))].sort();
    const shVals   = [...new Set(src.filter(r => matchExcept(r,'sh')).map(r => r.sub_head_name).filter(Boolean))].sort();
    const fundVals = [...new Set(src.filter(r => matchExcept(r,'fund')).map(r => r.fund_name).filter(Boolean))].sort();
    const fyVals   = [...new Set(src.filter(r => matchExcept(r,'fy')).map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const catVals  = [...new Set(src.filter(r => matchExcept(r,'cat')).map(r => r.category).filter(Boolean))].sort();
    const extVals  = [...new Set(src.filter(r => matchExcept(r,'ext')).map(r => extKey(r)))].sort();

    // Remove stale selections that are no longer valid given other active filters
    selections.ah.forEach(v   => { if (!ahVals.includes(v))   selections.ah.delete(v); });
    selections.sh.forEach(v   => { if (!shVals.includes(v))   selections.sh.delete(v); });
    selections.fund.forEach(v => { if (!fundVals.includes(v)) selections.fund.delete(v); });
    selections.fy.forEach(v   => { if (!fyVals.includes(v))   selections.fy.delete(v); });
    selections.cat.forEach(v  => { if (!catVals.includes(v))  selections.cat.delete(v); });
    selections.ext.forEach(v  => { if (!extVals.includes(v))  selections.ext.delete(v); });

    msAh.populate(ahVals);
    msSh.populate(shVals);
    msFund.populate(fundVals);
    msFy.populate(fyVals);
    msQtr.populate(['Q1','Q2','Q3','Q4']);
    msMon.populate(MONTH_ORDER);
    msCat.populate(catVals.map(code => ({ value: code, label: _catLabel(code) })));
    msExt.populate(extVals.map(e => ({ value: e, label: e === NO_EXT ? 'No Extension (can\'t preview)' : e.toUpperCase() })));
}

function applyFilters() {
    const src    = currentTab === 'all' ? allRows : allRows.filter(r => r.parseable);
    const search = document.getElementById('fdd-search').value.toLowerCase().trim();

    filteredRows = src.filter(r => {
        if (selections.ah.size   && !selections.ah.has(r.asset_head_name)) return false;
        if (selections.sh.size   && !selections.sh.has(r.sub_head_name)) return false;
        if (selections.fund.size && !selections.fund.has(r.fund_name)) return false;
        if (selections.fy.size   && !selections.fy.has(r.financial_year)) return false;
        if (selections.qtr.size  && !selections.qtr.has(r.quarter)) return false;
        if (selections.mon.size  && !selections.mon.has(r.month)) return false;
        if (selections.cat.size  && !selections.cat.has(r.category)) return false;
        if (selections.ext.size  && !selections.ext.has(extKey(r))) return false;
        if (search) {
            const hay = [r.current_fund_status,r.asset_head_name,r.sub_head_name,r.fund_name,r.financial_year,r.month,r.quarter,r.category,r.file_reference,r.original_filename].join(' ').toLowerCase();
            if (!hay.includes(search)) return false;
        }
        return true;
    });

    filteredRows.sort((a, b) => {
        if (sortCol === 'modified' || sortCol === 'creation') {
            // Date sort — latest first by default
            const av = (a[sortCol] || ''), bv = (b[sortCol] || '');
            return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
        }
        if (['financial_year','quarter','month'].includes(sortCol)) {
            const fyD = sortAsc
                ? (a.financial_year||'').localeCompare(b.financial_year||'')
                : (b.financial_year||'').localeCompare(a.financial_year||'');
            if (fyD) return fyD;
            const qA = QTR_ORDER.indexOf(a.quarter), qB = QTR_ORDER.indexOf(b.quarter);
            if (qA !== qB) return sortAsc ? qA - qB : qB - qA;
            const mA = MONTH_ORDER.indexOf(a.month), mB = MONTH_ORDER.indexOf(b.month);
            return sortAsc ? mA - mB : mB - mA;
        }
        const av = (a[sortCol]||'').toString(), bv = (b[sortCol]||'').toString();
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });

    updateResultsHeader();
    renderCharts();
    currentPage = 1;
    renderPage();
}

function updateResultsHeader() {
    const n   = filteredRows.length;
    const src = currentTab === 'all' ? allRows : allRows.filter(r => r.parseable);
    document.getElementById('fdd-results-title').textContent =
        n === src.length ? (currentTab === 'clean' ? 'Clean Documents' : 'All Documents') : 'Filtered Results';
    document.getElementById('fdd-count-chip').textContent = n.toLocaleString('en-IN');
    document.getElementById('fdd-charts').style.display   = n ? 'grid' : 'none';
    document.getElementById('fdd-charts-toggle').style.display = n ? 'flex' : 'none';
}

// Charts toggle: closed by default; this browser remembers the choice.
(function setupChartsToggle() {
    const KEY = 'fdd-charts-open';
    const btn = document.getElementById('fdd-charts-toggle');
    const box = document.getElementById('fdd-charts');
    if (!btn || !box) return;
    const apply = (open) => {
        box.classList.toggle('fdd-charts-closed', !open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.getElementById('fdd-charts-toggle-label').textContent = open ? 'Hide charts' : 'Show charts';
    };
    let open = false;
    try { open = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage blocked */ }
    apply(open);
    btn.addEventListener('click', () => {
        open = !open;
        apply(open);
        try { localStorage.setItem(KEY, open ? '1' : '0'); } catch (e) { /* storage blocked */ }
    });
})();

// ── CHARTS ────────────────────────────────────────────────────────────────────
function renderCharts() {
    if (!filteredRows.length) return;

    const qtrCounts = {};
    QTR_ORDER.forEach(q => qtrCounts[q] = 0);
    filteredRows.forEach(r => { if (r.quarter) qtrCounts[r.quarter] = (qtrCounts[r.quarter]||0)+1; });
    const qtrEntries = Object.entries(qtrCounts).filter(([,v])=>v);
    renderBarChart('chart-qtr', qtrEntries, 'teal');
    document.getElementById('chart-qtr-total').textContent = filteredRows.length + ' docs';

    const fundCounts = {};
    filteredRows.forEach(r => { if (r.fund_name) fundCounts[r.fund_name] = (fundCounts[r.fund_name]||0)+1; });
    const fundEntries = Object.entries(fundCounts).sort((a,b)=>b[1]-a[1]).slice(0,6);
    renderBarChart('chart-fund', fundEntries, 'blue');
    document.getElementById('chart-fund-total').textContent = fundEntries.length + ' funds';

    const catCounts = {};
    filteredRows.forEach(r => { if (r.category) catCounts[r.category] = (catCounts[r.category]||0)+1; });
    const catEntries = Object.entries(catCounts).sort((a,b)=>b[1]-a[1]).slice(0,6)
        .map(([code, count]) => [_catLabel(code), count]);
    renderBarChart('chart-cat', catEntries, 'violet');
    document.getElementById('chart-cat-total').textContent = catEntries.length + ' types';
}

function renderBarChart(id, entries, color) {
    const el = document.getElementById(id);
    if (!entries.length) { el.innerHTML = '<div class="fdd-chart-empty">No data</div>'; return; }
    const max = Math.max(...entries.map(([,v])=>v)) || 1;
    el.innerHTML = entries.map(([label, count]) => `
        <div class="fdd-bar-row">
          <div class="fdd-bar-label" title="${label}">${label.length > 10 ? label.slice(0,9)+'…' : label}</div>
          <div class="fdd-bar-track">
            <div class="fdd-bar-fill ${color}" style="width:${Math.round((count/max)*100)}%"></div>
          </div>
          <div class="fdd-bar-count">${count}</div>
        </div>`).join('');
}

// ── TABLE ─────────────────────────────────────────────────────────────────────
// original_filename/file_extension can be blank or a bare descriptive name with
// no ".ext" suffix — fall back to the extension on the actual stored file URL.
function resolveExt(fileExtension, fileUrl) {
    if (fileExtension) return fileExtension.toLowerCase();
    const parts = (fileUrl || '').split('.');
    if (parts.length < 2) return '';
    const last = parts.pop();
    return /^[A-Za-z0-9]{1,5}$/.test(last) ? last.toLowerCase() : '';
}

// Filter key for the Extensions multiselect: files with no resolvable
// extension (can't be previewed) get their own selectable "No Extension" value.
var NO_EXT = '__none__';
function extKey(r) {
    return resolveExt(r.file_extension, r.file) || NO_EXT;
}

function extClass(ext) {
    if (!ext) return 'fdd-ext-other';
    const e = ext.toLowerCase();
    if (e === 'pdf') return 'fdd-ext-pdf';
    if (['xlsx','xls','xlsm'].includes(e)) return 'fdd-ext-xlsx';
    return 'fdd-ext-other';
}

// ── FILE VIEWER — fetch blob → open inline in new tab ─────────────────────────
// The download_file endpoint sends Content-Disposition: attachment which forces
// a save dialog. Fetching as a Blob and opening via createObjectURL lets the
// browser render the file inline (PDF viewer, image viewer, etc.).
function openFileInTab(fileUrl, filename) {
    frappe.show_alert({ message: 'Opening file…', indicator: 'blue' });
    fetch(`/api/method/frappe.utils.file_manager.download_file?file_url=${encodeURIComponent(fileUrl)}`, {
        credentials: 'same-origin',
        headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token }
    })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(blob => {
        // Wrap in a File (not a plain Blob) so Chrome's built-in PDF/image viewer
        // uses the real filename — instead of the random blob:// id — as the
        // suggested name when the user hits its own Download/Save button.
        const name = _downloadName(filename, fileUrl);
        const namedFile = new File([blob], name, { type: blob.type });
        const blobUrl = URL.createObjectURL(namedFile);
        const tab = window.open(blobUrl, '_blank');
        if (!tab) {
            // popup blocked — fall back to a temporary anchor click
            const a = document.createElement('a');
            a.href = blobUrl; a.target = '_blank'; document.body.appendChild(a);
            a.click(); document.body.removeChild(a);
        }
        // Revoke after 2 min — long enough for the tab to fully load
        setTimeout(() => URL.revokeObjectURL(blobUrl), 120_000);
    })
    .catch(() => frappe.show_alert({ message: 'Could not open file', indicator: 'red' }));
}
window.openFileInTab = openFileInTab;

// Name a downloaded file exactly as shown in the dashboard (original_filename).
// Only characters no OS allows in a filename are replaced, and the extension of
// the stored file is appended when original_filename has none.
function _downloadName(filename, fileUrl) {
    const stored = decodeURIComponent((fileUrl || '').split('/').pop() || '');
    let name = (filename || '').trim() || stored || 'document';
    name = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, '_');
    const ext = (stored.match(/\.([A-Za-z0-9]{1,5})$/) || [])[1];
    if (ext && !name.toLowerCase().endsWith('.' + ext.toLowerCase())) name += '.' + ext;
    return name;
}

function _fetchFileBlob(fileUrl) {
    return fetch(`/api/method/frappe.utils.file_manager.download_file?file_url=${encodeURIComponent(fileUrl)}`, {
        credentials: 'same-origin',
        headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token }
    }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); });
}

function _saveBlob(blob, name) {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 120_000);
}

// Fetch as a Blob and save it using the original filename (instead of the
// blob:// URL's random name, which is what a plain window.open download gets).
function downloadFileWithName(fileUrl, filename, { quiet = false } = {}) {
    if (!quiet) frappe.show_alert({ message: 'Downloading…', indicator: 'blue' });
    return _fetchFileBlob(fileUrl)
        .then(blob => _saveBlob(blob, _downloadName(filename, fileUrl)))
        .catch(e => {
            if (!quiet) frappe.show_alert({ message: 'Could not download file', indicator: 'red' });
            throw e;
        });
}
window.downloadFileWithName = downloadFileWithName;

function renderPage() {
    const tbody    = document.getElementById('fdd-tbody');
    const pageRows = filteredRows.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);
    if (!pageRows.length) {
        tbody.innerHTML = '<tr><td colspan="12" class="fdd-empty"><span class="fdd-empty-icon">🔍</span>No documents found</td></tr>';
        document.getElementById('fdd-pagination').style.display = 'none';
        return;
    }
    tbody.innerHTML = pageRows.map(r => {
        const ext   = resolveExt(r.file_extension, r.file);
        const link  = r.file
            ? `<a href="#" class="fdd-file-open"
                   data-file-url="${encodeURIComponent(r.file)}"
                   data-filename="${_esc(r.original_filename||'')}"
                   data-status="${_esc(r.current_fund_status||'')}"
                   data-ah="${_esc(r.asset_head_name||r.asset_head||'')}"
                   data-sh="${_esc(r.sub_head_name||r.sub_head||'')}"
                   data-fund="${_esc(r.fund_name||'')}"
                   data-fy="${_esc(r.financial_year||'')}"
                   data-qtr="${_esc(r.quarter||'')}"
                   data-mon="${_esc(r.month||'')}"
                   data-cat="${_esc(r.category||'')}"
                   data-ref="${_esc(r.file_reference||'')}"
                   data-ext="${_esc(ext)}"
                   title="${_esc(r.original_filename||'Open')}"><span class="fdd-ext ${extClass(ext)}">${ext ? ext.toUpperCase() : '📄'}</span></a>`
            : '<span style="color:var(--gray-300)">—</span>';
        const isSel = mainSelected.has(r.name);
        return `<tr data-name="${r.name}" class="${isSel ? 'fdd-row-sel' : ''}">
            <td class="fdd-main-cb-col"><input type="checkbox" class="fdd-main-row-cb" ${isSel ? 'checked' : ''}></td>
            <td class="c-file">${link}</td>
            <td class="fund-name fdd-fund-link" data-fund="${_esc(r.fund_name||'')}" title="View all ${_esc(r.fund_name||'')} documents">${_esc(r.fund_name||'—')}</td>
            <td class="c-fy">${r.financial_year ? `<span class="fdd-fy-chip">${r.financial_year}</span>` : '—'}</td>
            <td class="c-qtr">${r.quarter ? `<span class="fdd-qtr-chip">${r.quarter}</span>` : '—'}</td>
            <td class="c-mon">${r.month||'—'}</td>
            <td class="c-cat">${r.category ? `<span class="fdd-cat-chip" title="${_esc(_catLabel(r.category))}">${_esc(_catLabel(r.category))}</span>` : '—'}</td>
            <td class="c-status">${r.current_fund_status ? `<span class="fdd-cat-chip">${_esc(r.current_fund_status)}</span>` : '—'}</td>
            <td class="c-ah">${_esc(r.asset_head_name||r.asset_head||'—')}</td>
            <td class="c-sh">${_esc(r.sub_head_name||r.sub_head||'—')}</td>
            <td class="c-ref">${_esc(r.file_reference||'—')}</td>
            <td class="fdd-action-cell c-action-col">${currentTab === 'all' ? `<button class="fdd-main-row-edit" data-name="${r.name}" title="Edit and rename this document">✏ Edit</button>` : ''}</td>
        </tr>`;
    }).join('');
    renderPagination();
    syncMainHeadCb();

    // Wire checkboxes for this page's rows
    tbody.querySelectorAll('.fdd-main-row-cb').forEach(cb => {
        cb.addEventListener('change', () => {
            const tr   = cb.closest('tr');
            const name = tr.dataset.name;
            if (cb.checked) { mainSelected.add(name); tr.classList.add('fdd-row-sel'); }
            else            { mainSelected.delete(name); tr.classList.remove('fdd-row-sel'); }
            syncMainHeadCb();
            updateMainBulk();
        });
    });

    // Wire per-row Edit buttons → inline editable row
    tbody.querySelectorAll('.fdd-main-row-edit').forEach(btn => {
        btn.addEventListener('click', () => {
            const name = btn.dataset.name;
            const r    = allRows.find(x => x.name === name);
            if (!r) return;
            const tr = btn.closest('tr');
            if (tr.classList.contains('fdd-row-editing')) return; // already editing
            enterEditMode(tr, r);
        });
    });
}

function syncMainHeadCb() {
    const headCb = document.getElementById('fdd-head-cb');
    if (!headCb) return;
    const pageNames = [...document.querySelectorAll('#fdd-tbody tr[data-name]')].map(tr => tr.dataset.name);
    if (!pageNames.length) { headCb.checked = false; headCb.indeterminate = false; return; }
    const allSel = pageNames.every(n => mainSelected.has(n));
    const anySel = pageNames.some(n => mainSelected.has(n));
    headCb.checked       = allSel;
    headCb.indeterminate = !allSel && anySel;
}

function updateMainBulk() {
    const n    = mainSelected.size;
    const bulk = document.getElementById('fdd-main-bulk');
    if (!bulk) return;
    const isDataTab = currentTab !== 'review' && currentTab !== 'compliance';
    bulk.style.display = (n > 0 && isDataTab) ? 'flex' : 'none';
    const cnt = document.getElementById('fdd-main-bulk-count');
    if (cnt) cnt.textContent = `${n} row${n !== 1 ? 's' : ''} selected`;

    // Offer to extend the selection to every filtered row, across all pages
    const selAll = document.getElementById('btn-main-sel-all');
    if (selAll) {
        const total = filteredRows.length;
        const allSelected = total > 0 && filteredRows.every(r => mainSelected.has(r.name));
        selAll.style.display = (n > 0 && total > n && !allSelected) ? '' : 'none';
        selAll.textContent = `Select all ${total.toLocaleString('en-IN')} matching documents`;
    }
}

function selectAllFilteredRows() {
    filteredRows.forEach(r => mainSelected.add(r.name));
    document.querySelectorAll('#fdd-tbody tr[data-name]').forEach(tr => {
        const cb = tr.querySelector('.fdd-main-row-cb');
        tr.classList.add('fdd-row-sel'); if (cb) cb.checked = true;
    });
    syncMainHeadCb(); updateMainBulk();
}

// Large selections download one by one / build the ZIP in browser memory — confirm first.
function _confirmLargeDownload(count, what) {
    return new Promise(res => {
        if (count <= 100) { res(true); return; }
        frappe.confirm(
            `You are about to download ${count.toLocaleString('en-IN')} files ${what}. This may take a while. Continue?`,
            () => res(true), () => res(false)
        );
    });
}

// ── MAIN TABLE INLINE EDIT + RENAME ──────────────────────────────────────────
function enterEditMode(tr, r) {
    tr.classList.add('fdd-row-editing');

    // Look cells up by their column class (see renderPage), not by position —
    // positions shift whenever a column is added or moved (e.g. the File column).
    const COL = {
        fund_name: 'fund-name', financial_year: 'c-fy', quarter: 'c-qtr', month: 'c-mon',
        category: 'c-cat', current_fund_status: 'c-status', asset_head: 'c-ah', sub_head: 'c-sh',
        file_reference: 'c-ref',
    };
    const cell = k => tr.querySelector(`td.${COL[k]}`);
    const actionCell = tr.querySelector('td.c-action-col');

    // Snapshot the current read-only cells so Cancel can restore them
    const snap = Object.fromEntries(Object.keys(COL).map(k => [k, cell(k).innerHTML]));

    const qtrOpts  = ['','Q1','Q2','Q3','Q4'].map(q => `<option value="${q}" ${r.quarter===q?'selected':''}>${q||'—'}</option>`).join('');
    const monOpts  = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
                     .map(m => `<option value="${m}" ${r.month===m?'selected':''}>${m||'—'}</option>`).join('');

    cell('fund_name').innerHTML = `<input name="fund_name"           value="${_esc(r.fund_name||'')}" placeholder="Fund Name" style="width:110px">`;
    cell('financial_year').innerHTML = `<input name="financial_year"      value="${_esc(r.financial_year||'')}" placeholder="FY2526" style="width:70px">`;
    cell('quarter').innerHTML = `<select name="quarter" style="width:68px">${qtrOpts}</select>`;
    cell('month').innerHTML = `<select name="month"   style="width:70px">${monOpts}</select>`;
    cell('category').innerHTML = `<input name="category"            value="${_esc(r.category||'')}" placeholder="Category" style="width:70px">`;
    cell('current_fund_status').innerHTML = buildStatusSelect(r.current_fund_status||'', 'width:110px');
    cell('asset_head').innerHTML = `<select name="asset_head" style="min-width:100px">${buildAhSelect(r.asset_head)}</select>`;
    cell('sub_head').innerHTML = `<select name="sub_head"   style="min-width:100px"><option value="">Loading…</option></select>`;
    // File column (icon / link) stays read-only
    cell('file_reference').innerHTML = `<input name="file_reference"      value="${_esc(r.file_reference||'')}" placeholder="File Ref" style="width:70px">`;

    // Load valid sub heads for current asset head, then wire change handler
    const ahSel = cell('asset_head').querySelector('select[name="asset_head"]');
    const shSel = cell('sub_head').querySelector('select[name="sub_head"]');

    function reloadSubHeads(ahId, keepCurrentSh) {
        shSel.innerHTML = '<option value="">Loading…</option>';
        fetchSubHeads(ahId, list => {
            const currentSh = keepCurrentSh !== undefined ? keepCurrentSh : r.sub_head;
            shSel.innerHTML = buildShSelect(list, currentSh);
            // If current sub_head is not in valid list, still show it (with warning) so user can save unchanged
            if (currentSh && !list.find(s => s.id == currentSh)) {
                const shLabel = r.sub_head_name || currentSh;
                shSel.innerHTML += `<option value="${_esc(currentSh)}" selected style="color:var(--amber)">${_esc(shLabel)} ⚠ not in mapping</option>`;
                shSel.value = currentSh;
            }
        });
    }
    reloadSubHeads(r.asset_head);
    ahSel.addEventListener('change', () => {
        // When asset_head changes, reload sub_heads without keeping the old sub_head
        reloadSubHeads(ahSel.value, '');
    });
    actionCell.innerHTML = `
        <button class="fdd-main-row-save"   title="Save changes and rename file">↩ Save & Rename</button>
        <button class="fdd-main-row-cancel" title="Cancel editing">✕</button>`;

    // Cancel
    actionCell.querySelector('.fdd-main-row-cancel').addEventListener('click', () => {
        Object.entries(snap).forEach(([k, v]) => {
            cell(k).innerHTML = v;
        });
        actionCell.innerHTML = `<button class="fdd-main-row-edit" data-name="${r.name}" title="Edit and rename">✏ Edit</button>`;
        actionCell.querySelector('.fdd-main-row-edit').addEventListener('click', () => enterEditMode(tr, r));
        tr.classList.remove('fdd-row-editing');
    });

    // Save & Rename
    actionCell.querySelector('.fdd-main-row-save').addEventListener('click', async () => {
        const btn = actionCell.querySelector('.fdd-main-row-save');
        btn.disabled = true; btn.textContent = '…';

        // Read live values
        const updated = {
            name:                r.name,
            current_fund_status: tr.querySelector('[name="current_fund_status"]').value.trim(),
            asset_head:          tr.querySelector('[name="asset_head"]').value,
            sub_head:            tr.querySelector('[name="sub_head"]').value,
            fund_name:           tr.querySelector('[name="fund_name"]').value.trim(),
            financial_year:      tr.querySelector('[name="financial_year"]').value.trim(),
            quarter:             tr.querySelector('[name="quarter"]').value,
            month:               tr.querySelector('[name="month"]').value,
            category:            tr.querySelector('[name="category"]').value.trim(),
            file_reference:      tr.querySelector('[name="file_reference"]').value.trim(),
        };

        try {
            // Save metadata
            await new Promise((res, rej) => frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.bulk_update_documents',
                args: { records: JSON.stringify([{ ...updated, skip_combination_check: true }]) },
                callback: resp => resp.message?.errors?.length ? rej(resp.message.errors[0].error) : res()
            }));
            // Rename file
            const renameResp = await new Promise((res, rej) => frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.rename_fund_document_file',
                args: { name: r.name },
                callback: resp => resp.message?.error ? rej(resp.message.error) : res(resp.message)
            }));
            frappe.show_alert({ message: `File renamed to: ${renameResp?.renamed || 'done'}`, indicator: 'green' });
            fetchDocuments();
        } catch(e) {
            // Details are saved even when the rename is refused; the document may now be
            // in Needs Review, so reload instead of leaving a stale row in edit mode.
            frappe.msgprint({ title: 'Not renamed', message: _esc(String(e)), indicator: 'red' });
            fetchDocuments();
        }
    });
}

function openBulkEditPanel(rows) { void rows; }
function closeBulkEditPanel() {}

function renderPagination() {
    const total = filteredRows.length, totalPages = Math.ceil(total/PAGE_SIZE);
    const s = (currentPage-1)*PAGE_SIZE+1, e = Math.min(currentPage*PAGE_SIZE, total);
    document.getElementById('fdd-page-info').textContent = `Showing ${s.toLocaleString('en-IN')}–${e.toLocaleString('en-IN')} of ${total.toLocaleString('en-IN')} records`;
    const btns = document.getElementById('fdd-page-btns'); btns.innerHTML = '';

    const prev = document.createElement('button');
    prev.className = 'fdd-page-btn'; prev.textContent = '← Prev'; prev.disabled = currentPage===1;
    prev.onclick = () => { currentPage--; renderPage(); }; btns.appendChild(prev);

    const lo = Math.max(1, currentPage-2), hi = Math.min(totalPages, lo+4);
    for (let p=lo; p<=hi; p++) {
        const b = document.createElement('button');
        b.className = 'fdd-page-btn'+(p===currentPage?' active':''); b.textContent = p;
        b.onclick = ((pg) => () => { currentPage=pg; renderPage(); })(p); btns.appendChild(b);
    }

    const next = document.createElement('button');
    next.className = 'fdd-page-btn'; next.textContent = 'Next →'; next.disabled = currentPage===totalPages;
    next.onclick = () => { currentPage++; renderPage(); }; btns.appendChild(next);
    document.getElementById('fdd-pagination').style.display = 'flex';
}

// ── SORT ──────────────────────────────────────────────────────────────────────
document.querySelectorAll('table.fdd-table thead th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
        if (sortCol === th.dataset.col) sortAsc = !sortAsc;
        else { sortCol = th.dataset.col; sortAsc = false; }
        document.querySelectorAll('table.fdd-table thead th').forEach(t => t.classList.remove('sorted'));
        th.classList.add('sorted');
        applyFilters();
    });
});

// ═══════════════════════════════════════════════════════════════════════════════
// REVIEW v2 — state
// ═══════════════════════════════════════════════════════════════════════════════
let rvDocs      = [];          // all unparseable docs
let rvFiltered  = [];          // after search / card-filter
let rvSelected  = new Set();   // set of doc.name strings
let rvCardFilter = 'all';      // 'all' | 'ready' | 'partial' | 'selected'
let rvSortKey   = 'filename';  // column being sorted
let rvSortAsc   = true;
let rvPage      = 1;           // current page in the review table
const RV_PAGE_SIZE = 10;

// ── helpers ──────────────────────────────────────────────────────────────────
function _esc(s) {
    return String(s||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// A string literal safe to embed as a JS argument inside an HTML attribute.
function _jsArg(s) { return _esc(JSON.stringify(String(s || ''))); }

function rvStatus(d) {
    const ok = f => !!(f && String(f).trim());
    const required = [d.current_fund_status, d.asset_head, d.sub_head, d.fund_name, d.financial_year, d.month, d.category, d.file_reference];
    if (required.every(ok)) return 'ready';
    if (required.some(ok))  return 'partial';
    return 'missing';
}

function rvStatusPill(status) {
    const m = { ready:['🟢','Ready'], partial:['🟡','Partial'], missing:['🔴','Missing'] };
    const [icon, label] = m[status] || m.missing;
    return `<span class="fdd-status-pill ${status}">${icon} ${label}</span>`;
}

// Read live field values from a row
function rvRowData(d) {
    const row = document.querySelector(`#fdd-review-tbody tr[data-name="${d.name}"]`);
    if (!row) return {...d};
    return {
        ...d,
        current_fund_status: row.querySelector('[name="current_fund_status"]')?.value ?? d.current_fund_status,
        asset_head:          row.querySelector('[name="asset_head"]')?.value          ?? d.asset_head,
        sub_head:            row.querySelector('[name="sub_head"]')?.value            ?? d.sub_head,
        fund_name:           row.querySelector('[name="fund_name"]')?.value           ?? d.fund_name,
        financial_year:      row.querySelector('[name="financial_year"]')?.value      ?? d.financial_year,
        month:               row.querySelector('[name="month"]')?.value               ?? d.month,
        calendar_year:       row.querySelector('[name="calendar_year"]')?.value       ?? d.calendar_year,
        quarter:             row.querySelector('[name="quarter"]')?.value             ?? d.quarter,
        category:            row.querySelector('[name="category"]')?.value            ?? d.category,
        file_reference:      row.querySelector('[name="file_reference"]')?.value      ?? d.file_reference,
        notes:               row.querySelector('[name="notes"]')?.value               ?? d.notes,
    };
}

// ── summary cards ────────────────────────────────────────────────────────────
function rvUpdateCards() {
    const ready = rvDocs.filter(d => rvStatus(d) === 'ready').length;
    const needs = rvDocs.length - ready;
    document.getElementById('rv-c-total').textContent = rvDocs.length;
    document.getElementById('rv-c-ready').textContent = ready;
    document.getElementById('rv-c-needs').textContent = needs;
    document.getElementById('rv-c-sel').textContent   = rvSelected.size;
}

// ── bulk bar ─────────────────────────────────────────────────────────────────
function rvUpdateBulk() {
    const n = rvSelected.size;
    const bulk = document.getElementById('rv-bulk');
    if (!bulk) return;
    bulk.style.display = n ? 'flex' : 'none';
    const cnt = document.getElementById('rv-bulk-count');
    if (cnt) cnt.textContent = `${n} file${n !== 1 ? 's' : ''} selected`;
    rvUpdateCards();
}

// ── header checkbox sync ──────────────────────────────────────────────────────
function rvSyncHeadCb() {
    const cb = document.getElementById('rv-check-all');
    if (!cb || !rvFiltered.length) { if (cb) cb.checked = false; return; }
    const all = rvFiltered.every(d => rvSelected.has(d.name));
    const any = rvFiltered.some(d => rvSelected.has(d.name));
    cb.checked       = all;
    cb.indeterminate = !all && any;
}

// ── filter & sort ─────────────────────────────────────────────────────────────
function rvApplyFilter() {
    const q = (document.getElementById('rv-search')?.value || '').toLowerCase().trim();

    rvFiltered = rvDocs.filter(d => {
        if (rvCardFilter === 'ready'    && rvStatus(d) !== 'ready')   return false;
        if (rvCardFilter === 'partial'  && rvStatus(d) === 'ready')   return false;
        if (rvCardFilter === 'selected' && !rvSelected.has(d.name))   return false;
        if (q) {
            const hay = [d.original_filename, d.sender_email, d.current_fund_status,
                         d.asset_head_name||d.asset_head, d.sub_head_name||d.sub_head,
                         d.fund_name, d.financial_year, d.month, d.quarter, d.category, d.file_reference]
                .join(' ').toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    rvFiltered.sort((a, b) => {
        let av = '', bv = '';
        if (rvSortKey === 'filename') { av = a.original_filename||''; bv = b.original_filename||''; }
        if (rvSortKey === 'sender')   { av = a.sender_email||'';     bv = b.sender_email||''; }
        if (rvSortKey === 'fund')     { av = a.fund_name||'';         bv = b.fund_name||''; }
        if (rvSortKey === 'fy')       { av = a.financial_year||'';    bv = b.financial_year||''; }
        const cmp = av.localeCompare(bv);
        return rvSortAsc ? cmp : -cmp;
    });

    rvPage = 1;  // reset to first page whenever filter/sort changes
    rvRender();
}

// ── render table rows ─────────────────────────────────────────────────────────
function rvRender() {
    const tbody = document.getElementById('fdd-review-tbody');

    if (!rvFiltered.length) {
        const isEmpty = rvDocs.length === 0;
        tbody.innerHTML = `<tr><td colspan="17"><div class="fdd-rv-empty">
          <span class="fdd-rv-empty-icon">${isEmpty ? '🎉' : '🔍'}</span>
          <div class="fdd-rv-empty-title">${isEmpty ? 'All documents are clean!' : 'No matching files'}</div>
          <div class="fdd-rv-empty-sub">${isEmpty ? 'Nothing to review.' : 'Try adjusting your search or filter.'}</div>
        </div></td></tr>`;
        rvSyncHeadCb();
        rvRenderPagination();
        return;
    }

    // Slice for current page
    const pageStart = (rvPage - 1) * RV_PAGE_SIZE;
    const pageRows  = rvFiltered.slice(pageStart, pageStart + RV_PAGE_SIZE);

    function buildCatOpts() {
        return '<option value="">— Category —</option>' +
            allCats.map(c => `<option value="${_esc(c.category_code)}">${_esc(c.category_code)}${c.category_name ? ' — ' + _esc(c.category_name) : ''}</option>`).join('') +
            '<option value="__new__">+ New category…</option>';
    }

    const monthOpts = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
        .map(m => `<option value="${m}">${m || '—'}</option>`).join('');
    const qtrOpts = ['','Q1','Q2','Q3','Q4']
        .map(q => `<option value="${q}">${q || '—'}</option>`).join('');

    tbody.innerHTML = '';
    pageRows.forEach(d => {
        const status = rvStatus(d);
        const isSel  = rvSelected.has(d.name);
        const tr     = document.createElement('tr');
        tr.dataset.name = d.name;
        if (isSel) tr.classList.add('rv-row-selected');

        const rvExt  = resolveExt(d.file_extension, d.file);
        const rvLink = d.file
            ? `<a href="#" class="fdd-file-open"
                   data-file-url="${encodeURIComponent(d.file)}"
                   data-filename="${_esc(d.original_filename||'')}"
                   data-status="${_esc(d.current_fund_status||'')}"
                   data-ah="${_esc(d.asset_head_name||d.asset_head||'')}"
                   data-sh="${_esc(d.sub_head_name||d.sub_head||'')}"
                   data-fund="${_esc(d.fund_name||'')}"
                   data-fy="${_esc(d.financial_year||'')}"
                   data-qtr="${_esc(d.quarter||'')}"
                   data-mon="${_esc(d.month||'')}"
                   data-cat="${_esc(d.category||'')}"
                   data-ref="${_esc(d.file_reference||'')}"
                   data-ext="${_esc(rvExt)}"
                   title="${_esc(d.original_filename||'Open')}"><span class="fdd-ext ${extClass(rvExt)}">${rvExt ? rvExt.toUpperCase() : '📄'}</span></a>`
            : '<span style="color:var(--gray-300)">—</span>';

        tr.innerHTML = `
          <td class="col-rv-cb"><input type="checkbox" class="rv-row-cb" ${isSel ? 'checked' : ''}></td>
          <td class="c-file">${rvLink}</td>
          <td class="col-rv-status rv-status-cell">${rvStatusPill(status)}</td>
          <td><div class="fdd-fname-cell" title="${_esc(d.original_filename)}">${_esc(d.original_filename)}</div></td>
          <td style="min-width:150px;font-size:12px;color:var(--gray-600)">${d.sender_email ? `<a href="mailto:${_esc(d.sender_email)}" style="color:var(--blue-md)">${_esc(d.sender_email)}</a>` : '—'}</td>
          <td style="min-width:110px">${buildStatusSelect(d.current_fund_status||'', 'min-width:105px')}</td>
          <td style="min-width:120px"><select name="asset_head" style="min-width:115px">${buildAhSelect(d.asset_head)}</select></td>
          <td style="min-width:120px"><select name="sub_head"   style="min-width:115px"><option value="">Loading…</option></select></td>
          <td style="min-width:110px"><input name="fund_name"   value="${_esc(d.fund_name||'')}"   placeholder="Fund Name"></td>
          <td><input name="financial_year" value="${_esc(d.financial_year||'')}" placeholder="FY2526" style="width:68px"></td>
          <td><select name="quarter" style="min-width:64px">${qtrOpts}</select></td>
          <td><select name="month"   style="min-width:68px">${monthOpts}</select></td>
          <td><input  name="calendar_year" type="number" value="${d.calendar_year||''}" style="width:60px" placeholder="2025"></td>
          <td style="min-width:120px"><select name="category">${buildCatOpts()}</select></td>
          <td style="min-width:80px"><input name="file_reference" value="${_esc(d.file_reference||'')}" placeholder="Ref…"></td>
          <td style="min-width:90px"><input name="notes" value="${_esc(d.notes||'')}" placeholder="Notes…"></td>
          <td><div class="fdd-row-actions">
            <button class="btn-row-rename" title="Save &amp; rename">↩ Rename</button>
            <button class="btn-row-delete" title="Delete permanently">🗑</button>
          </div></td>`;

        tbody.appendChild(tr);

        // Restore selects and mark empty ones for placeholder styling
        const selMonth = tr.querySelector('select[name="month"]');
        const selQtr   = tr.querySelector('select[name="quarter"]');
        const selCat   = tr.querySelector('select[name="category"]');
        selMonth.value = d.month    || ''; selMonth.classList.toggle('rv-empty', !d.month);
        selQtr.value   = d.quarter  || ''; selQtr.classList.toggle('rv-empty', !d.quarter);
        selCat.value   = d.category || ''; selCat.classList.toggle('rv-empty', !d.category);

        // Update rv-empty on change
        [selMonth, selQtr, selCat].forEach(sel => {
            sel.addEventListener('change', () => sel.classList.toggle('rv-empty', !sel.value));
        });

        // Load sub_head options based on current asset_head, wire asset_head change
        const rvAhSel = tr.querySelector('select[name="asset_head"]');
        const rvShSel = tr.querySelector('select[name="sub_head"]');
        function rvReloadSubHeads(ahId, keepCurrentSh) {
            rvShSel.innerHTML = '<option value="">Loading…</option>';
            fetchSubHeads(ahId, list => {
                const currentSh = keepCurrentSh !== undefined ? keepCurrentSh : d.sub_head;
                rvShSel.innerHTML = buildShSelect(list, currentSh);
                // Keep current sub_head even if not in valid list
                if (currentSh && !list.find(s => s.id == currentSh)) {
                    const label = d.sub_head_name || currentSh;
                    rvShSel.innerHTML += `<option value="${_esc(currentSh)}" selected style="color:var(--amber)">${_esc(label)} ⚠ not in mapping</option>`;
                    rvShSel.value = currentSh;
                }
                rvShSel.classList.toggle('rv-empty', !rvShSel.value);
            });
        }
        rvReloadSubHeads(d.asset_head || '');
        rvAhSel.addEventListener('change', () => {
            d.asset_head = rvAhSel.value;
            rvReloadSubHeads(rvAhSel.value, '');
        });
        rvAhSel.classList.toggle('rv-empty', !d.asset_head);
        rvAhSel.addEventListener('change', () => rvAhSel.classList.toggle('rv-empty', !rvAhSel.value));

        // Checkbox
        tr.querySelector('.rv-row-cb').addEventListener('change', function() {
            if (this.checked) { rvSelected.add(d.name); tr.classList.add('rv-row-selected'); }
            else              { rvSelected.delete(d.name); tr.classList.remove('rv-row-selected'); }
            rvSyncHeadCb();
            rvUpdateBulk();
        });

        // Click row to toggle (not on inputs/buttons/file link)
        tr.addEventListener('click', e => {
            if (['INPUT','SELECT','BUTTON'].includes(e.target.tagName)) return;
            if (e.target.closest('.fdd-file-open')) return;
            const cb = tr.querySelector('.rv-row-cb');
            cb.checked = !cb.checked; cb.dispatchEvent(new Event('change'));
        });

        // Live status refresh on field change
        tr.querySelectorAll('input,select').forEach(el => {
            el.addEventListener('change', () => {
                d.current_fund_status = tr.querySelector('[name="current_fund_status"]').value;
                d.asset_head          = tr.querySelector('[name="asset_head"]').value;
                d.sub_head            = tr.querySelector('[name="sub_head"]').value;
                d.fund_name           = tr.querySelector('[name="fund_name"]').value;
                d.financial_year      = tr.querySelector('[name="financial_year"]').value;
                d.month               = tr.querySelector('[name="month"]').value;
                d.calendar_year       = tr.querySelector('[name="calendar_year"]').value;
                d.quarter             = tr.querySelector('[name="quarter"]').value;
                d.category            = tr.querySelector('[name="category"]').value;
                d.file_reference      = tr.querySelector('[name="file_reference"]').value;
                d.notes               = tr.querySelector('[name="notes"]').value;
                tr.querySelector('.rv-status-cell').innerHTML = rvStatusPill(rvStatus(d));
                rvUpdateCards();
            });
        });

        // Note: file_reference is not globally unique — it's unique only within
        // the full 9-field combination. No per-field duplicate check needed here.

        // New category
        tr.querySelector('select[name="category"]').addEventListener('change', function() {
            if (this.value !== '__new__') return;
            frappe.prompt([
                { fieldname:'category_code', label:'Category Code (e.g. SOA)', fieldtype:'Data', reqd:1 },
                { fieldname:'category_name', label:'English Name',              fieldtype:'Data', reqd:1 }
            ], vals => {
                frappe.call({
                    method: 'endowments.endowments.page.fund_document_upload.fund_document_api.create_category',
                    args: { category_code: vals.category_code, category_name: vals.category_name },
                    callback: () => {
                        allCats.push({ category_code: vals.category_code, category_name: vals.category_name });
                        tbody.querySelectorAll('select[name="category"]').forEach(sel => {
                            const cur = sel.value === '__new__' ? vals.category_code : sel.value;
                            sel.innerHTML = buildCatOpts(); sel.value = cur;
                        });
                    }
                });
            }, 'New Category');
            this.value = '';
        });

        // Row rename
        tr.querySelector('.btn-row-rename').addEventListener('click', () => rvRenameRows([d]));

        // Row delete
        tr.querySelector('.btn-row-delete').addEventListener('click', () => {
            frappe.confirm(`Delete "${d.original_filename}" permanently?`, () => {
                frappe.call({
                    method: 'endowments.endowments.page.fund_document_upload.fund_document_api.delete_fund_document',
                    args: { name: d.name },
                    callback: () => {
                        allRows   = allRows.filter(r => r.name !== d.name);
                        rvDocs    = rvDocs.filter(r => r.name !== d.name);
                        rvFiltered= rvFiltered.filter(r => r.name !== d.name);
                        rvSelected.delete(d.name);
                        tr.remove();
                        rvUpdateCards(); rvUpdateBulk();
                        frappe.show_alert({ message: 'Deleted', indicator: 'green' });
                    }
                });
            });
        });
    });

    rvSyncHeadCb();
    rvRenderPagination();

    // Tab keyboard nav
    setTimeout(() => {
        const inputs = tbody.querySelectorAll('input,select');
        inputs.forEach((el, i) => {
            el.addEventListener('keydown', e => {
                if (e.key !== 'Tab') return;
                e.preventDefault();
                const next = inputs[i + (e.shiftKey ? -1 : 1)];
                if (next) next.focus();
            });
        });
    }, 50);
}

// ── review pagination ─────────────────────────────────────────────────────────
function rvRenderPagination() {
    const paginationEl = document.getElementById('rv-pagination');
    if (!paginationEl) return;

    const total      = rvFiltered.length;
    const totalPages = Math.ceil(total / RV_PAGE_SIZE);

    if (total <= RV_PAGE_SIZE) {
        paginationEl.style.display = 'none';
        const infoEl = document.getElementById('rv-page-info');
        if (infoEl) infoEl.textContent = total ? `${total} record${total !== 1 ? 's' : ''}` : '';
        return;
    }

    paginationEl.style.display = 'flex';
    const s = (rvPage - 1) * RV_PAGE_SIZE + 1;
    const e = Math.min(rvPage * RV_PAGE_SIZE, total);
    document.getElementById('rv-page-info').textContent =
        `Showing ${s}–${e} of ${total} records`;

    const btns = document.getElementById('rv-page-btns');
    btns.innerHTML = '';

    const prev = document.createElement('button');
    prev.className = 'fdd-page-btn'; prev.textContent = '← Prev';
    prev.disabled = rvPage === 1;
    prev.onclick = () => { rvPage--; rvRender(); };
    btns.appendChild(prev);

    const lo = Math.max(1, rvPage - 2), hi = Math.min(totalPages, lo + 4);
    for (let p = lo; p <= hi; p++) {
        const b = document.createElement('button');
        b.className = 'fdd-page-btn' + (p === rvPage ? ' active' : '');
        b.textContent = p;
        b.onclick = ((pg) => () => { rvPage = pg; rvRender(); })(p);
        btns.appendChild(b);
    }

    const next = document.createElement('button');
    next.className = 'fdd-page-btn'; next.textContent = 'Next →';
    next.disabled = rvPage === totalPages;
    next.onclick = () => { rvPage++; rvRender(); };
    btns.appendChild(next);
}

// ── rename engine ─────────────────────────────────────────────────────────────
async function rvRenameRows(docs) {
    // Sync live field values into the docs array first
    const valid = [], skipped = [];
    docs.forEach(d => {
        const live = rvRowData(d);
        Object.assign(d, live);
        const ok = d.current_fund_status?.trim() && d.asset_head?.trim() && d.sub_head?.trim()
                && d.fund_name?.trim() && d.financial_year?.trim() && d.month && d.category
                && String(d.file_reference || '').trim();
        if (ok) valid.push(d); else skipped.push(d);
    });

    if (!valid.length) {
        frappe.show_alert({
            message: `${skipped.length} row${skipped.length > 1 ? 's' : ''} skipped — Status, Asset Class, Sub Asset Class, Fund, FY, Month, Category and File Reference are all required.`,
            indicator: 'orange'
        });
        return;
    }

    // file_reference is not globally unique — it is unique only within a full combination.
    // Codes like SOA, PU are reused across many funds and periods. No uniqueness check here.

    const pm = rvShowProgress(`Renaming ${valid.length} file${valid.length > 1 ? 's' : ''}…`, valid.length);
    let renamed = 0, errors = 0;

    const errorDetails = [];

    for (const d of valid) {
        try {
            // Step 1: save metadata
            await new Promise((res, rej) => frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.bulk_update_documents',
                args: { records: JSON.stringify([{ name:d.name, current_fund_status:d.current_fund_status, asset_head:d.asset_head, sub_head:d.sub_head, fund_name:d.fund_name, financial_year:d.financial_year, month:d.month, calendar_year:d.calendar_year, quarter:d.quarter, category:d.category, file_reference:d.file_reference, notes:d.notes, skip_combination_check: true }]) },
                callback: r => {
                    if (r.message?.errors?.length) {
                        const errMsg = r.message.errors[0]?.error || JSON.stringify(r.message.errors[0]);
                        rej('Save error: ' + errMsg);
                    } else res();
                }
            }));
            // Step 2: rename physical file
            await new Promise((res, rej) => frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.rename_fund_document_file',
                args: { name: d.name },
                callback: r => {
                    if (r.message?.error) rej('Rename error: ' + r.message.error);
                    else res();
                }
            }));
            renamed++;
        } catch(e) {
            errors++;
            errorDetails.push(`${d.original_filename || d.name}: ${e}`);
        }
        pm.update(renamed + errors, renamed, errors, skipped.length);
    }

    pm.finish(renamed, errors, skipped.length);
    if (errorDetails.length) {
        frappe.msgprint({
            title: `${errorDetails.length} file${errorDetails.length > 1 ? 's' : ''} not renamed`,
            message: '<ul>' + errorDetails.map(e => `<li>${_esc(e)}</li>`).join('') + '</ul>',
            indicator: 'red', wide: true,
        });
    }

    fetchDocuments();
}

function rvShowProgress(title, total, okLabel = 'renamed') {
    const el = document.createElement('div');
    el.className = 'fdd-pm-overlay';
    el.innerHTML = `<div class="fdd-pm-modal">
      <p class="fdd-pm-title">${title}</p>
      <p class="fdd-pm-sub"  id="fdd-pm-sub">Starting…</p>
      <div class="fdd-pm-track"><div class="fdd-pm-fill" id="fdd-pm-fill" style="width:0%"></div></div>
      <div class="fdd-pm-stats">
        <span class="fdd-pm-ok"   id="fdd-pm-ok"  >✓ 0 ${okLabel}</span>
        <span class="fdd-pm-err"  id="fdd-pm-err" >✗ 0 errors</span>
        <span class="fdd-pm-skip" id="fdd-pm-skip"></span>
        <span class="fdd-pm-pct"  id="fdd-pm-pct" >0%</span>
      </div>
    </div>`;
    document.body.appendChild(el);

    function _set(done, ok, err, skip) {
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        document.getElementById('fdd-pm-fill').style.width = pct + '%';
        document.getElementById('fdd-pm-sub').textContent  = `Processing ${done} of ${total}…`;
        document.getElementById('fdd-pm-ok').textContent   = `✓ ${ok} ${okLabel}`;
        document.getElementById('fdd-pm-err').textContent  = `✗ ${err} errors`;
        document.getElementById('fdd-pm-pct').textContent  = pct + '%';
        if (skip) document.getElementById('fdd-pm-skip').textContent = `⚠ ${skip} skipped`;
    }

    return {
        update: _set,
        finish(ok, err, skip) {
            _set(total, ok, err, skip);
            document.getElementById('fdd-pm-sub').textContent = 'Complete!';
            setTimeout(() => el.remove(), 1800);
        }
    };
}

// ── wire controls (called once per renderReviewTable invocation) ───────────────
function rvWireControls() {
    // Card filter clicks
    document.querySelectorAll('.fdd-rv-card[data-rv-filter]').forEach(card => {
        card.addEventListener('click', () => {
            const f = card.dataset.rvFilter;
            rvCardFilter = (rvCardFilter === f) ? 'all' : f;
            document.querySelectorAll('.fdd-rv-card').forEach(c => c.classList.remove('rv-active'));
            if (rvCardFilter !== 'all') card.classList.add('rv-active');
            rvApplyFilter();
        });
    });

    // Search
    const searchEl = document.getElementById('rv-search');
    if (searchEl) { searchEl.value = ''; searchEl.addEventListener('input', rvApplyFilter); }

    // Select all / none
    const headCb = document.getElementById('rv-check-all');
    if (headCb) {
        headCb.addEventListener('change', () => {
            rvFiltered.forEach(d => {
                if (headCb.checked) rvSelected.add(d.name);
                else                rvSelected.delete(d.name);
            });
            document.querySelectorAll('#fdd-review-tbody .rv-row-cb').forEach(cb => {
                cb.checked = headCb.checked;
                const tr = cb.closest('tr');
                if (tr) tr.classList.toggle('rv-row-selected', headCb.checked);
            });
            rvUpdateBulk();
        });
    }

    // Sort columns
    document.querySelectorAll('#rv-table thead th.th-sort').forEach(th => {
        th.addEventListener('click', () => {
            const k = th.dataset.rvSort;
            if (rvSortKey === k) rvSortAsc = !rvSortAsc;
            else { rvSortKey = k; rvSortAsc = true; }
            document.querySelectorAll('#rv-table thead th').forEach(h => h.classList.remove('th-sorted'));
            th.classList.add('th-sorted');
            rvApplyFilter();
        });
    });

    // Rename all valid
    const btnValid = document.getElementById('btn-rename-valid');
    if (btnValid) btnValid.onclick = () => {
        const validDocs = rvDocs.filter(d => rvStatus(d) === 'ready');
        if (!validDocs.length) {
            frappe.show_alert({ message: 'No ready files — fill required fields first.', indicator: 'orange' });
            return;
        }
        rvRenameRows(validDocs);
    };

    // Bulk rename selected
    const btnRenameSel = document.getElementById('btn-rename-sel');
    if (btnRenameSel) btnRenameSel.onclick = () => {
        rvRenameRows(rvDocs.filter(d => rvSelected.has(d.name)));
    };

    // Bulk delete selected
    const btnDeleteSel = document.getElementById('btn-delete-sel');
    if (btnDeleteSel) btnDeleteSel.onclick = () => {
        const selDocs = rvDocs.filter(d => rvSelected.has(d.name));
        if (!selDocs.length) return;
        frappe.confirm(
            `Permanently delete <b>${selDocs.length} file${selDocs.length > 1 ? 's' : ''}</b>? This cannot be undone.`,
            async () => {
                for (const d of selDocs) {
                    try {
                        await new Promise(res => frappe.call({
                            method: 'endowments.endowments.page.fund_document_upload.fund_document_api.delete_fund_document',
                            args: { name: d.name }, callback: res
                        }));
                        allRows = allRows.filter(r => r.name !== d.name);
                        rvDocs  = rvDocs.filter(r => r.name !== d.name);
                        rvSelected.delete(d.name);
                    } catch(e) {}
                }
                frappe.show_alert({ message: `${selDocs.length} file${selDocs.length > 1 ? 's' : ''} deleted.`, indicator: 'green' });
                rvFiltered = [...rvDocs];
                rvUpdateBulk(); rvApplyFilter();
            }
        );
    };

    // Clear selection
    const btnClear = document.getElementById('btn-clear-sel');
    if (btnClear) btnClear.onclick = () => {
        rvSelected.clear();
        document.querySelectorAll('#fdd-review-tbody .rv-row-cb').forEach(cb => {
            cb.checked = false;
            cb.closest('tr')?.classList.remove('rv-row-selected');
        });
        rvSyncHeadCb(); rvUpdateBulk();
    };
}

// ── entry point ───────────────────────────────────────────────────────────────
function renderReviewTable() {
    if (!allRows.length) { fetchDocuments(); return; }
    fetchCategories(() => {
        rvDocs     = allRows.filter(r => !r.parseable);
        rvFiltered = [...rvDocs];
        rvSelected.clear();
        rvCardFilter = 'all';
        rvPage = 1;
        rvUpdateCards();
        rvUpdateBulk();
        rvWireControls();
        rvApplyFilter();
    });
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE 1 — EXPORT CSV / EXCEL
// ═══════════════════════════════════════════════════════════════════════════════
function exportRows(rows, filename, asExcel) {
    const cols    = ['current_fund_status','asset_head_name','sub_head_name','fund_name','financial_year','quarter','month','category','file_reference','original_filename'];
    const headers = ['Status','Asset Class','Sub Asset Class','Fund Name','FY','Quarter','Month','Category','File Ref','Filename'];
    const lines   = [
        '﻿' + headers.join(','),   // BOM keeps Excel happy with UTF-8
        ...rows.map(r => cols.map(c => {
            let val = r[c] || '';
            if (c === 'category') val = _catLabel(val) || val;
            return `"${val.toString().replace(/"/g,'""')}"`;
        }).join(','))
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = filename + (asExcel ? '.xls' : '.csv');
    a.click();
    URL.revokeObjectURL(a.href);
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE 2 — BULK ZIP DOWNLOAD (JSZip loaded on demand from CDN)
// ═══════════════════════════════════════════════════════════════════════════════
function loadJSZip() {
    return new Promise((resolve, reject) => {
        if (window.JSZip) { resolve(window.JSZip); return; }
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
        s.crossOrigin = 'anonymous';
        s.onload  = () => resolve(window.JSZip);
        s.onerror = () => reject(new Error('JSZip CDN unavailable'));
        document.head.appendChild(s);
    });
}

async function downloadSelectedZIP() {
    const selRows = filteredRows.filter(r => mainSelected.has(r.name) && r.file);
    if (!selRows.length) { frappe.show_alert({ message: 'No files selected', indicator: 'orange' }); return; }
    if (!await _confirmLargeDownload(selRows.length, 'as a ZIP')) return;
    frappe.show_alert({ message: `Preparing ZIP of ${selRows.length} files…`, indicator: 'blue' });

    let JSZip;
    try { JSZip = await loadJSZip(); }
    catch(e) {
        frappe.show_alert({ message: 'ZIP library unavailable — check internet connection', indicator: 'red' });
        return;
    }

    const zip = new JSZip();
    const pm  = rvShowProgress(`Downloading ${selRows.length} files…`, selRows.length, 'downloaded');
    let done  = 0;

    // Same names as the dashboard; identical names get " (2)", " (3)" … so no file
    // silently overwrites another inside the ZIP.
    const used = new Set();
    const uniqueName = name => {
        let candidate = name, n = 2;
        const dot = name.lastIndexOf('.');
        const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
        while (used.has(candidate.toLowerCase())) candidate = `${base} (${n++})${ext}`;
        used.add(candidate.toLowerCase());
        return candidate;
    };
    let failed = 0;

    for (const r of selRows) {
        try {
            const blob = await _fetchFileBlob(r.file);
            zip.file(uniqueName(_downloadName(r.original_filename, r.file)), blob);
        } catch(e) { failed++; }
        done++;
        pm.update(done, done - failed, failed, 0);
    }
    if (failed === selRows.length) {
        pm.finish(0, failed, 0);
        frappe.show_alert({ message: 'Could not download any of the selected files', indicator: 'red' });
        return;
    }

    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zipBlob);
    a.download = `fund-documents-${Date.now()}.zip`;
    a.click();
    URL.revokeObjectURL(a.href);
    pm.finish(done - failed, failed, 0);
    if (failed) frappe.show_alert({ message: `${failed} file(s) could not be added to the ZIP`, indicator: 'orange' });
}

// Download each selected file separately, named as shown in the dashboard.
// Sequential with a short gap so the browser doesn't drop downloads.
async function downloadSelectedFiles() {
    const selRows = filteredRows.filter(r => mainSelected.has(r.name) && r.file);
    if (!selRows.length) { frappe.show_alert({ message: 'No files selected', indicator: 'orange' }); return; }
    if (!await _confirmLargeDownload(selRows.length, 'separately')) return;
    const pm = rvShowProgress(`Downloading ${selRows.length} files…`, selRows.length, 'downloaded');
    let ok = 0, failed = 0;
    for (const r of selRows) {
        try { await downloadFileWithName(r.file, r.original_filename, { quiet: true }); ok++; }
        catch(e) { failed++; }
        pm.update(ok + failed, ok, failed, 0);
        await new Promise(res => setTimeout(res, 400));
    }
    pm.finish(ok, failed, 0);
    if (failed) frappe.show_alert({ message: `${failed} file(s) could not be downloaded`, indicator: 'orange' });
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE 3 — COLUMN VISIBILITY TOGGLE (persisted in localStorage)
// ═══════════════════════════════════════════════════════════════════════════════
const COL_STORE_KEY = 'fdd_hidden_cols_v1';
let hiddenCols = new Set(JSON.parse(localStorage.getItem(COL_STORE_KEY) || '[]'));

function applyColVisibility() {
    const wrap = document.getElementById('fdd-table-wrap');
    if (!wrap) return;
    ['fy','qtr','mon','yr','cat'].forEach(key => {
        wrap.classList.toggle(`hide-${key}`, hiddenCols.has(key));
    });
    // Sync checkboxes
    document.querySelectorAll('#fdd-col-menu input[data-col-key]').forEach(cb => {
        cb.checked = !hiddenCols.has(cb.dataset.colKey);
    });
}

function initColToggle() {
    const btn  = document.getElementById('btn-col-toggle');
    const menu = document.getElementById('fdd-col-menu');
    if (!btn || !menu) return;

    btn.addEventListener('click', e => {
        e.stopPropagation();
        menu.classList.toggle('open');
    });
    document.addEventListener('click', () => menu.classList.remove('open'));
    menu.addEventListener('click', e => e.stopPropagation());

    menu.querySelectorAll('input[data-col-key]').forEach(cb => {
        cb.addEventListener('change', () => {
            if (cb.checked) hiddenCols.delete(cb.dataset.colKey);
            else             hiddenCols.add(cb.dataset.colKey);
            localStorage.setItem(COL_STORE_KEY, JSON.stringify([...hiddenCols]));
            applyColVisibility();
        });
    });

    applyColVisibility();
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE 4 — MAIN TABLE ROW SELECTION STATE
// ═══════════════════════════════════════════════════════════════════════════════
let mainSelected = new Set();

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE 5 — SAVED FILTERS (localStorage)
// ═══════════════════════════════════════════════════════════════════════════════
const SAVED_FILTERS_KEY = 'fdd_saved_filters_v1';

function getSavedFilters() {
    return JSON.parse(localStorage.getItem(SAVED_FILTERS_KEY) || '[]');
}

function renderSavedFilters() {
    const saved = getSavedFilters();
    const row   = document.getElementById('fdd-saved-row');
    if (!row) return;
    if (!saved.length) { row.style.display = 'none'; return; }
    row.style.display = 'flex';
    row.innerHTML = `<span class="fdd-saved-label">Saved:</span>` +
        saved.map((f, i) => `
            <div class="fdd-saved-chip" data-sf-idx="${i}" title="Apply: ${f.name}">
                ${f.name}
                <button class="fdd-saved-del" data-sf-del="${i}" title="Delete">×</button>
            </div>`).join('');

    row.querySelectorAll('.fdd-saved-chip').forEach(chip => {
        chip.addEventListener('click', e => {
            if (e.target.dataset.sfDel !== undefined) return;
            applySavedFilter(getSavedFilters()[+chip.dataset.sfIdx]);
        });
    });
    row.querySelectorAll('[data-sf-del]').forEach(btn => {
        btn.addEventListener('click', e => {
            e.stopPropagation();
            const saved = getSavedFilters();
            saved.splice(+btn.dataset.sfDel, 1);
            localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(saved));
            renderSavedFilters();
        });
    });
}

function saveCurrentFilter() {
    const hasAny = Object.values(selections).some(s => s.size > 0);
    if (!hasAny) { frappe.show_alert({ message: 'Select at least one filter value to save', indicator: 'orange' }); return; }
    frappe.prompt([{ fieldname:'name', label:'Filter name', fieldtype:'Data', reqd:1 }], vals => {
        const saved = getSavedFilters();
        saved.push({
            name:   vals.name,
            ah:     [...selections.ah],
            sh:     [...selections.sh],
            fund:   [...selections.fund],
            fy:     [...selections.fy],
            qtr:    [...selections.qtr],
            mon:    [...selections.mon],
            cat:    [...selections.cat],
            ext:    [...selections.ext],
        });
        localStorage.setItem(SAVED_FILTERS_KEY, JSON.stringify(saved));
        renderSavedFilters();
        frappe.show_alert({ message: `Filter "${vals.name}" saved`, indicator: 'green' });
    }, 'Save Filter');
}

function applySavedFilter(filter) {
    if (!filter) return;
    [msAh, msSh, msFund, msFy, msQtr, msMon, msCat, msExt].forEach(ms => ms.clear());
    (filter.ah  ||[]).forEach(v => selections.ah.add(v));
    (filter.sh  ||[]).forEach(v => selections.sh.add(v));
    (filter.fund||[]).forEach(v => selections.fund.add(v));
    (filter.fy  ||[]).forEach(v => selections.fy.add(v));
    (filter.qtr ||[]).forEach(v => selections.qtr.add(v));
    (filter.mon ||[]).forEach(v => selections.mon.add(v));
    (filter.cat ||[]).forEach(v => selections.cat.add(v));
    (filter.ext ||[]).forEach(v => selections.ext.add(v));
    populateFilters();
    [msAh, msSh, msFund, msFy, msQtr, msMon, msCat, msExt].forEach(ms => ms.refresh());
    applyFilters();
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE 6 — COMPLIANCE TAB
// ═══════════════════════════════════════════════════════════════════════════════
// Compliance multi-select instances (initialised once)
let compMsFy = null, compMsFund = null, compMsCat = null;

function renderComplianceTab() {
    const clean       = allRows.filter(r => r.parseable);
    const allFYs      = [...new Set(clean.map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const allFundsC   = [...new Set(clean.map(r => r.fund_name).filter(Boolean))].sort();
    const allCatsC    = [...new Set(clean.map(r => r.category).filter(Boolean))].sort();

    // Initialise multi-select instances once
    if (!compMsFy) {
        compMsFy   = makeMultiselect('comp-ms-fy-trigger',   'comp-ms-fy-drop',   'comp-ms-fy-items',   'comp-fy', 'comp-ms-fy-search');
        compMsFund = makeMultiselect('comp-ms-fund-trigger',  'comp-ms-fund-drop', 'comp-ms-fund-items', 'comp-fund', 'comp-ms-fund-search');

        ['comp-ms-fy-items', 'comp-ms-fund-items'].forEach(id => {
            document.getElementById(id).addEventListener('change', () => renderComplianceGrid());
        });

        const clearBtn = document.getElementById('comp-clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                compMsFy.clear(); compMsFund.clear();
                renderComplianceGrid();
            });
        }
    }

    compMsFy.populate(allFYs);
    compMsFund.populate(allFundsC);

    renderComplianceGrid();
}

function renderComplianceGrid() {
    const clean      = allRows.filter(r => r.parseable);
    const selFYs   = selections['comp-fy'];
    const selFunds = selections['comp-fund'];
    const selCats  = selections['comp-cat'];

    let filtered = clean;
    if (selFYs.size)   filtered = filtered.filter(r => selFYs.has(r.financial_year));
    if (selFunds.size) filtered = filtered.filter(r => selFunds.has(r.fund_name));
    if (selCats.size)  filtered = filtered.filter(r => selCats.has(r.category));
    const quarters = ['Q1','Q2','Q3','Q4'];

    const funds = [...new Set(filtered.map(r => r.fund_name).filter(Boolean))].sort();

    // Build lookup: fund → category → quarter → count
    const lookup = {};
    filtered.forEach(r => {
        if (!r.fund_name || !r.quarter) return;
        const cat = r.category || '—';
        if (!lookup[r.fund_name]) lookup[r.fund_name] = {};
        if (!lookup[r.fund_name][cat]) lookup[r.fund_name][cat] = {};
        if (!lookup[r.fund_name][cat][r.quarter]) lookup[r.fund_name][cat][r.quarter] = 0;
        lookup[r.fund_name][cat][r.quarter]++;
    });

    // Summary KPIs — count fund+category combinations × quarters
    let totalCells = 0, filledCells = 0;
    funds.forEach(f => {
        const cats = Object.keys(lookup[f] || {});
        cats.forEach(cat => {
            quarters.forEach(q => {
                totalCells++;
                if (lookup[f][cat][q]) filledCells++;
            });
        });
    });
    const missing = totalCells - filledCells;
    const pct     = totalCells ? Math.round((filledCells / totalCells) * 100) : 0;

    document.getElementById('comp-k-funds').textContent   = funds.length;
    document.getElementById('comp-k-total').textContent   = totalCells;
    document.getElementById('comp-k-filled').textContent  = filledCells;
    document.getElementById('comp-k-missing').textContent = missing;
    document.getElementById('comp-k-pct').textContent     = pct + '%';

    // Table header
    document.getElementById('comp-thead').innerHTML = `<tr>
        <th class="th-fund">Fund Name</th>
        <th>Category</th>
        ${quarters.map(q => `<th>${q}</th>`).join('')}
        <th>Coverage</th>
    </tr>`;

    const tbody = document.getElementById('comp-tbody');
    if (!funds.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="fdd-comp-empty">No documents for this FY</td></tr>`;
        return;
    }

    const rows = [];
    funds.forEach(fund => {
        const cats = Object.keys(lookup[fund] || {}).sort();
        cats.forEach((cat, ci) => {
            let covered = 0;
            const cells = quarters.map(q => {
                const count = lookup[fund][cat][q] || 0;
                if (!count) return `<td style="text-align:center"><span class="fdd-comp-miss">—</span></td>`;
                covered++;
                return `<td style="text-align:center"><span class="fdd-comp-ok">✓</span></td>`;
            }).join('');

            const covPct   = Math.round((covered / quarters.length) * 100);
            const barColor = covPct === 100 ? 'var(--green)' : covPct >= 50 ? 'var(--amber)' : 'var(--red)';
            const bar      = `<div style="display:flex;align-items:center;gap:6px">
                <div style="flex:1;background:var(--gray-100);border-radius:4px;height:6px;overflow:hidden">
                    <div style="width:${covPct}%;height:100%;background:${barColor};border-radius:4px"></div>
                </div>
                <span style="font-size:11px;font-weight:700;color:${barColor};min-width:28px">${covPct}%</span>
            </div>`;

            // Fund name cell spans all category rows for that fund
            const fundCell = ci === 0
                ? `<td class="td-fund" rowspan="${cats.length}" style="vertical-align:middle">${fund}</td>`
                : '';

            rows.push(`<tr${ci === 0 ? ' style="border-top:2px solid var(--gray-200)"' : ''}>
                ${fundCell}
                <td class="td-cat"><span class="fdd-comp-ok-cat" title="${_catLabel(cat)}" style="background:var(--blue-lt);color:var(--blue-md);border:1px solid var(--blue-bd);padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700">${_catLabel(cat)}</span></td>
                ${cells}
                <td>${bar}</td>
            </tr>`);
        });
    });

    tbody.innerHTML = rows.join('');
}

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE A — DOCUMENT QUICK PREVIEW PANEL
// ═══════════════════════════════════════════════════════════════════════════════
let _previewBlobUrl = null;
let _previewFileUrl = null;

function _revokePreviewBlob() {
    if (_previewBlobUrl) { URL.revokeObjectURL(_previewBlobUrl); _previewBlobUrl = null; }
}

// Loads a classic UMD script once and caches the promise, so repeated previews
// of the same file type don't re-fetch the library from the CDN each time.
const _scriptCache = {};
function _loadScript(src) {
    if (_scriptCache[src]) return _scriptCache[src];
    _scriptCache[src] = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => { delete _scriptCache[src]; reject(new Error(`Failed to load ${src}`)); };
        document.head.appendChild(s);
    });
    return _scriptCache[src];
}

// Fetches a file through Frappe's authenticated download endpoint as raw bytes.
// Needed for every in-browser preview since /files (and especially /private/files)
// require the session cookie — an external viewer (Office Online, Google Docs, etc.)
// can't reach these URLs, which is why previews are built client-side instead.
function _fetchFileBuffer(fileUrl) {
    return fetch(`/api/method/frappe.utils.file_manager.download_file?file_url=${encodeURIComponent(fileUrl)}`, {
        credentials: 'same-origin',
        headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token }
    }).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
}

function _showPreviewError(body, icon, ext, fileUrl, filename, subMessage) {
    body.innerHTML = `<div class="fdd-preview-no-preview">
        <div class="fdd-preview-no-icon">${icon}</div>
        <div class="fdd-preview-no-title">Could not load preview</div>
        <div class="fdd-preview-no-sub">${_esc(subMessage)}</div>
        <button class="fdd-btn fdd-btn-primary" onclick="downloadFileWithName(${_jsArg(fileUrl)}, ${_jsArg(filename)})">⬇ Download File</button>
    </div>`;
}

function openPreviewPanel(fileUrl, filename, meta) {
    _previewFileUrl = fileUrl;

    // Update header
    document.getElementById('fdd-preview-fname').textContent = filename || 'Document';
    const chips = document.getElementById('fdd-preview-chips');
    chips.innerHTML = [
        meta.status && `<span class="fdd-cat-chip">${_esc(meta.status)}</span>`,
        meta.ah     && `<span class="fdd-cat-chip">${_esc(meta.ah)}</span>`,
        meta.sh     && `<span class="fdd-cat-chip">${_esc(meta.sh)}</span>`,
        meta.fund   && `<span class="fdd-fy-chip">${_esc(meta.fund)}</span>`,
        meta.fy     && `<span class="fdd-fy-chip">${_esc(meta.fy)}</span>`,
        meta.qtr    && `<span class="fdd-qtr-chip">${_esc(meta.qtr)}</span>`,
        meta.mon    && `<span class="fdd-cat-chip">${_esc(meta.mon)}</span>`,
        meta.cat    && `<span class="fdd-cat-chip">${_esc(_catLabel(meta.cat))}</span>`,
        meta.ref    && `<span class="fdd-cat-chip">${_esc(meta.ref)}</span>`,
    ].filter(Boolean).join('');

    // Reset body to loading
    const body = document.getElementById('fdd-preview-body');
    body.innerHTML = `<div class="fdd-preview-loading"><div class="fdd-preview-spin"></div><span>Loading preview…</span></div>`;
    _revokePreviewBlob();

    // Show panel
    document.getElementById('fdd-preview-panel').classList.add('open');
    document.getElementById('fdd-preview-overlay').classList.add('open');

    // Wire "Open in new tab"
    document.getElementById('btn-preview-newtab').onclick = () => openFileInTab(fileUrl, filename);
    document.getElementById('btn-preview-download').onclick = () => downloadFileWithName(fileUrl, filename).catch(() => {});

    // original_filename can be a bare descriptive name with no ".ext" suffix,
    // so filename.split('.').pop() would wrongly return the whole name.
    // Only trust a split result that looks like a real extension (<=5 chars,
    // no spaces); otherwise fall back to the extension on the actual file URL.
    const _extFromName = (n) => {
        const parts = (n || '').split('.');
        if (parts.length < 2) return '';
        const last = parts.pop();
        return /^[A-Za-z0-9]{1,5}$/.test(last) ? last : '';
    };
    const ext = (meta.ext || _extFromName(filename) || _extFromName(fileUrl)).toLowerCase();

    if (['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
        fetch(`/api/method/frappe.utils.file_manager.download_file?file_url=${encodeURIComponent(fileUrl)}`, {
            credentials: 'same-origin',
            headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token }
        })
        .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
        .then(blob => {
            // The server's Content-Type isn't reliably reaching the blob (some
            // proxies/CDNs strip or mangle it), leaving blob.type empty/wrong.
            // A blob with no recognized MIME type won't render inline in an
            // iframe/img — the browser silently downloads it instead. Force
            // the correct type from the known extension so it always renders.
            const mimeByExt = {
                pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg',
                png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
            };
            // A named File (not a plain Blob) so the PDF viewer's own Save button
            // suggests the displayed filename instead of a random blob id.
            const typedBlob = new File([blob], _downloadName(filename, fileUrl), { type: mimeByExt[ext] });
            _previewBlobUrl = URL.createObjectURL(typedBlob);
            if (['jpg','jpeg','png','gif','webp','svg'].includes(ext)) {
                body.innerHTML = `<img src="${_previewBlobUrl}" alt="${_esc(filename)}">`;
            } else {
                body.innerHTML = `<iframe src="${_previewBlobUrl}#toolbar=1&navpanes=0" title="${_esc(filename)}"></iframe>`;
            }
        })
        .catch(() => {
            body.innerHTML = `<div class="fdd-preview-no-preview">
                <div class="fdd-preview-no-icon">⚠️</div>
                <div class="fdd-preview-no-title">Could not load preview</div>
                <div class="fdd-preview-no-sub">The file could not be fetched. Try opening it in a new tab.</div>
                <button class="fdd-btn fdd-btn-primary" onclick="openFileInTab(${_jsArg(fileUrl)}, ${_jsArg(filename)})">⬀ Open in New Tab</button>
            </div>`;
        });
    } else if (ext === 'docx') {
        _fetchFileBuffer(fileUrl)
        .then(async (buf) => {
            await _loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js');
            // Embed each image as a base64 data URI explicitly rather than relying
            // on mammoth's default handler — and never let one bad image (e.g. a
            // legacy EMF/WMF picture no browser can decode) blow up the whole render.
            const options = {
                convertImage: mammoth.images.imgElement((image) => {
                    return image.read('base64')
                        .then((imageBuffer) => ({ src: `data:${image.contentType};base64,${imageBuffer}` }))
                        .catch(() => ({ src: '', alt: 'Image unavailable' }));
                })
            };
            const result = await mammoth.convertToHtml({ arrayBuffer: buf }, options);
            body.innerHTML = `<div class="fdd-preview-docx">${result.value || '<p><em>(empty document)</em></p>'}</div>`;
            // Some embedded images decode fine but still can't be rendered by any
            // browser (e.g. legacy EMF/WMF) — swap those out for a plain label
            // instead of leaving the native "broken image" icon on screen.
            body.querySelectorAll('.fdd-preview-docx img').forEach(img => {
                img.addEventListener('error', () => {
                    const span = document.createElement('span');
                    span.className = 'fdd-preview-img-fallback';
                    span.textContent = `🖼 ${img.alt || 'Image unavailable'}`;
                    img.replaceWith(span);
                }, { once: true });
            });
        })
        .catch(() => _showPreviewError(body, '📝', 'docx', fileUrl, filename, "This Word document couldn't be rendered for preview."));
    } else if (ext === 'pptx') {
        _fetchFileBuffer(fileUrl)
        .then(async (buf) => {
            await _loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
            const zip = await JSZip.loadAsync(buf);
            const slideFiles = Object.keys(zip.files)
                .filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
                .sort((a, b) => (+a.match(/\d+/)[0]) - (+b.match(/\d+/)[0]));
            if (!slideFiles.length) throw new Error('no slides found');
            const slidesHtml = await Promise.all(slideFiles.map(async (name, i) => {
                const xml = await zip.files[name].async('string');
                const texts = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(m => m[1]).filter(Boolean);
                const slideBody = texts.length
                    ? `<ul>${texts.map(t => `<li>${_esc(t)}</li>`).join('')}</ul>`
                    : `<p><em>(no text content)</em></p>`;
                return `<div class="fdd-preview-slide"><div class="fdd-preview-slide-num">Slide ${i + 1}</div>${slideBody}</div>`;
            }));
            body.innerHTML = `<div class="fdd-preview-pptx">${slidesHtml.join('')}</div>`;
        })
        .catch(() => _showPreviewError(body, '📑', 'pptx', fileUrl, filename, "This PowerPoint file couldn't be rendered for preview."));
    } else if (ext === 'msg') {
        _fetchFileBuffer(fileUrl)
        .then(async (buf) => {
            const mod = await import('https://cdn.jsdelivr.net/npm/@kenjiuno/msgreader@1/+esm');
            const MsgReaderCtor = mod.default || mod.MsgReader || mod;
            const reader = new MsgReaderCtor(new Uint8Array(buf));
            const data = reader.getFileData();
            const to = (data.recipients || []).map(r => r.name || r.email).filter(Boolean).join(', ');
            const attachments = (data.attachments || [])
                .map(a => `<li>📎 ${_esc(a.fileName || 'attachment')}</li>`).join('');
            body.innerHTML = `<div class="fdd-preview-msg">
                <div class="fdd-preview-msg-header">
                    <div><strong>Subject:</strong> ${_esc(data.subject || '(no subject)')}</div>
                    ${data.senderName ? `<div><strong>From:</strong> ${_esc(data.senderName)}</div>` : ''}
                    ${to ? `<div><strong>To:</strong> ${_esc(to)}</div>` : ''}
                </div>
                <div class="fdd-preview-msg-body">${_esc(data.body || '(no body)')}</div>
                ${attachments ? `<div class="fdd-preview-msg-attachments"><strong>Attachments</strong><ul>${attachments}</ul></div>` : ''}
            </div>`;
        })
        .catch(() => _showPreviewError(body, '📧', 'msg', fileUrl, filename, "This Outlook message couldn't be parsed for preview."));
    } else {
        const extIconMap = { xlsx:'📊', xls:'📊', xlsm:'📊', csv:'📋', zip:'🗜', doc:'📝', ppt:'📑' };
        const icon = extIconMap[ext] || '📄';
        body.innerHTML = `<div class="fdd-preview-no-preview">
            <div class="fdd-preview-no-icon">${icon}</div>
            <div class="fdd-preview-no-title">${ext.toUpperCase()} — Preview Not Available</div>
            <div class="fdd-preview-no-sub">${ext.toUpperCase()} files cannot be previewed in the browser.</div>
            <button class="fdd-btn fdd-btn-primary" onclick="downloadFileWithName(${_jsArg(fileUrl)}, ${_jsArg(filename)})">⬇ Download File</button>
        </div>`;
    }
}

function closePreviewPanel() {
    document.getElementById('fdd-preview-panel').classList.remove('open');
    document.getElementById('fdd-preview-overlay').classList.remove('open');
    // Delay revoke so the iframe can unload cleanly
    setTimeout(_revokePreviewBlob, 500);
}

document.getElementById('btn-preview-close').addEventListener('click', closePreviewPanel);
document.getElementById('fdd-preview-overlay').addEventListener('click', closePreviewPanel);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePreviewPanel(); });

// ═══════════════════════════════════════════════════════════════════════════════
// FEATURE B — FUND-LEVEL DETAIL VIEW
// ═══════════════════════════════════════════════════════════════════════════════
let _fundModalActiveTab = 'docs';

function openFundModal(fundName) {
    if (!fundName) return;
    const fundDocs = allRows.filter(r => r.fund_name === fundName);
    const clean    = fundDocs.filter(r => r.parseable);

    document.getElementById('fdd-fund-overlay').style.display = 'flex';

    // Header
    document.getElementById('fund-modal-title').textContent = fundName;
    const fys  = [...new Set(fundDocs.map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const cats = [...new Set(fundDocs.map(r => r.category).filter(Boolean))];
    document.getElementById('fund-modal-meta').innerHTML = [
        `<span class="fdd-fy-chip">${fundDocs.length} documents</span>`,
        fys[0] ? `<span class="fdd-cat-chip">Latest: ${fys[0]}</span>` : '',
        `<span class="fdd-cat-chip">${clean.length} clean</span>`,
    ].join('');

    // Tabs
    _fundModalActiveTab = 'docs';
    document.querySelectorAll('.fdd-fund-mtab').forEach(t => {
        t.classList.toggle('active', t.dataset.ftab === 'docs');
        t.onclick = () => {
            document.querySelectorAll('.fdd-fund-mtab').forEach(x => x.classList.remove('active'));
            t.classList.add('active');
            _fundModalActiveTab = t.dataset.ftab;
            if (_fundModalActiveTab === 'docs')       renderFundDocs(fundName, clean);
            else if (_fundModalActiveTab === 'compliance') renderFundCompliance(fundName, clean);
        };
    });

    renderFundDocs(fundName, clean);
}

function closeFundModal() {
    document.getElementById('fdd-fund-overlay').style.display = 'none';
}

function renderFundDocs(fundName, docs) {
    const body = document.getElementById('fund-modal-body');
    const fys  = [...new Set(docs.map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const quarters = ['Q1','Q2','Q3','Q4'];
    const allCats  = [...new Set(docs.map(r => r.category).filter(Boolean))];

    const statsHtml = `
      <div class="fdd-fund-stats">
        <div class="fdd-fund-stat">
          <div class="fdd-fund-stat-val">${docs.length}</div>
          <div class="fdd-fund-stat-lbl">Clean Documents</div>
        </div>
        <div class="fdd-fund-stat">
          <div class="fdd-fund-stat-val">${fys.length}</div>
          <div class="fdd-fund-stat-lbl">Financial Years</div>
        </div>
        <div class="fdd-fund-stat">
          <div class="fdd-fund-stat-val">${allCats.length}</div>
          <div class="fdd-fund-stat-lbl">Categories</div>
        </div>
        <div class="fdd-fund-stat">
          <div class="fdd-fund-stat-val">${allRows.filter(r => r.fund_name === fundName && !r.parseable).length}</div>
          <div class="fdd-fund-stat-lbl">Need Review</div>
        </div>
      </div>`;

    if (!docs.length) {
        body.innerHTML = statsHtml + `<div class="fdd-comp-empty">No clean documents for this fund yet.</div>`;
        return;
    }

    // Group by FY → Quarter
    const grouped = {};
    docs.forEach(r => {
        const key = r.financial_year || 'Unknown FY';
        const q   = r.quarter || 'No Quarter';
        if (!grouped[key]) grouped[key] = {};
        if (!grouped[key][q]) grouped[key][q] = [];
        grouped[key][q].push(r);
    });

    const groupsHtml = fys.map(fy => {
        const fyDocs = grouped[fy] || {};
        const rowsHtml = ['Q1','Q2','Q3','Q4','No Quarter'].flatMap(q => {
            const qDocs = fyDocs[q] || [];
            return qDocs.map(r => {
                const link = r.file
                    ? `<a href="#" class="fdd-file-open"
                           data-file-url="${encodeURIComponent(r.file)}"
                           data-filename="${_esc(r.original_filename||'')}"
                           data-status="${_esc(r.current_fund_status||'')}"
                           data-ah="${_esc(r.asset_head_name||r.asset_head||'')}"
                           data-sh="${_esc(r.sub_head_name||r.sub_head||'')}"
                           data-fund="${_esc(r.fund_name||'')}"
                           data-fy="${_esc(r.financial_year||'')}"
                           data-qtr="${_esc(r.quarter||'')}"
                           data-mon="${_esc(r.month||'')}"
                           data-cat="${_esc(r.category||'')}"
                           data-ref="${_esc(r.file_reference||'')}"
                           data-ext="${_esc(resolveExt(r.file_extension, r.file))}">
                           📄 ${_esc(r.original_filename||'Open')}</a>`
                    : `<span style="color:var(--gray-300)">${_esc(r.original_filename||'No file')}</span>`;
                const ext = resolveExt(r.file_extension, r.file);
                return `<div class="fdd-fund-doc-row">
                    ${q !== 'No Quarter' ? `<span class="fdd-qtr-chip fdd-fund-doc-qtr">${q}</span>` : ''}
                    ${r.category ? `<span class="fdd-cat-chip" style="font-size:11px" title="${_esc(_catLabel(r.category))}">${_esc(_catLabel(r.category))}</span>` : ''}
                    <span class="fdd-fund-doc-name">${link}${ext ? ` <span class="fdd-ext ${extClass(ext)}" style="font-size:9px">${ext}</span>` : ''}</span>
                </div>`;
            });
        }).join('');
        const count = Object.values(fyDocs).flat().length;
        return `<div class="fdd-fund-doc-group">
            <div class="fdd-fund-doc-group-title">
                <span class="fdd-fy-chip">${fy}</span>
                <span style="font-size:12px;color:var(--gray-400)">${count} document${count!==1?'s':''}</span>
            </div>
            ${rowsHtml || '<div style="color:var(--gray-300);font-size:13px;padding:8px 0">No documents</div>'}
        </div>`;
    }).join('');

    body.innerHTML = statsHtml + groupsHtml;
}

function renderFundCompliance(fundName, docs) {
    const body = document.getElementById('fund-modal-body');
    const fys  = [...new Set(docs.map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const quarters = ['Q1','Q2','Q3','Q4'];

    // lookup[fy][quarter] = [categories]
    const lookup = {};
    docs.forEach(r => {
        if (!r.financial_year || !r.quarter) return;
        if (!lookup[r.financial_year]) lookup[r.financial_year] = {};
        if (!lookup[r.financial_year][r.quarter]) lookup[r.financial_year][r.quarter] = new Set();
        if (r.category) lookup[r.financial_year][r.quarter].add(r.category);
    });

    const rowsHtml = fys.map(fy => {
        const cells = quarters.map(q => {
            const cats = lookup[fy]?.[q] ? [...lookup[fy][q]] : [];
            if (!cats.length) return `<td><span class="fdd-comp-miss">—</span></td>`;
            return `<td><span class="fdd-comp-ok">${cats.map(c=>`<span class="fdd-comp-ok-cat">${c}</span>`).join('')}</span></td>`;
        }).join('');
        return `<tr><td>${fy}</td>${cells}</tr>`;
    }).join('');

    body.innerHTML = `
      <table class="fdd-fund-comp-table">
        <thead><tr>
          <th>FY</th>${quarters.map(q=>`<th>${q}</th>`).join('')}
        </tr></thead>
        <tbody>${rowsHtml || `<tr><td colspan="5" class="fdd-comp-empty">No data</td></tr>`}</tbody>
      </table>`;
}

document.getElementById('btn-fund-close').addEventListener('click', closeFundModal);
document.getElementById('fdd-fund-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeFundModal();
});

// ═══════════════════════════════════════════════════════════════════════════════
// EVENTS ────────────────────────────────────────────────────────────────────────
// File link → open preview panel (not new tab directly)
document.getElementById('fdd-results-panel').addEventListener('click', e => {
    // File preview
    const a = e.target.closest('.fdd-file-open');
    if (a) {
        e.preventDefault();
        openPreviewPanel(decodeURIComponent(a.dataset.fileUrl), a.dataset.filename || 'Document', {
            status: a.dataset.status, ah: a.dataset.ah, sh: a.dataset.sh,
            fund: a.dataset.fund, fy: a.dataset.fy, qtr: a.dataset.qtr,
            mon: a.dataset.mon, cat: a.dataset.cat, ref: a.dataset.ref, ext: a.dataset.ext,
        });
        return;
    }
    // Fund name → fund detail modal (not while the row is being edited — the cell holds an input then)
    if (e.target.closest('.fdd-row-editing')) return;
    const fundCell = e.target.closest('.fdd-fund-link');
    if (fundCell && fundCell.dataset.fund) {
        openFundModal(fundCell.dataset.fund);
    }
});

// KPI drill-down: No of Funds
document.getElementById('kpi-funds-card').addEventListener('click', () => {
    const counts = {};
    allRows.forEach(r => { if (r.fund_name) counts[r.fund_name] = (counts[r.fund_name] || 0) + 1; });
    const rows = Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({ name, count }));
    showKpiDrillDown(`Funds (${rows.length})`, rows);
});

// KPI drill-down: Unique Fund House
document.getElementById('kpi-house-card').addEventListener('click', () => {
    const houseFunds = {}, houseDocs = {};
    allRows.forEach(r => {
        if (!r.fund_name) return;
        const house = r.fund_name.split(' ')[0];
        houseDocs[house] = (houseDocs[house] || 0) + 1;
        if (!houseFunds[house]) houseFunds[house] = new Set();
        houseFunds[house].add(r.fund_name);
    });
    const rows = Object.entries(houseDocs)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({
            name,
            sub: `${houseFunds[name].size} fund${houseFunds[name].size !== 1 ? 's' : ''}: ${[...houseFunds[name]].join(', ')}`,
            count
        }));
    showKpiDrillDown(`Fund Houses (${rows.length})`, rows);
});

// Also handle file links inside the fund modal doc list
document.getElementById('fdd-fund-overlay').addEventListener('click', e => {
    const a = e.target.closest('.fdd-file-open');
    if (!a) return;
    e.preventDefault();
    openPreviewPanel(decodeURIComponent(a.dataset.fileUrl), a.dataset.filename || 'Document', {
        fund: a.dataset.fund, fy: a.dataset.fy,
        qtr:  a.dataset.qtr,  cat: a.dataset.cat, ext: a.dataset.ext,
    });
});

// Also handle file links inside the Needs Review table
document.getElementById('fdd-review-panel').addEventListener('click', e => {
    const a = e.target.closest('.fdd-file-open');
    if (!a) return;
    e.preventDefault();
    openPreviewPanel(decodeURIComponent(a.dataset.fileUrl), a.dataset.filename || 'Document', {
        status: a.dataset.status, ah: a.dataset.ah, sh: a.dataset.sh,
        fund: a.dataset.fund, fy: a.dataset.fy, qtr: a.dataset.qtr,
        mon: a.dataset.mon, cat: a.dataset.cat, ref: a.dataset.ref, ext: a.dataset.ext,
    });
});

// Filter buttons
document.getElementById('btn-search').addEventListener('click', applyFilters);

// Needs Review KPI card → click to switch to Needs Review tab

document.getElementById('btn-clear').addEventListener('click', () => {
    [msAh, msSh, msFund, msFy, msQtr, msMon, msCat, msExt].forEach(ms => ms.clear());
    document.getElementById('fdd-search').value = '';
    applyFilters();
});
document.getElementById('fdd-search').addEventListener('input', applyFilters);

// Feature 1 — Export
document.getElementById('btn-export-csv').addEventListener('click', () => {
    exportRows(filteredRows, `fund-documents-${new Date().toISOString().slice(0,10)}`, false);
});
document.getElementById('btn-export-excel').addEventListener('click', () => {
    exportRows(filteredRows, `fund-documents-${new Date().toISOString().slice(0,10)}`, true);
});


// Feature 2 — Bulk ZIP
document.getElementById('btn-main-zip').addEventListener('click', downloadSelectedZIP);
document.getElementById('btn-main-dl-sel').addEventListener('click', downloadSelectedFiles);
document.getElementById('btn-main-sel-all').addEventListener('click', selectAllFilteredRows);
document.getElementById('btn-main-export-sel').addEventListener('click', () => {
    const sel = filteredRows.filter(r => mainSelected.has(r.name));
    exportRows(sel, `selected-documents-${new Date().toISOString().slice(0,10)}`, false);
});
document.getElementById('btn-main-clear-sel').addEventListener('click', () => {
    mainSelected.clear();
    document.querySelectorAll('#fdd-tbody .fdd-main-row-cb').forEach(cb => {
        cb.checked = false; cb.closest('tr')?.classList.remove('fdd-row-sel');
    });
    syncMainHeadCb(); updateMainBulk();
});


// Feature 2 — Select All checkbox in header
document.getElementById('fdd-head-cb').addEventListener('change', function() {
    const pageRows = [...document.querySelectorAll('#fdd-tbody tr[data-name]')];
    pageRows.forEach(tr => {
        const cb = tr.querySelector('.fdd-main-row-cb');
        if (this.checked) { mainSelected.add(tr.dataset.name); tr.classList.add('fdd-row-sel'); if(cb) cb.checked = true; }
        else              { mainSelected.delete(tr.dataset.name); tr.classList.remove('fdd-row-sel'); if(cb) cb.checked = false; }
    });
    updateMainBulk();
});

// Feature 3 — Column toggle init
initColToggle();

// Feature 5 — Save filter
document.getElementById('btn-save-filter').addEventListener('click', saveCurrentFilter);
renderSavedFilters();

// ══════════════════════════════════════════════════════════════════════════════
// EMAIL LOG TAB
// ══════════════════════════════════════════════════════════════════════════════

let elPage = 0;
const elPageSize = 50;
let elTotal = 0;

function elStatusBadge(status) {
    const map = {
        'Processed':           ['processed', '✅'],
        'Partially Processed': ['partial',   '⚠️'],
        'Password Required':   ['pwd',       '🔒'],
        'New':                 ['new',       '🆕'],
        'Failed':              ['failed',    '❌'],
    };
    const [cls, icon] = map[status] || ['new', '📧'];
    return `<span class="el-badge ${cls}">${icon} ${status}</span>`;
}

function elFileIcon(ext) {
    const e = (ext || '').toLowerCase();
    if (e === 'pdf')  return '📄';
    if (['xlsx','xls','xlsm'].includes(e)) return '📊';
    if (['doc','docx'].includes(e))        return '📝';
    if (['zip','rar'].includes(e))         return '🗜️';
    if (['jpg','jpeg','png','gif'].includes(e)) return '🖼️';
    return '📎';
}

function elUnlockBadge(status) {
    if (status === 'Unlocked')          return '<span style="color:var(--green);font-weight:600">🔓 Unlocked</span>';
    if (status === 'Password Required') return '<span style="color:var(--red);font-weight:600">🔒 Password Required</span>';
    if (status === 'Failed')            return '<span style="color:var(--amber);font-weight:600">⚠️ Unlock Failed</span>';
    return '';
}

function renderEmailLog() {
    fetchEmailKpis();
    fetchEmailLogs();
}

function fetchEmailKpis() {
    frappe.call({
        method: 'endowments.utils.email_fetcher.get_email_log_kpis',
        callback(r) {
            if (!r.message) return;
            const d = r.message;
            document.getElementById('el-k-total').textContent     = d.total     ?? 0;
            document.getElementById('el-k-processed').textContent = d.processed ?? 0;
            document.getElementById('el-k-partial').textContent   = d.partial   ?? 0;
            document.getElementById('el-k-pwd').textContent       = d.password_required ?? 0;
            document.getElementById('el-k-new').textContent       = d.new       ?? 0;
            document.getElementById('tab-badge-email').textContent = d.total    ?? 0;

            // Last fetched info
            const lf = document.getElementById('el-last-fetch');
            if (d.last_fetched_at) {
                const dt = new Date(d.last_fetched_at);
                lf.textContent = `Last fetched: ${frappe.datetime.str_to_user(d.last_fetched_at)}`;
            } else {
                lf.textContent = d.is_active ? 'Auto-fetch enabled — not yet run' : 'Auto-fetch disabled';
            }
        }
    });
}

function fetchEmailLogs() {
    const search = document.getElementById('el-search').value.trim();
    const status = document.getElementById('el-status-filter').value;
    const tbody  = document.getElementById('el-tbody');
    tbody.innerHTML = `<tr><td colspan="6" class="fdd-empty"><span class="fdd-empty-icon">⏳</span>Loading…</td></tr>`;

    frappe.call({
        method: 'endowments.utils.email_fetcher.get_email_logs',
        args: { limit: elPageSize, offset: elPage * elPageSize, status, search },
        callback(r) {
            if (!r.message) return;
            const { logs, total } = r.message;
            elTotal = total;
            document.getElementById('el-count-chip').textContent = total;
            renderEmailTable(logs);
            renderElPagination();
        }
    });
}

function renderEmailTable(logs) {
    const tbody = document.getElementById('el-tbody');
    if (!logs.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="fdd-empty"><span class="fdd-empty-icon">📭</span>No emails found</td></tr>`;
        return;
    }
    tbody.innerHTML = logs.map(l => {
        const dt = l.received_at
            ? frappe.datetime.str_to_user(l.received_at.substring(0, 19))
            : '—';
        const sender = frappe.utils.escape_html(l.sender_name || l.sender_email || '—');
        const subject = frappe.utils.escape_html(l.subject || '(No Subject)');
        const attCount = l.attachment_count || 0;
        return `<tr style="cursor:pointer" data-el-name="${l.name}">
          <td style="font-size:12px;color:var(--gray-500)">${dt}</td>
          <td><span title="${frappe.utils.escape_html(l.sender_email || '')}">${sender}</span></td>
          <td style="max-width:320px;white-space:normal;word-break:break-word">${subject}</td>
          <td style="text-align:center">
            ${attCount > 0 ? `<span style="font-weight:700;color:var(--blue-md)">${attCount} 📎</span>` : '<span style="color:var(--gray-400)">—</span>'}
          </td>
          <td style="text-align:center">${elStatusBadge(l.status)}</td>
          <td style="text-align:center"><button class="el-view-btn" data-el-name="${l.name}">View</button></td>
        </tr>`;
    }).join('');

    // Row click → open modal
    tbody.querySelectorAll('tr[data-el-name]').forEach(tr => {
        tr.addEventListener('click', e => {
            if (e.target.classList.contains('el-view-btn')) return;
            openEmailModal(tr.dataset.elName);
        });
    });
    tbody.querySelectorAll('.el-view-btn').forEach(btn => {
        btn.addEventListener('click', () => openEmailModal(btn.dataset.elName));
    });
}

function renderElPagination() {
    const pg   = document.getElementById('el-pagination');
    const info = document.getElementById('el-page-info');
    const btns = document.getElementById('el-page-btns');
    const totalPages = Math.ceil(elTotal / elPageSize);

    if (elTotal <= elPageSize) { pg.style.display = 'none'; return; }
    pg.style.display = 'flex';

    const start = elPage * elPageSize + 1;
    const end   = Math.min((elPage + 1) * elPageSize, elTotal);
    info.textContent = `${start}–${end} of ${elTotal}`;

    btns.innerHTML = '';
    if (elPage > 0) {
        const prev = document.createElement('button');
        prev.className = 'fdd-page-btn'; prev.textContent = '← Prev';
        prev.onclick = () => { elPage--; fetchEmailLogs(); };
        btns.appendChild(prev);
    }
    if (elPage < totalPages - 1) {
        const next = document.createElement('button');
        next.className = 'fdd-page-btn'; next.textContent = 'Next →';
        next.onclick = () => { elPage++; fetchEmailLogs(); };
        btns.appendChild(next);
    }
}

let _elModalLogName = null;

function openEmailModal(name) {
    _elModalLogName = name;
    frappe.call({
        method: 'endowments.utils.email_fetcher.get_email_log_detail',
        args: { name },
        callback(r) {
            if (!r.message) return;
            const d = r.message;
            _renderEmailModal(d);
            document.getElementById('el-modal-overlay').style.display = '';
            document.getElementById('el-modal').style.display = '';
        }
    });
}

function _attachStatusBadge(a) {
    if (a.duplicate_of && !a.fund_document) {
        return `<span class="el-status-badge duplicate">⚠️ Duplicate</span>`;
    }
    if (a.unlock_status === 'Password Required') {
        return `<span class="el-status-badge pwd">🔒 Password Required</span>`;
    }
    if (a.fund_document) {
        const fd = a.fund_document_label || a.fund_document;
        const linked = frappe.utils.escape_html(fd);
        // Determine if it went to clean or review
        return `<span class="el-status-badge clean">✅ Uploaded with Email Content</span>`;
    }
    return `<span class="el-status-badge unlinked">📋 Needs Review</span>`;
}

function _renderEmailModal(d) {
    document.getElementById('el-modal-subject').textContent = d.subject || '(No Subject)';
    document.getElementById('el-modal-meta').innerHTML =
        `<span>From: <strong>${frappe.utils.escape_html(d.sender_name || d.sender_email || '—')}</strong>
         &lt;${frappe.utils.escape_html(d.sender_email || '')}&gt;</span>
         &nbsp;·&nbsp;
         <span>${frappe.datetime.str_to_user((d.received_at || '').substring(0, 19))}</span>
         &nbsp;·&nbsp;
         ${elStatusBadge(d.status)}`;

    // ── Simplified attachments list ──
    const attDiv = document.getElementById('el-modal-attachments');
    if (d.attachments && d.attachments.length) {
        attDiv.innerHTML = '';
        d.attachments.forEach(a => {
            const row  = document.createElement('div');
            row.className = 'el-attach-row';
            row.dataset.filename = a.original_filename;

            const icon    = elFileIcon(a.file_extension);
            const isPdf   = (a.file_extension || '').toLowerCase() === 'pdf';
            const dlHref  = isPdf && a.file ? null : (a.file || null);

            row.innerHTML = `
                <div class="el-attach-row-left">
                    <span class="el-attach-row-icon">${icon}</span>
                    <span class="el-attach-row-name" title="${frappe.utils.escape_html(a.original_filename || '')}">${frappe.utils.escape_html(a.original_filename || '—')}</span>
                </div>
                <div class="el-attach-row-right">
                    ${_attachStatusBadge(a)}
                    ${isPdf && a.file ? `<button class="el-attach-dl el-dl-merged-btn" data-log="${d.name}" data-fname="${frappe.utils.escape_html(a.original_filename)}" title="Download with email cover page">⬇</button>` : (dlHref ? `<a class="el-attach-dl" href="${dlHref}" target="_blank">⬇</a>` : '')}
                    <div class="el-attach-link-wrap" style="display:inline-flex"></div>
                </div>`;

            _renderAttachLinkArea(row, a, d.name);
            attDiv.appendChild(row);
        });
    } else {
        attDiv.innerHTML = `<div style="color:var(--gray-400);font-size:13px">No attachments</div>`;
    }

    // Email body
    const bodyEl = document.getElementById('el-modal-email-body');
    const rawBody = (d.email_body || '').trim();
    if (rawBody) {
        // If it looks like HTML, render it safely in an iframe-like sandbox
        const isHtml = /<[a-z][\s\S]*>/i.test(rawBody);
        if (isHtml) {
            // Render HTML but strip dangerous tags
            const tmp = document.createElement('div');
            tmp.innerHTML = rawBody;
            // Remove scripts and on* attributes
            tmp.querySelectorAll('script,style,link').forEach(el => el.remove());
            bodyEl.innerHTML = tmp.innerHTML;
        } else {
            // Plain text — decode HTML entities and preserve whitespace
            const tmp = document.createElement('div');
            tmp.innerHTML = rawBody;  // decodes &amp; → &, etc.
            const decoded = tmp.textContent || tmp.innerText || rawBody;
            bodyEl.textContent = decoded;
        }
    } else {
        bodyEl.style.color = 'var(--gray-400)';
        bodyEl.textContent = '(No email body)';
    }
}

function _setFdArea(fdArea, html) {
    if (fdArea) fdArea.innerHTML = html;
}

function _renderAttachLinkArea(card, a, logName) {
    const fdArea   = card.querySelector('.el-attach-fd-area');   // null in simplified rows — ok
    const linkWrap = card.querySelector('.el-attach-link-wrap');
    if (!linkWrap) return;

    // ── Duplicate flagged: show resolution buttons ───────────────────────────
    if (a.duplicate_of && !a.fund_document) {
        const base = a.original_filename.replace(/\.pdf$/i, '');
        const today = new Date();
        const newName = `${base}_WithEmail_${today.getFullYear()}${String(today.getMonth()+1).padStart(2,'0')}${String(today.getDate()).padStart(2,'0')}.pdf`;

        _setFdArea(fdArea, `
            <span style="color:var(--amber);font-size:11px;font-weight:700">⚠️ Duplicate of Clean Document</span>
            <span style="font-size:11px;color:var(--gray-500);margin-left:4px">${frappe.utils.escape_html(a.duplicate_of_label || a.duplicate_of)}</span>`);

        linkWrap.innerHTML = `<button class="el-link-btn el-dup-resolve-btn" style="background:var(--amber-lt);color:var(--amber);border-color:var(--amber-bd)">🔄 Resolve Duplicate</button>`;

        linkWrap.querySelector('.el-dup-resolve-btn').addEventListener('click', async () => {
            const choice = await _showDupModal(a.original_filename, a.duplicate_of_label, newName);
            if (choice === 'cancel') return;

            const btn = linkWrap.querySelector('.el-dup-resolve-btn');
            btn.disabled = true; btn.textContent = '⏳ Resolving…';

            frappe.call({
                method: 'endowments.utils.fund_document_linker.resolve_duplicate',
                args: {
                    email_log_name:    logName,
                    original_filename: a.original_filename,
                    action:            choice,
                },
                callback(r) {
                    if (r.exc) {
                        btn.disabled = false; btn.textContent = '🔄 Resolve Duplicate';
                        frappe.msgprint({ title: 'Error', message: r.exc, indicator: 'red' });
                    } else {
                        const result = r.message;
                        a.fund_document       = result.fund_document;
                        a.fund_document_label = result.filename || a.duplicate_of_label;
                        a.duplicate_of        = null;
                        a.duplicate_of_label  = null;
                        _renderAttachLinkArea(card, a, logName);
                        const msg = result.action === 'replaced'
                            ? 'Replaced existing Clean Document'
                            : `Saved as new: ${result.filename}`;
                        frappe.show_alert({ message: msg, indicator: 'green' }, 4);
                        fetchEmailKpis();
                        fetchEmailLogs();
                    }
                }
            });
        });
        return;
    }

    if (a.fund_document) {
        // Already linked — show label + Unlink button
        _setFdArea(fdArea, `<span class="el-attach-fd" data-fd="${a.fund_document}">
            🔗 ${frappe.utils.escape_html(a.fund_document_label || a.fund_document)}
        </span>`);
        if (fdArea) {
            fdArea.querySelector('.el-attach-fd').addEventListener('click', () => {
                closeEmailModal();
                frappe.set_route('Form', 'Fund Document', a.fund_document);
            });
        }
        linkWrap.innerHTML = `<button class="el-unlink-btn" title="Remove link">✕ Unlink</button>`;
        linkWrap.querySelector('.el-unlink-btn').addEventListener('click', () => {
            frappe.confirm('Remove link between this attachment and the Fund Document?', () => {
                frappe.call({
                    method: 'endowments.utils.fund_document_linker.unlink_attachment',
                    args: { email_log_name: logName, original_filename: a.original_filename },
                    callback(r) {
                        if (!r.exc) {
                            a.fund_document = null;
                            a.fund_document_label = null;
                            _renderAttachLinkArea(card, a, logName);
                            fetchEmailKpis();
                            fetchEmailLogs();
                        }
                    }
                });
            });
        });
    } else {
        // Not linked — show warning + two action buttons
        _setFdArea(fdArea, `<span style="color:var(--amber);font-size:11px;font-weight:600">⚠️ Not linked to a Fund Document</span>`);
        linkWrap.innerHTML = `
            <div class="el-link-actions">
                <button class="el-review-btn" title="Create a new Fund Document from this file and send it to Needs Review">📋 Send to Review</button>
                <button class="el-link-btn" title="Link this attachment to an existing Fund Document">🔗 Link Existing</button>
            </div>`;

        // Send to Needs Review — create new Fund Document
        linkWrap.querySelector('.el-review-btn').addEventListener('click', () => {
            const btn = linkWrap.querySelector('.el-review-btn');
            btn.disabled = true;
            btn.textContent = '⏳ Creating…';
            frappe.call({
                method: 'endowments.utils.fund_document_linker.create_and_link_attachment',
                args: { email_log_name: logName, original_filename: a.original_filename },
                callback(r) {
                    if (r.exc) {
                        btn.disabled = false;
                        btn.textContent = '📋 Send to Review';
                        frappe.msgprint({ title: 'Error', message: r.exc, indicator: 'red' });
                    } else {
                        a.fund_document = r.message.fund_document;
                        a.fund_document_label = r.message.fund_name;
                        _renderAttachLinkArea(card, a, logName);
                        frappe.show_alert({
                            message: `Created in Needs Review — open the dashboard to complete the fields`,
                            indicator: 'orange'
                        }, 5);
                        fetchEmailKpis();
                        fetchEmailLogs();
                    }
                }
            });
        });

        // Link to existing — open search picker
        linkWrap.querySelector('.el-link-btn').addEventListener('click', () => {
            _showLinkPicker(card, a, logName);
        });
    }
}

function _showLinkPicker(card, a, logName) {
    // Append picker to the row itself (simplified view has no fd-area)
    const fdArea = card.querySelector('.el-attach-fd-area') || card;

    // Remove any existing picker
    const existing = fdArea.querySelector('.el-link-picker');
    if (existing) { existing.remove(); return; }

    const picker = document.createElement('div');
    picker.className = 'el-link-picker';
    picker.innerHTML = `
        <input class="el-link-picker-input" placeholder="Search Fund Documents…" autocomplete="off">
        <div class="el-link-results" style="display:none"></div>
        <button class="el-link-picker-cancel">Cancel</button>`;
    fdArea.appendChild(picker);

    const input   = picker.querySelector('.el-link-picker-input');
    const results = picker.querySelector('.el-link-results');
    const cancel  = picker.querySelector('.el-link-picker-cancel');

    cancel.addEventListener('click', () => picker.remove());

    function loadResults(q) {
        frappe.call({
            method: 'endowments.utils.fund_document_linker.search_fund_documents',
            args: { query: q, limit: 20 },
            callback(r) {
                const items = r.message || [];
                if (!items.length) {
                    results.innerHTML = `<div class="el-link-result-item" style="color:var(--gray-400)">No matching Fund Documents</div>`;
                } else {
                    results.innerHTML = items.map(item => `
                        <div class="el-link-result-item" data-name="${item.name}">
                            <div class="el-link-result-main">${frappe.utils.escape_html(item.label || item.name)}</div>
                            ${item.sub_label ? `<div class="el-link-result-sub">${frappe.utils.escape_html(item.sub_label)}</div>` : ''}
                        </div>`).join('');
                    results.querySelectorAll('.el-link-result-item[data-name]').forEach(el => {
                        el.addEventListener('click', () => {
                            const fdName  = el.dataset.name;
                            const fdLabel = el.querySelector('.el-link-result-main').textContent;
                            picker.remove();
                            frappe.call({
                                method: 'endowments.utils.fund_document_linker.manual_link_attachment',
                                args: {
                                    email_log_name:    logName,
                                    original_filename: a.original_filename,
                                    fund_doc_name:     fdName,
                                },
                                callback(r2) {
                                    if (!r2.exc) {
                                        a.fund_document       = r2.message.fund_document;
                                        a.fund_document_label = r2.message.fund_document_label;
                                        _renderAttachLinkArea(card, a, logName);
                                        frappe.show_alert({ message: `Linked to ${frappe.utils.escape_html(fdLabel)}`, indicator: 'green' }, 3);
                                        fetchEmailKpis();
                                        fetchEmailLogs();
                                    }
                                }
                            });
                        });
                    });
                }
                results.style.display = '';
            }
        });
    }

    // Load all on open, then filter on type
    loadResults('');
    input.addEventListener('input', frappe.utils.debounce(() => loadResults(input.value.trim()), 300));
    input.focus();
}

function closeEmailModal() {
    document.getElementById('el-modal-overlay').style.display = 'none';
    document.getElementById('el-modal').style.display = 'none';
}

// ── Duplicate resolution modal (shown during email processing, NOT during download) ───────
let _dupResolve = null;

function _closeDupModal() {
    document.getElementById('dup-overlay').style.display = 'none';
    document.getElementById('dup-modal').style.display   = 'none';
    if (_dupResolve) { _dupResolve('cancel'); _dupResolve = null; }
}

document.getElementById('dup-overlay').addEventListener('click', _closeDupModal);
document.getElementById('dup-btn-cancel').addEventListener('click', _closeDupModal);

function _showDupModal(originalFilename, existingLabel, newFilename) {
    return new Promise(resolve => {
        _dupResolve = resolve;

        document.getElementById('dup-msg').innerHTML =
            `<strong>${frappe.utils.escape_html(originalFilename)}</strong> already exists in Clean Documents` +
            (existingLabel ? ` as <em>${frappe.utils.escape_html(existingLabel)}</em>` : '') +
            `.<br>How would you like to proceed?`;

        document.getElementById('dup-hint').innerHTML =
            `New file name: <strong>${frappe.utils.escape_html(newFilename)}</strong>`;

        const btnNew = document.getElementById('dup-btn-new');
        const btnRep = document.getElementById('dup-btn-replace');

        const onNew = () => { cleanup(); resolve('add_new'); };
        const onRep = () => { cleanup(); resolve('replace'); };

        function cleanup() {
            btnNew.removeEventListener('click', onNew);
            btnRep.removeEventListener('click', onRep);
            _dupResolve = null;
            document.getElementById('dup-overlay').style.display = 'none';
            document.getElementById('dup-modal').style.display   = 'none';
        }

        btnNew.addEventListener('click', onNew);
        btnRep.addEventListener('click', onRep);

        document.getElementById('dup-overlay').style.display = '';
        document.getElementById('dup-modal').style.display   = '';
    });
}

/** Simple direct download for merged PDF — no duplicate check (per spec point 9) */
function _downloadMergedPdf(emailLogName, originalFilename) {
    const base       = originalFilename.replace(/\.pdf$/i, '');
    const repName    = base + '_with_email.pdf';
    const url = `/api/method/endowments.utils.email_fetcher.get_merged_pdf`
              + `?email_log_name=${encodeURIComponent(emailLogName)}`
              + `&original_filename=${encodeURIComponent(originalFilename)}`
              + `&download_name=${encodeURIComponent(repName)}`;
    window.open(url, '_blank');
}

// Email modal close
document.getElementById('el-modal-close').addEventListener('click', closeEmailModal);
document.getElementById('el-modal-overlay').addEventListener('click', closeEmailModal);

// Duplicate scanning now runs automatically during email fetch (no manual button)

// Delegate merged-PDF download buttons inside the email modal
document.getElementById('el-modal').addEventListener('click', e => {
    const btn = e.target.closest('.el-dl-merged-btn');
    if (!btn) return;
    e.preventDefault();
    const logName = btn.dataset.log;
    const fname   = btn.dataset.fname;
    if (logName && fname) _downloadMergedPdf(logName, fname);
});

// Fetch Now button
document.getElementById('el-btn-fetch').addEventListener('click', () => {
    const btn = document.getElementById('el-btn-fetch');
    btn.disabled = true;
    btn.textContent = '⏳ Fetching…';
    frappe.call({
        method: 'endowments.utils.email_fetcher.fetch_emails_now',
        callback(r) {
            btn.disabled = false;
            btn.textContent = '⬇ Fetch Now';
            if (r.exc) {
                frappe.msgprint({ title: 'Fetch Failed', message: r.exc, indicator: 'red' });
            } else {
                frappe.show_alert({ message: 'Fetch complete', indicator: 'green' }, 3);
                renderEmailLog();
            }
        },
        error() {
            btn.disabled = false;
            btn.textContent = '⬇ Fetch Now';
            frappe.msgprint({ title: 'Connection Error', message: 'Could not connect to email server. Check Email Fetch Settings.', indicator: 'red' });
        }
    });
});

document.getElementById('el-btn-fix-access').addEventListener('click', () => {
    const btn = document.getElementById('el-btn-fix-access');
    btn.disabled = true;
    btn.textContent = '⏳ Fixing…';
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.fix_file_attachments',
        callback(r) {
            btn.disabled = false;
            btn.textContent = '🔧 Fix File Access';
            if (r.exc) {
                frappe.msgprint({ title: 'Fix Failed', message: r.exc, indicator: 'red' });
            } else {
                const m = r.message || {};
                frappe.show_alert({
                    message: `Fixed ${m.fixed || 0} of ${m.total || 0} files (${m.not_found || 0} not found)`,
                    indicator: 'green'
                }, 6);
            }
        },
        error() {
            btn.disabled = false;
            btn.textContent = '🔧 Fix File Access';
            frappe.msgprint({ title: 'Error', message: 'Could not run fix.', indicator: 'red' });
        }
    });
});

// Search + filter change
document.getElementById('el-search').addEventListener('input', frappe.utils.debounce(() => {
    elPage = 0; fetchEmailLogs();
}, 350));
document.getElementById('el-status-filter').addEventListener('change', () => {
    elPage = 0; fetchEmailLogs();
});

// ── INIT ──────────────────────────────────────────────────────────────────────
// Action column hidden by default (only shown on All Documents tab)
document.querySelectorAll('.c-action-col').forEach(el => el.style.display = 'none');

fetchDocuments();
fetchCategories(() => { if (allRows.length) { populateFilters(); applyFilters(); } });
fetchAssetHeads();
fetchFundStatuses();

// Load email log badge count on page load (without rendering the full tab)
frappe.call({
    method: 'endowments.utils.email_fetcher.get_email_log_kpis',
    callback(r) {
        if (r.message) {
            document.getElementById('tab-badge-email').textContent = r.message.total ?? 0;
        }
    }
});

};
