frappe.pages['aif_dashboard'].on_page_load = function(wrapper) {

    // ================= FONTS =================
    if (!document.getElementById('aif-fonts')) {
        const link = document.createElement('link');
        link.id = 'aif-fonts';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap';
        document.head.appendChild(link);
    }

    // ================= STYLES =================
    // Light institutional palette — mirrors endowment-dashboard.js
    // (Addepar / Carta / Stripe look). Tokens, tabs, kpi-cards, and
    // horizontal allocation-bar charts all match the reference.
    $('<style id="aif-style">').text(`

        /* ================= TOKENS ================= */
        .aif-wrap {
            --bg-0:       #f5f6f8;
            --bg-1:       #ffffff;
            --bg-2:       #fafbfc;
            --bg-3:       #f0f2f5;
            --bg-4:       #e6e9ee;

            --fg-0:       #0f172a;
            --fg-1:       #334155;
            --fg-2:       #64748b;
            --fg-3:       #94a3b8;

            --line:       #e5e7eb;
            --line-2:     #d1d5db;

            --brand:      #2563eb;
            --brand-2:    #1d4ed8;
            --brand-soft: #eff6ff;
            --positive:   #15803d;
            --negative:   #b91c1c;
            --neutral:    #b45309;

            --sans:       'IBM Plex Sans', -apple-system, sans-serif;
            --mono:       'IBM Plex Mono', 'SF Mono', monospace;

            --radius:     6px;
            --shadow-sm:  0 1px 2px rgba(15, 23, 42, 0.04);
            --shadow:     0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
        }

        .layout-main-section { background: var(--bg-0); padding: 0 !important; }

        .aif-wrap {
            background: var(--bg-0);
            color: var(--fg-0);
            font-family: var(--sans);
            -webkit-font-smoothing: antialiased;
            line-height: 1.45;
            min-height: 100vh;
        }
        .aif-wrap *, .aif-wrap *::before, .aif-wrap *::after { box-sizing: border-box; }

        /* ================= TABS ================= */
        .aif-tabs {
            display: flex; gap: 0;
            background: var(--bg-1);
            border-bottom: 1px solid var(--line);
            padding: 0 28px;
            overflow-x: auto; scrollbar-width: thin;   /* 5 tabs: scroll, don't wrap */
        }
        .aif-tabs .aif-tab { flex: 0 0 auto; white-space: nowrap; }
        .aif-tab {
            display: flex; align-items: center; gap: 8px;
            background: transparent; border: none;
            border-bottom: 2px solid transparent;
            padding: 12px 18px; margin-bottom: -1px;
            font-family: var(--sans); font-size: 12.5px; font-weight: 600;
            color: var(--fg-2); cursor: pointer;
            transition: color .12s, border-color .12s, background .12s;
        }
        .aif-tab:hover { color: var(--fg-0); background: var(--bg-2); }
        .aif-tab.active { color: var(--brand-2); border-bottom-color: var(--brand); }
        .aif-tab .tab-icon { font-size: 14px; color: var(--fg-3); transition: color .12s; }
        .aif-tab.active .tab-icon { color: var(--brand); }

        /* ================= CONTENT ================= */
        .aif-content {
            padding: 20px 28px 40px;
            max-width: 1640px; margin: 0 auto;
            display: flex; flex-direction: column; gap: 22px;
        }

        /* Section title (matches reference) */
        .aif-section-title {
            display: flex; align-items: center; justify-content: space-between;
            gap: 12px; margin-bottom: 2px;
        }
        .aif-section-title .lhs {
            display: flex; align-items: center; gap: 10px;
            font-size: 13px; font-weight: 600; color: var(--fg-1);
        }
        .aif-section-title .lhs::before {
            content: ""; width: 3px; height: 14px;
            background: var(--brand); border-radius: 2px;
        }
        .aif-section-title .rhs {
            font-family: var(--mono); font-size: 10px; color: var(--fg-2);
            text-transform: uppercase; letter-spacing: 0.1em;
            display: flex; align-items: center; gap: 16px;
        }
        .aif-cr-toggle {
            display: inline-flex; align-items: center; gap: 6px; cursor: pointer;
            font-family: var(--mono); font-size: 10px; letter-spacing: 0.08em;
            text-transform: uppercase; color: var(--fg-1); margin: 0;
            padding: 4px 10px; border: 1px solid var(--line);
            border-radius: var(--radius); background: var(--bg-1);
        }
        .aif-cr-toggle:hover { border-color: var(--brand); color: var(--brand-2); }
        .aif-cr-toggle input { cursor: pointer; accent-color: var(--brand); margin: 0; }
        .aif-fund-count { color: var(--fg-2); }

        /* ================= FILTERS ================= */
        .aif-filters {
            display: grid; grid-template-columns: repeat(7, 1fr) auto;
            gap: 10px; align-items: end;
        }
        .aif-apply-btn {
            padding: 8px 18px; background: var(--brand); color: #fff;
            border: 1px solid var(--brand); border-radius: var(--radius);
            font-family: var(--sans); font-size: 12.5px; font-weight: 600;
            cursor: pointer; transition: opacity .12s; white-space: nowrap;
        }
        .aif-apply-btn:hover { opacity: 0.88; }
        .aif-apply-btn:active { opacity: 0.75; }
        .aif-filter {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius); padding: 12px 14px;
            box-shadow: var(--shadow-sm);
        }
        .aif-filter .flabel {
            font-family: var(--mono); font-size: 10px; font-weight: 600;
            letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-2);
            margin-bottom: 8px;
        }
        .aif-filter select {
            width: 100%; padding: 8px 10px;
            background: var(--bg-2); color: var(--fg-0);
            border: 1px solid var(--line); border-radius: var(--radius);
            font-family: var(--sans); font-size: 12.5px; font-weight: 500;
            cursor: pointer; transition: border-color .12s;
        }
        .aif-filter select:hover { border-color: var(--line-2); }
        .aif-filter select:focus { outline: none; border-color: var(--brand); }

        /* Multi-select filter (checkbox dropdown) */
        .aif-ms { position: relative; overflow: visible; }
        .aif-ms-btn {
            width: 100%; padding: 8px 10px; text-align: left;
            background: var(--bg-2); color: var(--fg-0);
            border: 1px solid var(--line); border-radius: var(--radius);
            font-family: var(--sans); font-size: 12.5px; font-weight: 500;
            cursor: pointer; transition: border-color .12s;
            display: flex; align-items: center; justify-content: space-between; gap: 6px;
        }
        .aif-ms-btn:hover { border-color: var(--line-2); }
        .aif-ms.open .aif-ms-btn { border-color: var(--brand); }
        .aif-ms-summary { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .aif-ms-caret { color: var(--fg-3); font-size: 10px; flex-shrink: 0; }
        .aif-ms-panel {
            position: absolute; z-index: 50; left: 0; right: 0; top: calc(100% + 4px);
            background: var(--bg-1); border: 1px solid var(--line-2);
            border-radius: var(--radius); box-shadow: var(--shadow);
            max-height: 260px; display: flex; flex-direction: column;
        }
        .aif-ms-actions {
            display: flex; gap: 8px; padding: 8px 10px;
            border-bottom: 1px solid var(--line);
        }
        .aif-ms-actions button {
            flex: 1; padding: 5px 8px; font-size: 11px; font-weight: 600;
            font-family: var(--sans); cursor: pointer;
            background: var(--bg-2); color: var(--brand);
            border: 1px solid var(--line); border-radius: var(--radius);
        }
        .aif-ms-actions button:hover { border-color: var(--brand); }
        .aif-ms-list { overflow-y: auto; padding: 4px 0; }
        .aif-ms-item {
            display: flex; align-items: center; gap: 8px;
            padding: 7px 12px; font-size: 12.5px; color: var(--fg-0);
            cursor: pointer; margin: 0;
        }
        .aif-ms-item:hover { background: var(--bg-3); }
        .aif-ms-item input { cursor: pointer; accent-color: var(--brand); margin: 0; }
        .aif-ms-empty { padding: 10px 12px; font-size: 12px; color: var(--fg-3); }

        /* Header chips (Fund Level Summary: 1st DD / Category) */
        .aif-chips { display: flex; gap: 12px; }
        .aif-chip {
            background: var(--bg-1); border: 1px solid var(--line);
            border-left: 3px solid var(--brand);
            border-radius: var(--radius); padding: 10px 18px;
            box-shadow: var(--shadow-sm); min-width: 120px;
        }
        .aif-chip .lbl {
            font-family: var(--mono); font-size: 9.5px; font-weight: 600;
            letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-2);
            margin-bottom: 4px;
        }
        .aif-chip .val {
            font-family: var(--mono); font-size: 18px; font-weight: 500;
            color: var(--fg-0); font-variant-numeric: tabular-nums;
        }

        /* ================= KPI CARDS (match .kpi-card) ================= */
        .aif-kpi-grid { display: grid; gap: 12px; }
        .aif-kpi-grid.cols-5 { grid-template-columns: repeat(5, 1fr); }
        .aif-kpi-grid.cols-4 { grid-template-columns: repeat(4, 1fr); }
        .aif-kpi-grid.cols-3 { grid-template-columns: repeat(3, 1fr); }

        .aif-kpi {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius);
            padding: 18px 20px; box-shadow: var(--shadow-sm);
            display: flex; flex-direction: column; justify-content: space-between;
            transition: border-color .15s, box-shadow .15s;
        }
        .aif-kpi:hover { border-color: var(--line-2); box-shadow: var(--shadow); }
        .aif-kpi .label {
            font-family: var(--mono); font-size: 10px; font-weight: 600;
            letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-2);
            margin-bottom: 12px;
        }
        .aif-kpi .value {
            font-family: var(--mono); font-size: 28px; font-weight: 500;
            line-height: 1; letter-spacing: -0.02em;
            display: flex; align-items: baseline; gap: 4px;
            font-variant-numeric: tabular-nums; color: var(--fg-0);
        }
        .aif-kpi .value.pos { color: var(--positive); }
        .aif-kpi .value.neg { color: var(--negative); }
        .aif-kpi .value .unit {
            font-family: var(--sans); font-size: 11px; color: var(--fg-1);
            font-weight: 500; margin-left: 2px;
        }
        /* Emphasised ratio card (DPI/RVPI/TVPI) — brand left rail */
        .aif-kpi.emph { border-left: 3px solid var(--brand); }
        .aif-kpi.emph .value { font-size: 34px; }

        /* ================= CHART CARDS ================= */
        .aif-charts { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .aif-card {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius); box-shadow: var(--shadow-sm); overflow: hidden;
        }
        .aif-card .card-head {
            padding: 14px 18px; border-bottom: 1px solid var(--line);
            display: flex; align-items: center; justify-content: space-between;
            background: var(--bg-2);
        }
        .aif-card .card-head .title { font-size: 13px; font-weight: 600; color: var(--fg-0); }
        .aif-card .card-head .sub {
            font-family: var(--mono); font-size: 10px; color: var(--fg-2);
            text-transform: uppercase; letter-spacing: 0.08em;
        }
        .aif-card .card-body { padding: 18px; }

        /* Allocation bars (horizontal — label | bar | value) */
        .aif-alloc-wrap { display: flex; flex-direction: column; gap: 14px; }
        .aif-alloc-row {
            display: grid; grid-template-columns: 150px 1fr auto;
            gap: 14px; align-items: center;
        }
        .aif-alloc-row .name {
            font-size: 12.5px; font-weight: 500; color: var(--fg-0);
            display: flex; align-items: center; gap: 8px;
            overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .aif-alloc-row .name .swatch {
            width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0;
        }
        .aif-alloc-row .bar {
            height: 22px; background: var(--bg-3);
            border-radius: 3px; position: relative; overflow: hidden;
        }
        .aif-alloc-row .bar .fill {
            position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px;
            transition: width 0.6s cubic-bezier(.2,.8,.2,1);
        }
        .aif-alloc-row .vals {
            font-family: var(--mono); font-size: 12px; color: var(--fg-0);
            font-weight: 600; font-variant-numeric: tabular-nums;
            text-align: right; min-width: 70px;
        }

        .aif-loading {
            text-align: center; color: var(--fg-2);
            padding: 50px; font-family: var(--mono); font-size: 12px;
            letter-spacing: 0.06em; text-transform: uppercase;
        }

        .aif-filter input[type="date"] {
            width: 100%; padding: 8px 10px;
            background: var(--bg-2); color: var(--fg-0);
            border: 1px solid var(--line); border-radius: var(--radius);
            font-family: var(--sans); font-size: 12.5px; font-weight: 500;
            cursor: pointer; transition: border-color .12s;
        }
        .aif-filter input[type="date"]:hover { border-color: var(--line-2); }
        .aif-filter input[type="date"]:focus { outline: none; border-color: var(--brand); }

        .aif-fee-grid {
            display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px;
        }
        .aif-fee-card {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius); box-shadow: var(--shadow-sm);
            overflow: hidden; display: flex; flex-direction: column;
        }
        .aif-fee-head {
            padding: 10px 12px; background: var(--bg-2);
            border-bottom: 1px solid var(--line);
            font-size: 12px; font-weight: 600; color: var(--fg-0); text-align: center;
        }
        .aif-fee-row {
            padding: 8px 12px; font-size: 12px; color: var(--fg-1);
            border-bottom: 1px solid var(--line); line-height: 1.4;
        }
        .aif-fee-row:last-child { border-bottom: none; }
        .aif-fee-empty { color: var(--fg-3); text-align: center; }

        /* Multi-select search box */
        .aif-ms-search { padding: 8px 10px 4px; border-bottom: 1px solid var(--line); }
        .aif-ms-search-input {
            width: 100%; padding: 6px 8px; font-size: 12px; font-family: var(--sans);
            border: 1px solid var(--line); border-radius: var(--radius);
            background: var(--bg-2); color: var(--fg-0);
        }
        .aif-ms-search-input:focus { outline: none; border-color: var(--brand); }

        /* Fees & Terms per-fund table */
        .aif-ft-card {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius); box-shadow: var(--shadow-sm); overflow: hidden;
        }
        .aif-ft-scroll { overflow-x: auto; max-height: 620px; overflow-y: auto; }
        table.aif-ft-table { border-collapse: collapse; width: 100%; font-size: 12px; }
        .aif-ft-table th, .aif-ft-table td {
            padding: 8px 12px; text-align: left; vertical-align: top;
            border-bottom: 1px solid var(--line); white-space: normal;
        }
        .aif-ft-table thead th {
            position: sticky; top: 0; z-index: 2; background: var(--bg-2);
            font-family: var(--mono); font-size: 10px; font-weight: 600;
            letter-spacing: 0.05em; text-transform: uppercase; color: var(--fg-2);
            border-bottom: 1px solid var(--line-2); white-space: nowrap;
        }
        .aif-ft-table td.ft-fund {
            position: sticky; left: 0; background: var(--bg-1); z-index: 1;
            font-weight: 600; color: var(--fg-0); border-right: 1px solid var(--line);
            white-space: nowrap;
        }
        .aif-ft-table thead th:first-child { left: 0; z-index: 3; }
        .aif-ft-table tbody tr:hover td { background: var(--bg-3); }
        .aif-ft-table tbody tr:hover td.ft-fund { background: var(--bg-3); }
        .ft-empty { color: var(--fg-3); }
        .ft-none { text-align: center; color: var(--fg-3); padding: 20px; }

        /* ===== AIF Equity Public Market — pivot ===== */
        .aif-pv-config {
            display: grid; grid-template-columns: 1fr 1.4fr; gap: 12px;
        }
        .aif-pv-zone {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius); padding: 10px 12px; box-shadow: var(--shadow-sm);
            min-height: 74px; transition: border-color .12s, background .12s;
        }
        .aif-pv-zone .zlabel {
            font-family: var(--mono); font-size: 10px; font-weight: 600;
            letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-2);
            margin-bottom: 8px; display: flex; justify-content: space-between;
        }
        .aif-pv-zone .zlabel .hint { letter-spacing: 0.04em; text-transform: none; font-weight: 500; color: var(--fg-3); }
        .aif-pv-zone .zbody { display: flex; flex-wrap: wrap; gap: 6px; min-height: 30px; align-items: center; }
        .aif-pv-zone.over { border-color: var(--brand); background: var(--brand-soft); }
        .aif-pv-zone.static .zbody { color: var(--fg-1); font-size: 12.5px; }
        .aif-pv-chip {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 5px 9px; border: 1px solid var(--line-2); border-radius: 4px;
            background: var(--bg-2); font-size: 12px; font-weight: 500; color: var(--fg-0);
            cursor: grab; user-select: none;
        }
        .aif-pv-chip:hover { border-color: var(--brand); }
        .aif-pv-chip.dragging { opacity: .4; }
        .aif-pv-chip .grip { color: var(--fg-3); font-size: 11px; }
        .aif-pv-chip .ord { font-family: var(--mono); font-size: 10px; color: var(--brand); }
        .aif-pv-chip .rm { border: none; background: none; color: var(--fg-3); cursor: pointer; padding: 0 0 0 2px; font-size: 13px; line-height: 1; }
        .aif-pv-chip .rm:hover { color: var(--negative); }
        .aif-pv-rows-zone .aif-pv-chip { background: var(--brand-soft); border-color: #bfdbfe; }
        .aif-pv-empty { font-size: 12px; color: var(--fg-3); }
        .aif-pv-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .aif-pv-toolbar .sep { width: 1px; height: 20px; background: var(--line); margin: 0 4px; }
        .aif-pv-btn {
            padding: 6px 12px; font-size: 12px; font-weight: 600; font-family: var(--sans);
            border: 1px solid var(--line); border-radius: var(--radius);
            background: var(--bg-1); color: var(--fg-1); cursor: pointer;
        }
        .aif-pv-btn:hover { border-color: var(--brand); color: var(--brand-2); }
        .aif-pv-btn.active { background: var(--brand); border-color: var(--brand); color: #fff; }
        #aif-eq-results { transition: opacity .15s; }
        .aif-pv-card { background: var(--bg-1); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-sm); overflow: hidden; }
        .aif-pv-scroll { overflow: auto; max-height: 70vh; }
        table.aif-pv-table { border-collapse: separate; border-spacing: 0; width: 100%; font-size: 12.5px; }
        .aif-pv-table th, .aif-pv-table td { padding: 7px 12px; border-bottom: 1px solid var(--line); white-space: nowrap; }
        .aif-pv-table thead th {
            position: sticky; background: var(--bg-2); z-index: 2;
            font-family: var(--mono); font-size: 10.5px; font-weight: 600;
            letter-spacing: 0.05em; color: var(--fg-1); text-align: right;
        }
        .aif-pv-table thead tr:first-child th { top: 0; }
        .aif-pv-table thead tr:nth-child(2) th { top: 31px; border-bottom: 1px solid var(--line-2); }
        .aif-pv-table thead th.fy { text-align: center; border-left: 1px solid var(--line); }
        .aif-pv-table thead th.lbl { text-align: left; left: 0; z-index: 3; min-width: 260px; }
        .aif-pv-table td.lbl {
            position: sticky; left: 0; background: var(--bg-1); z-index: 1;
            text-align: left; border-right: 1px solid var(--line);
        }
        .aif-pv-table td.num { text-align: right; font-family: var(--mono); font-variant-numeric: tabular-nums; }
        .aif-pv-table td.fyt, .aif-pv-table th.fyt { background: var(--bg-2); }
        .aif-pv-table td.gt, .aif-pv-table th.gt { font-weight: 600; border-left: 1px solid var(--line); }
        .aif-pv-table tr.grp td { font-weight: 600; }
        .aif-pv-table tr.grp td.lbl { background: var(--bg-2); }
        .aif-pv-table tbody tr:hover td { background: var(--bg-3); }
        .aif-pv-table tfoot td {
            position: sticky; bottom: 0; background: var(--bg-2); font-weight: 700;
            border-top: 1px solid var(--line-2); z-index: 2;
        }
        .aif-pv-table tfoot td.lbl { z-index: 3; }
        .aif-pv-tog {
            display: inline-block; width: 16px; text-align: center; cursor: pointer;
            color: var(--brand); font-size: 10px; user-select: none;
        }
        .aif-pv-tog.leaf { cursor: default; color: transparent; }

        @media (max-width: 1400px) {
            .aif-filters { grid-template-columns: repeat(4, 1fr); }
        }
        @media (max-width: 1100px) {
            .aif-filters { grid-template-columns: repeat(2, 1fr); }
            .aif-kpi-grid.cols-5 { grid-template-columns: repeat(3, 1fr); }
            .aif-kpi-grid.cols-4 { grid-template-columns: repeat(2, 1fr); }
            .aif-charts { grid-template-columns: 1fr; }
            .aif-fee-grid { grid-template-columns: repeat(2, 1fr); }
        }
    `).appendTo('head');

    // ================= PAGE =================
    const page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'AIF Dashboard',
        single_column: true
    });

    const API = {
        dashboard: "endowments.endowments.report.transaction_report.aif_dashboard_data.get_aif_dashboard",
        summary:   "endowments.endowments.report.transaction_report.aif_dashboard_data.get_fund_level_summary",
        options:   "endowments.endowments.report.transaction_report.aif_dashboard_data.get_aif_filter_options",
        eq_pivot:   "endowments.endowments.report.transaction_report.aif_dashboard_data.get_aif_equity_pivot",
        eq_options: "endowments.endowments.report.transaction_report.aif_dashboard_data.get_aif_equity_filter_options",
    };

    const root = $(`
        <div class="aif-wrap">
            <div class="aif-tabs">
                <button class="aif-tab active" data-view="dashboard">
                    <span class="tab-icon">◉</span><span>AIF Dashboard</span>
                </button>
                <button class="aif-tab" data-view="summary">
                    <span class="tab-icon">▣</span><span>Fund Level Summary</span>
                </button>
                <button class="aif-tab" data-view="equity">
                    <span class="tab-icon">▦</span><span>AIF Equity Public Market</span>
                </button>
                <button class="aif-tab" data-view="equity_pe">
                    <span class="tab-icon">▦</span><span>AIF Equity Private Equity Market</span>
                </button>
                <button class="aif-tab" data-view="equity_debt">
                    <span class="tab-icon">▦</span><span>AIF Equity Debt Market</span>
                </button>
            </div>
            <div class="aif-content" id="aif-view"></div>
        </div>
    `).appendTo(page.body);

    let filterOptions = {};
    // Same filter set + ORDER on both tabs (req #5). Keys are uniform; the
    // dashboard endpoint maps asset_type -> asset_class when calling.
    function emptyFilters() {
        return { end_date: '', status: [], asset_type: [], asset_sub_type: [],
                 category: [], fund_group: [], fund_name: [] };
    }
    const state = {
        dashboard: emptyFilters(),
        summary:   emptyFilters(),
        // AIF Equity Public Market pivot tab — its own filters and option
        // store, so it never touches the Fund Level Summary dropdowns.
        equity:      { start_date: '', end_date: '', name_of_aif: [], portfolio_company: [] },
        equity_pe:   { start_date: '', end_date: '', name_of_aif: [], portfolio_company: [] },
        equity_debt: { start_date: '', end_date: '', name_of_aif: [], portfolio_company: [] },
    };
    let activeView = 'dashboard';
    let openDropdown = null;   // currently open multiselect key ("view:key")

    // ---------- format helpers ----------
    let showInCrores = true;   // Cr toggle (like MIS); default = crores view

    function fmtNum(n) { return (Math.round(Number(n) || 0)).toLocaleString('en-IN'); }
    function fmtPct(n) { return (Number(n) || 0).toFixed(2); }
    function fmtRatio(n) { return (Number(n) || 0).toFixed(2); }
    function esc(s) { return frappe.utils.escape_html(String(s == null ? '' : s)); }

    // Money formatter that respects the Cr toggle. The stored values are RAW
    // RUPEES (e.g. 60,00,00,000 = ₹60 crore). Crores mode divides by 1e7;
    // full (₹) mode shows the raw rupee figure as-is.
    function fmtMoney(n) {
        const rupees = Number(n) || 0;
        return showInCrores
            ? (Math.round(rupees / 1e7)).toLocaleString('en-IN')
            : (Math.round(rupees)).toLocaleString('en-IN');
    }
    function moneyUnit() { return showInCrores ? 'Cr' : '₹'; }

    // Palette for allocation bars — brand-led, matching reference chart hues
    const PALETTE = ['#2563eb', '#7c3aed', '#0891b2', '#c026d3', '#b45309', '#0d9488', '#db2777'];

    // ---------- horizontal allocation bar chart ----------
    // data = [{label, value}]  (already sorted desc by backend)
    function allocBars(data) {
        if (!data || !data.length) {
            return `<div class="aif-loading">No data</div>`;
        }
        const maxV = Math.max(...data.map(d => d.value), 1);
        let rows = '';
        data.forEach((d, i) => {
            const pct = maxV > 0 ? Math.max((d.value / maxV) * 100, 0.5) : 0;
            const color = PALETTE[i % PALETTE.length];
            rows += `
                <div class="aif-alloc-row">
                    <div class="name" title="${esc(d.label)}">
                        <span class="swatch" style="background:${color}"></span>${esc(d.label)}
                    </div>
                    <div class="bar"><div class="fill" style="width:${pct}%;background:${color}"></div></div>
                    <div class="vals">${fmtMoney(d.value)}</div>
                </div>`;
        });
        return `<div class="aif-alloc-wrap">${rows}</div>`;
    }

    // ---------- KPI card ----------
    function kpiCard(label, value, opts) {
        opts = opts || {};
        const cls = opts.emph ? 'aif-kpi emph' : 'aif-kpi';
        const unit = opts.unit ? `<span class="unit">${esc(opts.unit)}</span>` : '';
        return `
            <div class="${cls}">
                <div class="label">${esc(label)}</div>
                <div class="value">${value}${unit}</div>
            </div>`;
    }

    // ---------- multi-select filter (checkbox dropdown) ----------
    // state[view][key] is an array of selected values. Renders a button
    // showing the selection summary + a hidden checkbox panel.
    function multiSelect(view, key, label, options, searchable) {
        const sel = state[view][key] || [];
        const opts = options || [];
        const summary = sel.length === 0
            ? 'All'
            : (sel.length === 1 ? sel[0] : `${sel.length} selected`);

        const items = opts.map(o => {
            const checked = sel.indexOf(o) !== -1 ? 'checked' : '';
            return `
                <label class="aif-ms-item">
                    <input type="checkbox" value="${esc(o)}" ${checked}
                           data-view="${view}" data-key="${key}">
                    <span>${esc(o)}</span>
                </label>`;
        }).join('');

        const searchBox = searchable
            ? `<div class="aif-ms-search"><input type="text" class="aif-ms-search-input" placeholder="Search…"></div>`
            : '';

        return `
            <div class="aif-filter aif-ms" data-ms="${view}:${key}">
                <div class="flabel">${esc(label)}</div>
                <button type="button" class="aif-ms-btn" data-view="${view}" data-key="${key}">
                    <span class="aif-ms-summary">${esc(summary)}</span>
                    <span class="aif-ms-caret">▾</span>
                </button>
                <div class="aif-ms-panel" style="display:none;">
                    ${searchBox}
                    <div class="aif-ms-actions">
                        <button type="button" class="aif-ms-all" data-view="${view}" data-key="${key}">Select all</button>
                        <button type="button" class="aif-ms-clear" data-view="${view}" data-key="${key}">Clear</button>
                    </div>
                    <div class="aif-ms-list">${items || '<div class="aif-ms-empty">No options</div>'}</div>
                </div>
            </div>`;
    }

    // End Date: a date filter. Only the LAST day of a month is valid (data is
    // uploaded month-end). Calculations use the selected date (funds with
    // end_date <= selected); defaults to the max available date. Bounded by
    // the min/max uploaded dates.
    function endDateFilter(view) {
        const cur = state[view].end_date || (filterOptions.max_end_date || '');
        const minD = filterOptions.min_end_date || '';
        const maxD = filterOptions.max_end_date || '';
        const minAttr = minD ? `min="${esc(minD)}"` : '';
        const maxAttr = maxD ? `max="${esc(maxD)}"` : '';
        return `
            <div class="aif-filter">
                <div class="flabel">End Date</div>
                <input type="date" data-view="${view}" data-key="end_date"
                       class="aif-enddate" value="${esc(cur)}" ${minAttr} ${maxAttr}>
            </div>`;
    }

    // Last calendar day of the month containing isoDate (YYYY-MM-DD).
    function monthEnd(isoDate) {
        if (!isoDate) return isoDate;
        const p = String(isoDate).slice(0, 10).split('-');
        if (p.length !== 3) return isoDate;
        const y = parseInt(p[0], 10), m = parseInt(p[1], 10);
        // day 0 of next month = last day of this month
        const last = new Date(y, m, 0).getDate();
        const dd = String(last).padStart(2, '0');
        const mm = String(m).padStart(2, '0');
        return `${y}-${mm}-${dd}`;
    }

    function fmtDMY(iso) {
        if (!iso) return '';
        const p = String(iso).slice(0, 10).split('-');
        return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : iso;
    }

    // Fees & Terms — one table, one row per fund, all term/date columns.
    function feesTermsTable(rows) {
        const cols = [
            ['fund_name', 'Fund Name'],
            ['first_close_date', 'First Close'],
            ['final_close_date', 'Final Close'],
            ['commitment_close_date', 'Commitment Close'],
            ['fund_closure_date', 'Fund Closure'],
            ['first_dd', 'First DD'],
            ['management_fees', 'Management Fees'],
            ['set_up_fees', 'Set Up Fees'],
            ['operating_expenses', 'Operating Expenses'],
            ['hurdle_rate', 'Hurdle Rate'],
            ['carry_age', 'Carry %age'],
        ];
        const dateCols = new Set(['first_close_date','final_close_date','commitment_close_date','fund_closure_date','first_dd']);
        let head = '<tr>' + cols.map(c => `<th>${esc(c[1])}</th>`).join('') + '</tr>';
        let body = '';
        (rows || []).forEach(r => {
            body += '<tr>' + cols.map(c => {
                let v = r[c[0]] || '';
                if (dateCols.has(c[0])) v = v ? fmtDMY(v) : '';
                const cls = c[0] === 'fund_name' ? 'ft-fund' : '';
                return `<td class="${cls}">${esc(v) || '<span class="ft-empty">—</span>'}</td>`;
            }).join('') + '</tr>';
        });
        if (!rows || !rows.length) {
            body = `<tr><td colspan="${cols.length}" class="ft-none">No funds</td></tr>`;
        }
        return `
            <div class="aif-ft-card">
                <div class="aif-ft-scroll">
                    <table class="aif-ft-table"><thead>${head}</thead><tbody>${body}</tbody></table>
                </div>
            </div>`;
    }

    // ================= RENDER: AIF DASHBOARD =================
    function renderDashboard(d) {        const h = d.headline || {};
        $('#aif-view').html(`
            <div class="aif-section-title">
                <div class="lhs">AIF Portfolio Overview</div>
                <div class="rhs">
                    <label class="aif-cr-toggle" title="Show full numbers or in crores">
                        <input type="checkbox" id="aif-crores-check" ${showInCrores ? 'checked' : ''}>
                        <span>Show in Crores</span>
                    </label>
                    <span class="aif-fund-count">${fmtNum(d.row_count)} Funds</span>
                </div>
            </div>
            <div class="aif-filters">
                ${endDateFilter('dashboard')}
                ${multiSelect('dashboard', 'status', 'Status', filterOptions.status)}
                ${multiSelect('dashboard', 'asset_type', 'Asset Type', filterOptions.asset_type)}
                ${multiSelect('dashboard', 'asset_sub_type', 'Asset Sub Type', filterOptions.asset_sub_type)}
                ${multiSelect('dashboard', 'category', 'Category', filterOptions.category)}
                ${multiSelect('dashboard', 'fund_group', 'Fund Group', filterOptions.fund_group, true)}
                ${multiSelect('dashboard', 'fund_name', 'Fund Name', filterOptions.fund_name, true)}
                <button type="button" class="aif-apply-btn" data-view="dashboard">Apply</button>
            </div>
            <div class="aif-kpi-grid cols-5">
                ${kpiCard('Total Commitment', fmtMoney(h.total_commitment), {unit:moneyUnit()})}
                ${kpiCard('Total Drawdown', fmtMoney(h.total_drawdown), {unit:moneyUnit()})}
                ${kpiCard('Total Received', fmtMoney(h.total_received), {unit:moneyUnit()})}
                ${kpiCard('Balance Commitment', fmtMoney(h.balance_commitment), {unit:moneyUnit()})}
                ${kpiCard('Current Value', fmtMoney(h.current_value), {unit:moneyUnit()})}
            </div>
            <div class="aif-charts">
                <div class="aif-card">
                    <div class="card-head"><div class="title">Commit by Category</div><div class="sub">${esc(moneyUnit())}</div></div>
                    <div class="card-body">${allocBars(d.commit_by_category)}</div>
                </div>
                <div class="aif-card">
                    <div class="card-head"><div class="title">AUM by Asset Class</div><div class="sub">${esc(moneyUnit())}</div></div>
                    <div class="card-body">${allocBars(d.aum_by_asset_class)}</div>
                </div>
            </div>
        `);
        bindFilterHandlers();
    }

    // ================= RENDER: FUND LEVEL SUMMARY =================
    function renderSummary(d) {
        const h = d.headline || {};
        const r = d.returns || {};
        const ra = d.ratios || {};
        $('#aif-view').html(`
            <div class="aif-section-title">
                <div class="lhs">Fund Level Summary</div>
                <div class="rhs">
                    <label class="aif-cr-toggle" title="Show full numbers or in crores">
                        <input type="checkbox" id="aif-crores-check" ${showInCrores ? 'checked' : ''}>
                        <span>Show in Crores</span>
                    </label>
                    <span class="aif-fund-count">${fmtNum(d.row_count)} Funds</span>
                </div>
            </div>
            <div class="aif-filters">
                ${endDateFilter('summary')}
                ${multiSelect('summary', 'status', 'Status', filterOptions.status)}
                ${multiSelect('summary', 'asset_type', 'Asset Type', filterOptions.asset_type)}
                ${multiSelect('summary', 'asset_sub_type', 'Asset Sub Type', filterOptions.asset_sub_type)}
                ${multiSelect('summary', 'category', 'Category', filterOptions.category)}
                ${multiSelect('summary', 'fund_group', 'Fund Group', filterOptions.fund_group, true)}
                ${multiSelect('summary', 'fund_name', 'Fund Name', filterOptions.fund_name, true)}
                <button type="button" class="aif-apply-btn" data-view="summary">Apply</button>
            </div>
            <div class="aif-kpi-grid cols-5">
                ${kpiCard('Total Commitment', fmtMoney(h.total_commitment), {unit:moneyUnit()})}
                ${kpiCard('Total Drawdown', fmtMoney(h.total_drawdown), {unit:moneyUnit()})}
                ${kpiCard('Total Received', fmtMoney(h.total_received), {unit:moneyUnit()})}
                ${kpiCard('Balance Commitment', fmtMoney(h.balance_commitment), {unit:moneyUnit()})}
                ${kpiCard('Current Value', fmtMoney(h.current_value), {unit:moneyUnit()})}
            </div>
            <div class="aif-kpi-grid cols-5">
                ${kpiCard('FYTD Ret', fmtPct(r.fytd_ret), {unit:'%'})}
                ${kpiCard('IRR Since Incep', fmtPct(r.since_inception_ret), {unit:'%'})}
                ${kpiCard('1 Yr. Ret', fmtPct(r.one_yr_ret), {unit:'%'})}
                ${kpiCard('3 Yr. Ret', fmtPct(r.three_yr_ret), {unit:'%'})}
                ${kpiCard('5 Yr. Ret', fmtPct(r.five_yr_ret), {unit:'%'})}
            </div>
            <div class="aif-kpi-grid cols-5">
                ${kpiCard('FYTD Sensex Pre Tax', fmtPct(r.fytd_sensex_ret), {unit:'%'})}
                ${kpiCard('Sensex IRR Since Incep', fmtPct(r.sensex_since_inception_ret), {unit:'%'})}
                ${kpiCard('1 Yr. Sensex Pre Tax', fmtPct(r.one_yr_sensex_ret), {unit:'%'})}
                ${kpiCard('3 Yr. Sensex Pre Tax', fmtPct(r.three_yr_sensex_ret), {unit:'%'})}
                ${kpiCard('5 Yr. Sensex Pre Tax', fmtPct(r.five_yr_sensex_ret), {unit:'%'})}
            </div>
            <div class="aif-kpi-grid cols-3">
                ${kpiCard('DPI', fmtRatio(ra.dpi), {emph:true})}
                ${kpiCard('RVPI', fmtRatio(ra.rvpi), {emph:true})}
                ${kpiCard('TVPI', fmtRatio(ra.tvpi), {emph:true})}
            </div>
            <div class="aif-section-title" style="margin-top:6px;">
                <div class="lhs">Fees &amp; Terms</div>
                <div class="rhs">${fmtNum((d.fee_table_rows || []).length)} funds</div>
            </div>
            ${feesTermsTable(d.fee_table_rows)}
        `);
        bindFilterHandlers();
    }

    function formatDate(s) {
        try {
            const dt = new Date(s);
            if (isNaN(dt)) return s;
            return (dt.getMonth() + 1) + '/' + dt.getDate() + '/' + dt.getFullYear();
        } catch (e) { return s; }
    }

    // ================= DATA LOAD =================
    // Build args from state, JSON-encoding array (multi-select) values so the
    // backend's _normalize_multiselect parses them into lists. The dashboard
    // endpoint expects asset_class (mapped from the unified asset_type key).
    function buildArgs(view) {
        const src = state[view];
        const out = {};
        Object.keys(src).forEach(k => {
            const v = src[k];
            out[k] = Array.isArray(v) ? JSON.stringify(v) : (v || '');
        });
        if (view === 'dashboard') {
            out.asset_class = out.asset_type;   // dashboard endpoint param name
        }
        return out;
    }

    // Re-fetch dependent filter options — the filter chain is:
    //   Status / Asset Type / Category -> Asset Sub Type -> Fund Group -> Fund Name
    // i.e. picking a parent narrows its child's dropdown. Prunes any
    // currently-selected child values that fell out of the new (narrowed)
    // option list, so a stale selection can't silently zero out the results.
    // `onDone` runs after filterOptions/state are updated.
    function fetchDependentOptions(onDone) {
        const s = state[activeView];
        frappe.call({
            method: API.options,
            args: {
                status: JSON.stringify(s.status || []),
                asset_type: JSON.stringify(s.asset_type || []),
                asset_sub_type: JSON.stringify(s.asset_sub_type || []),
                category: JSON.stringify(s.category || []),
                fund_group: JSON.stringify(s.fund_group || []),
            },
            callback: (res) => {
                filterOptions = res.message || filterOptions;
                ['asset_sub_type', 'fund_group', 'fund_name'].forEach((key) => {
                    const valid = filterOptions[key] || [];
                    const cur = state[activeView][key] || [];
                    state[activeView][key] = cur.filter((v) => valid.indexOf(v) !== -1);
                });
                onDone();
            },
            error: onDone,
        });
    }

    // Apply button: refetch dependent options (in case the last live update
    // failed) and reload the actual dashboard/summary data.
    function refreshOptionsAndReload() {
        if (isEq(activeView)) { loadEquity(); return; }
        fetchDependentOptions(loadActive);
    }

    // Cascade order: Status/Asset Type/Category are top-level; each of these
    // narrows the next one down the chain.
    const CASCADE_CHAIN = ['asset_sub_type', 'fund_group', 'fund_name'];
    function downstreamKeys(changedKey) {
        if (changedKey === 'status' || changedKey === 'asset_type' || changedKey === 'category') {
            return CASCADE_CHAIN.slice();
        }
        const idx = CASCADE_CHAIN.indexOf(changedKey);
        return idx === -1 ? [] : CASCADE_CHAIN.slice(idx + 1);
    }

    // Live cascade, fired immediately when a parent filter changes:
    // re-fetch dependent options and swap just the affected *downstream*
    // dropdowns' checkbox lists in place (never the dropdown the user is
    // currently clicking in). Deliberately does NOT touch the KPI/chart/
    // table view or call the server for the actual data — that only
    // happens on Apply — so picking several checkboxes in a row doesn't
    // reload/flicker the whole page.
    function updateDependentDropdowns(changedKey) {
        // The equity pivot tab has its own cascade + option store.
        if (isEq(activeView)) { eqCascade(changedKey); return; }
        const keys = downstreamKeys(changedKey);
        if (!keys.length) return;
        fetchDependentOptions(() => {
            keys.forEach((key) => repopulateMultiSelect(activeView, key));
        });
    }

    // Rebuild one multi-select dropdown's checkbox list + trigger label in
    // place from the current filterOptions/state, without touching anything
    // else on the page (keeps other open dropdowns/scroll position intact).
    function repopulateMultiSelect(view, key, src) {
        const opts = (src || filterOptions)[key] || [];
        const sel = state[view][key] || [];
        const items = opts.map((o) => {
            const checked = sel.indexOf(o) !== -1 ? 'checked' : '';
            return `
                <label class="aif-ms-item">
                    <input type="checkbox" value="${esc(o)}" ${checked}
                           data-view="${view}" data-key="${key}">
                    <span>${esc(o)}</span>
                </label>`;
        }).join('');
        const list = $(`#aif-view .aif-ms[data-ms="${view}:${key}"] .aif-ms-list`);
        list.html(items || '<div class="aif-ms-empty">No options</div>');
        updateSummary(view, key);
        bindFilterHandlers();
    }

    function loadDashboard() {
        $('#aif-view').html(`<div class="aif-loading">Loading AIF dashboard…</div>`);
        frappe.call({
            method: API.dashboard, args: buildArgs('dashboard'),
            callback: (res) => renderDashboard(res.message || {}),
            error: () => $('#aif-view').html(`<div class="aif-loading">Failed to load — check AIF Fund Level Summary data</div>`),
        });
    }
    function loadSummary() {
        $('#aif-view').html(`<div class="aif-loading">Loading fund level summary…</div>`);
        frappe.call({
            method: API.summary, args: buildArgs('summary'),
            callback: (res) => renderSummary(res.message || {}),
            error: () => $('#aif-view').html(`<div class="aif-loading">Failed to load — check AIF Fund Level Summary data</div>`),
        });
    }
    function loadActive() {
        if (isEq(activeView)) { enterEquity(); return; }
        activeView === 'dashboard' ? loadDashboard() : loadSummary();
    }

    // ================= AIF EQUITY PUBLIC MARKET (pivot) =================
    // Rows are chosen by drag & drop; Columns are FY › Q1..Q4 between the
    // Start/End dates; Values are SUM(Portfolio Wgt) shown as a percentage.
    // Rule: whichever of Name of AIF / Portfolio Company is NOT in Rows is
    // offered as a filter. So "Fund → Company" = filter by fund, companies
    // as rows; "Company → Fund" = filter by company, funds as rows.
    // The server returns weights pre-aggregated per (fund, company, FY,
    // quarter) and the pivot is built here, so re-arranging rows or
    // expanding groups needs no reload.
    const EQ_FIELDS = {
        name_of_aif: 'Name of AIF',
        portfolio_company: 'Portfolio Company',
    };
    const EQ_PRESETS = {
        fund_company: ['portfolio_company'],   // filter: Name of AIF
        company_fund: ['name_of_aif'],         // filter: Portfolio Company
        period: [],                            // filter: both
    };
    const EQ_FILTER_KEYS = ['name_of_aif', 'portfolio_company'];
    // One entry per market tab. `market` is the key the backend maps to the
    // DocType; everything else is that tab's own saved context.
    const EQ_TABS = {
        equity:      { market: 'public',  title: 'AIF Equity Public Market' },
        equity_pe:   { market: 'private', title: 'AIF Equity Private Equity Market' },
        equity_debt: { market: 'debt',    title: 'AIF Equity Debt Market' },
    };
    const isEq = (v) => Object.prototype.hasOwnProperty.call(EQ_TABS, v);

    // Working copy for the tab on screen; swapped in/out by eqSwitch().
    let eqView = 'equity';
    let eqOptions = {};
    let eqOptionsLoaded = false;
    let eqRows = EQ_PRESETS.fund_company.slice();
    let eqData = null;              // last pivot payload from the server
    let eqExpanded = new Set();     // expanded group paths
    let eqDragField = null;

    // Save the current tab's context and load the target tab's, so each
    // market keeps its own options, row layout, data and expanded groups.
    function eqSwitch(view) {
        if (view === eqView) return;
        Object.assign(EQ_TABS[eqView], {
            options: eqOptions, optionsLoaded: eqOptionsLoaded,
            rows: eqRows, data: eqData, expanded: eqExpanded,
        });
        const t = EQ_TABS[view];
        eqOptions = t.options || {};
        eqOptionsLoaded = !!t.optionsLoaded;
        eqRows = t.rows || EQ_PRESETS.fund_company.slice();
        eqData = t.data || null;
        eqExpanded = t.expanded || new Set();
        eqView = view;
    }
    const eqMarket = () => EQ_TABS[eqView].market;

    // Portfolio Wgt is stored as a fraction (0.099 = 9.90%).
    function fmtW(v) {
        return (v === undefined || v === null) ? '' : (Number(v) * 100).toFixed(2) + '%';
    }

    function eqDateInput(key, label) {
        const v = state[eqView][key] || '';
        // No min/max bound on the picker: capping `max` at the data's latest
        // date stopped the user scrolling past that year (e.g. 2025) and
        // selecting 2026+. Filtering by a later End Date simply includes all
        // data up to it, so an open range is correct and matches the other tabs.
        // data-eq-key (not data-key) so the fund-summary End Date handler,
        // which snaps to month-end, never touches these inputs.
        return `
            <div class="aif-filter">
                <div class="flabel">${esc(label)}</div>
                <input type="date" class="aif-eq-date" data-eq-key="${key}" value="${esc(v)}">
            </div>`;
    }

    function enterEquity() {
        eqSwitch(activeView);              // load this market tab's own context
        const view = eqView;
        const title = EQ_TABS[view].title;
        const go = () => { renderEquityShell(); loadEquity(); };
        if (eqOptionsLoaded) { go(); return; }
        $('#aif-view').html(`<div class="aif-loading">Loading ${esc(title)}…</div>`);
        frappe.call({
            method: API.eq_options,
            args: { market: EQ_TABS[view].market },
            callback: (res) => {
                const opts = res.message || {};
                // Default to financial-year-to-date of the latest uploaded data.
                if (!state[view].start_date) state[view].start_date = opts.default_start || '';
                if (!state[view].end_date) state[view].end_date = opts.default_end || '';
                if (view !== eqView) {           // user already moved to another tab
                    Object.assign(EQ_TABS[view], { options: opts, optionsLoaded: true });
                    return;
                }
                eqOptions = opts;
                eqOptionsLoaded = true;
                go();
            },
            error: () => {
                if (view === eqView) {
                    $('#aif-view').html(`<div class="aif-loading">Failed to load — check the ${esc(title)} DocType</div>`);
                }
            },
        });
    }

    function renderEquityShell() {
        $('#aif-view').html(`
            <div class="aif-section-title">
                <div class="lhs">${esc(EQ_TABS[eqView].title)}</div>
                <div class="rhs"><span class="aif-fund-count" id="aif-eq-count"></span></div>
            </div>
            <div id="aif-eq-filters"></div>
            <div id="aif-eq-config"></div>
            <div id="aif-eq-results"><div class="aif-loading">Building pivot…</div></div>
        `);
        renderEqFilters();
        renderEqConfig();
    }

    // Filter bar: dates + whichever of fund/company is NOT a Row.
    function renderEqFilters() {
        const dd = EQ_FILTER_KEYS
            .filter((k) => eqRows.indexOf(k) === -1)
            .map((k) => multiSelect(eqView, k, EQ_FIELDS[k], eqOptions[k], true))
            .join('');
        $('#aif-eq-filters').html(`
            <div class="aif-filters">
                ${eqDateInput('start_date', 'Start Date')}
                ${eqDateInput('end_date', 'End Date')}
                ${dd}
                <button type="button" class="aif-apply-btn" data-view="${eqView}">Apply</button>
            </div>`);
        bindFilterHandlers();
    }

    function eqChip(f, inRows) {
        const ord = inRows ? `<span class="ord">${eqRows.indexOf(f) + 1}</span>` : '';
        const rm = inRows ? `<button type="button" class="rm" data-rm="${f}" title="Remove from Rows">×</button>` : '';
        const tip = inRows ? 'Drag to reorder, or drag back to Fields to remove' : 'Drag to Rows, or click to add';
        return `<span class="aif-pv-chip" draggable="true" data-field="${f}" title="${tip}">
                    <span class="grip">⠿</span>${ord}<span>${esc(EQ_FIELDS[f])}</span>${rm}
                </span>`;
    }

    function renderEqConfig() {
        const avail = Object.keys(EQ_FIELDS).filter((f) => eqRows.indexOf(f) === -1);
        const isPreset = (k) => JSON.stringify(EQ_PRESETS[k]) === JSON.stringify(eqRows) ? 'active' : '';
        $('#aif-eq-config').html(`
            <div class="aif-pv-config">
                <div class="aif-pv-zone" data-zone="available">
                    <div class="zlabel"><span>Fields</span><span class="hint">drag to Rows</span></div>
                    <div class="zbody">${avail.map((f) => eqChip(f, false)).join('') || '<span class="aif-pv-empty">All fields are in Rows</span>'}</div>
                </div>
                <div class="aif-pv-zone aif-pv-rows-zone" data-zone="rows">
                    <div class="zlabel"><span>Rows</span><span class="hint">drag to reorder</span></div>
                    <div class="zbody">${eqRows.map((f) => eqChip(f, true)).join('') || '<span class="aif-pv-empty">Drop a field here (empty = period totals)</span>'}</div>
                </div>
            </div>
            <div class="aif-pv-toolbar" style="margin-top:12px;">
                <button type="button" class="aif-pv-btn ${isPreset('fund_company')}" data-preset="fund_company">Fund → Company</button>
                <button type="button" class="aif-pv-btn ${isPreset('company_fund')}" data-preset="company_fund">Company → Fund</button>
                <button type="button" class="aif-pv-btn ${isPreset('period')}" data-preset="period">Period view</button>
                ${eqRows.length > 1 ? `
                <span class="sep"></span>
                <button type="button" class="aif-pv-btn" data-expand="all">Expand all</button>
                <button type="button" class="aif-pv-btn" data-expand="none">Collapse all</button>` : ''}
            </div>
        `);
    }

    function eqArgs() {
        const s = state[eqView];
        return {
            start_date: s.start_date || '',
            end_date: s.end_date || '',
            name_of_aif: JSON.stringify(s.name_of_aif || []),
            portfolio_company: JSON.stringify(s.portfolio_company || []),
            market: eqMarket(),
        };
    }

    // Reload pivot data into the results zone only (filters + field chooser
    // stay put, so there is no whole-page flicker).
    function loadEquity() {
        const s = state[eqView];
        if (s.start_date && s.end_date && s.start_date > s.end_date) {
            frappe.show_alert({ message: __('Start Date is after End Date'), indicator: 'orange' });
            return;
        }
        const $res = $('#aif-eq-results');
        $res.css('opacity', '0.55');
        const view = eqView;
        frappe.call({
            method: API.eq_pivot, args: eqArgs(),
            callback: (res) => {
                const payload = res.message || { records: [], periods: [] };
                if (view !== eqView) { EQ_TABS[view].data = payload; return; }   // tab changed meanwhile
                eqData = payload;
                renderEqTable();
                $('#aif-eq-results').css('opacity', '1');
            },
            error: () => {
                if (view === eqView) $('#aif-eq-results').html(`<div class="aif-loading">Failed to load pivot</div>`).css('opacity', '1');
            },
        });
    }

    // Cascade: re-fetch options narrowed by the other selections + dates and
    // refresh the other dropdowns in place (never the one being clicked).
    function eqCascade(changedKey) {
        const view = eqView;
        frappe.call({
            method: API.eq_options, args: eqArgs(),
            callback: (res) => {
                if (view !== eqView) return;     // tab changed meanwhile
                const o = res.message || {};
                EQ_FILTER_KEYS.forEach((k) => { eqOptions[k] = o[k] || []; });
                EQ_FILTER_KEYS.forEach((k) => {
                    if (k === changedKey) return;
                    const valid = eqOptions[k];
                    state[eqView][k] = (state[eqView][k] || []).filter((v) => valid.indexOf(v) !== -1);
                    repopulateMultiSelect(eqView, k, eqOptions);
                });
            },
        });
    }

    function eqPk(fy, q) { return fy + '|' + q; }

    function eqBuildTree() {
        const mk = (label) => ({ label, children: new Map(), vals: {}, fyTot: {}, total: 0 });
        const root = mk('Grand Total');
        ((eqData && eqData.records) || []).forEach((r) => {
            const pk = eqPk(r.fy, r.q);
            const w = Number(r.w) || 0;
            const add = (n) => {
                n.vals[pk] = (n.vals[pk] || 0) + w;
                n.fyTot[r.fy] = (n.fyTot[r.fy] || 0) + w;
                n.total += w;
            };
            let node = root;
            add(node);
            eqRows.forEach((f) => {
                const k = r[f] || '(blank)';
                if (!node.children.has(k)) node.children.set(k, mk(k));
                node = node.children.get(k);
                add(node);
            });
        });
        return root;
    }

    function eqSorted(node) {
        return Array.from(node.children.values()).sort((a, b) =>
            String(a.label).localeCompare(String(b.label), undefined, { numeric: true, sensitivity: 'base' }));
    }

    function eqAllGroupPaths() {
        const out = [];
        const depthMax = eqRows.length - 1;
        const walk = (node, depth, path) => node.children.forEach((k) => {
            const p = path + '\u0001' + k.label;
            if (depth < depthMax) { out.push(p); walk(k, depth + 1, p); }
        });
        walk(eqBuildTree(), 0, '');
        return out;
    }

    function renderEqTable() {
        if (!eqData) return;
        const periods = eqData.periods || [];
        const multiFy = periods.length > 1;
        const tree = eqBuildTree();
        const depthMax = eqRows.length - 1;
        const nCols = 2 + periods.reduce((a, p) => a + p.quarters.length + (multiFy ? 1 : 0), 0);

        $('#aif-eq-count').text(
            `${fmtDMY(eqData.start_date)} → ${fmtDMY(eqData.end_date)} · ${fmtNum(eqData.row_count)} records`);

        const cells = (n) => {
            let h = '';
            periods.forEach((p) => {
                p.quarters.forEach((q) => { h += `<td class="num">${fmtW(n.vals[eqPk(p.fy, q)])}</td>`; });
                if (multiFy) h += `<td class="num fyt">${fmtW(n.fyTot[p.fy])}</td>`;
            });
            return h + `<td class="num gt">${fmtW(n.total)}</td>`;
        };

        const title = eqRows.length ? eqRows.map((f) => EQ_FIELDS[f]).join(' › ') : 'Period';
        let h1 = `<tr><th class="lbl" rowspan="2">${esc(title)}</th>`;
        let h2 = '<tr>';
        periods.forEach((p) => {
            h1 += `<th class="fy" colspan="${p.quarters.length + (multiFy ? 1 : 0)}">${esc(p.fy)}</th>`;
            p.quarters.forEach((q) => { h2 += `<th>Q${q}</th>`; });
            if (multiFy) h2 += `<th class="fyt">Total</th>`;
        });
        h1 += `<th class="gt" rowspan="2">Grand Total</th></tr>`;
        h2 += '</tr>';

        let body = '';
        const walk = (node, depth, path) => {
            eqSorted(node).forEach((k) => {
                const p = path + '\u0001' + k.label;
                const isGroup = depth < depthMax;
                const open = isGroup && eqExpanded.has(p);
                const tog = isGroup
                    ? `<span class="aif-pv-tog" data-path="${esc(p)}">${open ? '▾' : '▸'}</span>`
                    : `<span class="aif-pv-tog leaf">·</span>`;
                body += `<tr class="${isGroup ? 'grp' : ''}">
                    <td class="lbl" style="padding-left:${12 + depth * 20}px">${tog}${esc(k.label)}</td>${cells(k)}</tr>`;
                if (open) walk(k, depth + 1, p);
            });
        };
        if (eqRows.length) walk(tree, 0, '');
        if (!(eqData.records || []).length) {
            body = `<tr><td colspan="${nCols}" class="ft-none">No holdings in the selected period</td></tr>`;
        }

        // Keep the scroll position when expanding/collapsing large tables.
        const $old = $('#aif-eq-results .aif-pv-scroll');
        const top = $old.scrollTop() || 0, left = $old.scrollLeft() || 0;
        $('#aif-eq-results').html(`
            <div class="aif-pv-card"><div class="aif-pv-scroll">
                <table class="aif-pv-table">
                    <thead>${h1}${h2}</thead>
                    <tbody>${body}</tbody>
                    <tfoot><tr><td class="lbl">Grand Total</td>${cells(tree)}</tr></tfoot>
                </table>
            </div></div>`);
        $('#aif-eq-results .aif-pv-scroll').scrollTop(top).scrollLeft(left);
    }

    function eqSetRows(rows) {
        // A field that becomes a Row stops being a filter. Drop any selection
        // it had, so a hidden filter can't silently restrict the numbers; that
        // change needs fresh data, otherwise just redraw the table.
        let refetch = false;
        rows.forEach((f) => {
            if ((state[eqView][f] || []).length) { state[eqView][f] = []; refetch = true; }
        });
        eqRows = rows;
        eqExpanded = new Set();
        renderEqFilters();
        renderEqConfig();
        if (refetch) {
            eqCascade(null);
            loadEquity();
        } else {
            renderEqTable();
        }
    }

    // ---- Pivot interactions (delegated on root, bound once) ----
    root.on('change', 'input.aif-eq-date', function () {
        state[eqView][$(this).attr('data-eq-key')] = $(this).val();
        eqCascade(null);   // dates narrow the dropdown option lists too
    });

    root.on('dragstart', '.aif-pv-chip', function (e) {
        eqDragField = $(this).attr('data-field');
        $(this).addClass('dragging');
        const dt = e.originalEvent.dataTransfer;
        if (dt) { dt.effectAllowed = 'move'; dt.setData('text/plain', eqDragField); }
    });
    root.on('dragend', '.aif-pv-chip', function () {
        $(this).removeClass('dragging');
        eqDragField = null;
        root.find('.aif-pv-zone').removeClass('over');
    });
    root.on('dragover', '.aif-pv-zone[data-zone]', function (e) {
        if (!eqDragField) return;
        e.preventDefault();
        if (e.originalEvent.dataTransfer) e.originalEvent.dataTransfer.dropEffect = 'move';
        $(this).addClass('over');
    });
    root.on('dragleave', '.aif-pv-zone[data-zone]', function (e) {
        if (!this.contains(e.originalEvent.relatedTarget)) $(this).removeClass('over');
    });
    root.on('drop', '.aif-pv-zone[data-zone]', function (e) {
        e.preventDefault();
        $(this).removeClass('over');
        const dt = e.originalEvent.dataTransfer;
        const f = eqDragField || (dt && dt.getData('text/plain'));
        if (!f || !EQ_FIELDS[f]) return;
        const without = eqRows.filter((x) => x !== f);
        if ($(this).attr('data-zone') === 'available') { eqSetRows(without); return; }
        // Insert before the first chip that sits after the drop point.
        const x = e.originalEvent.clientX, y = e.originalEvent.clientY;
        let idx = without.length;
        $(this).find('.aif-pv-chip').each(function () {
            const cf = $(this).attr('data-field');
            if (cf === f) return;
            const r = this.getBoundingClientRect();
            const before = (y < r.top) || (y <= r.bottom && x < r.left + r.width / 2);
            if (before) idx = Math.min(idx, without.indexOf(cf));
        });
        without.splice(idx, 0, f);
        eqSetRows(without);
    });

    // Click fallbacks (keyboard/touch friendly)
    root.on('click', '.aif-pv-zone[data-zone="available"] .aif-pv-chip', function () {
        const f = $(this).attr('data-field');
        if (eqRows.indexOf(f) === -1) eqSetRows(eqRows.concat([f]));
    });
    root.on('click', '.aif-pv-chip .rm', function (e) {
        e.stopPropagation();
        const f = $(this).attr('data-rm');
        eqSetRows(eqRows.filter((x) => x !== f));
    });
    root.on('click', '[data-preset]', function () {
        eqSetRows(EQ_PRESETS[$(this).attr('data-preset')].slice());
    });
    root.on('click', '[data-expand]', function () {
        eqExpanded = $(this).attr('data-expand') === 'all' ? new Set(eqAllGroupPaths()) : new Set();
        renderEqTable();
    });
    root.on('click', '.aif-pv-tog[data-path]', function () {
        const p = $(this).attr('data-path');
        if (eqExpanded.has(p)) eqExpanded.delete(p); else eqExpanded.add(p);
        renderEqTable();
    });

    // ================= EVENTS =================
    function closeAllDropdowns() {
        $('#aif-view .aif-ms-panel').hide();
        $('#aif-view .aif-ms').removeClass('open');
        openDropdown = null;
    }

    function updateSummary(view, key) {
        const sel = state[view][key] || [];
        const txt = sel.length === 0 ? 'All'
            : (sel.length === 1 ? sel[0] : `${sel.length} selected`);
        $(`#aif-view .aif-ms[data-ms="${view}:${key}"] .aif-ms-summary`).text(txt);
    }

    function bindFilterHandlers() {
        // Cr toggle — flip full-numbers vs crores and re-render.
        $('#aif-view #aif-crores-check').off('change').on('change', function () {
            showInCrores = this.checked;
            loadActive();
        });
        // Toggle dropdown panel
        $('#aif-view .aif-ms-btn').off('click').on('click', function (e) {
            e.stopPropagation();
            const view = $(this).data('view');
            const key = $(this).data('key');
            const id = `${view}:${key}`;
            const panel = $(this).siblings('.aif-ms-panel');
            const isOpen = panel.is(':visible');
            closeAllDropdowns();
            if (!isOpen) {
                panel.show();
                $(this).closest('.aif-ms').addClass('open');
                openDropdown = id;
            }
        });

        // Checkbox change -> update state array + summary label, and (for
        // parent filters) live-narrow the downstream dropdowns' options.
        // The actual data (re)load only happens when the user clicks Apply,
        // so picking several items in a row doesn't reload/flicker the
        // whole dashboard after each click — but the option lists you're
        // about to pick from still update immediately.
        $('#aif-view .aif-ms-list input[type="checkbox"]').off('change').on('change', function (e) {
            e.stopPropagation();
            const view = $(this).data('view');
            const key = $(this).data('key');
            const val = $(this).val();
            const arr = state[view][key] || [];
            if (this.checked) {
                if (arr.indexOf(val) === -1) arr.push(val);
            } else {
                const i = arr.indexOf(val);
                if (i !== -1) arr.splice(i, 1);
            }
            state[view][key] = arr;
            updateSummary(view, key);
            updateDependentDropdowns(key);
        });

        // Search box inside a dropdown -> filter its checkbox items live
        $('#aif-view .aif-ms-search-input').off('input').on('input', function (e) {
            e.stopPropagation();
            const q = ($(this).val() || '').toLowerCase();
            $(this).closest('.aif-ms-panel').find('.aif-ms-item').each(function () {
                const t = $(this).text().toLowerCase();
                $(this).css('display', t.indexOf(q) !== -1 ? '' : 'none');
            });
        });
        $('#aif-view .aif-ms-search-input').off('click').on('click', function (e) { e.stopPropagation(); });

        // Select all — only the VISIBLE items (respects the search filter),
        // merged with anything already selected so successive searches
        // accumulate rather than replace.
        $('#aif-view .aif-ms-all').off('click').on('click', function (e) {
            e.stopPropagation();
            const view = $(this).data('view');
            const key = $(this).data('key');
            const box = $(this).closest('.aif-ms-panel');
            const cur = state[view][key] || [];
            const merged = cur.slice();
            box.find('.aif-ms-item').each(function () {
                if ($(this).css('display') === 'none') return;   // skip hidden
                const cb = $(this).find('input[type="checkbox"]');
                const val = cb.val();
                cb.prop('checked', true);
                if (merged.indexOf(val) === -1) merged.push(val);
            });
            state[view][key] = merged;
            updateSummary(view, key);
            updateDependentDropdowns(key);
        });

        // Clear — only the VISIBLE items (respects the search filter).
        $('#aif-view .aif-ms-clear').off('click').on('click', function (e) {
            e.stopPropagation();
            const view = $(this).data('view');
            const key = $(this).data('key');
            const box = $(this).closest('.aif-ms-panel');
            let cur = state[view][key] || [];
            box.find('.aif-ms-item').each(function () {
                if ($(this).css('display') === 'none') return;   // skip hidden
                const cb = $(this).find('input[type="checkbox"]');
                const val = cb.val();
                cb.prop('checked', false);
                cur = cur.filter(v => v !== val);
            });
            state[view][key] = cur;
            updateSummary(view, key);
            updateDependentDropdowns(key);
        });

        // Keep clicks inside the panel from closing it
        $('#aif-view .aif-ms-panel').off('click').on('click', function (e) {
            e.stopPropagation();
        });

        // Any select filters (kept generic)
        $('#aif-view select[data-view]').off('change').on('change', function () {
            const view = $(this).data('view');
            const key = $(this).data('key');
            state[view][key] = $(this).val();
        });

        // End Date input — snap the picked date to that month's LAST day
        // (data is month-end), clamp to max. Applied on Apply, like the
        // other filters.
        $('#aif-view input[type="date"][data-key="end_date"]').off('change').on('change', function () {
            const view = $(this).data('view');
            let val = $(this).val();
            if (val) {
                val = monthEnd(val);
                const maxD = filterOptions.max_end_date || '';
                if (maxD && val > maxD) val = maxD;   // never beyond uploaded data
                $(this).val(val);                     // reflect the snap in the UI
            }
            state[view].end_date = val;
        });

        // Apply — the only thing that actually refetches dependent filter
        // options and reloads the data, so picking several checkboxes across
        // several dropdowns doesn't reload/flicker after every click.
        $('#aif-view .aif-apply-btn').off('click').on('click', function () {
            closeAllDropdowns();
            refreshOptionsAndReload();
        });
    }

    // Close any open dropdown when clicking elsewhere on the page
    $(document).off('click.aifms').on('click.aifms', function () {
        if (openDropdown) closeAllDropdowns();
    });

    root.find('.aif-tab').on('click', function () {
        root.find('.aif-tab').removeClass('active');
        $(this).addClass('active');
        activeView = $(this).data('view');
        loadActive();
    });

    // ================= INIT =================
    frappe.call({
        method: API.options,
        callback: (res) => {
            filterOptions = res.message || {};
            // Default End Date to the latest uploaded (month-end) date so the
            // headline calculations reflect the most recent period.
            const maxD = filterOptions.max_end_date || '';
            if (maxD) {
                if (!state.dashboard.end_date) state.dashboard.end_date = maxD;
                if (!state.summary.end_date) state.summary.end_date = maxD;
            }
            loadActive();
        },
        error: () => { filterOptions = {}; loadActive(); },
    });
};