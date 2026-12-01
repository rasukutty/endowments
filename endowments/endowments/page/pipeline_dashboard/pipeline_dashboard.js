frappe.pages['pipeline-dashboard'].on_page_load = function (wrapper) {

    // ═══════════════════════════════════════════════════════════════
    // STYLES
    // ═══════════════════════════════════════════════════════════════
    $('<style id="pl-style">').text(`
    :root {
        --pl-bg:        #f0f4f8;
        --pl-card:      #ffffff;
        --pl-border:    #dce3eb;
        --pl-blue:      #164274;
        --pl-accent:    #2563eb;
        --pl-green:     #15803d;
        --pl-green-bg:  #dcfce7;
        --pl-red:       #b91c1c;
        --pl-red-bg:    #fee2e2;
        --pl-amber:     #b45309;
        --pl-amber-bg:  #fef3c7;
        --pl-teal:      #0891b2;
        --pl-teal-bg:   #e0f2fe;
        --pl-purple:    #7c3aed;
        --pl-purple-bg: #ede9fe;
        --pl-text:      #0f172a;
        --pl-muted:     #64748b;
        --pl-sans:      -apple-system, 'Segoe UI', sans-serif;
    }

    .pl-wrap { padding: 20px; background: var(--pl-bg); min-height: 100vh; font-family: var(--pl-sans); color: var(--pl-text); }

    /* ── TOP BAR ── */
    .pl-topbar {
        display: flex; align-items: center; justify-content: space-between;
        margin-bottom: 18px; flex-wrap: wrap; gap: 10px;
    }
    .pl-topbar-title { font-size: 20px; font-weight: 700; color: var(--pl-blue); }
    .pl-topbar-title span { font-size: 13px; font-weight: 400; color: var(--pl-muted); margin-left: 8px; }
    .pl-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .pl-btn {
        padding: 8px 16px; border-radius: 7px; font-size: 13px; font-weight: 600;
        cursor: pointer; border: none; transition: .18s; white-space: nowrap;
    }
    .pl-btn-primary { background: var(--pl-accent); color: #fff; }
    .pl-btn-primary:hover { background: var(--pl-blue); }
    .pl-btn-outline { background: #fff; color: var(--pl-accent); border: 1.5px solid var(--pl-accent); }
    .pl-btn-outline:hover { background: var(--pl-accent); color: #fff; }
    .pl-btn-ghost { background: #fff; color: var(--pl-muted); border: 1.5px solid var(--pl-border); }
    .pl-btn-ghost:hover { border-color: var(--pl-accent); color: var(--pl-accent); }
    .pl-btn-danger { background: var(--pl-red-bg); color: var(--pl-red); border: 1.5px solid #fca5a5; }
    .pl-btn-danger:hover { background: var(--pl-red); color: #fff; }

    /* ── FILTER BAR ── */
    .pl-filters {
        background: var(--pl-card); border: 1px solid var(--pl-border); border-radius: 10px;
        padding: 14px 18px; display: flex; flex-wrap: wrap; gap: 12px;
        align-items: flex-end; margin-bottom: 14px;
    }
    .pl-fg { display: flex; flex-direction: column; gap: 4px; }
    .pl-fg label { font-size: 11px; font-weight: 700; color: var(--pl-muted); text-transform: uppercase; letter-spacing: .4px; }
    .pl-fg input, .pl-fg select {
        border: 1.5px solid var(--pl-border); border-radius: 6px;
        padding: 6px 10px; font-size: 13px; color: var(--pl-text);
        background: #fff; outline: none; min-width: 140px; font-family: var(--pl-sans);
    }
    .pl-fg input:focus, .pl-fg select:focus { border-color: var(--pl-accent); }
    .pl-fg select:disabled { background: var(--pl-bg,#F7F8FA); color: #aaa; cursor: not-allowed; border-style: dashed; }
    .pl-filter-btns { display: flex; gap: 8px; align-self: flex-end; }

    /* ── BULK BAR ── */
    .pl-bulk-bar {
        display: none; background: #1e3a5f; border-radius: 10px;
        padding: 10px 18px; margin-bottom: 14px;
        align-items: center; gap: 12px; flex-wrap: wrap;
    }
    .pl-bulk-bar.visible { display: flex; }
    .pl-bulk-info { color: #fff; font-weight: 700; font-size: 13px; }
    .pl-bulk-select {
        padding: 6px 10px; border-radius: 6px; border: 1.5px solid rgba(255,255,255,.3);
        background: rgba(255,255,255,.1); color: #fff; font-size: 13px; outline: none; cursor: pointer;
    }
    .pl-bulk-select option { background: #1e3a5f; }

    /* ── KPI STRIP ── */
    .pl-kpi-row {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 14px; margin-bottom: 20px;
    }
    .pl-kpi {
        background: var(--pl-card); border-radius: 10px;
        padding: 16px 18px; border: 1px solid var(--pl-border);
        cursor: pointer; transition: .18s; position: relative; overflow: hidden; user-select: none;
    }
    .pl-kpi::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--pl-accent); }
    .pl-kpi.kpi-green::before  { background: var(--pl-green); }
    .pl-kpi.kpi-red::before    { background: var(--pl-red); }
    .pl-kpi.kpi-amber::before  { background: var(--pl-amber); }
    .pl-kpi.kpi-teal::before   { background: var(--pl-teal); }
    .pl-kpi.kpi-purple::before { background: var(--pl-purple); }
    .pl-kpi.kpi-orange::before { background: #ea580c; }
    .pl-kpi.kpi-active { box-shadow: 0 0 0 2px var(--pl-accent); }
    .pl-kpi:hover { transform: translateY(-2px); box-shadow: 0 4px 14px rgba(0,0,0,.1); }
    .pl-kpi-label { font-size: 11px; font-weight: 700; color: var(--pl-muted); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 6px; }
    .pl-kpi-value { font-size: 26px; font-weight: 800; color: var(--pl-text); line-height: 1; }
    .pl-kpi-sub   { font-size: 12px; color: var(--pl-muted); margin-top: 4px; }
    .kv-blue   { color: var(--pl-accent) !important; }
    .kv-green  { color: var(--pl-green)  !important; }
    .kv-red    { color: var(--pl-red)    !important; }
    .kv-amber  { color: var(--pl-amber)  !important; }
    .kv-teal   { color: var(--pl-teal)   !important; }
    .kv-purple { color: var(--pl-purple) !important; }
    .kv-orange { color: #ea580c          !important; }

    /* ── CHARTS ROW ── */
    .pl-charts-row {
        display: grid; grid-template-columns: 240px 1fr 1fr; gap: 16px;
        margin-bottom: 20px; align-items: start;
    }
    .pl-charts-row-2col { grid-template-columns: 1fr 1fr !important; }
    @media (max-width: 1000px) { .pl-charts-row { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 640px)  { .pl-charts-row { grid-template-columns: 1fr; } }
    .pl-chart-card {
        background: var(--pl-card); border: 1px solid var(--pl-border); border-radius: 10px;
        padding: 16px; overflow: hidden; height: 270px; display: flex; flex-direction: column;
    }
    .pl-chart-card h4 {
        margin: 0 0 10px; font-size: 12px; font-weight: 700;
        color: var(--pl-blue); text-transform: uppercase; letter-spacing: .5px; flex-shrink: 0;
    }
    .pl-chart-card .chart-wrap { flex: 1; min-height: 0; position: relative; }

    /* ── TABLE ── */
    .pl-table-card { background: var(--pl-card); border: 1px solid var(--pl-border); border-radius: 10px; overflow: hidden; }
    .pl-table-head {
        display: flex; justify-content: space-between; align-items: center;
        padding: 13px 18px; border-bottom: 1px solid var(--pl-border);
        background: var(--pl-blue); flex-wrap: wrap; gap: 8px;
    }
    .pl-table-head-left { display: flex; align-items: center; gap: 12px; }
    .pl-table-head-title { color: #fff; font-weight: 700; font-size: 14px; }
    .pl-table-head-right { display: flex; gap: 8px; align-items: center; }
    .pl-search {
        padding: 6px 12px; border-radius: 6px; border: 1px solid rgba(255,255,255,.3);
        background: rgba(255,255,255,.1); color: #fff; font-size: 13px; outline: none; width: 220px;
    }
    .pl-search::placeholder { color: rgba(255,255,255,.55); }
    .pl-tbl-btn {
        padding: 6px 14px; border-radius: 6px; font-size: 12px; font-weight: 600;
        cursor: pointer; border: 1px solid rgba(255,255,255,.3);
        background: rgba(255,255,255,.1); color: #fff; transition: .15s; white-space: nowrap;
    }
    .pl-tbl-btn:hover { background: rgba(255,255,255,.25); }

    .pl-table-scroll { overflow-x: auto; max-height: 560px; overflow-y: auto; }
    table.pl-table { width: 100%; border-collapse: collapse; font-size: 13px; table-layout: auto; }
    table.pl-table thead th {
        background: #eaf2fb; color: var(--pl-blue); font-weight: 700;
        padding: 10px 12px; text-align: left; border-bottom: 2px solid var(--pl-border);
        white-space: nowrap; cursor: pointer; user-select: none; position: sticky; top: 0; z-index: 2;
        overflow: hidden; text-overflow: ellipsis;
    }
    table.pl-table thead th.no-sort { cursor: default; }
    table.pl-table thead th.sorted { color: var(--pl-accent); }
    table.pl-table thead th.sorted::after { content: ' ▼'; font-size: 9px; }
    table.pl-table thead th.sorted.asc::after { content: ' ▲'; font-size: 9px; }
    table.pl-table tbody tr.pl-data-row { border-bottom: 1px solid #f0f4f8; transition: background .1s; cursor: pointer; }
    table.pl-table tbody tr.pl-data-row:hover { background: #f5faff; }
    table.pl-table tbody tr.pl-data-row.stale-row { border-left: 3px solid #fca5a5; }
    table.pl-table tbody tr.pl-data-row.row-selected { background: #eff6ff; }
    table.pl-table td { padding: 10px 12px; vertical-align: middle; color: var(--pl-text); word-break: break-word; }
    .td-fund     { font-weight: 600; min-width: 180px; white-space: normal; }
    .td-updates  { width: 30%; min-width: 320px; font-size: 12px; color: var(--pl-muted); white-space: normal; }
    .td-action-col { width: 13%; font-size: 12px; color: var(--pl-muted); white-space: normal; }
    .td-keyperson { width: 12%; font-size: 12px; white-space: normal; }
    .td-serial   { color: var(--pl-muted); font-size: 12px; width: 32px; white-space: nowrap; }
    .td-cb       { width: 32px; }
    .pl-table-empty { text-align: center; padding: 40px; color: var(--pl-muted); font-size: 14px; }

    /* ── EXPAND ROW ── */
    tr.pl-expand-row { display: none; background: #F7F8FA; border-bottom: 2px solid var(--pl-border); }
    tr.pl-expand-row.open { display: table-row; }
    .pl-expand-cell { padding: 0 !important; }
    .pl-expand-inner {
        padding: 16px 20px 16px 52px; display: grid;
        grid-template-columns: 1fr 1fr; gap: 14px;
    }
    .pl-expand-section h6 {
        font-size: 11px; font-weight: 700; color: var(--pl-muted);
        text-transform: uppercase; letter-spacing: .4px; margin: 0 0 5px;
    }
    .pl-expand-text {
        background: #fff; border: 1px solid var(--pl-border); border-radius: 6px;
        padding: 10px 12px; font-size: 12px; line-height: 1.65; white-space: pre-line;
        color: var(--pl-text); min-height: 38px;
    }
    .pl-expand-actions { grid-column: 1/-1; display: flex; gap: 8px; padding-top: 4px; }

    /* ── INLINE EDIT FORM ── */
    .pl-edit-form { padding: 16px 20px 16px 52px; }
    .pl-edit-form-title {
        font-size: 13px; font-weight: 700; color: var(--pl-blue);
        margin-bottom: 14px; display: flex; align-items: center; gap: 8px;
    }
    .pl-edit-form-title span { background: var(--pl-accent); color:#fff; font-size:10px; padding:2px 8px; border-radius:99px; }
    .pl-edit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .pl-edit-field { display: flex; flex-direction: column; gap: 4px; }
    .pl-edit-field.full { grid-column: 1/-1; }
    .pl-edit-field label {
        font-size: 11px; font-weight: 700; color: var(--pl-muted);
        text-transform: uppercase; letter-spacing: .4px;
    }
    .pl-edit-field input, .pl-edit-field select, .pl-edit-field textarea {
        border: 1.5px solid var(--pl-border); border-radius: 6px;
        padding: 7px 10px; font-size: 13px; color: var(--pl-text);
        background: #fff; outline: none; font-family: var(--pl-sans); resize: vertical;
    }
    .pl-edit-field input:focus, .pl-edit-field select:focus, .pl-edit-field textarea:focus {
        border-color: var(--pl-accent); box-shadow: 0 0 0 3px rgba(37,99,235,.1);
    }
    .pl-edit-actions { display: flex; gap: 8px; margin-top: 14px; }
    .pl-save-btn { background: var(--pl-green); color:#fff; border:none; padding:8px 20px; border-radius:7px; font-size:13px; font-weight:700; cursor:pointer; transition:.15s; }
    .pl-save-btn:hover { background: #166534; }
    .pl-save-btn:disabled { opacity:.5; cursor:not-allowed; }
    .pl-cancel-btn { background:#fff; color:var(--pl-muted); border:1.5px solid var(--pl-border); padding:8px 16px; border-radius:7px; font-size:13px; font-weight:600; cursor:pointer; transition:.15s; }
    .pl-cancel-btn:hover { border-color:var(--pl-red); color:var(--pl-red); }

    /* ── LAST ACTIVITY ── */
    .la-fresh { color: var(--pl-green); font-weight: 600; font-size: 12px; }
    .la-stale { color: var(--pl-red);   font-weight: 600; font-size: 12px; }
    .la-none  { color: var(--pl-muted); font-size: 12px; }
    .la-dot   { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 5px; vertical-align: middle; }
    .la-dot-fresh { background: var(--pl-green); }
    .la-dot-stale { background: var(--pl-red); }

    /* ── STATUS BADGE ── */
    .pl-badge {
        display: inline-block; padding: 3px 10px; border-radius: 99px;
        font-size: 12px; font-weight: 700; white-space: nowrap;
    }
    .badge-active   { background: var(--pl-green-bg);  color: var(--pl-green); }
    .badge-dormant  { background: var(--pl-amber-bg);  color: var(--pl-amber); }
    .badge-regret   { background: var(--pl-red-bg);    color: var(--pl-red); }
    .badge-invested { background: var(--pl-teal-bg);   color: var(--pl-teal); }
    .badge-default  { background: #f1f5f9; color: var(--pl-muted); }

    /* ── EXPAND TOGGLE INDICATOR ── */
    tr.pl-data-row td:last-child { color: var(--pl-muted); font-size: 12px; transition: transform .2s; }
    tr.pl-data-row[data-expanded="true"] td:last-child { transform: rotate(180deg); display: inline-block; }

    /* ── PAGINATION ── */
    .pl-pager {
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 18px; border-top: 1px solid var(--pl-border);
        font-size: 13px; color: var(--pl-muted); flex-wrap: wrap; gap: 8px;
    }
    .pl-pager-left { display: flex; align-items: center; gap: 14px; }
    .pl-page-size-wrap { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--pl-muted); }
    .pl-page-size {
        border: 1.5px solid var(--pl-border); border-radius: 5px; padding: 4px 8px;
        font-size: 12px; background: #fff; color: var(--pl-text); cursor: pointer; outline: none;
    }
    .pl-page-size:focus { border-color: var(--pl-accent); }
    .pl-pager-nav { display: flex; gap: 5px; flex-wrap: wrap; }
    .pl-pager-btn {
        padding: 5px 11px; border-radius: 5px; font-size: 12px; font-weight: 600;
        cursor: pointer; border: 1.5px solid var(--pl-border); background: #fff; color: var(--pl-text); transition: .15s;
    }
    .pl-pager-btn:hover:not(:disabled) { border-color: var(--pl-accent); color: var(--pl-accent); }
    .pl-pager-btn:disabled { opacity: .4; cursor: not-allowed; }
    .pl-pager-btn.active { background: var(--pl-accent); color: #fff; border-color: var(--pl-accent); }

    /* ── PRINT ── */
    /* ── GROUPED UPDATES CELL ── */
    .pl-upd-cell { font-size: 12px; line-height: 1.5; }
    .pl-upd-line { padding: 2px 0; color: var(--pl-muted); }
    .pl-upd-mo   { display: inline-block; font-weight: 700; color: var(--pl-blue); margin-right: 8px; font-size: 11px; min-width: 90px; white-space: nowrap; }
    .pl-upd-count { font-size: 11px; font-weight: 400; color: var(--pl-muted); margin-left: 4px; }
    .pl-upd-noprogress { color: var(--pl-red) !important; font-style: italic; opacity: .85; }
    .pl-upd-noprogress .pl-upd-mo { color: var(--pl-muted) !important; font-style: normal; }

    /* ── GROUP EXPAND ENTRIES ── */
    .pl-group-updates-list { padding: 12px 20px 12px 52px; display: flex; flex-direction: column; gap: 10px; }
    .pl-gue { background: #fff; border: 1px solid var(--pl-border); border-radius: 8px; padding: 10px 14px; }
    .pl-gue-header { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; flex-wrap: wrap; }
    .pl-gue-month { font-size: 12px; font-weight: 700; color: var(--pl-blue); }
    .pl-gue-fields { display: flex; gap: 20px; flex-wrap: wrap; margin: 4px 0 8px; padding: 6px 0; border-bottom: 1px solid #f0f4f8; }
    .pl-gue-field  { display: flex; flex-direction: column; gap: 2px; min-width: 140px; }
    .pl-gue-fl     { font-size: 10px; font-weight: 700; color: var(--pl-muted); text-transform: uppercase; letter-spacing: .3px; }
    .pl-gue-fv     { font-size: 12px; color: var(--pl-text); }
    .pl-gue-sec-label { font-size: 10px; font-weight: 700; color: var(--pl-muted); text-transform: uppercase; letter-spacing: .3px; margin-bottom: 3px; }
    .pl-gue-body { font-size: 12px; line-height: 1.65; white-space: pre-line; color: var(--pl-text); }
    /* common group-level action section */
    .pl-group-action { background: #eff6ff; border: 1.5px solid #bfdbfe; border-radius: 8px; padding: 10px 14px; }
    .pl-gact-view { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .pl-gue-act-label { font-size: 11px; font-weight: 700; color: var(--pl-muted); text-transform: uppercase; letter-spacing: .3px; white-space: nowrap; }
    .pl-gue-act-text  { font-size: 12px; color: var(--pl-text); flex: 1; }
    .pl-action-edit-btn { padding: 4px 12px; font-size: 11px; border-radius: 5px; cursor: pointer; border: 1.5px solid var(--pl-accent); background: #fff; color: var(--pl-accent); font-weight: 600; white-space: nowrap; transition: .15s; }
    .pl-action-edit-btn:hover { background: var(--pl-accent); color: #fff; }
    .pl-gue-act-edit { width: 100%; }
    .pl-gue-act-edit textarea { width: 100%; border: 1.5px solid var(--pl-accent); border-radius: 6px; padding: 7px 10px; font-size: 12px; font-family: var(--pl-sans); resize: vertical; outline: none; margin-top: 6px; }
    .pl-gue-act-edit-btns { display: flex; gap: 7px; margin-top: 6px; }
    /* priority badges */
    .badge-priority-high   { background: #fee2e2; color: #b91c1c; }
    .badge-priority-medium { background: #fef3c7; color: #92400e; }
    .badge-priority-low    { background: #dcfce7; color: #15803d; }
    /* nature badge */
    .badge-nature { background: #ede9fe; color: #6d28d9; font-size: 10px; }
    /* follow-up badges */
    .pl-followup { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600; border-radius: 4px; padding: 2px 7px; margin-top: 4px; white-space: nowrap; }
    .fu-overdue  { background: #fee2e2; color: #b91c1c; }
    .fu-today    { background: #fef3c7; color: #92400e; }
    .fu-soon     { background: #fff7ed; color: #c2410c; }
    .fu-upcoming { background: #dcfce7; color: #15803d; }
    .pl-action-cell { display: flex; flex-direction: column; gap: 2px; }
    .pl-gact-followup { margin-top: 6px; }

    @media print {
        body * { visibility: hidden; }
        #pl-print-area, #pl-print-area * { visibility: visible; }
        #pl-print-area { position: absolute; top: 0; left: 0; width: 100%; }
    }
    /* ═════════ Professional layout (overrides the rules above) ═════════ */
    .pl-wrap { padding: 20px 24px 48px; background: var(--pl-bg); }
    .pl-topbar { background: #fff; border: 1px solid var(--pl-border); border-radius: 12px; padding: 14px 18px; margin-bottom: 14px; }
    .pl-head { display: flex; align-items: center; gap: 12px; }
    .pl-head-ico { width: 38px; height: 38px; border-radius: 10px; background: #E5EBFF; color: #335FFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .pl-head-ico svg { width: 18px; height: 18px; }
    .pl-head-title { font-size: 18px; font-weight: 700; color: var(--pl-text); letter-spacing: -.2px; }
    .pl-head-sub { font-size: 12.5px; color: var(--pl-muted); margin-top: 1px; }
    .pl-head-count:not(:empty) { display: inline-block; margin-left: 8px; padding: 1px 8px; border-radius: 99px; background: #E8ECF1; color: #475569; font-weight: 600; font-size: 11.5px; }
    .pl-btn { display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 14px; border-radius: 8px; font-weight: 500; }
    .pl-btn-ghost { border: 1px solid var(--pl-border); color: #334155; }
    .pl-btn-ghost:hover { border-color: #cbd5e1; color: var(--pl-text); background: #F7F8FA; }
    .pl-btn-outline { border: 1px solid var(--pl-accent); }
    .pl-btn-primary:hover { background: #2448DB; }

    .pl-filters { border-radius: 12px; padding: 14px 18px; gap: 10px 12px; }
    .pl-filters { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); align-items: end; }
    .pl-fg { min-width: 0; }
    .pl-fg label { font-size: 12px; font-weight: 500; text-transform: none; letter-spacing: 0; color: #475569; }
    .pl-fg input, .pl-fg select { width: 100%; min-width: 0; height: 34px; border: 1px solid var(--pl-border); border-radius: 8px; }
    .pl-fg input:focus, .pl-fg select:focus { box-shadow: 0 0 0 3px rgba(15, 118, 110, .12); }
    .pl-filter-btns { justify-self: start; }

    .pl-kpi-group { margin-bottom: 14px; }
    .pl-kpi-group-title { font-size: 11px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--pl-muted); margin: 0 0 8px 2px; }
    .pl-kpi-row { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; margin-bottom: 0; }
    .pl-kpi { border-radius: 12px; padding: 14px 16px; box-shadow: 0 1px 2px rgba(15, 27, 45, .04); }
    .pl-kpi::before { display: none; }
    .pl-kpi:hover { transform: none; box-shadow: 0 4px 14px rgba(15, 27, 45, .08); border-color: #cbd5e1; }
    .pl-kpi.kpi-active { border-color: var(--pl-accent); box-shadow: 0 0 0 1px var(--pl-accent); }
    .pl-kpi-top { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
    .pl-kpi-ico { width: 28px; height: 28px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; background: #E8ECF1; color: #475569; }
    .pl-kpi-ico svg { width: 15px; height: 15px; }
    .pl-kpi.kpi-blue .pl-kpi-ico   { background: #E5EBFF; color: #335FFF; }
    .pl-kpi.kpi-green .pl-kpi-ico  { background: var(--pl-green-bg); color: var(--pl-green); }
    .pl-kpi.kpi-teal .pl-kpi-ico   { background: var(--pl-teal-bg); color: var(--pl-teal); }
    .pl-kpi.kpi-amber .pl-kpi-ico  { background: var(--pl-amber-bg); color: var(--pl-amber); }
    .pl-kpi.kpi-red .pl-kpi-ico    { background: var(--pl-red-bg); color: var(--pl-red); }
    .pl-kpi.kpi-purple .pl-kpi-ico { background: var(--pl-purple-bg); color: var(--pl-purple); }
    .pl-kpi.kpi-orange .pl-kpi-ico { background: #ffedd5; color: #c2410c; }
    .pl-kpi-label { font-size: 12.5px; font-weight: 500; text-transform: none; letter-spacing: 0; margin: 0; color: #475569; }
    .pl-kpi-value { font-size: 26px; font-weight: 700; letter-spacing: -.5px; color: var(--pl-text); font-variant-numeric: tabular-nums; }
    .pl-kpi-sub { font-size: 12px; margin-top: 4px; }

    .pl-charts-row { margin: 6px 0 16px; gap: 14px; }
    .pl-chart-card { border-radius: 12px; padding: 16px 18px; }
    .pl-chart-card h4 { font-size: 14px; font-weight: 600; text-transform: none; letter-spacing: 0; color: var(--pl-text); margin-bottom: 12px; }

    .pl-table-card { border-radius: 12px; }
    .pl-table-head { background: #fff; padding: 12px 18px; }
    .pl-table-head-title { color: var(--pl-text); font-size: 15px; font-weight: 600; }
    .pl-search { background: #fff; color: var(--pl-text); border: 1px solid var(--pl-border); border-radius: 8px; height: 34px; }
    .pl-search::placeholder { color: #94a3b8; }
    .pl-tbl-btn { background: #fff; color: #334155; border: 1px solid var(--pl-border); border-radius: 8px; }
    .pl-tbl-btn:hover { background: #F7F8FA; }
    table.pl-table thead th { background: #F7F8FA; color: #64748b; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; border-bottom: 1px solid var(--pl-border); }
    table.pl-table tbody tr.pl-data-row:hover { background: #F7F8FA; }

`).appendTo('head');

    // ═══════════════════════════════════════════════════════════════
    // STATE
    // ═══════════════════════════════════════════════════════════════
    let allRows = [];
    let filtered = [];
    let groupedFiltered = [];
    let groupedAll = []; // all funds unfiltered — used for KPIs and charts
    let sortCol = 'month';
    let sortAsc = false;
    let kpiFilter = null;
    let kpiSpecialFilter = null; // 'highPriority' | 'overdue' | 'dueWeek' | 'meetings'
    let curPage = 1;
    let PAGE_SIZE = 50;
    const STALE_DAYS = 60;

    let selectedNames = new Set();
    let donutChart = null, followupTimelineChart = null;

    // ═══════════════════════════════════════════════════════════════
    // PAGE SCAFFOLD
    // ═══════════════════════════════════════════════════════════════
    const PL_SVG = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const PL_ICON = {
        chat: PL_SVG('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>'),
        refresh: PL_SVG('<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>'),
        print: PL_SVG('<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
        list: PL_SVG('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'),
        download: PL_SVG('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
        funds: PL_SVG('<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
        active: PL_SVG('<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>'),
        invested: PL_SVG('<path d="M20 6 9 17l-5-5"/>'),
        dormant: PL_SVG('<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'),
        regret: PL_SVG('<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'),
        conversion: PL_SVG('<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>'),
        stale: PL_SVG('<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'),
        overdue: PL_SVG('<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>'),
        week: PL_SVG('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>'),
        meetings: PL_SVG('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
    };

    const appPage = frappe.ui.make_app_page({
        parent: wrapper, title: 'Engagement Dashboard', single_column: true,
    });

    appPage.main.html(`
<div class="pl-wrap">

    <!-- TOP BAR -->
    <div class="pl-topbar">
        <div class="pl-head">
            <div class="pl-head-ico">${PL_ICON.chat}</div>
            <div>
                <div class="pl-head-title">Engagement Dashboard</div>
                <div class="pl-head-sub">Fund pipeline, meetings and follow-ups <span class="pl-head-count" id="pl-record-count"></span></div>
            </div>
        </div>
        <div class="pl-actions">
            <button class="pl-btn pl-btn-ghost" id="pl-btn-refresh" title="Reload data">${PL_ICON.refresh}</button>
            <button class="pl-btn pl-btn-ghost" id="pl-btn-print">${PL_ICON.print} Print</button>
            <button class="pl-btn pl-btn-ghost" id="pl-btn-list">${PL_ICON.list} List View</button>
            <button class="pl-btn pl-btn-outline" id="pl-btn-export">${PL_ICON.download} Export CSV</button>
        </div>
    </div>

    <!-- FILTERS -->
    <div class="pl-filters">
        <div class="pl-fg">
            <label>Nature</label>
            <select id="f-nature">
                <option value="">All</option>
                <option>Pipeline</option>
                <option>Active Investment</option>
                <option>General Meeting</option>
                <option>Adhoc Meeting</option>
                <option>LPAC Meetings</option>
                <option>Internal Meetings</option>
                <option>Others</option>
            </select>
        </div>
        <div class="pl-fg">
            <label>Status</label>
            <select id="f-status" disabled>
                <option value="">All</option>
            </select>
        </div>
        <div class="pl-fg">
            <label>Fund</label>
            <select id="f-fund"><option value="">All Funds</option></select>
        </div>
        <div class="pl-fg">
            <label>Details</label>
            <select id="f-details"><option value="">All</option></select>
        </div>
        <div class="pl-fg">
            <label>From Month</label>
            <input type="date" id="f-from">
        </div>
        <div class="pl-fg">
            <label>To Month</label>
            <input type="date" id="f-to">
        </div>
        <div class="pl-fg">
            <label>Year</label>
            <select id="f-year"><option value="">All Years</option></select>
        </div>
        <div class="pl-fg">
            <label>Activity</label>
            <select id="f-stale">
                <option value="">All</option>
                <option value="stale">Stale (60+ days)</option>
                <option value="fresh">Recently active</option>
            </select>
        </div>
        <div class="pl-filter-btns">
            <button class="pl-btn pl-btn-primary" id="pl-btn-apply">Apply</button>
            <button class="pl-btn pl-btn-ghost"   id="pl-btn-reset">Reset</button>
        </div>
    </div>

    <!-- BULK ACTION BAR -->
    <div class="pl-bulk-bar" id="pl-bulk-bar">
        <span class="pl-bulk-info" id="pl-bulk-info">0 selected</span>
        <select class="pl-bulk-select" id="pl-bulk-status">
            <option value="">Change status to…</option>
            <option>Active Engagement</option>
            <option>Dormant Engagement</option>
            <option>Invested</option>
            <option>Regret</option>
        </select>
        <button class="pl-btn pl-btn-primary" id="pl-bulk-apply" style="padding:7px 14px;font-size:12px">Apply</button>
        <button class="pl-btn pl-btn-ghost"   id="pl-bulk-clear"  style="padding:7px 14px;font-size:12px;background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.3)">Clear</button>
    </div>

    <!-- KPI CARDS -->
    <div class="pl-kpi-group">
        <div class="pl-kpi-group-title">Pipeline</div>
        <div class="pl-kpi-row" id="pl-kpis"></div>
    </div>
    <div class="pl-kpi-group">
        <div class="pl-kpi-group-title">Follow-ups</div>
        <div class="pl-kpi-row" id="pl-kpis-fu"></div>
    </div>

    <!-- CHARTS -->
    <div class="pl-charts-row pl-charts-row-2col">
        <div class="pl-chart-card">
            <h4>Status Breakdown</h4>
            <div class="chart-wrap"><canvas id="pl-donut"></canvas></div>
        </div>
        <div class="pl-chart-card">
            <h4>Follow-up Timeline (Next 8 Weeks)</h4>
            <div class="chart-wrap"><canvas id="pl-followup-timeline"></canvas></div>
        </div>
    </div>

    <!-- TABLE -->
    <div class="pl-table-card" id="pl-print-area">
        <div class="pl-table-head">
            <div class="pl-table-head-left">
                <div class="pl-table-head-title" id="pl-table-title">All Records</div>
            </div>
            <div class="pl-table-head-right">
                <input class="pl-search" id="pl-search" placeholder="Search table…">
            </div>
        </div>
        <div class="pl-table-scroll">
            <table class="pl-table" id="pl-table">
                <thead>
                    <tr>
                        <th class="no-sort td-cb">
                            <input type="checkbox" id="pl-cb-all" title="Select all on this page">
                        </th>
                        <th class="no-sort td-serial">#</th>
                        <th data-col="fund">Fund Name</th>
                        <th data-col="fund_house">Fund House</th>
                        <th data-col="month">Month</th>
                        <th data-col="updates">Details / Notes</th>
                        <th data-col="nature_of_the_engagement">Nature of Engagement</th>
                        <th data-col="status">Status</th>
                        <th data-col="last_activity" title="Parsed from Updates text">Last Activity</th>
                        <th class="no-sort" style="width:36px"></th>
                    </tr>
                </thead>
                <tbody id="pl-tbody"></tbody>
            </table>
        </div>
        <div class="pl-pager">
            <div class="pl-pager-left">
                <span id="pl-pager-info"></span>
                <div class="pl-page-size-wrap">
                    Rows per page:
                    <select class="pl-page-size" id="pl-page-size">
                        <option value="5">5</option>
                        <option value="10">10</option>
                        <option value="25">25</option>
                        <option value="50" selected>50</option>
                        <option value="100">100</option>
                    </select>
                </div>
            </div>
            <div class="pl-pager-nav" id="pl-pager-nav"></div>
        </div>
    </div>

</div>
`);

    // ═══════════════════════════════════════════════════════════════
    // HELPERS
    // ═══════════════════════════════════════════════════════════════
    const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTH_MAP = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };

    function fmtDate(d) {
        if (!d) return '—';
        const p = d.split('-');
        if (p.length < 2) return d;
        const mon = MONTH_NAMES[parseInt(p[1], 10) - 1];
        const yr = p[0];
        const day = p[2] ? parseInt(p[2], 10) : null;
        return day ? `${day} ${mon} ${yr}` : `${mon} ${yr}`;
    }
    function fmtMonth(d) {
        if (!d) return '—';
        const p = d.split('-');
        if (p.length < 2) return d;
        const mon = MONTH_NAMES[parseInt(p[1], 10) - 1];
        return `${mon} ${p[0]}`;
    }

    function badge(status) {
        const cls = {
            'Active Engagement': 'badge-active',
            'Dormant Engagement': 'badge-dormant',
            'Invested': 'badge-invested',
            'Regret': 'badge-regret',
        }[status] || 'badge-default';
        return `<span class="pl-badge ${cls}">${status || '—'}</span>`;
    }



    function natureBadge(nature) {
        if (!nature) return '—';
        return `<span class="pl-badge badge-nature">${esc(nature)}</span>`;
    }

    function esc(s) {
        return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function stripHTML(html) {
        if (!html) return '';
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        return (tmp.textContent || tmp.innerText || '').trim();
    }

    // ── Parse last update month from Updates text ──────────────────
    // Strategy: read "Update - <Month>" lines in text order.
    // Carry the last seen year forward (e.g. "'25" seen in Sept carries to Oct, Nov, Dec).
    // When months roll back (Dec → Jan/Feb), auto-increment the year.
    // Return the LAST update entry found in text — not the highest date.
    function parseLastActivity(updates) {
        if (!updates) return null;

        // Process line by line so "Jan'26 - update" and "Update - Jan" both work
        const lines = updates.split(/\r?\n|\r/);

        let carryYear = null;
        let prevMonth = null;
        let lastEntry = null;

        for (const line of lines) {
            // Carry year forward from any line that mentions one
            const yearM = line.match(/'(\d{2})\b|\b(20\d{2})\b/);
            if (yearM) {
                carryYear = yearM[2] ? parseInt(yearM[2]) : 2000 + parseInt(yearM[1]);
            }

            // Only count lines that contain the word "update"
            if (!/\bupdate\b/i.test(line)) continue;

            const monM = line.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i);
            if (!monM) continue;

            const monthNum = MONTH_MAP[monM[1].toLowerCase()];
            if (!monthNum) continue;

            // If no year seen yet, scan full text once as fallback
            if (!carryYear) {
                const globalYear = updates.match(/'(\d{2})\b|\b(20\d{2})\b/);
                if (globalYear) {
                    carryYear = globalYear[2] ? parseInt(globalYear[2]) : 2000 + parseInt(globalYear[1]);
                } else {
                    carryYear = new Date().getFullYear() - 1;
                }
            }

            // Auto-increment year when months roll back (Dec → Feb means new year)
            if (prevMonth && monthNum < prevMonth - 2) {
                carryYear = (carryYear || new Date().getFullYear()) + 1;
            }
            prevMonth = monthNum;

            lastEntry = {
                month: monthNum,
                year: carryYear,
                label: `${MONTH_NAMES[monthNum - 1]} ${carryYear}`
            };
        }

        return lastEntry;
    }

    function isStale(activity) {
        if (!activity) return true;
        const d = new Date(activity.year, activity.month - 1, 28);
        const now = new Date();
        return (now - d) / 86400000 > STALE_DAYS;
    }

    function lastActivityHTML(activity) {
        if (!activity) return `<span class="la-none">—</span>`;
        const stale = isStale(activity);
        const cls = stale ? 'la-stale' : 'la-fresh';
        const dot = stale ? 'la-dot-stale' : 'la-dot-fresh';
        return `<span class="${cls}"><span class="la-dot ${dot}"></span>${activity.label}</span>`;
    }

    // ── Enrich rows with parsed last_activity ─────────────────────
    function activityFromMonth(monthStr) {
        if (!monthStr) return null;
        const p = monthStr.split('-');
        if (p.length < 2) return null;
        const yr = parseInt(p[0], 10);
        const mo = parseInt(p[1], 10);
        if (!yr || !mo) return null;
        return { month: mo, year: yr, label: `${MONTH_NAMES[mo - 1]} ${yr}` };
    }

    function enrichRows(rows) {
        return rows.map((r, i) => {
            const parsed = parseLastActivity(r.updates);
            return {
                ...r,
                _serial: i + 1,
                _activity: parsed || activityFromMonth(r.month),
                last_activity: '',
            };
        }).map(r => ({
            ...r,
            last_activity: r._activity
                ? `${r._activity.year}-${String(r._activity.month).padStart(2, '0')}`
                : '0000-00',
        }));
    }

    // ── Follow-up date badge ───────────────────────────────────────
    function followupHTML(rec) {
        if (!rec || rec.is_there_any_followup !== 'Yes' || !rec.if_yes) return '';
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const due = new Date(rec.if_yes); due.setHours(0, 0, 0, 0);
        const diff = Math.round((due - today) / 86400000);
        let cls, label;
        if (diff < 0) {
            cls = 'fu-overdue';
            label = `⚠ Overdue by ${Math.abs(diff)} day${Math.abs(diff) !== 1 ? 's' : ''} · ${fmtDate(rec.if_yes)}`;
        } else if (diff === 0) {
            cls = 'fu-today';
            label = `⏰ Due Today · ${fmtDate(rec.if_yes)}`;
        } else if (diff <= 7) {
            cls = 'fu-soon';
            label = `⏳ Due in ${diff} day${diff !== 1 ? 's' : ''} · ${fmtDate(rec.if_yes)}`;
        } else {
            cls = 'fu-upcoming';
            label = `📅 Follow-up · ${fmtDate(rec.if_yes)}`;
        }
        return `<span class="pl-followup ${cls}">${label}</span>`;
    }

    // ── Build the read-only HTML for one expand entry (all fields) ──
    function gueViewHTML(r) {
        const mo = fmtDate(r.month);

        const field = (label, val) => val
            ? `<div class="pl-gue-field"><span class="pl-gue-fl">${label}</span><span class="pl-gue-fv">${esc(val)}</span></div>`
            : '';

        // Key persons mini-table
        const kpRows = (r.key_persons_list || []);
        const keyPersonsHTML = kpRows.length ? `
        <div class="pl-gue-sec-label">Key Persons</div>
        <div style="margin-bottom:10px;overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
                <thead>
                    <tr style="background:var(--subtle-fg,#f4f5f6);">
                        <th style="padding:5px 8px;text-align:left;color:#555;font-weight:600;">Name</th>
                        <th style="padding:5px 8px;text-align:left;color:#555;font-weight:600;">Contact</th>
                        <th style="padding:5px 8px;text-align:left;color:#555;font-weight:600;">Email</th>
                        <th style="padding:5px 8px;text-align:left;color:#555;font-weight:600;">Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${kpRows.map(p => {
                        const inactive = p.status === 'Inactive';
                        const st = inactive ? 'opacity:0.5;text-decoration:line-through;' : '';
                        const badge = inactive
                            ? `<span style="background:#f0f0f0;color:#888;border-radius:3px;padding:1px 5px;font-size:11px;">Inactive</span>`
                            : `<span style="background:#e6f4ea;color:#1a7340;border-radius:3px;padding:1px 5px;font-size:11px;">Active</span>`;
                        return `<tr style="${st}">
                            <td style="padding:5px 8px;">${esc(p.key_person || '')}</td>
                            <td style="padding:5px 8px;">${esc(p.contact || '')}</td>
                            <td style="padding:5px 8px;">${esc(p.email || '')}</td>
                            <td style="padding:5px 8px;">${badge}</td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
        </div>` : '';

        const metaFields = [
            field('Date', mo),
            field('Fund', r.fund),
            field('Fund House', r.fund_house),
            field('Details', r.details),
            field('Nature of Engagement', r.nature_of_the_engagement),
            field('Status', r.status),
            field('Fund Members Present', r.fund_members_present_in_the_meeting),
            r.endowment_team ? field('Endowment Team Present', r.endowment_team) : '',
            (r.meeting_docs && r.meeting_docs.length)
                ? `<div class="pl-gue-field"><span class="pl-gue-fl">Meeting Documents</span><span class="pl-gue-fv">${r.meeting_docs.map(d => `<a href="${frappe.utils.get_form_link('Fund Document', d)}" target="_blank" style="display:inline-block;margin-right:6px;margin-bottom:2px">${esc(d)}</a>`).join('')}</span></div>`
                : '',
            field('Follow-up?', r.is_there_any_followup),
            r.is_there_any_followup === 'Yes' ? field('Follow-up Date', fmtDate(r.if_yes)) : '',
        ].filter(Boolean).join('');

        return `
        <div class="pl-gue-fields">${metaFields}</div>
        ${keyPersonsHTML}
        <div class="pl-gue-sec-label">Brief Notes</div>
        <div class="pl-gue-body">${r.updates || '—'}</div>`;
    }

    // ── Common group-level action section (one per fund group) ────
    function groupActionHTML(latestRec) {
        const fu = followupHTML(latestRec);
        return fu ? `<div class="pl-gact-followup">${fu}</div>` : '';
    }

    // ── Group individual rows by fund name ────────────────────────
    function groupByFund(rows) {
        const map = new Map();
        rows.forEach(r => {
            const key = (r.fund || '').trim().toLowerCase() || r.name;
            if (!map.has(key)) map.set(key, { fundDisplay: r.fund || '—', records: [] });
            map.get(key).records.push(r);
        });
        return [...map.values()].map((g, i) => {
            g.records.sort((a, b) => (a.month || '').localeCompare(b.month || ''));
            const first = g.records[0];
            const latest = g.records[g.records.length - 1];
            return {
                _gidx: i,
                fund: g.fundDisplay,
                records: g.records,
                names: g.records.map(r => r.name),
                fund_house: latest.fund_house,
                details: latest.details,
                endowment_team: latest.endowment_team,
                status: latest.status,
                action: latest.action,
                is_there_any_followup: latest.is_there_any_followup,
                if_yes: latest.if_yes,
                nature_of_the_engagement: latest.nature_of_the_engagement,
                _activity: latest._activity,
                last_activity: latest.last_activity,
                month: first.month,   // earliest record = start month
            };
        });
    }

    // ═══════════════════════════════════════════════════════════════
    // DATA LOAD
    // ═══════════════════════════════════════════════════════════════
    function loadData() {
        document.getElementById('pl-kpis').innerHTML =
            '<div style="color:var(--pl-muted);padding:10px 0">Loading…</div>';
        document.getElementById('pl-tbody').innerHTML =
            `<tr><td colspan="10" class="pl-table-empty">Loading…</td></tr>`;

        frappe.call({
            method: 'frappe.client.get_list',
            // Do not surface Frappe's default "Not permitted" server dialog
            // as a blocking popup; the error handler below renders an inline
            // empty/no-access state instead. (Grant read permission on the
            // Pipeline doctypes to actually populate the page.)
            freeze: false,
            args: {
                doctype: 'Pipeline',
                fields: ['name', 'fund', 'fund_house', 'month', 'details', 'updates', 'status', 'is_there_any_followup', 'if_yes', 'nature_of_the_engagement', 'fund_members_present_in_the_meeting'],
                limit_page_length: 0,
                order_by: 'name asc',
            },
            callback: r => {
                const raw = (r.message || []).map(row => ({ ...row, name: String(row.name) }));
                allRows = enrichRows(raw);

                // Build a set of pipeline record names for client-side filtering of shared child doctypes
                const pipelineNames = new Set(allRows.map(r => r.name));

                // Step 1: fetch endowment team
                frappe.call({
                    method: 'frappe.client.get_list',
                    freeze: false,
                    args: {
                        doctype: 'Pipeline Endowment Team',
                        parent: 'Pipeline',
                        fields: ['parent', 'team_member'],
                        limit_page_length: 0,
                    },
                    callback: tr => {
                        const teamMap = {};
                        (tr.message || []).forEach(row => {
                            if (!teamMap[row.parent]) teamMap[row.parent] = [];
                            teamMap[row.parent].push(row.team_member);
                        });
                        allRows = allRows.map(row => ({
                            ...row,
                            endowment_team: (teamMap[row.name] || []).join(', '),
                        }));

                        // Step 2: fetch key persons — filter client-side by whether parent is a Pipeline record
                        frappe.call({
                            method: 'frappe.client.get_list',
                            freeze: false,
                            args: {
                                doctype: 'Fund Pipeline Key Person',
                                parent: 'Pipeline',
                                fields: ['parent', 'key_person', 'contact', 'email', 'status'],
                                limit_page_length: 0,
                            },
                            callback: kr => {
                                const keyPersonMap = {};
                                (kr.message || []).forEach(row => {
                                    if (!pipelineNames.has(row.parent)) return;
                                    if (!keyPersonMap[row.parent]) keyPersonMap[row.parent] = [];
                                    keyPersonMap[row.parent].push(row);
                                });
                                allRows = allRows.map(row => ({
                                    ...row,
                                    key_persons_list: keyPersonMap[row.name] || [],
                                }));

                                // Step 3: fetch meeting documents
                                frappe.call({
                                    method: 'frappe.client.get_list',
                                    freeze: false,
                                    args: {
                                        doctype: 'Pipeline Meeting Document',
                                        parent: 'Pipeline',
                                        fields: ['parent', 'fund_document'],
                                        limit_page_length: 0,
                                    },
                                    callback: dr => {
                                        const docMap = {};
                                        (dr.message || []).forEach(row => {
                                            if (!docMap[row.parent]) docMap[row.parent] = [];
                                            docMap[row.parent].push(row.fund_document);
                                        });
                                        allRows = allRows.map(row => ({
                                            ...row,
                                            meeting_docs: docMap[row.name] || [],
                                        }));
                                        finishLoad();
                                    },
                                    error: () => { if (frappe.hide_msgprint) frappe.hide_msgprint(true); finishLoad(); },
                                });
                            },
                            error: () => { if (frappe.hide_msgprint) frappe.hide_msgprint(true); finishLoad(); },
                        });
                    },
                    error: () => { if (frappe.hide_msgprint) frappe.hide_msgprint(true); finishLoad(); },
                });

                function finishLoad() {
                    groupedAll = groupByFund(allRows);
                    populateYearFilter();
                    populateFundFilter();
                    populateDetailsFilter();
                    applyFilters();
                }
            },
            error: () => {
                // Hide any server error dialog Frappe may have queued, then
                // show an inline message instead of a blocking popup.
                if (frappe.hide_msgprint) frappe.hide_msgprint(true);
                document.getElementById('pl-tbody').innerHTML =
                    `<tr><td colspan="10" class="pl-table-empty">No pipeline data available (or you don't have access).</td></tr>`;
            }
        });
    }

    function populateYearFilter() {
        const sel = document.getElementById('f-year');
        const prev = sel.value;
        const years = [...new Set(allRows.map(r => r.month ? r.month.slice(0, 4) : null).filter(Boolean))].sort().reverse();
        sel.innerHTML = '<option value="">All Years</option>' +
            years.map(y => `<option value="${y}"${y === prev ? ' selected' : ''}>${y}</option>`).join('');
    }

    function populateFundFilter() {
        const sel = document.getElementById('f-fund');
        const prev = sel.value;
        const funds = [...new Set(allRows.map(r => r.fund).filter(Boolean))].sort((a, b) => a.localeCompare(b));
        sel.innerHTML = '<option value="">All Funds</option>' +
            funds.map(f => `<option value="${esc(f)}"${f === prev ? ' selected' : ''}>${esc(f)}</option>`).join('');
    }

    function populateDetailsFilter() {
        const sel = document.getElementById('f-details');
        const types = [...new Set(allRows.map(r => r.details).filter(Boolean))].sort();
        sel.innerHTML = '<option value="">All</option>' +
            types.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('');
    }

    // ═══════════════════════════════════════════════════════════════
    // FILTER + APPLY
    // ═══════════════════════════════════════════════════════════════
    function applyFilters() {
        const fundQ = document.getElementById('f-fund').value;
        const statusQ = document.getElementById('f-status').value;
        const natureQ = document.getElementById('f-nature').value;
        const detailsQ = document.getElementById('f-details').value;
        const fromQ = document.getElementById('f-from').value;
        const toQ = document.getElementById('f-to').value;
        const yearQ = document.getElementById('f-year').value;
        const staleQ = document.getElementById('f-stale').value;

        // Filter individual rows by non-status criteria only
        filtered = allRows.filter(r => {
            if (fundQ && r.fund !== fundQ) return false;
            if (detailsQ && r.details !== detailsQ) return false;
            if (fromQ && r.month && r.month < fromQ) return false;
            if (toQ && r.month && r.month > toQ) return false;
            if (yearQ && (!r.month || !r.month.startsWith(yearQ))) return false;
            return true;
        });

        // Group first, then apply status/nature/stale/search filters at group level
        // so all historical records for a fund are visible when filtering by status
        let groups = groupByFund(filtered);

        const effectiveStatus = statusQ || kpiFilter;
        if (effectiveStatus) groups = groups.filter(g => g.status === effectiveStatus);
        if (natureQ) groups = groups.filter(g => g.nature_of_the_engagement === natureQ);
        if (staleQ === 'stale') groups = groups.filter(g => isStale(g._activity));
        if (staleQ === 'fresh') groups = groups.filter(g => !isStale(g._activity));

        if (kpiSpecialFilter) {
            const todaySF = new Date(); todaySF.setHours(0, 0, 0, 0);
            const curYMSF = new Date().toISOString().slice(0, 7);
            if (kpiSpecialFilter === 'overdue') {
                groups = groups.filter(g => g.is_there_any_followup === 'Yes' && g.if_yes && new Date(g.if_yes) < todaySF);
            } else if (kpiSpecialFilter === 'dueWeek') {
                groups = groups.filter(g => {
                    if (g.is_there_any_followup !== 'Yes' || !g.if_yes) return false;
                    const d = new Date(g.if_yes); d.setHours(0, 0, 0, 0);
                    const diff = Math.round((d - todaySF) / 86400000);
                    return diff >= 0 && diff <= 7;
                });
            } else if (kpiSpecialFilter === 'meetings') {
                groups = groups.filter(g => g.records.some(r =>
                    r.nature_of_the_engagement && r.nature_of_the_engagement !== 'Pipeline' &&
                    r.month && r.month.slice(0, 7) === curYMSF
                ));
            }
        }

        const search = (document.getElementById('pl-search').value || '').toLowerCase();
        if (search) {
            groups = groups.filter(g => {
                // Search group-level fields
                const groupFields = ['fund', 'fund_house', 'details', 'status', 'nature_of_the_engagement', 'endowment_team'];
                if (groupFields.some(k => (g[k] || '').toLowerCase().includes(search))) return true;
                // Search all individual record fields + key persons
                return g.records.some(r => {
                    const recordFields = ['fund', 'fund_house', 'details', 'status', 'nature_of_the_engagement',
                        'updates', 'fund_members_present_in_the_meeting', 'endowment_team'];
                    if (recordFields.some(k => (r[k] || '').toLowerCase().includes(search))) return true;
                    // Search key persons (name, contact, email)
                    if ((r.key_persons_list || []).some(p =>
                        (p.key_person || '').toLowerCase().includes(search) ||
                        (p.contact || '').toLowerCase().includes(search) ||
                        (p.email || '').toLowerCase().includes(search)
                    )) return true;
                    // Search meeting document names
                    if ((r.meeting_docs || []).some(d => d.toLowerCase().includes(search))) return true;
                    return false;
                });
            });
        }

        groups.sort((a, b) => {
            const av = (a[sortCol] || '').toString();
            const bv = (b[sortCol] || '').toString();
            return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
        });

        groupedFiltered = groups;
        curPage = 1;
        selectedNames.clear();
        updateBulkBar();
        render();
    }

    // ═══════════════════════════════════════════════════════════════
    // RENDER
    // ═══════════════════════════════════════════════════════════════
    function render() {
        renderKPIs();
        renderCharts();
        renderTable();

        const totalFunds = groupedAll.length;
        const funds = groupedFiltered.length;
        document.getElementById('pl-record-count').textContent =
            funds === totalFunds
                ? `${funds} fund${funds !== 1 ? 's' : ''}`
                : `${funds} of ${totalFunds} fund${totalFunds !== 1 ? 's' : ''}`;
    }

    // ─── KPI CARDS ────────────────────────────────────────────────
    function renderKPIs() {
        // Count by unique fund groups (groupedAll), not individual records
        const counts = {};
        groupedAll.forEach(g => { counts[g.status] = (counts[g.status] || 0) + 1; });
        const total = groupedAll.length;
        const invested = counts['Invested'] || 0;
        const convRate = total ? Math.round(invested / total * 100) : 0;
        const staleAct   = groupedAll.filter(g => g.status === 'Active Engagement' && isStale(g._activity)).length;
        const today      = new Date(); today.setHours(0, 0, 0, 0);
        const overdueFu  = groupedAll.filter(g => g.is_there_any_followup === 'Yes' && g.if_yes && new Date(g.if_yes) < today).length;
        const dueWeek    = groupedAll.filter(g => {
            if (g.is_there_any_followup !== 'Yes' || !g.if_yes) return false;
            const d = new Date(g.if_yes); d.setHours(0,0,0,0);
            const diff = Math.round((d - today) / 86400000);
            return diff >= 0 && diff <= 7;
        }).length;
        const curYM      = new Date().toISOString().slice(0, 7);
        const meetingsMo = allRows.filter(r => r.nature_of_the_engagement && r.nature_of_the_engagement !== 'Pipeline' && r.month && r.month.slice(0,7) === curYM).length;

        const DEFS = [
            {
                key: null, label: 'Total', icon: 'funds', group: 'p', color: 'kpi-blue', valColor: 'kv-blue',
                value: total, sub: 'all funds'
            },
            {
                key: 'Active Engagement', label: 'Active', icon: 'active', group: 'p', color: 'kpi-green', valColor: 'kv-green',
                value: counts['Active Engagement'] || 0, sub: 'being tracked'
            },
            {
                key: 'Invested', label: 'Invested', icon: 'invested', group: 'p', color: 'kpi-teal', valColor: 'kv-teal',
                value: invested, sub: 'committed'
            },
            {
                key: 'Dormant Engagement', label: 'Dormant', icon: 'dormant', group: 'p', color: 'kpi-amber', valColor: 'kv-amber',
                value: counts['Dormant Engagement'] || 0, sub: 'on hold'
            },
            {
                key: 'Regret', label: 'Regret', icon: 'regret', group: 'p', color: 'kpi-red', valColor: 'kv-red',
                value: counts['Regret'] || 0, sub: 'not proceeding'
            },
            {
                key: null, label: 'Conversion', icon: 'conversion', group: 'p', color: 'kpi-purple', valColor: 'kv-purple',
                value: convRate + '%', sub: `${invested} of ${total} invested`, noFilter: true
            },
            {
                key: 'stale', label: 'Stale Active', icon: 'stale', group: 'f', color: 'kpi-orange', valColor: 'kv-orange',
                value: staleAct, sub: `no update in ${STALE_DAYS}+ days`, staleFilter: true
            },
            {
                key: null, label: 'Overdue Follow-ups', icon: 'overdue', group: 'f', color: 'kpi-red', valColor: 'kv-red',
                value: overdueFu, sub: 'past due date', specialFilter: 'overdue'
            },
            {
                key: null, label: 'Due This Week', icon: 'week', group: 'f', color: 'kpi-amber', valColor: 'kv-amber',
                value: dueWeek, sub: 'follow-up in 7 days', specialFilter: 'dueWeek'
            },
            {
                key: null, label: 'Meetings This Month', icon: 'meetings', group: 'f', color: 'kpi-teal', valColor: 'kv-teal',
                value: meetingsMo, sub: 'non-pipeline meetings', specialFilter: 'meetings'
            },
        ];

        const grid = document.getElementById('pl-kpis');
        const gridFu = document.getElementById('pl-kpis-fu');
        grid.innerHTML = '';
        if (gridFu) gridFu.innerHTML = '';
        DEFS.forEach(def => {
            const isStatusActive = !def.noFilter && !def.staleFilter && !def.specialFilter && kpiFilter === def.key;
            const isSpecialActive = def.specialFilter && kpiSpecialFilter === def.specialFilter;
            const isActive = isStatusActive || isSpecialActive;
            const div = document.createElement('div');
            div.className = `pl-kpi ${def.color}${isActive ? ' kpi-active' : ''}`;
            div.innerHTML = `
            <div class="pl-kpi-top"><span class="pl-kpi-ico">${PL_ICON[def.icon] || ''}</span><span class="pl-kpi-label">${def.label}</span></div>
            <div class="pl-kpi-value">${def.value}</div>
            <div class="pl-kpi-sub">${def.sub}</div>`;
            if (!def.noFilter) {
                div.style.cursor = 'pointer';
                div.addEventListener('click', () => {
                    if (def.staleFilter) {
                        kpiSpecialFilter = null;
                        const sel = document.getElementById('f-stale');
                        sel.value = sel.value === 'stale' ? '' : 'stale';
                        applyFilters();
                    } else if (def.specialFilter) {
                        kpiSpecialFilter = isSpecialActive ? null : def.specialFilter;
                        kpiFilter = null;
                        applyFilters();
                    } else {
                        kpiFilter = isStatusActive ? null : def.key;
                        kpiSpecialFilter = null;
                        applyFilters();
                    }
                });
            } else {
                div.style.cursor = 'default';
            }
            (def.group === 'f' && gridFu ? gridFu : grid).appendChild(div);
        });
    }

    // ─── CHARTS ───────────────────────────────────────────────────
    function renderCharts() {
        renderDonut();
        renderFollowupTimeline();
    }

    function renderDonut() {
        if (donutChart) { donutChart.destroy(); donutChart = null; }
        const counts = { 'Active Engagement': 0, Invested: 0, 'Dormant Engagement': 0, Regret: 0 };
        groupedAll.forEach(g => { if (g.status in counts) counts[g.status]++; });
        const labels = Object.keys(counts);
        const data = Object.values(counts);
        if (data.every(v => !v)) return;

        const total = groupedAll.length;
        donutChart = new Chart(document.getElementById('pl-donut'), {
            type: 'doughnut',
            data: {
                labels,
                datasets: [{ data, backgroundColor: ['#15803d', '#0891b2', '#b45309', '#b91c1c'], borderWidth: 2, borderColor: '#fff' }],
            },
            options: {
                responsive: true, maintainAspectRatio: false, cutout: '60%',
                plugins: {
                    legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 10 } },
                    tooltip: { callbacks: { label: ctx => `${ctx.label}: ${ctx.parsed} fund${ctx.parsed !== 1 ? 's' : ''} (${total ? Math.round(ctx.parsed / total * 100) : 0}%)` } }
                }
            }
        });
    }

    function renderFollowupTimeline() {
        if (followupTimelineChart) { followupTimelineChart.destroy(); followupTimelineChart = null; }
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const weeks = Array(8).fill(0);
        const overdue = { label: 'Overdue', count: 0 };
        groupedAll.forEach(g => {
            if (g.is_there_any_followup !== 'Yes' || !g.if_yes) return;
            const due = new Date(g.if_yes); due.setHours(0, 0, 0, 0);
            const diff = Math.round((due - today) / 86400000);
            if (diff < 0) { overdue.count++; return; }
            if (diff <= 55) weeks[Math.floor(diff / 7)]++;
        });
        const labels = ['Overdue', ...Array.from({ length: 8 }, (_, i) => `Wk ${i + 1}`)];
        const data   = [overdue.count, ...weeks];
        const colors = ['#b91c1c', ...Array(8).fill('#2563eb')];
        if (!data.some(v => v)) return;
        followupTimelineChart = new Chart(document.getElementById('pl-followup-timeline'), {
            type: 'bar',
            data: { labels, datasets: [{ label: 'Follow-ups', data, backgroundColor: colors, borderRadius: 4, maxBarThickness: 36 }] },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${ctx.parsed.y} follow-up${ctx.parsed.y !== 1 ? 's' : ''}` } } },
                scales: {
                    x: { grid: { display: false }, ticks: { font: { size: 11 } } },
                    y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0, font: { size: 11 } }, grid: { color: '#f1f5f9' } }
                }
            }
        });
    }

    // ─── TABLE ────────────────────────────────────────────────────
    function renderTable() {
        const tbody = document.getElementById('pl-tbody');
        const start = (curPage - 1) * PAGE_SIZE;
        const pageGroups = groupedFiltered.slice(start, start + PAGE_SIZE);

        if (!groupedFiltered.length) {
            tbody.innerHTML = `<tr><td colspan="10" class="pl-table-empty">No records found. Try adjusting filters.</td></tr>`;
            document.getElementById('pl-table-title').textContent = 'All Records — 0 shown';
            renderPager();
            return;
        }

        const html = pageGroups.map((g, i) => {
            const gidx = start + i;
            const stale = isStale(g._activity);
            const staleClass = stale ? 'stale-row' : '';
            const allSel = g.names.every(n => selectedNames.has(n));
            const selClass = allSel ? 'row-selected' : '';
            const checked = allSel ? 'checked' : '';

            // Updates cell: one line per record with month label
            let updLines = [...g.records].reverse().map(r => {
                const mo = fmtDate(r.month);
                return `<div class="pl-upd-line"><span class="pl-upd-mo">${esc(mo)}</span></div>`;
            }).join('');

            // Trailing "no further update" line — skip for Regret (no expectation of updates)
            if (g._activity && g.status !== 'Regret' && g.status !== 'Invested') {
                const now = new Date();
                const nowMo = now.getMonth() + 1;
                const nowYr = now.getFullYear();
                const diffMonths = (nowYr - g._activity.year) * 12 + (nowMo - g._activity.month);
                if (diffMonths >= 1) {
                    const nowLabel = `${MONTH_NAMES[nowMo - 1]} ${nowYr}`;
                    // Gap starts from the month AFTER the last update
                    const nextMo = g._activity.month === 12 ? 1 : g._activity.month + 1;
                    const nextYr = g._activity.month === 12 ? g._activity.year + 1 : g._activity.year;
                    const nextLabel = `${MONTH_NAMES[nextMo - 1]} ${nextYr}`;
                    const rangeLabel = nextLabel === nowLabel ? nowLabel : `${nextLabel} → ${nowLabel}`;
                    updLines += `<div class="pl-upd-line pl-upd-noprogress"><span class="pl-upd-mo">${esc(rangeLabel)}</span>No further update</div>`;
                }
            }

            const fundLabel = esc(g.fund || '—') +
                (g.records.length > 1 ? `<br><span class="pl-upd-count">${g.records.length} entries</span>` : '');

            const dataRow = `
        <tr class="pl-data-row ${staleClass} ${selClass}" data-gidx="${gidx}" data-expanded="false">
            <td class="td-cb" onclick="event.stopPropagation()">
                <input type="checkbox" class="pl-row-cb" data-gidx="${gidx}" ${checked}>
            </td>
            <td class="td-serial">${gidx + 1}</td>
            <td class="td-fund">${fundLabel}</td>
            <td style="font-size:12px;color:var(--pl-muted)">${esc(g.fund_house || '—')}</td>
            <td style="white-space:nowrap;color:var(--pl-muted);font-size:12px">${fmtMonth(g.month)}</td>
            <td class="td-updates pl-upd-cell">${g.details ? `<div style="font-size:11px;color:var(--pl-muted);margin-bottom:4px;font-weight:500">${esc(g.details)}</div>` : ''}${updLines || '—'}</td>
            <td style="font-size:12px">${natureBadge(g.nature_of_the_engagement)}</td>
            <td>${badge(g.status)}${followupHTML(g) ? `<div style="margin-top:4px">${followupHTML(g)}</div>` : ''}</td>
            <td>${lastActivityHTML(g._activity)}</td>
            <td style="color:var(--pl-muted);font-size:12px;text-align:center">▼</td>
        </tr>`;

            // Expand panel: one card per update entry (read-only), then one common action section
            const latest = g.records[g.records.length - 1];
            const entriesHtml = g.records.map(r => `
            <div class="pl-gue" id="pl-gue-${esc(r.name)}">${gueViewHTML(r)}</div>`).join('');

            const expandRow = `
        <tr class="pl-expand-row" id="pl-expand-g${gidx}">
            <td class="pl-expand-cell" colspan="10">
                <div class="pl-group-updates-list">
                    ${entriesHtml}
                    <div class="pl-group-action" id="pl-gact-${esc(latest.name)}">${groupActionHTML(latest)}</div>
                </div>
            </td>
        </tr>`;

            return dataRow + expandRow;
        }).join('');

        tbody.innerHTML = html;

        // Row click → toggle expand
        tbody.querySelectorAll('.pl-data-row').forEach(tr => {
            tr.addEventListener('click', () => {
                const gidx = tr.dataset.gidx;
                const expRow = document.getElementById(`pl-expand-g${gidx}`);
                if (!expRow) return;
                const isOpen = tr.dataset.expanded === 'true';
                tr.dataset.expanded = String(!isOpen);
                expRow.classList.toggle('open', !isOpen);
            });
        });

        // Edit Action button (one per fund group, inside the common action section)
        tbody.querySelectorAll('[id^="pl-gact-"] .pl-action-edit-btn').forEach(btn => {
            btn.addEventListener('click', e => {
                e.stopPropagation();
                showActionEdit(btn.dataset.name);
            });
        });

        // Row checkboxes — select/deselect all records in the group
        tbody.querySelectorAll('.pl-row-cb').forEach(cb => {
            cb.addEventListener('change', () => {
                const g = groupedFiltered[parseInt(cb.dataset.gidx)];
                if (!g) return;
                if (cb.checked) g.names.forEach(n => selectedNames.add(n));
                else g.names.forEach(n => selectedNames.delete(n));
                cb.closest('tr').classList.toggle('row-selected', cb.checked);
                updateBulkBar();
            });
        });

        // Sync select-all checkbox state
        const allCbs = [...tbody.querySelectorAll('.pl-row-cb')];
        document.getElementById('pl-cb-all').checked =
            allCbs.length > 0 && allCbs.every(cb => cb.checked);

        const fc = groupedFiltered.length;
        const rc = filtered.length;
        document.getElementById('pl-table-title').textContent =
            `${kpiFilter || 'All'} Funds — ${fc} fund${fc !== 1 ? 's' : ''} · ${rc} record${rc !== 1 ? 's' : ''}`;

        renderPager();
    }

    // ─── ACTION-ONLY INLINE EDIT (group level) ────────────────────
    function showActionEdit(name) {
        const r = allRows.find(x => x.name === name);
        const gactDiv = document.getElementById(`pl-gact-${name}`);
        if (!r || !gactDiv) return;

        gactDiv.innerHTML = `
        <div class="pl-gact-view">
            <span class="pl-gue-act-label">Next Action</span>
            <div class="pl-gue-act-edit" style="flex:1">
                <textarea id="ef-action-${esc(name)}" rows="3">${esc(r.action || '')}</textarea>
                <div class="pl-gue-act-edit-btns">
                    <button class="pl-save-btn"   id="ef-act-save-${esc(name)}"   style="padding:6px 14px;font-size:12px">Save</button>
                    <button class="pl-cancel-btn" id="ef-act-cancel-${esc(name)}" style="padding:6px 14px;font-size:12px">Cancel</button>
                </div>
            </div>
        </div>`;

        document.getElementById(`ef-act-save-${name}`).addEventListener('click', e => {
            e.stopPropagation();
            const newAction = document.getElementById(`ef-action-${name}`).value.trim();
            saveActionField(name, newAction);
        });
        document.getElementById(`ef-act-cancel-${name}`).addEventListener('click', e => {
            e.stopPropagation();
            rebuildGroupActionView(name);
        });
    }

    function rebuildGroupActionView(name) {
        const r = allRows.find(x => x.name === name);
        const gactDiv = document.getElementById(`pl-gact-${name}`);
        if (!r || !gactDiv) return;

        gactDiv.innerHTML = groupActionHTML(r);
        gactDiv.querySelector('.pl-action-edit-btn')?.addEventListener('click', e => {
            e.stopPropagation();
            showActionEdit(name);
        });
    }

    function saveActionField(name, newAction) {
        const saveBtn = document.getElementById(`ef-act-save-${name}`);
        if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Saving…'; }

        frappe.call({
            method: 'frappe.client.set_value',
            args: { doctype: 'Pipeline', name, fieldname: 'action', value: newAction },
            callback: res => {
                if (res.exc) {
                    frappe.show_alert({ message: 'Save failed. Please try again.', indicator: 'red' });
                    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save'; }
                    return;
                }
                // Update local allRows in memory
                const idx = allRows.findIndex(x => x.name === name);
                if (idx !== -1) {
                    allRows[idx] = enrichRows([{ ...allRows[idx], action: newAction }])[0];
                }
                groupedAll = groupByFund(allRows);
                // Update groupedFiltered in memory so main row reflects new action
                const grp = groupedFiltered.find(g => g.names.includes(name));
                if (grp && grp.names[grp.names.length - 1] === name) {
                    grp.action = newAction;
                }
                frappe.show_alert({ message: 'Action updated', indicator: 'green' });
                // Restore the action view without collapsing the expand panel
                rebuildGroupActionView(name);
            },
            error: () => {
                frappe.show_alert({ message: 'Save failed. Please try again.', indicator: 'red' });
                if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Save'; }
            }
        });
    }

    // ─── PAGINATION ───────────────────────────────────────────────
    function renderPager() {
        const total = groupedFiltered.length;
        const pages = Math.ceil(total / PAGE_SIZE);
        const start = (curPage - 1) * PAGE_SIZE + 1;
        const end = Math.min(curPage * PAGE_SIZE, total);

        document.getElementById('pl-pager-info').textContent =
            total ? `Showing ${start}–${end} of ${total} funds` : '';

        const nav = document.getElementById('pl-pager-nav');
        if (pages <= 1) { nav.innerHTML = ''; return; }

        const range = [];
        for (let p = Math.max(1, curPage - 3); p <= Math.min(pages, curPage + 3); p++) range.push(p);

        let html = `<button class="pl-pager-btn" id="pp-prev" ${curPage === 1 ? 'disabled' : ''}>‹</button>`;
        if (range[0] > 1) html += `<button class="pl-pager-btn" data-p="1">1</button>`;
        if (range[0] > 2) html += `<span style="padding:5px 3px;color:var(--pl-muted)">…</span>`;
        range.forEach(p => { html += `<button class="pl-pager-btn${p === curPage ? ' active' : ''}" data-p="${p}">${p}</button>`; });
        if (range[range.length - 1] < pages - 1) html += `<span style="padding:5px 3px;color:var(--pl-muted)">…</span>`;
        if (range[range.length - 1] < pages) html += `<button class="pl-pager-btn" data-p="${pages}">${pages}</button>`;
        html += `<button class="pl-pager-btn" id="pp-next" ${curPage === pages ? 'disabled' : ''}>›</button>`;

        nav.innerHTML = html;
        nav.querySelector('#pp-prev')?.addEventListener('click', () => { curPage--; renderTable(); });
        nav.querySelector('#pp-next')?.addEventListener('click', () => { curPage++; renderTable(); });
        nav.querySelectorAll('[data-p]').forEach(btn => {
            btn.addEventListener('click', () => { curPage = parseInt(btn.dataset.p); renderTable(); });
        });
    }

    // ─── BULK UPDATE ──────────────────────────────────────────────
    function updateBulkBar() {
        const bar = document.getElementById('pl-bulk-bar');
        const count = selectedNames.size;
        bar.classList.toggle('visible', count > 0);
        document.getElementById('pl-bulk-info').textContent = `${count} record${count === 1 ? '' : 's'} selected`;
    }

    function bulkUpdateStatus(newStatus) {
        if (!newStatus || !selectedNames.size) {
            frappe.msgprint('Please select a status to apply.'); return;
        }
        frappe.confirm(
            `Change status of ${selectedNames.size} record(s) to <b>${newStatus}</b>?`,
            () => {
                const names = [...selectedNames];
                let done = 0;
                const finish = () => {
                    done++;
                    if (done < names.length) return;
                    frappe.show_alert({ message: `Updated ${names.length} records`, indicator: 'green' });
                    selectedNames.clear();
                    document.getElementById('pl-bulk-status').value = '';
                    loadData();
                };
                names.forEach(name => {
                    frappe.call({
                        method: 'frappe.client.set_value',
                        args: { doctype: 'Pipeline', name, fieldname: 'status', value: newStatus },
                        callback: finish, error: finish,
                    });
                });
            }
        );
    }

    // ─── EXPORT CSV (grouped — one row per fund, same format as table) ───
    function exportCSV() {
        const header = ['S.No', 'Fund Name', 'Fund House', 'Start Month', 'Details', 'Brief Notes', 'Nature of Engagement', 'Status', 'Last Activity'];

        function q(v) {
            return '"' + String(v || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/"/g, '""') + '"';
        }

        const now = new Date();
        const nowMo = now.getMonth() + 1;
        const nowYr = now.getFullYear();
        const nowLabel = `${MONTH_NAMES[nowMo - 1]} '${String(nowYr).slice(2)}`;

        const rows = [
            header.map(h => q(h)).join(','),
            ...groupedFiltered.map((g, i) => {
                // Combine all records' updates into one cell with month labels
                let allUpd = g.records.map(r => {
                    const mo = r._activity ? r._activity.label : fmtMonth(r.month);
                    const plain = stripHTML(r.updates);
                    return mo ? `${mo}: ${plain}` : plain;
                }).join('\n');

                // Append "no further update" note — skip for Regret status
                if (g._activity && g.status !== 'Regret' && g.status !== 'Invested') {
                    const diff = (nowYr - g._activity.year) * 12 + (nowMo - g._activity.month);
                    if (diff >= 1) {
                        const nextMo = g._activity.month === 12 ? 1 : g._activity.month + 1;
                        const nextYr = g._activity.month === 12 ? g._activity.year + 1 : g._activity.year;
                        const nextLabel = `${MONTH_NAMES[nextMo - 1]} '${String(nextYr).slice(2)}`;
                        const rangeLabel = nextLabel === nowLabel ? nowLabel : `${nextLabel} → ${nowLabel}`;
                        allUpd += `\n${rangeLabel}: No further update`;
                    }
                }

                return [
                    i + 1,
                    g.fund || '',
                    g.fund_house || '',
                    fmtMonth(g.month),
                    g.details || '',
                    allUpd,
                    g.nature_of_the_engagement || '',
                    g.status || '',
                    g._activity ? g._activity.label : '',
                ].map(q).join(',');
            })
        ];

        const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `aif_pipeline_${frappe.datetime.now_date()}.csv`;
        a.click();
    }

    // ─── PRINT ────────────────────────────────────────────────────
    function printPipeline() {
        const rows = filtered.map((r, i) => `
        <tr>
            <td>${i + 1}</td>
            <td><strong>${r.fund || ''}</strong></td>
            <td>${r.fund_house || ''}</td>
            <td>${fmtMonth(r.month)}</td>
            <td>${r.details ? `<strong>${r.details}</strong><br>` : ''}${stripHTML(r.updates).slice(0, 300)}</td>
            <td>${r.nature_of_the_engagement || ''}</td>
            <td>${r.status || ''}</td>
            <td>${r._activity ? r._activity.label : '—'}</td>
        </tr>`).join('');

        const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <title>Engagement Dashboard — ${frappe.datetime.now_date()}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font: 12px/1.5 Arial, sans-serif; color: #111; padding: 20px; }
        h2 { font-size: 18px; margin-bottom: 4px; color: #164274; }
        .sub { font-size: 12px; color: #666; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th { background: #164274; color: #fff; padding: 7px 9px; text-align: left; white-space: nowrap; }
        td { padding: 6px 9px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
        tr:nth-child(even) td { background: #F7F8FA; }
        td:nth-child(5) { font-size: 11px; color: #444; word-break: break-word; }
    </style></head><body>
    <h2>Engagement Dashboard Report</h2>
    <div class="sub">Generated: ${new Date().toLocaleString()} &nbsp;|&nbsp; ${filtered.length} records</div>
    <table>
        <thead><tr>
            <th>#</th><th>Fund Name</th><th>Fund House</th><th>Month</th>
            <th>Details / Notes</th>
            <th>Nature of Engagement</th><th>Status</th><th>Last Activity</th>
        </tr></thead>
        <tbody>${rows}</tbody>
    </table>
    <script>window.onload=()=>{window.print();}<\/script>
    </body></html>`;

        const w = window.open('', '_blank');
        w.document.write(html);
        w.document.close();
    }

    // ═══════════════════════════════════════════════════════════════
    // COLUMN SORT
    // ═══════════════════════════════════════════════════════════════
    document.querySelectorAll('#pl-table thead th[data-col]').forEach(th => {
        th.addEventListener('click', () => {
            const col = th.dataset.col;
            if (sortCol === col) sortAsc = !sortAsc;
            else { sortCol = col; sortAsc = false; }
            document.querySelectorAll('#pl-table thead th').forEach(t => t.classList.remove('sorted', 'asc'));
            th.classList.add('sorted');
            if (sortAsc) th.classList.add('asc');
            applyFilters();
        });
    });

    // ═══════════════════════════════════════════════════════════════
    // SELECT-ALL CHECKBOX
    // ═══════════════════════════════════════════════════════════════
    document.getElementById('pl-cb-all').addEventListener('change', function () {
        const checked = this.checked;
        const start = (curPage - 1) * PAGE_SIZE;
        groupedFiltered.slice(start, start + PAGE_SIZE).forEach(g => {
            if (checked) g.names.forEach(n => selectedNames.add(n));
            else g.names.forEach(n => selectedNames.delete(n));
        });
        document.querySelectorAll('.pl-row-cb').forEach(cb => {
            cb.checked = checked;
            cb.closest('tr').classList.toggle('row-selected', checked);
        });
        updateBulkBar();
    });

    // ═══════════════════════════════════════════════════════════════
    // EVENTS
    // ═══════════════════════════════════════════════════════════════
    document.getElementById('pl-page-size').addEventListener('change', function () {
        PAGE_SIZE = parseInt(this.value);
        curPage = 1;
        renderTable();
    });

    document.getElementById('pl-btn-export').addEventListener('click', exportCSV);
    document.getElementById('pl-btn-print').addEventListener('click', printPipeline);
    document.getElementById('pl-btn-list').addEventListener('click', () => frappe.set_route('List', 'Pipeline'));
    document.getElementById('pl-btn-refresh').addEventListener('click', loadData);
    document.getElementById('pl-btn-apply').addEventListener('click', applyFilters);
    document.getElementById('pl-search').addEventListener('input', applyFilters);

    function syncStatusToNature() {
        const natureVal = document.getElementById('f-nature').value;
        const statusSel = document.getElementById('f-status');
        if (natureVal === 'Pipeline') {
            statusSel.innerHTML = `
                <option value="">All</option>
                <option>Active Engagement</option>
                <option>Dormant Engagement</option>
                <option>Invested</option>
                <option>Regret</option>`;
            statusSel.disabled = false;
        } else {
            statusSel.innerHTML = '<option value="">All</option>';
            statusSel.value = '';
            statusSel.disabled = true;
        }
    }
    document.getElementById('f-nature').addEventListener('change', syncStatusToNature);

    document.getElementById('pl-btn-reset').addEventListener('click', () => {
        ['f-fund', 'f-status', 'f-nature', 'f-details', 'f-from', 'f-to', 'f-year', 'f-stale'].forEach(id => document.getElementById(id).value = '');
        syncStatusToNature();
        kpiFilter = null;
        kpiSpecialFilter = null;
        applyFilters();
    });

    document.getElementById('pl-bulk-apply').addEventListener('click', () => {
        bulkUpdateStatus(document.getElementById('pl-bulk-status').value);
    });

    document.getElementById('pl-bulk-clear').addEventListener('click', () => {
        selectedNames.clear();
        document.querySelectorAll('.pl-row-cb').forEach(cb => { cb.checked = false; });
        document.querySelectorAll('.pl-data-row').forEach(tr => tr.classList.remove('row-selected'));
        document.getElementById('pl-cb-all').checked = false;
        updateBulkBar();
    });

    // ═══════════════════════════════════════════════════════════════
    // CHART.JS + INIT
    // ═══════════════════════════════════════════════════════════════
    function loadChartJS(cb) {
        if (window.Chart) return cb();
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
        s.onload = cb;
        document.head.appendChild(s);
    }

    loadChartJS(loadData);

};