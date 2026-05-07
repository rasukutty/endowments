frappe.pages['endowment-dashboard'].on_page_load = function(wrapper) {

    // ============================================================
    //  ENDOWMENT DASHBOARD
    //  Aesthetic: Institutional finance terminal
    //  Inspired by: Bloomberg Terminal, Addepar, BlackRock Aladdin
    // ============================================================

    // ================= FONTS =================
    if (!document.getElementById('endow-fonts')) {
        const link = document.createElement('link');
        link.id = 'endow-fonts';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap';
        document.head.appendChild(link);
    }

    // ================= STYLES =================
    $('<style id="endow-style">').text(`

        /* ================= TOKENS ================= */
        :root {
            /* Surfaces — light institutional palette (Addepar / Carta / Stripe) */
            --bg-0:       #f5f6f8;   /* page bg — soft off-white */
            --bg-1:       #ffffff;   /* card bg */
            --bg-2:       #fafbfc;   /* elevated / subtle tint */
            --bg-3:       #f0f2f5;   /* hover */
            --bg-4:       #e6e9ee;   /* divider rail */

            /* Text — slate scale */
            --fg-0:       #0f172a;   /* primary */
            --fg-1:       #334155;   /* secondary */
            --fg-2:       #64748b;   /* tertiary / labels */
            --fg-3:       #94a3b8;   /* quaternary / disabled */

            /* Lines */
            --line:       #e5e7eb;
            --line-2:     #d1d5db;

            /* Brand / data semantics */
            --brand:      #2563eb;   /* deeper blue for light bg contrast */
            --brand-2:    #1d4ed8;
            --brand-soft: #eff6ff;   /* tinted bg for highlights */
            --positive:   #15803d;   /* gain green */
            --positive-2: #16a34a;
            --positive-soft: #dcfce7;
            --negative:   #b91c1c;   /* loss red */
            --negative-2: #dc2626;
            --negative-soft: #fee2e2;
            --neutral:    #b45309;   /* amber */
            --info:       #0891b2;

            --sans:       'IBM Plex Sans', -apple-system, sans-serif;
            --mono:       'IBM Plex Mono', 'SF Mono', monospace;

            --radius:     6px;
            --shadow-sm:  0 1px 2px rgba(15, 23, 42, 0.04);
            --shadow:     0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
            --shadow-lg:  0 10px 30px rgba(15, 23, 42, 0.08);
        }

        /* ================= PAGE FRAME ================= */
        .layout-main-section {
            background: var(--bg-0);
            padding: 0 !important;
            color: var(--fg-0);
            font-family: var(--sans);
        }

        .page-head {
            background: var(--bg-1) !important;
            border-bottom: 1px solid var(--line) !important;
        }

        .page-head .title-area,
        .page-head .page-title {
            display: none !important;
        }

        .endow-wrap {
            padding: 0;
            min-height: calc(100vh - 60px);
            background: var(--bg-0);
            color: var(--fg-0);
            font-family: var(--sans);
        }

        /* ================= TOP BAR ================= */
        .endow-topbar {
            background: var(--bg-1);
            border-bottom: 1px solid var(--line);
            padding: 14px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 24px;
        }

        .endow-topbar .ident {
            display: flex;
            align-items: center;
            gap: 14px;
        }

        .endow-topbar .ident .glyph {
            width: 32px;
            height: 32px;
            border-radius: 4px;
            background: linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: var(--mono);
            font-weight: 700;
            font-size: 13px;
            color: #fff;
            letter-spacing: -0.02em;
            box-shadow: var(--shadow-sm);
        }

        .endow-topbar .ident .titles .name {
            font-size: 15px;
            font-weight: 600;
            color: var(--fg-0);
            letter-spacing: -0.005em;
            line-height: 1.2;
        }

        .endow-topbar .ident .titles .sub {
            font-family: var(--mono);
            font-size: 10.5px;
            font-weight: 500;
            color: var(--fg-2);
            text-transform: uppercase;
            letter-spacing: 0.08em;
            margin-top: 2px;
        }

        .endow-topbar .live-strip {
            display: flex;
            gap: 28px;
            font-family: var(--mono);
            font-size: 11px;
            color: var(--fg-1);
        }

        .endow-topbar .live-strip .item {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .endow-topbar .live-strip .k {
            color: var(--fg-2);
            font-size: 9.5px;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            font-weight: 600;
        }

        .endow-topbar .live-strip .v {
            color: var(--fg-0);
            font-weight: 500;
            font-size: 12px;
        }

        .endow-topbar .live-strip .v.live::before {
            content: "";
            display: inline-block;
            width: 7px;
            height: 7px;
            background: var(--positive-2);
            border-radius: 50%;
            margin-right: 6px;
            box-shadow: 0 0 0 0 rgba(22,163,74,0.4);
            animation: pulse 2s infinite;
            vertical-align: middle;
        }

        @keyframes pulse {
            0%, 100% { box-shadow: 0 0 0 0 rgba(22,163,74,0.4); }
            50% { box-shadow: 0 0 0 6px rgba(22,163,74,0); }
        }

        /* ================= FILTER BAR ================= */
        .page-head .page-form,
        .page-form {
            background: var(--bg-1) !important;
            border: none !important;
            border-bottom: 1px solid var(--line) !important;
            border-radius: 0 !important;
            padding: 12px 24px !important;
            margin: 0 !important;
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 12px !important;
            align-items: flex-end !important;
            box-shadow: none !important;
        }

        .page-form .frappe-control {
            margin: 0 !important;
            flex: 1 1 180px;
            min-width: 160px;
            display: flex !important;
            flex-direction: column !important;
        }

        .page-form .frappe-control .control-label,
        .page-form .frappe-control [data-fieldname] > label,
        .page-form .frappe-control label {
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
            font-family: var(--mono) !important;
            font-size: 9.5px !important;
            font-weight: 600 !important;
            letter-spacing: 0.12em !important;
            text-transform: uppercase !important;
            color: var(--fg-2) !important;
            margin: 0 0 5px 0 !important;
            padding: 0 !important;
            line-height: 1.2 !important;
        }

        .page-form .frappe-control .control-input,
        .page-form .frappe-control .control-input-wrapper {
            width: 100% !important;
        }

        .page-form .frappe-control input.input-with-feedback,
        .page-form .frappe-control .form-control,
        .page-form .frappe-control .awesomplete > input {
            border: 1px solid var(--line) !important;
            border-radius: 4px !important;
            background: var(--bg-1) !important;
            font-family: var(--mono) !important;
            font-size: 12.5px !important;
            color: var(--fg-0) !important;
            padding: 7px 10px !important;
            height: auto !important;
            min-height: 34px !important;
            width: 100% !important;
            box-shadow: var(--shadow-sm) !important;
            transition: border-color .12s, box-shadow .12s;
        }

        .page-form .frappe-control input.input-with-feedback:focus,
        .page-form .frappe-control .form-control:focus,
        .page-form .frappe-control .awesomplete > input:focus {
            border-color: var(--brand) !important;
            background: var(--bg-1) !important;
            box-shadow: 0 0 0 3px rgba(37,99,235,0.12) !important;
            outline: none !important;
        }

        .page-form .frappe-control .form-tagsinput {
            border: 1px solid var(--line) !important;
            background: var(--bg-1) !important;
            border-radius: 4px !important;
            min-height: 34px !important;
            padding: 3px 6px !important;
            box-shadow: var(--shadow-sm) !important;
        }

        .page-form .frappe-control .form-tagsinput .tagsinput-tag {
            background: var(--brand-soft) !important;
            color: var(--brand-2) !important;
            border: 1px solid rgba(37,99,235,0.2) !important;
            border-radius: 3px !important;
            font-family: var(--mono) !important;
            font-size: 10.5px !important;
            font-weight: 500 !important;
            padding: 2px 6px !important;
        }

        .page-form .frappe-control[data-fieldtype="Button"] {
            flex: 0 0 auto;
            min-width: 0;
        }

        .page-form .btn-refresh {
            background: var(--brand) !important;
            color: #fff !important;
            border: 1px solid var(--brand) !important;
            border-radius: 4px !important;
            font-family: var(--sans) !important;
            font-size: 11.5px !important;
            font-weight: 600 !important;
            letter-spacing: 0.04em !important;
            text-transform: none !important;
            padding: 8px 18px !important;
            height: auto !important;
            min-height: 34px !important;
            cursor: pointer;
            transition: background .12s, transform .1s;
        }

        .page-form .btn-refresh:hover {
            background: var(--brand-2) !important;
            border-color: var(--brand-2) !important;
        }

        .page-form .btn-refresh:active { transform: translateY(1px); }

        /* ================= MAIN GRID ================= */
        .endow-content {
            padding: 16px 24px 32px;
            display: flex;
            flex-direction: column;
            gap: 16px;
        }

        .section-title {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 8px;
        }

        .section-title .lhs {
            display: flex;
            align-items: center;
            gap: 10px;
            font-family: var(--sans);
            font-size: 12px;
            font-weight: 600;
            color: var(--fg-1);
            letter-spacing: -0.005em;
        }

        .section-title .lhs::before {
            content: "";
            width: 3px;
            height: 14px;
            background: var(--brand);
            border-radius: 2px;
        }

        .section-title .rhs {
            font-family: var(--mono);
            font-size: 10px;
            color: var(--fg-2);
            text-transform: uppercase;
            letter-spacing: 0.1em;
        }

        /* ================= AUM HEADLINE ROW ================= */
        .headline-row {
            display: grid;
            grid-template-columns: minmax(360px, 1.4fr) repeat(2, 1fr);
            gap: 12px;
        }

        .aum-card {
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-left: 3px solid var(--brand);
            border-radius: var(--radius);
            padding: 22px 26px;
            cursor: pointer;
            position: relative;
            overflow: hidden;
            transition: border-color .15s, box-shadow .15s, transform .15s;
            box-shadow: var(--shadow-sm);
        }

        .aum-card::before {
            content: "";
            position: absolute;
            inset: 0;
            background:
                radial-gradient(ellipse at top right, rgba(37,99,235,0.06) 0%, transparent 55%);
            pointer-events: none;
        }

        .aum-card:hover {
            box-shadow: var(--shadow);
            transform: translateY(-1px);
        }

        .aum-card .label {
            font-family: var(--mono);
            font-size: 10.5px;
            font-weight: 600;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--fg-2);
            margin-bottom: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .aum-card .label .badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 2px 6px;
            border-radius: 3px;
            background: var(--brand-soft);
            border: 1px solid rgba(37,99,235,0.2);
            color: var(--brand-2);
            font-size: 9px;
            letter-spacing: 0.08em;
        }

        .aum-card .value {
            font-family: var(--mono);
            font-size: 44px;
            font-weight: 500;
            line-height: 1;
            letter-spacing: -0.025em;
            color: var(--fg-0);
            display: flex;
            align-items: baseline;
            gap: 6px;
            font-variant-numeric: tabular-nums;
        }

        .aum-card .value .ccy {
            font-size: 22px;
            color: var(--fg-2);
            font-weight: 400;
        }

        .aum-card .value .unit {
            font-family: var(--sans);
            font-size: 13px;
            font-weight: 500;
            color: var(--fg-1);
            margin-left: 2px;
        }

        .aum-card .meta {
            margin-top: 16px;
            display: flex;
            gap: 18px;
            font-family: var(--mono);
            font-size: 11px;
            color: var(--fg-2);
        }

        .aum-card .meta .delta.pos { color: var(--positive); }
        .aum-card .meta .delta.neg { color: var(--negative); }
        .aum-card .meta .delta::before {
            content: "▲";
            margin-right: 4px;
            font-size: 9px;
        }
        .aum-card .meta .delta.neg::before { content: "▼"; }

        /* Side cards */
        .side-card {
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-radius: var(--radius);
            padding: 18px 20px;
            cursor: pointer;
            transition: border-color .15s, box-shadow .15s, transform .15s;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            position: relative;
            box-shadow: var(--shadow-sm);
        }

        .side-card:hover {
            border-color: var(--line-2);
            box-shadow: var(--shadow);
            transform: translateY(-1px);
        }

        .side-card .label {
            font-family: var(--mono);
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--fg-2);
            margin-bottom: 12px;
        }

        .side-card .value {
            font-family: var(--mono);
            font-size: 28px;
            font-weight: 500;
            line-height: 1;
            letter-spacing: -0.02em;
            color: var(--fg-0);
            display: flex;
            align-items: baseline;
            gap: 4px;
            font-variant-numeric: tabular-nums;
        }

        .side-card .value .ccy {
            font-size: 14px;
            color: var(--fg-2);
            font-weight: 400;
        }

        .side-card .value .unit {
            font-family: var(--sans);
            font-size: 11px;
            color: var(--fg-1);
            font-weight: 500;
            margin-left: 2px;
        }

        .side-card .value.pos { color: var(--positive); }
        .side-card .value.neg { color: var(--negative); }

        .side-card .foot {
            margin-top: 12px;
            font-family: var(--mono);
            font-size: 10.5px;
            color: var(--fg-2);
            text-transform: uppercase;
            letter-spacing: 0.06em;
        }

        .side-card .arrow {
            position: absolute;
            top: 14px;
            right: 16px;
            color: var(--fg-3);
            font-size: 14px;
            transition: color .15s, transform .15s;
        }

        .side-card:hover .arrow {
            color: var(--brand);
            transform: translate(2px,-2px);
        }

        /* ================= KPI GRID ================= */
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
        }

        .kpi {
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-radius: var(--radius);
            padding: 16px 18px;
            cursor: pointer;
            transition: border-color .15s, box-shadow .15s, transform .15s;
            position: relative;
            display: flex;
            flex-direction: column;
            min-height: 110px;
            box-shadow: var(--shadow-sm);
        }

        .kpi:hover {
            border-color: var(--line-2);
            box-shadow: var(--shadow);
            transform: translateY(-1px);
        }

        .kpi .label {
            font-family: var(--mono);
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--fg-2);
            margin-bottom: 10px;
            padding-right: 18px;
        }

        .kpi .value {
            font-family: var(--mono);
            font-size: 22px;
            font-weight: 500;
            line-height: 1;
            letter-spacing: -0.015em;
            color: var(--fg-0);
            display: flex;
            align-items: baseline;
            gap: 3px;
            font-variant-numeric: tabular-nums;
        }

        .kpi .value .ccy {
            font-size: 13px;
            color: var(--fg-2);
            font-weight: 400;
        }

        .kpi .value .unit {
            font-family: var(--sans);
            font-size: 10px;
            color: var(--fg-1);
            font-weight: 500;
            margin-left: 2px;
        }

        .kpi .value.pos { color: var(--positive); }
        .kpi .value.neg { color: var(--negative); }

        .kpi .trend {
            margin-top: auto;
            padding-top: 10px;
            font-family: var(--mono);
            font-size: 10.5px;
            color: var(--fg-2);
        }

        .kpi .arrow {
            position: absolute;
            top: 14px;
            right: 14px;
            color: var(--fg-3);
            font-size: 12px;
            transition: color .15s, transform .15s;
        }

        .kpi:hover .arrow {
            color: var(--brand);
            transform: translate(2px,-2px);
        }

        .kpi .indicator {
            margin-top: 8px;
            height: 3px;
            border-radius: 2px;
            background: var(--bg-4);
            position: relative;
            overflow: hidden;
        }

        .kpi .indicator .fill {
            position: absolute;
            inset: 0;
            background: linear-gradient(90deg, var(--brand) 0%, var(--brand-2) 100%);
            transform-origin: left;
        }

        .kpi .indicator .fill.pos {
            background: linear-gradient(90deg, var(--positive) 0%, var(--positive-2) 100%);
        }

        .kpi .indicator .fill.neg {
            background: linear-gradient(90deg, var(--negative) 0%, var(--negative-2) 100%);
        }

        .skel {
            display: inline-block;
            background: linear-gradient(90deg, var(--bg-3) 25%, var(--bg-4) 50%, var(--bg-3) 75%);
            background-size: 200% 100%;
            animation: shimmer 1.4s infinite;
            border-radius: 2px;
            color: transparent !important;
            min-width: 80px;
        }

        @keyframes shimmer {
            0% { background-position: 200% 0; }
            100% { background-position: -200% 0; }
        }

        /* ================= MODAL ================= */
        #endow-modal {
            display: none;
            position: fixed;
            inset: 0;
            background: rgba(15,23,42,0.45);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            z-index: 9999;
            align-items: center;
            justify-content: center;
            padding: 20px;
            opacity: 0;
            transition: opacity .2s;
        }

        #endow-modal.open { opacity: 1; }

        .endow-modal-shell {
            width: 100%;
            max-width: 1700px;
            height: 92vh;
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            overflow: hidden;
            box-shadow: 0 25px 60px rgba(15,23,42,0.25);
            transform: translateY(8px);
            transition: transform .25s ease;
        }

        #endow-modal.open .endow-modal-shell { transform: translateY(0); }

        .endow-modal-head {
            background: var(--bg-2);
            color: var(--fg-0);
            padding: 14px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            flex-shrink: 0;
            border-bottom: 1px solid var(--line);
        }

        .endow-modal-head .title-block .eyebrow {
            font-family: var(--mono);
            font-size: 9.5px;
            font-weight: 600;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: var(--fg-2);
            margin-bottom: 3px;
        }

        .endow-modal-head .title-block .title {
            font-family: var(--sans);
            font-weight: 600;
            font-size: 16px;
            color: var(--fg-0);
            letter-spacing: -0.01em;
        }

        .endow-modal-head .actions {
            display: flex;
            gap: 8px;
            align-items: center;
        }

        .endow-modal-head .search-wrap { position: relative; margin-right: 6px; }

        .endow-modal-head .search-wrap::before {
            content: "⌕";
            position: absolute;
            left: 9px;
            top: 50%;
            transform: translateY(-50%);
            color: var(--fg-2);
            font-size: 13px;
        }

        .endow-modal-head input.search {
            background: var(--bg-1);
            border: 1px solid var(--line);
            color: var(--fg-0);
            padding: 7px 10px 7px 26px;
            font-family: var(--mono);
            font-size: 12px;
            border-radius: 4px;
            width: 240px;
            outline: none;
            transition: border-color .12s, box-shadow .12s;
        }

        .endow-modal-head input.search::placeholder { color: var(--fg-3); }

        .endow-modal-head input.search:focus {
            border-color: var(--brand);
            box-shadow: 0 0 0 3px rgba(37,99,235,0.12);
        }

        .endow-modal-head .btn-action {
            background: var(--bg-1);
            border: 1px solid var(--line);
            color: var(--fg-0);
            font-family: var(--sans);
            font-size: 11.5px;
            font-weight: 500;
            padding: 7px 14px;
            border-radius: 4px;
            cursor: pointer;
            transition: all .12s;
        }

        .endow-modal-head .btn-action:hover {
            background: var(--brand);
            border-color: var(--brand);
            color: #fff;
        }

        .endow-modal-head .btn-close {
            background: var(--bg-1);
            border: 1px solid var(--line);
            color: var(--fg-1);
            width: 30px;
            height: 30px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all .12s;
        }

        .endow-modal-head .btn-close:hover {
            background: var(--negative-2);
            border-color: var(--negative-2);
            color: #fff;
        }

        .endow-modal-body {
            flex: 1 1 auto;
            min-height: 0;
            background: var(--bg-1);
            position: relative;
            overflow: hidden;
            display: flex;
            flex-direction: column;
        }

        #dt {
            flex: 1 1 auto;
            width: 100%;
            min-height: 0;
            display: flex;
            flex-direction: column;
            overflow: hidden;
        }

        #dt .datatable {
            flex: 1 1 auto;
            display: flex;
            flex-direction: column;
            min-height: 0;
        }

        /* ================= DATATABLE OVERRIDES ================= */
        .data-table {
            width: 100% !important;
            min-width: 2200px !important;
            flex: 1 1 auto !important;
            display: flex !important;
            flex-direction: column !important;
            min-height: 0 !important;
            font-family: var(--sans) !important;
            background: var(--bg-1) !important;
            color: var(--fg-0) !important;
        }

        .dt-header {
            flex: 0 0 auto;
            position: sticky;
            top: 0;
            z-index: 5;
            background: var(--bg-2) !important;
            border-bottom: 1px solid var(--line-2) !important;
        }

        .dt-header .dt-cell {
            background: var(--bg-2) !important;
            border-right: 1px solid var(--line) !important;
        }

        .dt-header .dt-cell__content {
            font-family: var(--mono) !important;
            font-size: 9.5px !important;
            font-weight: 600 !important;
            letter-spacing: 0.12em !important;
            text-transform: uppercase !important;
            color: var(--fg-2) !important;
            padding: 11px 12px !important;
        }

        .dt-body {
            flex: 1 1 auto !important;
            overflow: auto !important;
            min-height: 0 !important;
            background: var(--bg-1) !important;
        }

        .dt-scrollable {
            width: 100% !important;
            flex: 1 1 auto !important;
            overflow: auto !important;
            min-height: 0 !important;
            scrollbar-gutter: stable both-edges;
            background: var(--bg-1) !important;
        }

        .dt-scrollable::-webkit-scrollbar {
            width: 12px;
            height: 12px;
        }

        .dt-scrollable::-webkit-scrollbar-track {
            background: var(--bg-1);
            border-left: 1px solid var(--line);
        }

        .dt-scrollable::-webkit-scrollbar-thumb {
            background: var(--bg-4);
            border: 3px solid var(--bg-1);
            border-radius: 8px;
        }

        .dt-scrollable::-webkit-scrollbar-thumb:hover { background: var(--fg-3); }

        .dt-row { background: var(--bg-1) !important; }

        .dt-row:hover, .dt-row:hover .dt-cell {
            background: var(--bg-2) !important;
        }

        .dt-row.dt-row--highlight,
        .dt-row.dt-row--highlight .dt-cell {
            background: var(--bg-3) !important;
        }

        .dt-cell {
            background: var(--bg-1) !important;
            border-right: 1px solid var(--line) !important;
            border-bottom: 1px solid var(--line) !important;
            color: var(--fg-0) !important;
        }

        .dt-cell__content {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-family: var(--sans) !important;
            font-size: 12.5px !important;
            color: var(--fg-0) !important;
            padding: 9px 12px !important;
        }

        .dt-cell--col-2 .dt-cell__content,
        .dt-cell--col-3 .dt-cell__content,
        .dt-cell--col-4 .dt-cell__content,
        .dt-cell--col-5 .dt-cell__content,
        .dt-cell--col-8 .dt-cell__content,
        .dt-cell--col-9 .dt-cell__content {
            font-family: var(--mono) !important;
            font-size: 12px !important;
            font-variant-numeric: tabular-nums;
        }

        .dt-row { height: 38px !important; }

        .dt-group-l1 {
            font-family: var(--sans) !important;
            font-weight: 600 !important;
            color: var(--brand) !important;
            font-size: 13px !important;
            letter-spacing: -0.005em !important;
        }

        .dt-group-l2 {
            font-family: var(--sans) !important;
            font-weight: 600 !important;
            color: var(--fg-0) !important;
            font-size: 12.5px !important;
        }

        .dt-row-filter,
        .dt-row-filter .dt-cell {
            background: var(--bg-2) !important;
        }

        .dt-row-filter .dt-cell__content input {
            background: var(--bg-1) !important;
            border: 1px solid var(--line) !important;
            color: var(--fg-0) !important;
            font-family: var(--mono) !important;
            font-size: 11px !important;
            border-radius: 3px !important;
            padding: 4px 6px !important;
        }

        .dt-row-filter .dt-cell__content input:focus {
            border-color: var(--brand) !important;
            outline: none !important;
            box-shadow: 0 0 0 2px rgba(37,99,235,0.12) !important;
        }

        .dt-tree-node__toggle {
            color: var(--fg-2) !important;
        }

        .endow-loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100%;
            gap: 16px;
            color: var(--fg-1);
            background: var(--bg-1);
        }

        .endow-loading .spinner {
            width: 32px;
            height: 32px;
            border: 2px solid var(--line-2);
            border-top-color: var(--brand);
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
        }

        @keyframes spin { to { transform: rotate(360deg); } }

        .endow-loading .label {
            font-family: var(--mono);
            font-size: 11.5px;
            color: var(--fg-2);
            letter-spacing: 0.06em;
            text-transform: uppercase;
        }

        .endow-empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100%;
            gap: 8px;
            color: var(--fg-2);
        }

        .endow-empty .glyph {
            font-size: 40px;
            color: var(--fg-3);
        }

        .endow-empty .msg {
            font-family: var(--sans);
            font-weight: 500;
            font-size: 15px;
            color: var(--fg-0);
        }

        .endow-empty .sub {
            font-family: var(--mono);
            font-size: 11px;
            color: var(--fg-2);
        }

        /* ================= STATUS BAR ================= */
        .endow-statusbar {
            margin: 0;
            padding: 8px 24px;
            background: var(--bg-1);
            border-top: 1px solid var(--line);
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-family: var(--mono);
            font-size: 10px;
            color: var(--fg-2);
            text-transform: uppercase;
            letter-spacing: 0.08em;
        }

        .endow-statusbar .left,
        .endow-statusbar .right {
            display: flex;
            gap: 18px;
            align-items: center;
        }

        .endow-statusbar .dot {
            display: inline-block;
            width: 6px;
            height: 6px;
            border-radius: 50%;
            margin-right: 6px;
            vertical-align: middle;
        }

        .endow-statusbar .dot.green { background: var(--positive-2); }
        .endow-statusbar .dot.amber { background: var(--neutral); }

        /* ================= RESPONSIVE ================= */
        @media (max-width: 1180px) {
            .headline-row { grid-template-columns: 1fr 1fr; }
            .aum-card { grid-column: 1 / -1; }
            .kpi-grid { grid-template-columns: repeat(2, 1fr); }
        }

        @media (max-width: 720px) {
            .endow-topbar { flex-direction: column; align-items: flex-start; gap: 12px; }
            .endow-topbar .live-strip { width: 100%; gap: 18px; flex-wrap: wrap; }
            .endow-content { padding: 14px 16px 24px; }
            .headline-row { grid-template-columns: 1fr; }
            .aum-card .value { font-size: 32px; }
            .aum-card .value .ccy { font-size: 16px; }
            .kpi-grid { grid-template-columns: 1fr; }
        }

    `).appendTo('head');


    // ============================================================
    //  PAGE
    // ============================================================
    const page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Endowment Dashboard',
        single_column: true
    });


    // ================= FILTERS =================

    // Helper: returns true if the given date is the last day of its month.
    function isMonthEnd(date) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const next = new Date(d);
        next.setDate(d.getDate() + 1);
        return next.getDate() === 1;
    }

    // Helper: snap any date back to the last day of its current month
    function snapToMonthEnd(date) {
        const d = new Date(date);
        return new Date(d.getFullYear(), d.getMonth() + 1, 0);
    }

    // Format a Date object as YYYY-MM-DD
    function ymd(date) {
        const d = new Date(date);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    // Restrict a Frappe Date field to month-end dates only.
    // Frappe uses air-datepicker, which is created lazily on first focus.
    //
    // Strategy:
    //   1. Visually grey-out non-month-end day cells (CSS class on cells)
    //   2. Re-apply the class ONLY when the user navigates months/years
    //      (delegated click on nav arrows + nav title)
    //   3. Intercept actual selection by hooking the picker's onSelect
    //      and snapping any non-month-end pick to the month's last day.
    //
    // We intentionally do NOT use a MutationObserver — it caused the page
    // to hang on Edge because air-datepicker mutates the DOM heavily during
    // animations and the observer fired hundreds of times per second.
    function restrictToMonthEnds(field) {

        const $input = field.$input;
        if (!$input || !$input.length) return;

        // Inject CSS once
        if (!document.getElementById('endow-datepicker-style')) {
            $('<style id="endow-datepicker-style">').text(`
                .datepicker--cell.month-end-faded {
                    color: #cbd5e1 !important;
                    opacity: 0.4 !important;
                }
                .datepicker--cell.month-end-faded:hover {
                    background: transparent !important;
                    color: #cbd5e1 !important;
                }
            `).appendTo('head');
        }

        // Apply a "faded" class to non-month-end day cells. Purely visual —
        // the actual click prevention is handled by the onSelect hook below.
        const fadeNonMonthEndCells = () => {
            const cells = document.querySelectorAll('.datepicker--cell.-day-');
            for (let i = 0; i < cells.length; i++) {
                const cell = cells[i];
                const yr = parseInt(cell.getAttribute('data-year'), 10);
                const mo = parseInt(cell.getAttribute('data-month'), 10);
                const dy = parseInt(cell.getAttribute('data-date'), 10);
                if (isNaN(yr) || isNaN(mo) || isNaN(dy)) continue;
                const cellDate = new Date(yr, mo, dy);
                const isEnd = isMonthEnd(cellDate);
                if (!isEnd && !cell.classList.contains('month-end-faded')) {
                    cell.classList.add('month-end-faded');
                } else if (isEnd && cell.classList.contains('month-end-faded')) {
                    cell.classList.remove('month-end-faded');
                }
            }
        };

        // Snap any non-month-end value back to month-end
        const snapValueIfNeeded = () => {
            const cur = field.get_value();
            if (!cur) return;
            const d = new Date(cur);
            if (isNaN(d)) return;
            if (!isMonthEnd(d)) {
                field.set_value(ymd(snapToMonthEnd(d)));
            }
        };

        // Find the open calendar belonging to this input
        const findOpenCalendar = () => {
            const candidates = document.querySelectorAll(
                '.datepicker, .datepickers-container .datepicker'
            );
            for (const c of candidates) {
                if (c.offsetParent !== null) return c;
            }
            return null;
        };

        // Hook the air-datepicker instance's onSelect so we can intercept
        // any actual selection and snap to month-end.
        const tryHookPicker = () => {
            const dp = $input.data('datepicker');
            if (!dp || !dp.opts) return false;
            if (dp._monthEndHooked) return true;

            const userOnSelect = dp.opts.onSelect;
            dp.opts.onSelect = function (formattedDate, date, instance) {
                if (date && !isMonthEnd(date)) {
                    // User clicked a non-month-end day — snap it
                    const snapped = snapToMonthEnd(date);
                    field.set_value(ymd(snapped));
                    // Also tell the picker to reflect the snapped date
                    try {
                        if (typeof instance.selectDate === 'function') {
                            instance.selectDate(snapped);
                        }
                    } catch (e) { /* noop */ }
                }
                if (typeof userOnSelect === 'function') {
                    return userOnSelect.apply(this, arguments);
                }
            };
            dp._monthEndHooked = true;
            return true;
        };

        // Snap default value first
        snapValueIfNeeded();

        let calendarBound = false;

        // When the user focuses the input, the picker is built/shown.
        // We do three light-weight things:
        //   - hook onSelect (once)
        //   - fade non-month-end cells now and after a couple of frames
        //   - bind delegated click handlers on nav arrows / title
        $input.on('focus click', () => {

            // Hook the picker — retry briefly until it exists
            if (!tryHookPicker()) {
                let tries = 0;
                const t = setInterval(() => {
                    if (tryHookPicker() || ++tries > 30) clearInterval(t);
                }, 60);
            }

            // Fade cells now and shortly after (covers initial render and
            // air-datepicker's open-animation re-render)
            fadeNonMonthEndCells();
            setTimeout(fadeNonMonthEndCells, 60);
            setTimeout(fadeNonMonthEndCells, 200);

            // Bind nav-click handler ONCE per calendar instance.
            // This re-fades cells after the user clicks ‹ / › / month / year.
            // We do NOT use MutationObserver — that hung the page.
            if (!calendarBound) {
                const cal = findOpenCalendar();
                if (cal && !cal._monthEndNavBound) {
                    cal._monthEndNavBound = true;
                    cal.addEventListener('click', (e) => {
                        const target = e.target.closest(
                            '.datepicker--nav-action, .datepicker--nav-title'
                        );
                        if (target) {
                            // air-datepicker re-renders synchronously, but
                            // some transitions take a frame — re-apply twice.
                            setTimeout(fadeNonMonthEndCells, 0);
                            setTimeout(fadeNonMonthEndCells, 50);
                            setTimeout(fadeNonMonthEndCells, 150);
                        }
                    }, true);
                    calendarBound = true;
                }
            }
        });

        // Snap on typed input / blur
        $input.on('change blur', () => {
            snapValueIfNeeded();
        });
    }

    const start_date = page.add_field({
        label: 'Start Date',
        fieldtype: 'Date',
        default: '2025-03-31'
    });

    const end_date = page.add_field({
        label: 'End Date',
        fieldtype: 'Date',
        default: '2026-03-31'
    });

    // Apply month-end-only restriction
    restrictToMonthEnds(start_date);
    restrictToMonthEnds(end_date);

    const fund_name = page.add_field({
        fieldname: "fund_name",
        label: "Fund Name",
        fieldtype: "MultiSelectList",
        reqd: 1,
        options: "fund name",
        get_data: function(txt) {
            return frappe.call({
                method: "frappe.desk.search.search_link",
                args: {
                    doctype: "fund name",
                    txt: txt,
                    page_length: 20,
                    filters: {},
                    ignore_user_permissions: 0
                }
            }).then(r => r.message || []);
        }
    });

    const sub_cat = page.add_field({
        fieldname: "sub_cat",
        label: "Sub Category",
        fieldtype: "MultiSelectList",
        options: "sub category",
        get_data: function(txt) {
            return frappe.call({
                method: "frappe.desk.search.search_link",
                args: {
                    doctype: "sub category",
                    txt: txt,
                    page_length: 20
                }
            }).then(r => r.message || []);
        }
    });

    const refresh_btn = page.add_field({ fieldtype: 'Button' });
    refresh_btn.$input.addClass('btn-refresh').text('Apply');


    // ============================================================
    //  LAYOUT
    // ============================================================
    page.main.append(`
        <div class="endow-wrap">

            

            <div class="endow-content">

                <div class="section-title">
                    <div class="lhs">Portfolio Overview</div>
                    <div class="rhs">Mark-to-market values</div>
                </div>

                <div class="headline-row" id="headline-row"></div>

                <div class="section-title">
                    <div class="lhs">Performance &amp; Returns</div>
                    <div class="rhs">Click any tile to drill down</div>
                </div>

                <div class="kpi-grid" id="kpi-grid"></div>

            </div>

            <div class="endow-statusbar">
                <div class="left">
                    <span><span class="dot green"></span>API Connected</span>
                    <span id="status-records">— records</span>
                </div>
                <div class="right">
                    <span>Endowments Module · v1.0</span>
                    <span id="status-time">—</span>
                </div>
            </div>

        </div>

        <div id="endow-modal">
            <div class="endow-modal-shell">
                <div class="endow-modal-head">
                    <div class="title-block">
                        <div class="eyebrow">Drilldown · Detail View</div>
                        <div class="title" id="modal-title">— select a metric —</div>
                    </div>
                    <div class="actions">
                        <div class="search-wrap">
                            <input id="searchBox" class="search" placeholder="Filter rows…">
                        </div>
                        <button id="exportBtn" class="btn-action">Export</button>
                        <button id="closeModal" class="btn-close" title="Close (Esc)">×</button>
                    </div>
                </div>
                <div class="endow-modal-body">
                    <div id="dt"></div>
                </div>
            </div>
        </div>
    `);

    const headlineRow = page.main.find('#headline-row');
    const kpiGrid = page.main.find('#kpi-grid');


    // ============================================================
    //  HELPERS
    // ============================================================
    function fmt(v) {
        return parseFloat(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    }

    function formatNumber(num) {
        return parseFloat(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    }

    function pct(v) {
        const n = parseFloat(v || 0);
        return n.toFixed(2);
    }

    function signClass(v) {
        const n = parseFloat(v || 0);
        if (n > 0) return 'pos';
        if (n < 0) return 'neg';
        return '';
    }


    // ============================================================
    //  MODAL
    // ============================================================
    function openModal(metricLabel) {
        const m = document.getElementById("endow-modal");
        m.style.display = "flex";
        page.main.find('#modal-title').text(metricLabel || 'Detail View');
        requestAnimationFrame(() => m.classList.add('open'));
    }

    function closeModal() {
        const m = document.getElementById("endow-modal");
        m.classList.remove('open');
        setTimeout(() => { m.style.display = "none"; }, 200);
    }

    $(document).on("click", "#closeModal", closeModal);
    $(document).on("click", "#endow-modal", function(e) {
        if (e.target.id === "endow-modal") closeModal();
    });
    $(document).on("keydown", function(e) {
        if (e.key === "Escape") closeModal();
    });


    // ============================================================
    //  CARD BUILDERS
    // ============================================================
    function makeAumCard(t) {
        const $el = $(`
            <div class="aum-card">
                <div class="label">
                    Closing Value · AUM
                    <span class="badge">PRIMARY</span>
                </div>
                <div class="value">
                    <span class="ccy">₹</span>${fmt(t.closing_value)}
                    <span class="unit">Cr</span>
                </div>
                <div class="meta">
                    <span>Mark-to-market</span>
                    <span class="delta ${signClass(t.total_return)}">
                        ${fmt(t.total_return)} Cr return
                    </span>
                </div>
            </div>
        `);
        $el.on('click', () => loadDrilldown('closing', 'Closing Value · AUM'));
        return $el;
    }

    function makeSideCard({ label, value, unit, signed, foot, metric, metricLabel }) {
        const $el = $(`
            <div class="side-card">
                <span class="arrow">↗</span>
                <div>
                    <div class="label">${label}</div>
                    <div class="value ${signed || ''}">
                        <span class="ccy">₹</span>${value}
                        <span class="unit">${unit}</span>
                    </div>
                </div>
                <div class="foot">${foot}</div>
            </div>
        `);
        $el.on('click', () => loadDrilldown(metric, metricLabel || label));
        return $el;
    }

    function makeKpi({ label, value, unit, currency, signed, trend, indicator, metric }) {
        const valueHtml = `
            <div class="value ${signed || ''}">
                ${currency ? '<span class="ccy">₹</span>' : ''}${value}<span class="unit">${unit || ''}</span>
            </div>
        `;
        const indicatorHtml = indicator
            ? `<div class="indicator"><div class="fill ${signed || ''}" style="transform: scaleX(${indicator})"></div></div>`
            : '';
        const $el = $(`
            <div class="kpi">
                <span class="arrow">↗</span>
                <div class="label">${label}</div>
                ${valueHtml}
                ${indicatorHtml}
                ${trend ? `<div class="trend">${trend}</div>` : ''}
            </div>
        `);
        $el.on('click', () => loadDrilldown(metric, label));
        return $el;
    }


    // ============================================================
    //  SKELETON
    // ============================================================
    function renderSkeletons() {
        headlineRow.empty();
        kpiGrid.empty();

        headlineRow.append(`
            <div class="aum-card">
                <div class="label">Closing Value · AUM</div>
                <div class="value"><span class="skel" style="min-width:220px;height:38px;">0</span></div>
                <div class="meta"><span class="skel">loading</span></div>
            </div>
            <div class="side-card">
                <div class="label">Total Investment</div>
                <div class="value"><span class="skel" style="min-width:140px;height:24px;">0</span></div>
            </div>
            <div class="side-card">
                <div class="label">Total Return</div>
                <div class="value"><span class="skel" style="min-width:140px;height:24px;">0</span></div>
            </div>
        `);

        for (let i = 0; i < 8; i++) {
            kpiGrid.append(`
                <div class="kpi">
                    <div class="label"><span class="skel">Loading</span></div>
                    <div class="value"><span class="skel" style="min-width:100px;height:18px;">0</span></div>
                </div>
            `);
        }
    }


    // ============================================================
    //  LOAD CARDS
    // ============================================================
    function refreshCards() {

        const sd = start_date.get_value() || '—';
        const ed = end_date.get_value() || '—';
        page.main.find('#meta-period').text(`${sd} → ${ed}`);

        renderSkeletons();

        frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_transaction_totals",
            args: {
                start_date: start_date.get_value(),
                end_date: end_date.get_value(),
                fund_name: fund_name.get_value(),
                sub_cat: sub_cat.get_value()
            },
            callback: r => {
                const t = r.message || {};

                headlineRow.empty();
                headlineRow.append(makeAumCard(t));

                headlineRow.append(makeSideCard({
                    label: 'Total Investment',
                    value: fmt(t.total_investment),
                    unit: 'Cr',
                    foot: 'Capital deployed',
                    metric: 'total_investment',
                    metricLabel: 'Total Investment'
                }));

                headlineRow.append(makeSideCard({
                    label: 'Total Return',
                    value: fmt(t.total_return),
                    unit: 'Cr',
                    signed: signClass(t.total_return),
                    foot: 'Realised + unrealised',
                    metric: 'total',
                    metricLabel: 'Total Return'
                }));

                kpiGrid.empty();

                const xirrInd = Math.min(Math.abs(parseFloat(t.xirr_percent || 0)) / 20, 1);
                const ptInd = Math.min(Math.abs(parseFloat(t.pre_tax_return_pct || 0)) / 20, 1);

                kpiGrid.append(makeKpi({
                    label: 'Average Investment',
                    value: fmt(t.avg_investment),
                    unit: 'Cr',
                    currency: true,
                    metric: 'avg',
                    trend: 'Time-weighted average'
                }));

                kpiGrid.append(makeKpi({
                    label: 'XIRR',
                    value: pct(t.xirr_percent),
                    unit: '%',
                    signed: signClass(t.xirr_percent),
                    metric: 'xirr',
                    trend: 'Annualised return',
                    indicator: xirrInd
                }));

                kpiGrid.append(makeKpi({
                    label: 'XIRR Value',
                    value: fmt(t.xirr),
                    unit: 'Cr',
                    currency: true,
                    signed: signClass(t.xirr),
                    metric: 'xirr_value',
                    trend: 'Cash-flow weighted'
                }));

                kpiGrid.append(makeKpi({
                    label: 'Pre-Tax Return',
                    value: pct(t.pre_tax_return_pct),
                    unit: '%',
                    signed: signClass(t.pre_tax_return_pct),
                    metric: 'pretax',
                    trend: 'Gross of tax',
                    indicator: ptInd
                }));

                kpiGrid.append(makeKpi({
                    label: 'Pre-Tax Value',
                    value: fmt(t.pre_tax_return),
                    unit: 'Cr',
                    currency: true,
                    signed: signClass(t.pre_tax_return),
                    metric: 'pretax_value',
                    trend: 'Absolute return'
                }));

                kpiGrid.append(makeKpi({
                    label: 'Net Flow (Signed)',
                    value: fmt(t.value_with_sign),
                    unit: 'Cr',
                    currency: true,
                    metric: 'value_with_sign',
                    trend: 'Inflow / outflow basis'
                }));

                kpiGrid.append(makeKpi({
                    label: 'Capital Deployed',
                    value: fmt(t.total_investment),
                    unit: 'Cr',
                    currency: true,
                    metric: 'total_investment',
                    trend: 'Total invested capital'
                }));

                kpiGrid.append(makeKpi({
                    label: 'Realised Position',
                    value: fmt(t.total_return),
                    unit: 'Cr',
                    currency: true,
                    signed: signClass(t.total_return),
                    metric: 'total',
                    trend: 'Cumulative return'
                }));

                const now = new Date().toLocaleTimeString('en-IN');
                page.main.find('#meta-sync').text(now);
                page.main.find('#status-time').text(now);
            }
        });
    }

    refresh_btn.$input.on('click', refreshCards);


    // ============================================================
    //  DRILLDOWN
    // ============================================================
    function loadDrilldown(metric, metricLabel) {
        openModal(metricLabel);

        document.getElementById("endow-modal").querySelector('.endow-modal-body').innerHTML = `
            <div class="endow-loading">
                <div class="spinner"></div>
                <div class="label">Fetching positions…</div>
            </div>
        `;

        frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_closing_rows",
            args: {
                start_date: start_date.get_value(),
                end_date: end_date.get_value(),
                fund_name: fund_name.get_value(),
                sub_cat: sub_cat.get_value(),
                metric: metric
            },
            callback: r => {
                const body = document.getElementById("endow-modal").querySelector('.endow-modal-body');

                if (!r.message || r.message.length === 0) {
                    body.innerHTML = `
                        <div class="endow-empty">
                            <div class="glyph">∅</div>
                            <div class="msg">No entries match this view</div>
                            <div class="sub">Try adjusting the date range or filters.</div>
                        </div>
                    `;
                    page.main.find('#status-records').text('0 records');
                    return;
                }

                page.main.find('#status-records').text(`${r.message.length} records`);

                body.innerHTML = `<div id="dt"></div>`;
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => renderTable(r.message));
                });
            }
        });
    }


    // ============================================================
    //  TABLE
    // ============================================================
    let currentDt = null;

    function computeTableHeight() {
        const body = document.querySelector('#endow-modal .endow-modal-body');
        if (!body) return 600;
        return body.clientHeight || 600;
    }

    function renderTable(rows) {

        const columns = [
            {
                name: "Fund / Sub-Category",
                id: "fund_name",
                width: 320,
                format: (value, row) => {
                    const r = rows[row.rowIndex];
                    if (r?.indent === 0) return `<span class="dt-group-l1">${value}</span>`;
                    if (r?.indent === 1) return `<span class="dt-group-l2">${value}</span>`;
                    return value || "";
                }
            },
            { name: "Entity",         id: "entity",                width: 130 },
            {
                name: "Closing",      id: "closing_value",         width: 200, align: "right",
                format: v => v ? `₹ ${formatNumber(v)}` : ""
            },
            {
                name: "Avg Investment", id: "avg_investment",      width: 200, align: "right",
                format: v => v ? `₹ ${formatNumber(v)}` : ""
            },
            {
                name: "XIRR %",       id: "xirr_percent",          width: 110, align: "right",
                format: v => v ? `${parseFloat(v).toFixed(2)} %` : ""
            },
            {
                name: "Pre-Tax %",    id: "pre_tax_return_pct",    width: 130, align: "right",
                format: v => v ? `${parseFloat(v).toFixed(2)} %` : ""
            },
            { name: "Date",           id: "transaction_date",      width: 120 },
            { name: "Type",           id: "transaction_type",      width: 130 },
            {
                name: "Quantity",     id: "quantity_with_sign",    width: 140, align: "right",
                format: v => v ? formatNumber(v) : ""
            },
            {
                name: "Value (Signed)", id: "value_with_sign",     width: 200, align: "right",
                format: v => v ? `₹ ${formatNumber(v)}` : ""
            }
        ];

        const host = document.getElementById("dt");
        const totalH = computeTableHeight();
        host.style.height = totalH + "px";

        const dt = new frappe.DataTable("#dt", {
            columns: columns,
            data: rows,
            treeView: true,
            layout: "fixed",
            inlineFilters: true,
            noDataMessage: "No Data"
        });

        currentDt = dt;

        setTimeout(() => {
            dt.rowmanager.collapseAllNodes();
            try { dt.style.setBodyStyle(); } catch (e) { /* noop */ }
        }, 100);

        $("#searchBox").off("input").on("input", function() {
            const val = $(this).val();
            dt.datamanager.setFilter(val);
        });
    }

    let resizeRaf = null;
    window.addEventListener("resize", () => {
        if (!currentDt) return;
        const modal = document.getElementById("endow-modal");
        if (!modal || modal.style.display !== "flex") return;
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
            const host = document.getElementById("dt");
            if (host) host.style.height = computeTableHeight() + "px";
            try { currentDt.style.setBodyStyle(); } catch (e) { /* noop */ }
        });
    });


    // ============================================================
    //  INIT
    // ============================================================
    refreshCards();

};
