frappe.pages['endowment-dashboard'].on_page_load = function(wrapper) {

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
        [data-page-route="endowment-dashboard"] .layout-main-section {
            background: var(--bg-0);
            padding: 0 !important;
            color: var(--fg-0);
            font-family: var(--sans);
        }

        [data-page-route="endowment-dashboard"] .page-head {
            background: var(--bg-1) !important;
            border-bottom: 1px solid var(--line) !important;
        }

        [data-page-route="endowment-dashboard"] .page-head .title-area,
        [data-page-route="endowment-dashboard"] .page-head .page-title {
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

        /* ================= FILTER BAR =================
           All filters render in ONE row.

           Important: we deliberately do NOT use overflow-x:auto on the
           filter bar — that would clip the MultiSelectList dropdown
           popups (which render below their inputs). On viewports too
           narrow to fit all filters, the row overflows; the page itself
           handles horizontal scroll if needed. */
        [data-page-route="endowment-dashboard"] .page-head .page-form,
        [data-page-route="endowment-dashboard"] .page-form {
            background: var(--bg-1) !important;
            border: none !important;
            border-bottom: 1px solid var(--line) !important;
            border-radius: 0 !important;
            padding: 12px 24px !important;
            margin: 0 !important;
            display: flex !important;
            /* wrap: with the portal sidebar the fixed-width filters are wider
               than the row, and nowrap pushed Apply off the right edge */
            flex-wrap: wrap !important;
            gap: 10px !important;
            align-items: flex-end !important;
            box-shadow: none !important;
            overflow: visible !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control {
            margin: 0 !important;
            flex: 0 0 135px;          /* fixed compact width — no grow, no shrink */
            min-width: 135px;
            max-width: 135px;
            display: flex !important;
            flex-direction: column !important;
            position: relative !important;  /* anchor for the dropdown popup */
        }

        /* Date fields can be a touch narrower since DD-MM-YYYY is short */
        [data-page-route="endowment-dashboard"] .page-form .frappe-control[data-fieldtype="Date"] {
            flex: 0 0 120px;
            min-width: 120px;
            max-width: 120px;
        }

        /* ----- MultiSelectList dropdown popup =====
           Frappe renders the autocomplete dropdown as a child of the
           field's wrapper. With the compact field width, the dropdown
           inherits 135px which is too narrow to read. Force a wider
           popup that breaks out of the field's bounds. */
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete > ul {
            min-width: 240px !important;
            max-width: 360px !important;
            z-index: 1000 !important;
            background: var(--bg-1) !important;
            border: 1px solid var(--line-2) !important;
            border-radius: 4px !important;
            box-shadow: var(--shadow-lg, 0 10px 30px rgba(15,23,42,0.12)) !important;
            font-family: var(--mono) !important;
            font-size: 12px !important;
            padding: 4px !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete > ul > li {
            padding: 6px 10px !important;
            border-radius: 3px !important;
            color: var(--fg-0) !important;
            cursor: pointer;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete > ul > li:hover,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete > ul > li[aria-selected="true"] {
            background: var(--brand-soft) !important;
            color: var(--brand-2) !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete mark {
            background: transparent !important;
            color: var(--brand) !important;
            font-weight: 700 !important;
            text-decoration: none !important;
        }

        /* ----- Custom "Select All" button, injected into MultiSelectList
           dropdowns next to the existing "Clear All" button. Uses Frappe's
           own .btn .btn-xs classes to inherit geometry, then we override
           only the colors here. */
        button.endow-select-all-btn,
        .endow-select-all-btn {
            background: #2563eb !important;
            background-color: #2563eb !important;
            color: #ffffff !important;
            border: 1px solid #2563eb !important;
            transition: background .12s, transform .1s !important;
        }
        button.endow-select-all-btn:hover,
        .endow-select-all-btn:hover,
        button.endow-select-all-btn:focus,
        .endow-select-all-btn:focus {
            background: #1d4ed8 !important;
            background-color: #1d4ed8 !important;
            border-color: #1d4ed8 !important;
            color: #ffffff !important;
            box-shadow: none !important;
            outline: none !important;
        }
        button.endow-select-all-btn:active,
        .endow-select-all-btn:active {
            transform: translateY(1px);
            background-color: #1e40af !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .control-label,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control [data-fieldname] > label,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control label {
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

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .control-input,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .control-input-wrapper {
            width: 100% !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control input.input-with-feedback,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .form-control,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete > input {
            border: 1px solid var(--line) !important;
            border-radius: 4px !important;
            background: var(--bg-1) !important;
            font-family: var(--mono) !important;
            font-size: 11.5px !important;
            color: var(--fg-0) !important;
            padding: 6px 8px !important;
            height: auto !important;
            min-height: 32px !important;
            width: 100% !important;
            box-shadow: var(--shadow-sm) !important;
            transition: border-color .12s, box-shadow .12s;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control input.input-with-feedback:focus,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .form-control:focus,
        [data-page-route="endowment-dashboard"] .page-form .frappe-control .awesomplete > input:focus {
            border-color: var(--brand) !important;
            background: var(--bg-1) !important;
            box-shadow: 0 0 0 3px rgba(37,99,235,0.12) !important;
            outline: none !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .form-tagsinput {
            border: 1px solid var(--line) !important;
            background: var(--bg-1) !important;
            border-radius: 4px !important;
            min-height: 32px !important;
            padding: 2px 5px !important;
            box-shadow: var(--shadow-sm) !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control .form-tagsinput .tagsinput-tag {
            background: var(--brand-soft) !important;
            color: var(--brand-2) !important;
            border: 1px solid rgba(37,99,235,0.2) !important;
            border-radius: 3px !important;
            font-family: var(--mono) !important;
            font-size: 10.5px !important;
            font-weight: 500 !important;
            padding: 2px 6px !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .frappe-control[data-fieldtype="Button"] {
            flex: 0 0 auto;
            min-width: 0;
        }

        [data-page-route="endowment-dashboard"] .page-form .btn-refresh {
            background: var(--brand) !important;
            color: #fff !important;
            border: 1px solid var(--brand) !important;
            border-radius: 4px !important;
            font-family: var(--sans) !important;
            font-size: 11px !important;
            font-weight: 600 !important;
            letter-spacing: 0.04em !important;
            text-transform: none !important;
            padding: 6px 16px !important;
            height: auto !important;
            min-height: 32px !important;
            white-space: nowrap !important;
            cursor: pointer;
            transition: background .12s, transform .1s;
        }

        [data-page-route="endowment-dashboard"] .page-form .btn-refresh:hover {
            background: var(--brand-2) !important;
            border-color: var(--brand-2) !important;
        }

        [data-page-route="endowment-dashboard"] .page-form .btn-refresh:active { transform: translateY(1px); }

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
            /* 5-card layout: wide AUM card + 4 return cards */
            grid-template-columns: minmax(300px, 1.5fr) repeat(4, 1fr);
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
            /* Reduced from 44px to balance against the 3 narrower KPI
               cards next to it in the 4-card headline row */
            font-size: 36px;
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
            font-size: 20px;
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

        /* New headline card with foot row showing vs Bench / alpha bps.
           Used in Performance view's Portfolio Overview. Visually similar
           to .side-card but with an extra row at the bottom. */
        .kpi-card-perf {
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-radius: var(--radius);
            padding: 18px 20px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            box-shadow: var(--shadow-sm);
            transition: border-color .15s, box-shadow .15s;
        }
        .kpi-card-perf:hover {
            border-color: var(--line-2);
            box-shadow: var(--shadow);
        }
        .kpi-card-perf .label {
            font-family: var(--mono);
            font-size: 10px;
            font-weight: 600;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--fg-2);
            margin-bottom: 12px;
        }
        .kpi-card-perf .value {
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
        .kpi-card-perf .value.pos { color: var(--positive); }
        .kpi-card-perf .value.neg { color: var(--negative); }
        .kpi-card-perf .value .unit {
            font-family: var(--sans);
            font-size: 11px;
            color: var(--fg-1);
            font-weight: 500;
            margin-left: 2px;
        }
        .kpi-card-perf .foot {
            margin-top: 12px;
            font-family: var(--mono);
            font-size: 10.5px;
            color: var(--fg-2);
            text-transform: uppercase;
            letter-spacing: 0.06em;
            display: flex;
            gap: 10px;
            align-items: center;
            flex-wrap: wrap;
        }
        .kpi-card-perf .foot .vs {
            padding: 1px 6px;
            border-radius: 3px;
            background: var(--bg-3);
            color: var(--fg-1);
            font-size: 10px;
            letter-spacing: 0.06em;
        }
        .kpi-card-perf .foot .alpha.pos { color: var(--positive); }
        .kpi-card-perf .foot .alpha.neg { color: var(--negative); }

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

        .endow-modal-head .crores-toggle {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            margin-right: 6px;
            padding: 7px 12px;
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-radius: 4px;
            font-family: var(--sans);
            font-size: 11.5px;
            font-weight: 500;
            color: var(--fg-0);
            cursor: pointer;
            user-select: none;
            white-space: nowrap;
            transition: all .12s;
        }
        .endow-modal-head .crores-toggle:hover { border-color: var(--brand); }
        .endow-modal-head .crores-toggle input { cursor: pointer; margin: 0; accent-color: var(--brand); }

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
            scrollbar-gutter: stable; /* end edge only: 'both-edges' shifted body columns right of the header */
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

        /* ----- TOTAL row, appended by backend with _is_total = 1.
           Tagged via .endow-total-row class after DataTable renders.
           Sticky to the bottom of the scroll container so totals stay
           visible as the user scrolls through detail rows. */
        .dt-row.endow-total-row {
            position: sticky !important;
            bottom: 0 !important;
            z-index: 5 !important;
        }
        /* Colour the cells, not the row: the row is wider than its cells, so a
           row-level background/border ran past the last column. */
        .dt-row.endow-total-row { background: transparent !important; }
        .dt-row.endow-total-row .dt-cell,
        .dt-row.endow-total-row .dt-cell__content {
            background: var(--brand-soft, #eff6ff) !important;
            color: var(--brand-2, #1d4ed8) !important;
            font-family: var(--mono) !important;
            font-weight: 700 !important;
        }
        .dt-row.endow-total-row .dt-cell { border-top: 2px solid var(--brand, #2563eb) !important; }
        .dt-row.endow-total-row:hover,
        .dt-row.endow-total-row:hover .dt-cell {
            background: var(--brand-soft, #eff6ff) !important;
        }

        /* Inline span used inside the TOTAL row's first cell. The Σ glyph
           and bold mono treatment make the row read as a footer summary. */
        .dt-grand-total {
            color: var(--brand-2, #1d4ed8) !important;
            font-weight: 700 !important;
            font-family: var(--mono) !important;
            letter-spacing: 0.02em !important;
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

        /* col-0 is the serial-number column, so the money / % / quantity
           columns are 3, 4, 5, 6, 9 and 10 */
        .dt-cell--col-3 .dt-cell__content,
        .dt-cell--col-4 .dt-cell__content,
        .dt-cell--col-5 .dt-cell__content,
        .dt-cell--col-6 .dt-cell__content,
        .dt-cell--col-9 .dt-cell__content,
        .dt-cell--col-10 .dt-cell__content {
            font-family: var(--mono) !important;
            font-size: 12px !important;
            font-variant-numeric: tabular-nums;
        }

        .dt-row { height: 32px !important; }

        /* Serial-number column: wide enough for 4-5 digit row numbers
           (they were cut to "150..."). Same width on header and body cells,
           so the columns stay aligned. */
        #dt .dt-cell--col-0 { width: 88px !important; min-width: 88px !important; max-width: 88px !important; }
        #dt .dt-cell--col-0 .dt-cell__content { text-align: right; padding: 9px 10px 9px 6px !important;
            font-variant-numeric: tabular-nums; color: var(--fg-2) !important; }

        /* The numeric-column rule above also matches header cells; keep every
           header label the same size and baseline. */
        .dt-header .dt-cell .dt-cell__content {
            font-size: 9.5px !important;
            letter-spacing: 0.12em !important;
        }

        .dt-group-meta { color: var(--fg-2) !important; font-size: 12px !important; }
        .dt-group-l1 {
            font-family: var(--sans) !important;
            font-weight: 600 !important;
            color: var(--brand) !important;
            font-size: 13px !important;
            letter-spacing: -0.005em !important;
        }

        .endow-fund-link { color: inherit; text-decoration: none; border-bottom: 1px dashed transparent; cursor: pointer; }
        .endow-fund-link:hover { color: var(--brand, #2563eb); border-bottom-color: currentColor; text-decoration: none; }
        .dt-group-l2 {
            font-family: var(--sans) !important;
            font-weight: 600 !important;
            color: var(--fg-0) !important;
            font-size: 12.5px !important;
        }

        .dt-row-filter { background: transparent !important; }
        .dt-row-filter .dt-cell {
            background: var(--bg-2) !important;
        }

        /* Column filter boxes: the row-height rule above (32px) squeezed them
           to ~10px, so typed text was clipped. Give the filter row its own
           height and the boxes a readable size. */
        #dt .dt-row.dt-row-filter, #dt .dt-row-filter .dt-cell { height: auto !important; }
        #dt .dt-header .dt-row-filter .dt-cell__content { padding: 6px 8px !important; overflow: visible !important; }
        .dt-row-filter .dt-cell__content input {
            background: var(--bg-1) !important;
            border: 1px solid var(--line) !important;
            color: var(--fg-0) !important;
            font-family: var(--sans) !important;
            font-size: 12px !important;
            letter-spacing: 0 !important;
            text-transform: none !important;
            border-radius: 6px !important;
            padding: 4px 8px !important;
            height: 28px !important;
            width: 100% !important;
            box-sizing: border-box !important;
            line-height: normal !important;
        }
        .dt-row-filter .dt-cell__content input::placeholder { color: var(--fg-3, #9aa3af) !important; }
        /* the serial column can't be filtered - don't show an empty, disabled box */
        #dt .dt-row-filter .dt-cell--col-0 input { display: none !important; }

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
        /* Below 1380px, 4 cards in one row gets too squeezed.
           Switch to a 2x2 grid: AUM spans both top columns,
           KPI cards arrange 2-and-1 below it. */
        @media (max-width: 1380px) {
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


        /* ============================================================
           TAB NAVIGATION  ·  switches between Performance and MIS views
           ============================================================ */
        .endow-tabs {
            display: flex;
            gap: 0;
            background: var(--bg-1);
            border-bottom: 1px solid var(--line);
            padding: 0 28px;
        }
        .endow-tab {
            display: flex;
            align-items: center;
            gap: 8px;
            background: transparent;
            border: none;
            border-bottom: 2px solid transparent;
            padding: 12px 18px;
            margin-bottom: -1px;
            font-family: var(--sans);
            font-size: 12.5px;
            font-weight: 600;
            letter-spacing: -0.005em;
            color: var(--fg-2);
            cursor: pointer;
            transition: color .12s, border-color .12s, background .12s;
            position: relative;
        }
        .endow-tab:hover {
            color: var(--fg-0);
            background: var(--bg-2);
        }
        .endow-tab.active {
            color: var(--brand-2);
            border-bottom-color: var(--brand);
        }
        .endow-tab .tab-icon {
            font-size: 14px;
            color: var(--fg-3);
            transition: color .12s;
        }
        .endow-tab.active .tab-icon { color: var(--brand); }


        /* ============================================================
           MIS VIEW  ·  5-panel summary layout
           Scoped to .mis-wrap so styles don't leak into Performance view
           ============================================================ */
        .mis-wrap {
            background: var(--bg-0);
            color: var(--fg-0);
            font-family: var(--sans);
            -webkit-font-smoothing: antialiased;
            line-height: 1.45;
        }
        .mis-wrap *, .mis-wrap *::before, .mis-wrap *::after { box-sizing: border-box; }

        .mis-wrap #mis-content {
            padding: 20px 28px 30px;
            max-width: 1640px;
            margin: 0 auto;
            display: flex;
            flex-direction: column;
            gap: 22px;
        }

        /* MIS section title (matches Performance section-title exactly) */
        .mis-wrap .section-title {
            display: flex; align-items: center; justify-content: space-between;
            gap: 12px; margin-bottom: 4px;
        }
        .mis-wrap .section-title .lhs {
            display: flex; align-items: center; gap: 10px;
            font-size: 13px; font-weight: 600; color: var(--fg-1);
        }
        .mis-wrap .section-title .lhs::before {
            content: ""; width: 3px; height: 14px;
            background: var(--brand); border-radius: 2px;
        }
        .mis-wrap .section-title .rhs {
            font-family: var(--mono); font-size: 10px; color: var(--fg-2);
            text-transform: uppercase; letter-spacing: 0.1em;
        }

        /* Headline row */
        .mis-wrap .headline-row {
            /* Two stacked rows of three tiles each */
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        .mis-wrap .headline-grid3 {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
        }
        .mis-wrap .kpi-card-perf.kpi-empty .value.muted { color: var(--fg-3); }
        .mis-wrap .aum-card {
            background: var(--bg-1); border: 1px solid var(--line);
            border-left: 3px solid var(--brand);
            border-radius: var(--radius);
            padding: 22px 26px; position: relative; overflow: hidden;
            box-shadow: var(--shadow-sm);
        }
        .mis-wrap .aum-card::before {
            content: ""; position: absolute; inset: 0;
            background: radial-gradient(ellipse at top right, rgba(37,99,235,0.06) 0%, transparent 55%);
            pointer-events: none;
        }
        .mis-wrap .aum-card .label {
            font-family: var(--mono); font-size: 10.5px; font-weight: 600;
            letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-2);
            margin-bottom: 14px; display: flex; align-items: center; gap: 8px;
        }
        .mis-wrap .aum-card .label .badge {
            padding: 2px 7px; border-radius: 3px;
            background: var(--brand-soft); border: 1px solid rgba(37,99,235,0.2);
            color: var(--brand-2); font-size: 9px; letter-spacing: 0.08em; font-weight: 700;
        }
        .mis-wrap .aum-card .value {
            font-family: var(--mono); font-size: 34px; font-weight: 500;
            line-height: 1; letter-spacing: -0.025em;
            display: flex; align-items: baseline; gap: 6px;
            font-variant-numeric: tabular-nums; color: var(--fg-0);
        }
        .mis-wrap .aum-card .value .ccy { font-size: 18px; color: var(--fg-2); font-weight: 400; }
        .mis-wrap .aum-card .value .unit { font-family: var(--sans); font-size: 13px; color: var(--fg-1); font-weight: 500; }

        /* Clickable Total AUM card → opens drilldown */
        .aum-card-clickable { cursor: pointer; }
        .aum-card-clickable .arrow {
            position: absolute; top: 16px; right: 18px;
            color: var(--fg-3); font-size: 15px;
            transition: color .15s, transform .15s;
        }
        .aum-card-clickable:hover { border-color: var(--brand); }
        .aum-card-clickable:hover .arrow {
            color: var(--brand); transform: translate(2px, -2px);
        }
        .mis-wrap .aum-card .meta {
            margin-top: 16px; display: flex; gap: 22px; flex-wrap: wrap;
            font-family: var(--mono); font-size: 11px; color: var(--fg-2);
        }
        .mis-wrap .aum-card .meta .delta.pos { color: var(--positive); }
        .mis-wrap .aum-card .meta .delta.neg { color: var(--negative); }
        .mis-wrap .aum-card .meta .delta::before { content: "▲"; margin-right: 4px; font-size: 9px; }
        .mis-wrap .aum-card .meta .delta.neg::before { content: "▼"; }

        .mis-wrap .kpi-card {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius);
            padding: 18px 20px; box-shadow: var(--shadow-sm);
            display: flex; flex-direction: column; justify-content: space-between;
        }
        .mis-wrap .kpi-card .label {
            font-family: var(--mono); font-size: 10px; font-weight: 600;
            letter-spacing: 0.12em; text-transform: uppercase; color: var(--fg-2);
            margin-bottom: 12px;
        }
        .mis-wrap .kpi-card .value {
            font-family: var(--mono); font-size: 28px; font-weight: 500;
            line-height: 1; letter-spacing: -0.02em;
            display: flex; align-items: baseline; gap: 4px;
            font-variant-numeric: tabular-nums; color: var(--fg-0);
        }
        .mis-wrap .kpi-card .value .unit {
            font-family: var(--sans); font-size: 11px; color: var(--fg-1);
            font-weight: 500; margin-left: 2px;
        }
        .mis-wrap .kpi-card .value.pos { color: var(--positive); }
        .mis-wrap .kpi-card .value.neg { color: var(--negative); }
        .mis-wrap .kpi-card .foot {
            margin-top: 12px; font-family: var(--mono); font-size: 10.5px;
            color: var(--fg-2); text-transform: uppercase; letter-spacing: 0.06em;
            display: flex; gap: 10px; align-items: center; flex-wrap: wrap;
        }
        .mis-wrap .kpi-card .foot .vs {
            padding: 1px 6px; border-radius: 3px;
            background: var(--bg-3); color: var(--fg-1);
            font-size: 10px; letter-spacing: 0.06em;
        }
        .mis-wrap .kpi-card .foot .alpha.pos { color: var(--positive); }
        .mis-wrap .kpi-card .foot .alpha.neg { color: var(--negative); }

        /* Cards & layout grids */
        .mis-wrap .allocation-row { display: grid; grid-template-columns: 1.1fr 1fr; gap: 12px; }
        .mis-wrap .split-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

        /* New 4-panel MIS layout — 2x2 grid of cards */
        .mis-wrap .mis-grid-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 14px;
        }

        /* Header strip at top of MIS view: title left, total AUM right */
        .mis-wrap .mis-header-strip {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: var(--bg-1);
            border: 1px solid var(--line);
            border-left: 3px solid var(--brand);
            border-radius: var(--radius);
            padding: 18px 24px;
            box-shadow: var(--shadow-sm);
            gap: 24px;
            flex-wrap: wrap;
        }
        .mis-wrap .mis-header-title {
            font-size: 16px;
            font-weight: 600;
            color: var(--fg-0);
            letter-spacing: -0.01em;
        }
        .mis-wrap .mis-header-sub {
            font-family: var(--mono);
            font-size: 11px;
            color: var(--fg-2);
            text-transform: uppercase;
            letter-spacing: 0.08em;
            margin-top: 4px;
        }
        .mis-wrap .mis-aum-label {
            font-family: var(--mono);
            font-size: 9.5px;
            font-weight: 600;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--fg-2);
            margin-bottom: 4px;
            text-align: right;
        }
        .mis-wrap .mis-aum-value {
            font-family: var(--mono);
            font-size: 28px;
            font-weight: 500;
            line-height: 1;
            letter-spacing: -0.02em;
            color: var(--fg-0);
            font-variant-numeric: tabular-nums;
            display: flex;
            align-items: baseline;
            gap: 4px;
            justify-content: flex-end;
        }
        .mis-wrap .mis-aum-value .ccy {
            font-size: 16px;
            color: var(--fg-2);
            font-weight: 400;
        }
        .mis-wrap .mis-aum-value .unit {
            font-family: var(--sans);
            font-size: 12px;
            color: var(--fg-1);
            font-weight: 500;
            margin-left: 2px;
        }
        .mis-wrap .card {
            background: var(--bg-1); border: 1px solid var(--line);
            border-radius: var(--radius); box-shadow: var(--shadow-sm); overflow: hidden;
        }
        .mis-wrap .card .card-head {
            padding: 14px 18px; border-bottom: 1px solid var(--line);
            display: flex; align-items: center; justify-content: space-between;
            background: var(--bg-2);
        }
        .mis-wrap .card .card-head .title { font-size: 13px; font-weight: 600; color: var(--fg-0); }
        .mis-wrap .card .card-head .sub {
            font-family: var(--mono); font-size: 10px;
            color: var(--fg-2); text-transform: uppercase; letter-spacing: 0.08em;
        }
        .mis-wrap .card .card-body { padding: 18px; }

        /* Allocation bars */
        .mis-wrap .alloc-bar-wrap { display: flex; flex-direction: column; gap: 14px; }
        .mis-wrap .alloc-row {
            display: grid; grid-template-columns: 130px 1fr auto;
            gap: 14px; align-items: center;
        }
        .mis-wrap .alloc-row .name {
            font-size: 12.5px; font-weight: 500; color: var(--fg-0);
            display: flex; align-items: center; gap: 8px;
        }
        .mis-wrap .alloc-row .name .swatch { width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0; }
        .mis-wrap .alloc-row .bar {
            height: 22px; background: var(--bg-3);
            border-radius: 3px; position: relative; overflow: hidden;
        }
        .mis-wrap .alloc-row .bar .fill {
            position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px;
            display: flex; align-items: center; padding: 0 8px;
            color: #fff; font-family: var(--mono); font-size: 11px;
            font-weight: 600; font-variant-numeric: tabular-nums;
            transition: width 0.6s cubic-bezier(.2,.8,.2,1);
        }
        .mis-wrap .alloc-row .vals {
            font-family: var(--mono); font-size: 11.5px;
            color: var(--fg-1); display: flex; flex-direction: column;
            align-items: flex-end; gap: 2px; font-variant-numeric: tabular-nums;
        }
        .mis-wrap .alloc-row .vals .aum { color: var(--fg-0); font-weight: 600; }
        .mis-wrap .alloc-row .vals .pct { color: var(--fg-2); font-size: 10.5px; }

        /* Donut */
        .mis-wrap .donut-wrap { display: flex; align-items: center; gap: 22px; padding: 8px; }
        .mis-wrap .donut-canvas-wrap { position: relative; width: 220px; height: 220px; flex-shrink: 0; }
        .mis-wrap .donut-center {
            position: absolute; inset: 0;
            display: flex; flex-direction: column;
            align-items: center; justify-content: center;
            pointer-events: none;
        }
        .mis-wrap .donut-center .total-label {
            font-family: var(--mono); font-size: 9.5px;
            color: var(--fg-2); text-transform: uppercase;
            letter-spacing: 0.12em; font-weight: 600; margin-bottom: 4px;
        }
        .mis-wrap .donut-center .total-value {
            font-family: var(--mono); font-size: 26px;
            font-weight: 500; color: var(--fg-0);
            letter-spacing: -0.02em; font-variant-numeric: tabular-nums;
        }
        .mis-wrap .donut-center .total-unit { font-size: 11px; color: var(--fg-2); margin-top: 2px; }
        .mis-wrap .donut-legend { flex: 1; display: flex; flex-direction: column; gap: 10px; }
        .mis-wrap .donut-legend .legend-item {
            display: grid; grid-template-columns: 14px 1fr auto;
            gap: 10px; align-items: center;
            padding: 8px 0; border-bottom: 1px solid var(--line);
        }
        .mis-wrap .donut-legend .legend-item:last-child { border-bottom: none; }
        .mis-wrap .donut-legend .legend-item .swatch { width: 10px; height: 10px; border-radius: 2px; }
        .mis-wrap .donut-legend .legend-item .lbl { font-size: 12px; color: var(--fg-1); font-weight: 500; }
        .mis-wrap .donut-legend .legend-item .num {
            font-family: var(--mono); font-size: 11.5px; color: var(--fg-0);
            font-weight: 600; font-variant-numeric: tabular-nums; text-align: right;
        }
        .mis-wrap .donut-legend .legend-item .num small {
            font-weight: 400; color: var(--fg-2); font-size: 10px; margin-left: 4px;
        }

        /* Tables (MIS view) */
        .mis-wrap .table-card { padding: 0; }
        .mis-wrap .tbl { width: 100%; border-collapse: collapse; font-family: var(--sans); }

        /* Embedded table — used when a table sits inside a card that
           also has card-body content above it (e.g., Portfolio Mix has
           bars on top and this table below). Adds a top divider and
           inherits the card's bottom radius. */
        .mis-wrap .tbl-embedded {
            border-top: 1px solid var(--line);
        }
        .mis-wrap .tbl-embedded thead th {
            background: var(--bg-2);
        }
        .mis-wrap .tbl thead th {
            padding: 11px 14px; background: var(--bg-2);
            border-bottom: 1px solid var(--line-2);
            font-family: var(--mono);
            font-size: 9.5px; font-weight: 700;
            letter-spacing: 0.12em; text-transform: uppercase;
            color: var(--fg-2); text-align: left;
        }
        .mis-wrap .tbl thead th.num { text-align: right; }
        .mis-wrap .tbl tbody td {
            padding: 10px 14px;
            border-bottom: 1px solid var(--line);
            font-size: 12.5px; color: var(--fg-0); vertical-align: middle;
        }
        .mis-wrap .tbl tbody tr:hover td { background: var(--bg-2); }

        /* Drillable rows/bars — clickable, with affordance on hover */
        .mis-wrap .mis-drillable,
        .mis-wrap .mis-total-drillable { cursor: pointer; }
        .mis-wrap tr.mis-drillable:hover td,
        .mis-wrap tr.mis-total-drillable:hover td { background: var(--brand-soft, #eff6ff) !important; }
        .mis-wrap .alloc-row.mis-drillable {
            cursor: pointer;
            padding: 4px 6px;
            margin: -4px -6px;
            border-radius: 5px;
            transition: background .12s;
        }
        .mis-wrap .alloc-row.mis-drillable:hover { background: var(--brand-soft, #eff6ff); }
        .mis-wrap .alloc-row.mis-drillable:hover .name { color: var(--brand-2, #1d4ed8); }

        /* Backward-compatible bar drilldown class (older convention) */
        .mis-wrap .alloc-row.mis-bar-drillable {
            cursor: pointer; padding: 4px 6px; margin: -4px -6px;
            border-radius: 5px; transition: background .12s;
        }
        .mis-wrap .alloc-row.mis-bar-drillable:hover { background: var(--brand-soft, #eff6ff); }
        .mis-wrap .alloc-row.mis-bar-drillable:hover .name { color: var(--brand-2, #1d4ed8); }
        .mis-wrap tr.mis-drillable td:first-child,
        .mis-wrap tr.mis-total-drillable td:first-child { position: relative; }
        .mis-wrap tr.mis-drillable:hover td:first-child::after,
        .mis-wrap tr.mis-total-drillable:hover td:first-child::after {
            content: "↗"; position: absolute; right: 6px; top: 50%;
            transform: translateY(-50%); color: var(--brand); font-size: 11px;
        }

        /* Drillable Portfolio Overview KPI cards */
        .mis-wrap .kpi-card-perf.mis-drillable,
        .mis-wrap .kpi-card-perf.mis-total-drillable { cursor: pointer; transition: border-color .12s, box-shadow .12s; }
        .mis-wrap .kpi-card-perf.mis-drillable:hover,
        .mis-wrap .kpi-card-perf.mis-total-drillable:hover {
            border-color: var(--brand); box-shadow: var(--shadow);
        }

        .mis-wrap .tbl tbody tr.subtotal td {
            background: var(--bg-3); font-weight: 600;
            border-bottom: 1px solid var(--line-2);
        }
        .mis-wrap .tbl tbody tr.total td {
            background: var(--brand-soft);
            border-top: 2px solid var(--brand);
            border-bottom: none;
            font-weight: 700; color: var(--brand-2);
        }
        .mis-wrap .tbl td.num {
            text-align: right; font-family: var(--mono);
            font-variant-numeric: tabular-nums; font-size: 12px;
        }
        .mis-wrap .tbl td.cat { display: flex; align-items: center; gap: 8px; }
        .mis-wrap .tbl td.cat .swatch { width: 8px; height: 8px; border-radius: 2px; flex-shrink: 0; }
        .mis-wrap .tbl td .pct-bar {
            display: inline-block; width: 60px; height: 4px;
            background: var(--bg-3); border-radius: 2px; overflow: hidden;
            margin-right: 8px; vertical-align: middle;
        }
        .mis-wrap .tbl td .pct-bar .fill { height: 100%; background: var(--brand); border-radius: 2px; }
        .mis-wrap .tbl td .ret-pos { color: var(--positive); }
        .mis-wrap .tbl td .ret-neg { color: var(--negative); }
        .mis-wrap .tbl td .ret-pos::before, .mis-wrap .tbl td .ret-neg::before {
            font-size: 9px; margin-right: 3px;
        }
        .mis-wrap .tbl td .ret-pos::before { content: "▲"; }
        .mis-wrap .tbl td .ret-neg::before { content: "▼"; }
        .mis-wrap .tbl td .bench-pill {
            display: inline-block; padding: 2px 7px; border-radius: 3px;
            font-family: var(--mono); font-size: 10.5px; font-weight: 600;
        }
        .mis-wrap .tbl td .bench-pill.beat { background: var(--positive-soft); color: var(--positive); }
        .mis-wrap .tbl td .bench-pill.miss { background: var(--negative-soft); color: var(--negative); }
        .mis-wrap .tbl td .bench-pill.flat { background: var(--bg-3); color: var(--fg-2); }

        /* MIS loading and error states */
        .mis-wrap .state-overlay {
            padding: 60px 20px;
            display: flex; flex-direction: column; align-items: center;
            justify-content: center; gap: 14px;
            color: var(--fg-2);
        }
        .mis-wrap .state-overlay .spinner {
            width: 32px; height: 32px;
            border: 2px solid var(--line); border-top-color: var(--brand);
            border-radius: 50%; animation: mis-spin 0.8s linear infinite;
        }
        @keyframes mis-spin { to { transform: rotate(360deg); } }
        .mis-wrap .state-overlay .label {
            font-family: var(--mono); font-size: 11.5px;
            text-transform: uppercase; letter-spacing: 0.08em;
        }
        .mis-wrap .state-overlay.error { color: var(--negative); }
        .mis-wrap .state-overlay.error .glyph { font-size: 28px; }

        /* MIS responsive overrides */
        @media (max-width: 1280px) {
            .mis-wrap .headline-grid3 { grid-template-columns: 1fr 1fr; }
            .mis-wrap .allocation-row, .mis-wrap .split-row { grid-template-columns: 1fr; }
            .mis-wrap .mis-grid-row { grid-template-columns: 1fr; }
            .mis-wrap .mis-header-strip { flex-direction: column; align-items: flex-start; }
            .mis-wrap .mis-aum-value { justify-content: flex-start; }
        }
        @media (max-width: 720px) {
            .mis-wrap #mis-content { padding: 16px 14px 30px; }
            .mis-wrap .headline-grid3 { grid-template-columns: 1fr; }
            .mis-wrap .aum-card .value { font-size: 32px; }
            .mis-wrap .donut-wrap { flex-direction: column; align-items: stretch; }
            .mis-wrap .donut-canvas-wrap { width: 180px; height: 180px; margin: 0 auto; }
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
    // opts.allowToday: also accept TODAY as a valid value (used for End Date,
    // which defaults to "as on today"), and never let the value go past today.
    function restrictToMonthEnds(field, opts) {

        const $input = field.$input;
        if (!$input || !$input.length) return;

        const allowToday = !!(opts && opts.allowToday);
        const todayStr = () => frappe.datetime.get_today();          // 'YYYY-MM-DD'
        const parseYmd = (s) => { const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
        const isAllowed = (d) => isMonthEnd(d) || (allowToday && ymd(d) === todayStr());
        // Month-end snapping moves a date FORWARD to the end of its month; for
        // End Date that could land in the future (e.g. 24 Sep -> 30 Sep), so cap
        // it at today.
        const targetFor = (d) => {
            let t = isAllowed(d) ? new Date(d) : snapToMonthEnd(d);
            if (allowToday && ymd(t) > todayStr()) t = parseYmd(todayStr());
            return t;
        };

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
                const isEnd = isAllowed(cellDate);
                if (!isEnd && !cell.classList.contains('month-end-faded')) {
                    cell.classList.add('month-end-faded');
                } else if (isEnd && cell.classList.contains('month-end-faded')) {
                    cell.classList.remove('month-end-faded');
                }
            }
        };

        // Snap any value that isn't allowed (month-end, or today when enabled)
        const snapValueIfNeeded = () => {
            const cur = field.get_value();
            if (!cur) return;
            const d = new Date(cur);
            if (isNaN(d)) return;
            const target = ymd(targetFor(d));
            if (target !== ymd(d)) {
                field.set_value(target);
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
                if (date) {
                    const snapped = targetFor(date);
                    if (ymd(snapped) !== ymd(date)) {
                        // User clicked a day that isn't allowed — snap it
                        field.set_value(ymd(snapped));
                        // Also tell the picker to reflect the snapped date
                        try {
                            if (typeof instance.selectDate === 'function') {
                                instance.selectDate(snapped);
                            }
                        } catch (e) { /* noop */ }
                    }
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

    // ================= FILTERS =================

    // Helper: returns a get_data fn that pulls distinct values from
    // Transactions for the given column, narrowed by other current selections.
    function distinctFromTransactions(fieldname) {
        return function(txt) {
            // Snapshot the current values from sibling filters so the query
            // returns only options that are still consistent with them.
            const currentFilters = {};
            if (typeof category !== "undefined")   currentFilters.new_mis1 = category.get_value();
            if (typeof entity !== "undefined")     currentFilters.entity   = entity.get_value();
            if (typeof type_field !== "undefined") currentFilters.type     = type_field.get_value();
            if (typeof new_mis !== "undefined")    currentFilters.new_mis  = new_mis.get_value();
            if (typeof sub_cat !== "undefined")    currentFilters.sub_cat  = sub_cat.get_value();
            if (typeof fund_name !== "undefined")  currentFilters.fund_name = fund_name.get_value();

            return frappe.call({
                method: "endowments.endowments.report.transaction_report.transaction_report.get_distinct_transaction_values",
                args: {
                    fieldname: fieldname,
                    txt: txt,
                    page_length: 20,
                    filters: JSON.stringify(currentFilters),
                }
            }).then(r => r.message || []);
        };
    }

    // Helper: adds a "Select All" button next to the existing "Clear All"
    // button inside a MultiSelectList field's dropdown popup. Clicking it
    // selects every option currently visible — useful for typeahead matches
    // like all "Kotak" funds in one click.
    //
    // Strategy: find the field's existing "Clear All" button (Frappe renders
    // one in every MultiSelectList popup) and inject our Select All button
    // as a sibling. This sidesteps Frappe version differences in popup
    // class names — wherever Clear All lives, Select All sits beside it.
    // Helper: adds a "Select All" button to a MultiSelectList field's
    // dropdown popup. Logs popup structure to console so we can see what
    // Frappe's actual DOM looks like on this site.
    //
    // To debug: open browser DevTools (F12) → Console tab. Then click
    // into any filter dropdown. You'll see logs like:
    //   [SelectAll] popup found: .dropdown-menu, items: 8
    //   [SelectAll] Clear All found: .clear-multiselect
    //   [SelectAll] button injected
    // Helper: adds a "Select All" pill next to the existing "Clear All"
    // inside a MultiSelectList field's dropdown popup.
    //
    // Frappe's MultiSelectList (per DOM inspection on this site) renders:
    //   .multiselect-list.dropdown
    //     └─ ul.dropdown-menu.show
    //         ├─ li.dropdown-input-wrapper       (search input)
    //         ├─ div.selectable-items             (the actual options)
    //         │    └─ li (one per option)
    //         └─ li.text-right                    (← Clear All sits here)
    //              └─ <span/a> Clear All          (← we insert before this)
    //
    // We inject our Select All as a SIBLING of the Clear All span,
    // INSIDE li.text-right. Same parent element = same Frappe styling
    // context = guaranteed visible.
    //
    // No MutationObserver — that caused page hangs in earlier versions
    // due to Frappe's heavy DOM churn. Just a few timed retries + event
    // hooks, idempotent.
    function addSelectAllButton(field) {
        if (!field || !field.$wrapper) return;

        const $wrapper = field.$wrapper;
        const $input = field.$input;
        if (!$input || !$input.length) return;

        const ensureButton = () => {
            // 1. Find this field's popup. Frappe uses .multiselect-list
            //    as the wrapper, .dropdown-menu as the inner ul.
            const $popup = $wrapper.find(".multiselect-list .dropdown-menu, .dropdown-menu").first();
            if (!$popup.length) return false;

            // Idempotent — don't add twice
            if ($popup.find(".endow-select-all-btn").length) return true;

            // 2. Locate the Clear All <li class="text-right">
            const $clearLi = $popup.find("li.text-right").first();
            if (!$clearLi.length) return false;

            // 3. Find the Clear All span/button INSIDE the li (Frappe
            //    typically renders it as a span or anchor with the text)
            const $clearAllInner = $clearLi.find("> *").first();
            if (!$clearAllInner.length) return false;

            // 4. Build the Select All button. Use the EXACT same Frappe
            //    Bootstrap classes as Clear All so we inherit all the
            //    geometry, padding, font, and hover states for free.
            //    Then our .endow-select-all-btn class overrides only the
            //    color (Frappe's btn-primary is green; we want brand blue).
            const $btn = $(`
                <button type="button"
                        class="btn btn-xs text-nowrap endow-select-all-btn"
                        style="margin-right: 6px;">
                    Select All
                </button>
            `);

            $btn.on("mousedown", function (e) {
                // Prevent default so input doesn't lose focus and close popup
                e.preventDefault();
                e.stopPropagation();
            });

            $btn.on("click", function (e) {
                e.preventDefault();
                e.stopPropagation();

                // Walk every option <li> inside .selectable-items.
                // Skip the search input wrapper and the Clear All row.
                const $items = $popup.find(".selectable-items li");
                if (!$items.length) return;

                const valuesToAdd = [];
                $items.each(function () {
                    const $opt = $(this);
                    let val = $opt.attr("data-value")
                              || $opt.find("[data-value]").attr("data-value")
                              || $opt.find(".tooltip-content").text().trim()
                              || $opt.find("span").first().text().trim()
                              || $opt.text().trim();
                    if (val) {
                        val = val.replace(/[✓✔︎\u2713\u2714]/g, "").trim();
                        if (val) valuesToAdd.push(val);
                    }
                });

                if (!valuesToAdd.length) return;

                // Merge with existing selection (dedup via Set)
                const existing = field.get_value() || [];
                const existingSet = new Set(
                    existing.map(v => (typeof v === "object" ? v.value : v))
                );
                valuesToAdd.forEach(v => existingSet.add(v));

                field.set_value(Array.from(existingSet));

                // Clear search input so user can immediately type another query
                $input.val("").trigger("input");
            });

            // Insert as sibling to Clear All inside li.text-right
            $clearAllInner.before($btn);
            return true;
        };

        // Trigger injection on every interaction with the input.
        // Idempotent, so multiple calls are safe.
        $input.on("focus click input keyup", () => {
            requestAnimationFrame(ensureButton);
            setTimeout(ensureButton, 100);
            setTimeout(ensureButton, 300);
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
        default: frappe.datetime.get_today()     // "as on today", refreshed on every load
    });

    // Start Date: month-ends only. End Date: month-ends or today, never later
    // than today (so it isn't snapped forward to a future month-end).
    restrictToMonthEnds(start_date);
    restrictToMonthEnds(end_date, { allowToday: true });

    const category = page.add_field({
        fieldname: "category",
        label: "Asset groups",
        fieldtype: "MultiSelectList",
        get_data: distinctFromTransactions("new_mis1"),
    });

    const new_mis = page.add_field({
        fieldname: "new_mis",
        label: "Asset class",
        fieldtype: "MultiSelectList",
        get_data: distinctFromTransactions("new_mis"),
    });

    const sub_cat = page.add_field({
        fieldname: "sub_cat",
        label: "Sub asset class",
        fieldtype: "MultiSelectList",
        get_data: distinctFromTransactions("sub_cat"),
    });

    const type_field = page.add_field({
        fieldname: "type",
        label: "Fund Type",
        fieldtype: "MultiSelectList",
        get_data: distinctFromTransactions("type"),
    });

    const entity = page.add_field({
        fieldname: "entity",
        label: "Entity",
        fieldtype: "MultiSelectList",
        get_data: distinctFromTransactions("entity"),
    });

    // Note: `type` is a reserved-ish word in JS — using `type_field` as the
    // local variable name to avoid any shadowing surprises.
    
    const fund_name = page.add_field({
        fieldname: "fund_name",
        label: "Fund Name",
        fieldtype: "MultiSelectList",
        get_data: distinctFromTransactions("fund_name"),
    });

    // Inject "Select All" button into every multiselect dropdown.
    // Lets users bulk-add filtered matches (e.g., type "kotak" and
    // select all 8 results in one click instead of clicking each).
    [category, entity, type_field, new_mis, sub_cat, fund_name].forEach(addSelectAllButton);

    const refresh_btn = page.add_field({ fieldtype: 'Button' });
    refresh_btn.$input.addClass('btn-refresh').text('Apply');


    // ============================================================
    //  LAYOUT
    // ============================================================
    page.main.append(`
        <div class="endow-wrap">

            <!-- Tab navigation. Performance tab is hidden for now — only
                 MIS Summary is shown. To restore Performance later, remove
                 the inline style="display:none" below. -->
            <div class="endow-tabs">
                <button class="endow-tab" data-view="performance" style="display: none;">
                    <span class="tab-icon">▣</span>
                    <span class="tab-label">Performance</span>
                </button>
                <button class="endow-tab active" data-view="mis">
                    <span class="tab-icon">◉</span>
                    <span class="tab-label">MIS Summary</span>
                </button>
            </div>

            <!-- ============ PERFORMANCE VIEW (hidden for now) ============ -->
            <div class="endow-content" id="view-performance" style="display: none;">

                <div class="section-title">
                    <div class="lhs">Performance &amp; Returns</div>
                    <div class="rhs">Click any tile to drill down</div>
                </div>

                <div class="kpi-grid" id="kpi-grid"></div>

            </div>

            <!-- ============ MIS SUMMARY VIEW ============ -->
            <div class="mis-wrap" id="view-mis">
                <div id="mis-content">
                    <div class="state-overlay">
                        <div class="spinner"></div>
                        <div class="label">Loading portfolio data…</div>
                    </div>
                </div>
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
                        <label id="croresToggle" class="crores-toggle" title="Show closing, avg investment and signed value in crores">
                            <input type="checkbox" id="croresCheck" checked>
                            <span>Show in Crores</span>
                        </label>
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

    // Drilldown money-display toggle: false = full rupees, true = crores.
    // Controlled by the "Show in Crores" checkbox in the modal header.
    let showInCrores = true;

    // Format a rupee amount for the drilldown money columns, honouring the
    // crores toggle. Empty/zero → "" so the table stays clean.
    function formatMoney(v) {
        const n = parseFloat(v || 0);
        if (!n) return "";
        if (showInCrores) {
            const cr = n / 1e7;
            return `₹ ${cr.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`;
        }
        return `₹ ${formatNumber(n)}`;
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

    // bps label: convert basis-points integer into a signed string
    // "+115 bps" / "−93 bps" / "0 bps". Used in Portfolio Overview foot.
    function bpsLabel(bps) {
        const n = parseInt(bps || 0, 10);
        const sign = n > 0 ? "+" : (n < 0 ? "−" : "");
        return `${sign}${Math.abs(n)} bps`;
    }


    // ============================================================
    //  MODAL
    // ============================================================
    function openModal(metricLabel) {
        const m = document.getElementById("endow-modal");
        m.style.display = "flex";
        page.main.find('#modal-title').text(metricLabel || 'Detail View');
        // Keep the checkbox in sync with the persisted crores preference
        const cb = document.getElementById("croresCheck");
        if (cb) cb.checked = showInCrores;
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

    // Headline row for Performance view — Total AUM + Annualized Return
    // + Equity Return + LTD Return, each with vs Bench / alpha bps.
    // `h` comes from MIS get_mis_summary().headline,
    // `ac` from MIS get_mis_summary().asset_classes.
    function renderHeadline(h, ac) {
        const top = ac.rows.find(r => r.key === "EQUITY") || ac.rows[0];
        const ltd = ac.rows.find(r => r.key === "LONG TERM DEBT");
        const std = ac.rows.find(r => r.key === "SHORT TERM DEBT");

        // A return tile (used for asset-class returns in row 2). Clickable →
        // drills into that asset class by category. Renders an empty
        // placeholder tile if the asset class is absent, so the 3-up grid
        // stays aligned.
        const returnTile = (cls, fallbackLabel) => {
            if (!cls) {
                return `<div class="kpi-card-perf kpi-empty">
                    <div><div class="label">${fallbackLabel}</div>
                    <div class="value muted">—</div></div>
                </div>`;
            }
            return `
            <div class="kpi-card-perf mis-drillable"
                 data-drill-field="category"
                 data-drill-values="${encodeURIComponent(JSON.stringify([cls.name]))}"
                 data-drill-label="${encodeURIComponent(cls.name + " Return")}">
                <div>
                    <div class="label">${cls.name} Return</div>
                    <div class="value ${cls.annualized_pct >= 0 ? "pos" : "neg"}">${pct(cls.annualized_pct)}<span class="unit">%</span></div>
                </div>
                <div class="foot">
                    <span class="vs">vs ${cls.benchmark_label}</span>
                    <span>${pct(cls.benchmark_pct)}%</span>
                    <span class="alpha ${cls.alpha_bps >= 0 ? "pos" : "neg"}">${bpsLabel(cls.alpha_bps)}</span>
                </div>
            </div>`;
        };

        return `
            <!-- Row 1: Total AUM · Average Investment · Annualized Return -->
            <div class="headline-grid3">
                <div class="aum-card aum-card-clickable" data-drilldown="closing" data-drilldown-label="Total AUM">
                    <span class="arrow">↗</span>
                    <div class="label">
                        Total AUM
                        <span class="badge">PRIMARY</span>
                    </div>
                    <div class="value">
                        <span class="ccy">₹</span>${fmt(h.total_aum_cr)}
                        <span class="unit">Cr</span>
                    </div>
                </div>

                <div class="aum-card aum-card-clickable" data-drilldown="closing" data-drilldown-label="Average Investment">
                    <span class="arrow">↗</span>
                    <div class="label">Average Investment</div>
                    <div class="value">
                        <span class="ccy">₹</span>${fmt(h.total_avg_aum_cr)}
                        <span class="unit">Cr</span>
                    </div>
                </div>

                <div class="kpi-card-perf mis-total-drillable" data-drill-label="${encodeURIComponent("Annualized Return · Total Portfolio")}">
                    <div>
                        <div class="label">Annualized Return</div>
                        <div class="value ${h.annualized_pct >= 0 ? "pos" : "neg"}">${pct(h.annualized_pct)}<span class="unit">%</span></div>
                    </div>
                    <div class="foot">
                        <span class="vs">vs Bench</span>
                        <span>${pct(h.benchmark_pct)}%</span>
                        <span class="alpha ${h.alpha_bps >= 0 ? "pos" : "neg"}">${bpsLabel(h.alpha_bps)}</span>
                    </div>
                </div>
            </div>

            <!-- Row 2: Equity · Long Term Debt · Short Term Debt returns -->
            <div class="headline-grid3">
                ${returnTile(top, "Equity Return")}
                ${returnTile(ltd, "Long Term Debt Return")}
                ${returnTile(std, "Short Term Debt Return")}
            </div>
        `;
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
        kpiGrid.empty();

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

        // Performance view now only needs the KPI grid totals — the
        // Portfolio Overview headline moved to the MIS Summary tab.
        const totalsCall = frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_transaction_totals",
            args: {
                start_date: start_date.get_value(),
                end_date:   end_date.get_value(),
                category:   category.get_value(),
                entity:     entity.get_value(),
                type:       type_field.get_value(),
                new_mis:    new_mis.get_value(),
                sub_cat:    sub_cat.get_value(),
                fund_name:  fund_name.get_value()
            }
        });

        // Totals populate the KPI grid
        totalsCall.then(r => {
            const t = (r && r.message) || {};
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
        }).catch(err => {
            console.error("Totals fetch failed:", err);
        });
    }

    refresh_btn.$input.on('click', refreshCards);


    // ============================================================
    //  DRILLDOWN
    // ============================================================
    function loadDrilldown(metric, metricLabel) {
        loadDrilldownFiltered(metric, metricLabel, null);
    }

    // Drilldown with optional per-click filter overrides.
    // `overrides` is { field: "category"|"entity"|"sub_cat", values: [...] }
    // or null to use only the current global filters.
    function loadDrilldownFiltered(metric, metricLabel, overrides) {
        openModal(metricLabel);

        document.getElementById("endow-modal").querySelector('.endow-modal-body').innerHTML = `
            <div class="endow-loading">
                <div class="spinner"></div>
                <div class="label">Fetching positions…</div>
            </div>
        `;

        // Start from the current global filter selection, then apply the
        // clicked row's override (so e.g. clicking "Equity" narrows to that
        // asset class on top of whatever filters are already active).
        const args = {
            start_date: start_date.get_value(),
            end_date:   end_date.get_value(),
            category:   category.get_value(),
            entity:     entity.get_value(),
            type:       type_field.get_value(),
            new_mis:    new_mis.get_value(),
            sub_cat:    sub_cat.get_value(),
            fund_name:  fund_name.get_value(),
            metric:     metric
        };

        if (overrides && overrides.field && Array.isArray(overrides.values) && overrides.values.length) {
            // Override replaces that filter's value with the clicked row's
            // values, JSON-encoded the same way the MultiSelectList sends them.
            args[overrides.field] = JSON.stringify(overrides.values);
        }

        frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_closing_rows",
            args: args,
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
    let currentRows = [];           // last-rendered drilldown rows (for export)
    let currentMetricLabel = "";    // label of the metric being drilled (for export filename)


    // ============================================================
    //  EXPORT (lazy-loaded SheetJS for xlsx)
    // ============================================================
    function loadSheetJs() {
        return new Promise((resolve, reject) => {
            if (typeof XLSX !== "undefined") return resolve(XLSX);
            const s = document.createElement("script");
            s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
            s.onload = () => resolve(window.XLSX);
            s.onerror = () => reject(new Error("Failed to load SheetJS"));
            document.head.appendChild(s);
        });
    }

    // Format the rows in the same shape the user sees on screen — one
    // row per drilldown entry, columns matching the DataTable headers,
    // with the TOTAL row at the bottom flagged via a label prefix.
    function buildExportRows() {
        if (!currentRows || !currentRows.length) return [];

        return currentRows.map(r => {
            const isTotal = !!r._is_total;
            const fundLabel = isTotal
                ? "TOTAL"
                : (r.fund_name || "");

            return {
                "Fund / Sub-Category":  fundLabel,
                "Entity":               r.entity || "",
                "Closing":              num(r.closing_value),
                "Avg Investment":       num(r.avg_investment),
                "XIRR %":               num(r.xirr_percent),
                "Pre-Tax %":            num(r.pre_tax_return_pct),
                "Date":                 r.transaction_date || "",
                "Type":                 r.transaction_type || "",
                "Quantity":             num(r.quantity_with_sign),
                "Signed Transaction value": num(r.value_with_sign),
            };
        });

        function num(v) {
            // Return numbers (not strings) so Excel treats them as numeric
            if (v === null || v === undefined || v === "") return null;
            const parsed = parseFloat(v);
            return isNaN(parsed) ? null : parsed;
        }
    }

    function exportDrilldownToExcel() {
        if (!currentRows || !currentRows.length) {
            frappe.show_alert({
                message: __("Nothing to export — open a drilldown first."),
                indicator: "orange"
            });
            return;
        }

        loadSheetJs().then(XLSX => {
            const exportRows = buildExportRows();
            if (!exportRows.length) return;

            // Build worksheet from JSON, then a workbook, then download
            const ws = XLSX.utils.json_to_sheet(exportRows, {
                header: [
                    "Fund / Sub-Category", "Entity",
                    "Closing", "Avg Investment",
                    "XIRR %", "Pre-Tax %",
                    "Date", "Type",
                    "Quantity", "Signed Transaction value"
                ]
            });

            // Reasonable column widths so the file opens looking decent
            ws['!cols'] = [
                { wch: 30 },  // Fund / Sub-Category
                { wch: 10 },  // Entity
                { wch: 14 },  // Closing
                { wch: 14 },  // Avg Investment
                { wch: 8 },  // XIRR %
                { wch: 8 },  // Pre-Tax %
                { wch: 10 },  // Date
                { wch: 10 },  // Type
                { wch: 10 },  // Quantity
                { wch: 14 },  // Signed Transaction value
            ];

            const wb = XLSX.utils.book_new();
            const sheetName = (currentMetricLabel || "Drilldown")
                .replace(/[\\/?*\[\]:]/g, " ")     // Excel sheet-name forbidden chars
                .substring(0, 31);                  // Excel max 31 chars
            XLSX.utils.book_append_sheet(wb, ws, sheetName || "Drilldown");

            // Build the filename: metric + date stamp
            const ymd = new Date().toISOString().slice(0, 10);
            const safeLabel = (currentMetricLabel || "drilldown")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "_")
                .replace(/^_+|_+$/g, "");
            const fileName = `endowment_${safeLabel}_${ymd}.xlsx`;

            XLSX.writeFile(wb, fileName);

            frappe.show_alert({
                message: __(`Exported ${exportRows.length} rows to ${fileName}`),
                indicator: "green"
            });
        }).catch(err => {
            console.error("Export failed:", err);
            frappe.show_alert({
                message: __("Export failed — see console for details."),
                indicator: "red"
            });
        });
    }

    // Wire the Export button (delegated so it works even after modal
    // re-renders the body)
    $(document).on("click", "#exportBtn", function (e) {
        e.preventDefault();
        e.stopPropagation();
        exportDrilldownToExcel();
    });

    // "Show in Crores" toggle — re-render the current drilldown rows so the
    // money columns (Closing, Avg Investment, Signed Transaction value)
    // switch between full rupees and crores. Re-rendering (rather than
    // reformatting in place) is simplest and keeps the tree/collapse state
    // logic in one path.
    $(document).on("change", "#croresCheck", function () {
        showInCrores = this.checked;
        if (currentRows && currentRows.length) {
            renderTable(currentRows);
        }
    });

    function computeTableHeight() {
        const body = document.querySelector('#endow-modal .endow-modal-body');
        if (!body) return 600;
        return body.clientHeight || 600;
    }

    // ------------------------------------------------------------
    //  Fund Analysis links (drilldown → /app/fund-analysis)
    // ------------------------------------------------------------
    function fundLink(value, r) {
        const name = (r && r.fund_name) || value;
        if (!name) return value || "";
        const safe = frappe.utils.escape_html(String(name));
        return `<a class="endow-fund-link" href="${fundAnalysisHref(name)}" data-fund="${safe}"
                   title="Open fund analysis">${value || safe}</a>`;
    }

    // Current dashboard filters, in the shape the Fund Analysis page reads.
    function fundAnalysisOptions(fund) {
        const asJson = (f) => JSON.stringify(f.get_value() || []);
        return {
            fund: fund,
            start_date: start_date.get_value(),
            end_date: end_date.get_value(),
            category: asJson(category), new_mis: asJson(new_mis), sub_cat: asJson(sub_cat),
            type: asJson(type_field), entity: asJson(entity), fund_name: asJson(fund_name),
        };
    }

    // Real URL so Ctrl/Cmd-click or middle-click opens the analysis in a new tab.
    function fundAnalysisHref(fund) {
        const o = fundAnalysisOptions(fund);
        const qs = Object.keys(o).filter(k => o[k] && o[k] !== "[]")
            .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(o[k])}`).join("&");
        return `/app/fund-analysis?${qs}`;
    }

    $(document).off("click.fundlink").on("click.fundlink", ".endow-fund-link", function (e) {
        e.stopPropagation();                       // don't toggle the tree row
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;  // new tab
        e.preventDefault();
        const fund = $(this).attr("data-fund");
        try { closeModal(); } catch (err) { /* noop */ }
        frappe.route_options = fundAnalysisOptions(fund);
        frappe.set_route("fund-analysis");
    });

    function renderTable(rows) {

        // Group-total rows (indent 0) sum many funds, so they carry no single
        // Entity / Type. Show the entities inside each group instead of a blank
        // cell, and "TOTAL" as the Type (like the Grand Total row). Display only:
        // the row data and the export are unchanged.
        const groupEntities = {};
        let groupIdx = null;
        rows.forEach((r, i) => {
            if (!r || r._is_total) return;
            if (r.indent === 0) { groupIdx = r.fund_name; groupEntities[groupIdx] = new Set(); return; }
            if (groupIdx !== null && r.entity) groupEntities[groupIdx].add(String(r.entity).replace(/"/g, "").trim());
        });
        const entitySummary = (key) => {
            const list = [...(groupEntities[key] || [])].filter(Boolean).sort();
            if (!list.length) return "";
            return list.length <= 3 ? list.join(", ") : `${list.slice(0, 2).join(", ")} +${list.length - 2}`;
        };
        const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));

        const columns = [
            {
                name: "Fund / Sub-Category",
                id: "fund_name",
                width: 250,
                format: (value, row) => {
                    const r = rows[row.rowIndex];
                    if (r?._is_total)   return `<span class="dt-grand-total">Σ ${value}</span>`;
                    if (r?.indent === 0) return `<span class="dt-group-l1">${value}</span>`;
                    // Fund and transaction rows: the name opens Fund Analysis.
                    const link = fundLink(value, r);
                    if (r?.indent === 1) return `<span class="dt-group-l2">${link}</span>`;
                    return link;
                }
            },
            {
                name: "Entity",       id: "entity",                width: 190, align: "left",
                // DataTable passes (value, cells, column, rowData) - rowData is the row
                format: (value, _cells, _col, r) => {
                    if (r?.indent === 0 && !r._is_total && !value) {
                        const all = [...(groupEntities[r.fund_name] || [])].sort().join(", ");
                        return `<span class="dt-group-meta" title="${esc(all)}">${esc(entitySummary(r.fund_name))}</span>`;
                    }
                    return esc(value);
                }
            },
            {
                name: "Closing",      id: "closing_value",         width: 180, align: "right",
                format: v => formatMoney(v)
            },
            {
                name: "Avg Investment", id: "avg_investment",      width: 180, align: "right",
                format: v => formatMoney(v)
            },
            {
                name: "XIRR %",       id: "xirr_percent",          width: 105, align: "right",
                format: v => v ? `${parseFloat(v).toFixed(2)} %` : ""
            },
            {
                name: "Pre-Tax %",    id: "pre_tax_return_pct",    width: 110, align: "right",
                format: v => v ? `${parseFloat(v).toFixed(2)} %` : ""
            },
            { name: "Date",           id: "transaction_date",      width: 100 },
            {
                name: "Type",         id: "transaction_type",      width: 100,
                format: (value, _cells, _col, r) => {
                    if (r?.indent === 0 && !r._is_total && !value) return `<span class="dt-group-meta">${__("TOTAL")}</span>`;
                    return esc(value);
                }
            },
            {
                name: "Quantity",     id: "quantity_with_sign",    width: 190, align: "right",
                format: v => v ? formatNumber(v) : ""
            },
            {
                name: "Signed Transaction value", id: "value_with_sign",     width: 240, align: "right",
                format: v => formatMoney(v)
            }
        ];

        const host = document.getElementById("dt");
        // Clear any previous table instance (e.g. when re-rendering after
        // toggling "Show in Crores") so we don't stack two DataTables.
        if (host) host.innerHTML = "";
        const totalH = computeTableHeight();
        host.style.height = totalH + "px";
        // Hidden until the groups are collapsed below - otherwise every fund
        // and transaction row (with Entity / Date / Type) flashes for a
        // moment before folding into the group totals.
        host.style.visibility = "hidden";

        const dt = new frappe.DataTable("#dt", {
            columns: columns,
            data: rows,
            treeView: true,
            layout: "fixed",
            inlineFilters: true,
            noDataMessage: "No Data"
        });

        currentDt = dt;
        currentRows = rows;
        currentMetricLabel = page.main.find('#modal-title').text() || "Drilldown";

        setTimeout(() => {
            try {
                dt.rowmanager.collapseAllNodes();
            } finally {
                host.style.visibility = "";  // always show it, even if collapsing failed
            }
            try { dt.style.setBodyStyle(); } catch (e) { /* noop */ }

            // Highlight the TOTAL row. We can't rely on positional index
            // anymore because collapseAllNodes() hides child rows, so the
            // visible .dt-row elements no longer line up 1:1 with `rows`.
            // Instead, find the row in the DOM whose source data has
            // _is_total === 1.
            // Say what the filter boxes take: text everywhere, and on number
            // columns also comparisons (frappe DataTable supports > < = !=).
            const numericCols = new Set(["closing_value", "avg_investment", "xirr_percent",
                "pre_tax_return_pct", "quantity_with_sign", "value_with_sign"]);
            $("#dt .dt-filter:not([disabled])").each(function () {
                const col = columns[(parseInt($(this).attr("data-col-index"), 10) || 0) - 1];
                const numeric = col && numericCols.has(col.id);
                $(this).attr("placeholder", numeric ? __("e.g. >100") : __("Filter…"))
                    .attr("title", numeric
                        ? __("Type a value, or compare: >100, <5, =0, !=0")
                        : __("Type to show matching rows"));
            });

            const totalIdx = rows.findIndex(r => r && r._is_total);
            if (totalIdx >= 0) {
                // DataTable adds data-row-index attribute matching the
                // index in the source data array.
                const $totalRow = $(`#dt .dt-row[data-row-index='${totalIdx}']`);
                if ($totalRow.length) {
                    $totalRow.addClass("endow-total-row");
                } else {
                    // Fallback: scan all rendered rows and look for
                    // "Grand Total" text in the fund column. This handles
                    // any DataTable version that uses different attrs.
                    $("#dt .dt-row").each(function () {
                        const txt = $(this).find(".dt-cell").first().text().trim();
                        if (txt === "Grand Total" || txt === "TOTAL") {
                            $(this).addClass("endow-total-row");
                        }
                    });
                }
            }
        }, 150);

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
    //  MIS VIEW  ·  Five-panel summary (Asset Class, Market Cap,
    //  Equity Instruments, Fixed Income, Credit Rating)
    //  Lazy-loaded on first tab switch.
    // ============================================================
    const MIS_API_METHOD = "endowments.endowments.report.transaction_report.mis_dashboard_data.get_mis_summary";

    let misLoaded = false;       // becomes true after first successful fetch
    let misLastDates = null;     // snapshot of dates+filters at last fetch

    const MIS_PALETTE = {
        equity: "#2563eb",
        ltd:    "#0891b2",
        std:    "#15803d",
        aif:    "#b45309",
        pe:     "#7c3aed",
        AAA: "#15803d",
        "AA+": "#0891b2",
        AA: "#b45309",
        "A+": "#dc2626",
        A: "#dc2626",
        BBB: "#7c2d12",
        Other: "#64748b",
    };

    function misFmt(v, decimals = 2) {
        const n = parseFloat(v || 0);
        return n.toLocaleString("en-IN", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    }
    function misPct(v, decimals = 2) {
        return parseFloat(v || 0).toFixed(decimals);
    }
    function misBpsLabel(bps) {
        const sign = bps > 0 ? "+" : (bps < 0 ? "−" : "");
        return `${sign}${Math.abs(bps)} bps`;
    }
    function misBpsClass(bps) {
        if (bps > 0) return "beat";
        if (bps < 0) return "miss";
        return "flat";
    }
    function misReturnClass(v) {
        const n = parseFloat(v || 0);
        if (n > 0) return "ret-pos";
        if (n < 0) return "ret-neg";
        return "";
    }
    function misAssetSwatch(key) {
        if (key === "EQUITY") return MIS_PALETTE.equity;
        if (key === "LONG TERM DEBT") return MIS_PALETTE.ltd;
        if (key === "SHORT TERM DEBT") return MIS_PALETTE.std;
        return "#64748b";
    }

    // ----- Chart.js lazy loader (reused by MIS donuts) -----
    function loadChartJs() {
        return new Promise((resolve, reject) => {
            if (typeof Chart !== "undefined") return resolve();
            const s = document.createElement("script");
            s.src = "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js";
            s.onload = () => resolve();
            s.onerror = () => reject(new Error("Chart.js failed to load"));
            document.head.appendChild(s);
        });
    }

    // ----- MIS render fragments -----
    //
    // The MIS Summary view follows the foundation's standard 4-panel
    // layout (per stakeholder wireframe):
    //
    //   ┌──────────────────────┬──────────────────────┐
    //   │  Portfolio Mix       │  Entity Mix          │
    //   │  (Closing AUM / %)   │  (Closing AUM / %)   │
    //   ├──────────────────────┼──────────────────────┤
    //   │  Equity Exposure     │  Non-Equity Exposure │
    //   │  & Return Profile    │  & Return Profile    │
    //   └──────────────────────┴──────────────────────┘
    //
    // Each panel is a self-contained card so they can stack vertically
    // on smaller screens.

    // Build the data-* attributes + clickable class for a row that has a
    // backend `drill` object ({field, values}). Returns "" when the row
    // has nothing to drill into (e.g., an "Unknown" entity or empty group),
    // so those rows stay non-clickable.
    // Build the clickable data-* attributes for a drillable row/bar.
    //
    // Two call styles, both supported:
    //   drillAttrs({field, values}, label)        ← backend-supplied drill obj
    //   drillAttrsFor(field, value, label)         ← explicit (panel decides)
    //
    // The explicit form means the dashboard is clickable even when the
    // backend doesn't emit a `drill` object — each panel knows which
    // filter field its rows map to.
    function drillAttrs(drill, label) {
        if (!drill || !drill.field) return "";
        let values = drill.values;
        if (!Array.isArray(values)) values = values != null ? [values] : [];
        if (!values.length) return "";
        const valuesAttr = encodeURIComponent(JSON.stringify(values));
        const labelAttr = encodeURIComponent(label || "");
        return `class="mis-drillable" data-drill-field="${drill.field}" `
             + `data-drill-values="${valuesAttr}" data-drill-label="${labelAttr}"`;
    }

    // Explicit helper: build drill attrs for a single field+value, where
    // the panel itself knows the filter field. Skips non-drillable values
    // (empty, "Unknown", subtotal placeholders).
    function drillAttrsFor(field, value, label) {
        if (!field || value === undefined || value === null) return "";
        const v = String(value).trim();
        if (!v || v.toLowerCase() === "unknown") return "";
        return drillAttrs({ field: field, values: [v] }, label != null ? label : v);
    }

    // Build drill attrs from a list of raw values (for subtotal rows that
    // aggregate several sub_cats). Empty list → not clickable.
    function drillAttrsForList(field, values, label) {
        if (!field || !Array.isArray(values) || !values.length) return "";
        return drillAttrs({ field: field, values: values }, label);
    }

    // Build a COMPLETE attribute string (class + data-*) for an element
    // that ALREADY needs a base class (e.g. "alloc-row"). This avoids
    // emitting a second `class="..."` attribute — browsers keep only the
    // first class attribute and silently drop the rest, which would strip
    // the "mis-drillable" hook off bar rows and break their click handler.
    //
    // Returns: class="alloc-row mis-drillable" data-drill-...   (drillable)
    //      or: class="alloc-row"                                (not drillable)
    function drillRowAttrs(baseClass, field, values, label) {
        let vals = values;
        if (!Array.isArray(vals)) vals = (vals != null && vals !== "") ? [String(vals)] : [];
        // Drop empty / "unknown" single values
        vals = vals.filter(v => {
            const s = String(v).trim();
            return s && s.toLowerCase() !== "unknown";
        });
        if (!field || !vals.length) {
            return `class="${baseClass}"`;
        }
        const valuesAttr = encodeURIComponent(JSON.stringify(vals));
        const labelAttr = encodeURIComponent(label || "");
        return `class="${baseClass} mis-drillable" data-drill-field="${field}" `
             + `data-drill-values="${valuesAttr}" data-drill-label="${labelAttr}"`;
    }

    // Resolve a row's drill spec from a backend `drill` object if present,
    // else fall back to an explicit (field, value). Returns {field, values}.
    function resolveDrill(r, fallbackField, fallbackValue) {
        if (r && r.drill && r.drill.field) {
            let v = r.drill.values;
            if (!Array.isArray(v)) v = v != null ? [v] : [];
            return { field: r.drill.field, values: v };
        }
        return { field: fallbackField, values: [fallbackValue] };
    }

    // Panel 1: Portfolio Mix — Equity / Long Term Debt / Short Term Debt
    function misRenderPortfolioMix(ac) {
        // Combined view:
        //   1. Horizontal bars at the top — fast visual read of the mix
        //   2. Detail table below — AUM / % / Return / Benchmark per row
        // Card uses card-body for the bars (with padding) plus a borderless
        // table beneath, so the two sections feel like one unit.

        const bars = ac.rows.map(r => {
            const d = resolveDrill(r, "category", r.name);
            return `
            <div ${drillRowAttrs("alloc-row", d.field, d.values, r.name)}>
                <div class="name">
                    <span class="swatch" style="background:${misAssetSwatch(r.key)}"></span>
                    ${r.name}
                </div>
                <div class="bar"><div class="fill" style="width:${r.pct}%; background:${misAssetSwatch(r.key)}">${misPct(r.pct)}%</div></div>
                <div class="vals">
                    <span class="aum">₹${misFmt(r.aum_cr)} Cr</span>
                    <span class="pct">${misPct(r.pct)}%</span>
                </div>
            </div>
        `;
        }).join("");

        const detailRows = ac.rows.map(r => `
            <tr ${r.drill ? drillAttrs(r.drill, r.name) : drillAttrsFor("category", r.name, r.name)}>
                <td class="cat">
                    <span class="swatch" style="background:${misAssetSwatch(r.key)}"></span>
                    ${r.name}
                </td>
                <td class="num">${misFmt(r.aum_cr)}</td>
                <td class="num">${misPct(r.pct)}%</td>
                <td class="num">
                    <span class="${misReturnClass(r.annualized_pct)}">${misPct(r.annualized_pct)}%</span>
                </td>
                <td class="num">
                    <span title="${r.benchmark_label || 'Benchmark'}">${misPct(r.benchmark_pct)}%</span>
                </td>
                <td class="num">
                    <span class="bench-pill ${misBpsClass(r.alpha_bps)}">${misBpsLabel(r.alpha_bps)}</span>
                </td>
            </tr>
        `).join("");

        return `
            <div class="card">
                <div class="card-head">
                    <div class="title">Portfolio Mix</div>
                    <div class="sub">Closing AUM / (%)</div>
                </div>
                <div class="card-body">
                    <div class="alloc-bar-wrap">${bars}</div>
                </div>
                <table class="tbl tbl-embedded">
                    <thead>
                        <tr>
                            <th>Asset Class</th>
                            <th class="num">AUM (₹ Cr)</th>
                            <th class="num">% of AUM</th>
                            <th class="num">Return %</th>
                            <th class="num">Benchmark %</th>
                            <th class="num">Alpha</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${detailRows}
                        <tr class="total mis-total-drillable" data-drill-label="${encodeURIComponent("Total Portfolio")}">
                            <td>Total Portfolio</td>
                            <td class="num">${misFmt(ac.total.aum_cr)}</td>
                            <td class="num">100.00%</td>
                            <td class="num">${misPct(ac.total.annualized_pct)}%</td>
                            <td class="num">${misPct(ac.total.benchmark_pct)}%</td>
                            <td class="num">
                                <span class="bench-pill ${misBpsClass(ac.total.alpha_bps)}">${misBpsLabel(ac.total.alpha_bps)}</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    // Panel 2: Entity Mix — closing AUM and % per entity (APT, IIIT, etc.)
    function misRenderEntityMix(em) {
        if (!em || !em.rows || !em.rows.length) {
            return `
                <div class="card">
                    <div class="card-head">
                        <div class="title">Entity Mix</div>
                        <div class="sub">Closing AUM / (%)</div>
                    </div>
                    <div class="card-body">
                        <div style="color:var(--fg-2); font-size:12px; padding:20px; text-align:center;">
                            No entity data available.
                        </div>
                    </div>
                </div>
            `;
        }

        // Generate a stable, distinct color per entity (deterministic
        // hash so re-renders keep the same color for the same entity)
        const entityColor = (name) => {
            let hash = 0;
            for (let i = 0; i < name.length; i++) {
                hash = ((hash << 5) - hash) + name.charCodeAt(i);
                hash |= 0;
            }
            const palette = [
                "#2563eb", "#0891b2", "#15803d", "#b45309",
                "#7c3aed", "#db2777", "#0d9488", "#ca8a04"
            ];
            return palette[Math.abs(hash) % palette.length];
        };

        const bars = em.rows.map(r => {
            const color = entityColor(r.name);
            const d = resolveDrill(r, "entity", r.name);
            return `
                <div ${drillRowAttrs("alloc-row", d.field, d.values, r.name)}>
                    <div class="name">
                        <span class="swatch" style="background:${color}"></span>
                        ${r.name}
                    </div>
                    <div class="bar"><div class="fill" style="width:${r.pct}%; background:${color}">${misPct(r.pct)}%</div></div>
                    <div class="vals">
                        <span class="aum">₹${misFmt(r.aum_cr)} Cr</span>
                        <span class="pct">${misPct(r.pct)}%</span>
                    </div>
                </div>
            `;
        }).join("");

        return `
            <div class="card">
                <div class="card-head">
                    <div class="title">Entity Mix</div>
                    <div class="sub">Closing AUM / (%)</div>
                </div>
                <div class="card-body">
                    <div class="alloc-bar-wrap">${bars}</div>
                </div>
            </div>
        `;
    }

    // Panel 3: Equity Exposure & Return Profile
    // Direct / MF / ETF / AIF / Listed Total / PE / Equity Total
    function misRenderEquityExposure(eq) {
        // Separate Private Equity from the listed instruments so we can
        // render: listed rows → Listed Total → Private Equity → Equity Total
        const isPE = (name) => /private\s*equity/i.test(name || "");
        const listedRows = eq.rows.filter(r => !isPE(r.name));
        const peRows     = eq.rows.filter(r => isPE(r.name));

        // Map equity panel display names → raw sub_cat value(s) for drill.
        // Used only when the backend doesn't supply r.drill.
        const EQUITY_DISPLAY_TO_SUBCAT = {
            "Direct Holdings": ["Direct"],
            "Mutual Funds":    ["MF"],
            "ETFs":            ["ETF"],
            "Funds (AIF)":     ["AIF"],
            "Private Equity":  ["Private Equity"],
        };
        const equityDrill = (r) => {
            if (r.drill) return drillAttrs(r.drill, r.name);
            const vals = EQUITY_DISPLAY_TO_SUBCAT[r.name] || [r.name];
            return drillAttrsForList("sub_cat", vals, r.name);
        };

        const renderRow = (r) => `
            <tr ${equityDrill(r)}>
                <td class="cat"><span class="swatch" style="background:${r.swatch}"></span>${r.name}</td>
                <td class="num">${misFmt(r.aum_cr)}</td>
                <td class="num">${misPct(r.pct)}%</td>
                <td class="num"><span class="${misReturnClass(r.ret_pct)}">${misPct(r.ret_pct)}%</span></td>
            </tr>
        `;

        const listedRowsHtml = listedRows.map(renderRow).join("");
        const peRowsHtml      = peRows.map(renderRow).join("");

        return `
            <div class="card table-card">
                <div class="card-head">
                    <div class="title">Equity Exposure &amp; Return Profile</div>
                    <div class="sub">By instrument · (%)</div>
                </div>
                <table class="tbl">
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th class="num">AUM (₹ Cr)</th>
                            <th class="num">% of Equity</th>
                            <th class="num">Return %</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${listedRowsHtml}
                        <tr class="subtotal mis-drillable"
                            data-drill-field="sub_cat"
                            data-drill-values="${encodeURIComponent(JSON.stringify(["Direct", "MF", "ETF", "AIF"]))}"
                            data-drill-label="${encodeURIComponent("Listed Total (Equity)")}">
                            <td>Listed Total</td>
                            <td class="num">${misFmt(eq.listed_subtotal.aum_cr)}</td>
                            <td class="num">${misPct(eq.listed_subtotal.pct)}%</td>
                            <td class="num"><span class="${misReturnClass(eq.listed_subtotal.ret_pct)}">${misPct(eq.listed_subtotal.ret_pct)}%</span></td>
                        </tr>
                        ${peRowsHtml}
                        <tr class="total mis-drillable"
                            data-drill-field="category"
                            data-drill-values="${encodeURIComponent(JSON.stringify(["Equity"]))}"
                            data-drill-label="${encodeURIComponent("Equity Total")}">
                            <td>Equity Total</td>
                            <td class="num">${misFmt(eq.total.aum_cr)}</td>
                            <td class="num">100.00%</td>
                            <td class="num">${misPct(eq.total.ret_pct)}%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    // Panel 4: Non-Equity Exposure & Return Profile
    // Short-term MF / CP / (A subtotal) / Long-term varieties /
    // (B Total Direct) / AIF (C) / (D = B+C) / (E = A+D Total Fixed Income)
    function misRenderNonEquityExposure(fi) {
        // Map Non-Equity display names → raw sub_cat value(s) for drill.
        // Subtotal rows aggregate their constituent sub_cats. Used only
        // when the backend doesn't supply r.drill.
        const NONEQ_DISPLAY_TO_SUBCAT = {
            "Short-term MF (Liquid)":           ["Liquid MF"],
            "Short-term MF":                    ["Liquid MF"],
            "Commercial Paper":                 ["CP"],
            "Arbitrage Fund":                   ["Arbitrage fund"],
            "Long-term MF (Gilt Funds)":        ["MF"],
            "Other Long-term · M2M GSEC":       ["Direct M2M - GSEC"],
            "Other Long-term · M2M Corp Bonds": ["Direct M2M - Corp Bonds"],
            "Other Long-term · M2M Others":     ["Direct M2M - Others"],
            "Direct HTM":                       ["Direct HTM"],
            "Tax Free Bonds":                   ["Taxfree", "Tax Free", "Tax Free Bonds"],
            "AIF (C)":                          ["AIF"],
            // Subtotals → union of constituents
            "Short-term debt (A)":              ["Liquid MF", "CP", "Arbitrage fund"],
            "Total Direct Holding (B)":         ["MF", "Direct M2M - GSEC", "Direct M2M - Corp Bonds",
                                                 "Direct M2M - Others", "Direct HTM",
                                                 "Taxfree", "Tax Free", "Tax Free Bonds"],
            "Long term debt (D = B+C)":         ["MF", "Direct M2M - GSEC", "Direct M2M - Corp Bonds",
                                                 "Direct M2M - Others", "Direct HTM",
                                                 "Taxfree", "Tax Free", "Tax Free Bonds", "AIF"],
        };

        const noneqAttrs = (r, baseCls) => {
            // Prefer backend drill object if present
            if (r.drill && r.drill.field && Array.isArray(r.drill.values) && r.drill.values.length) {
                const valuesAttr = encodeURIComponent(JSON.stringify(r.drill.values));
                const labelAttr = encodeURIComponent(r.name || "");
                const cls = ["mis-drillable", baseCls].filter(Boolean).join(" ");
                return `class="${cls}" data-drill-field="${r.drill.field}" `
                     + `data-drill-values="${valuesAttr}" data-drill-label="${labelAttr}"`;
            }
            // Fallback: map display name → raw sub_cats
            const vals = NONEQ_DISPLAY_TO_SUBCAT[r.name];
            if (vals && vals.length) {
                const valuesAttr = encodeURIComponent(JSON.stringify(vals));
                const labelAttr = encodeURIComponent(r.name || "");
                const cls = ["mis-drillable", baseCls].filter(Boolean).join(" ");
                return `class="${cls}" data-drill-field="sub_cat" `
                     + `data-drill-values="${valuesAttr}" data-drill-label="${labelAttr}"`;
            }
            // Not drillable — keep any base styling class
            return baseCls ? `class="${baseCls}"` : "";
        };

        const rows = fi.rows.map(r => {
            const baseCls = r.level === 1 ? "subtotal" : "";
            const attrs = noneqAttrs(r, baseCls);
            return `
                <tr ${attrs}>
                    <td>${r.name}</td>
                    <td class="num">${misFmt(r.aum_cr)}</td>
                    <td class="num">${misPct(r.pct)}%</td>
                    <td class="num"><span class="${misReturnClass(r.ret_pct)}">${misPct(r.ret_pct)}%</span></td>
                </tr>
            `;
        }).join("");

        return `
            <div class="card table-card">
                <div class="card-head">
                    <div class="title">Non-Equity Exposure &amp; Return Profile</div>
                    <div class="sub">Fixed income · (%)</div>
                </div>
                <table class="tbl">
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th class="num">AUM (₹ Cr)</th>
                            <th class="num">% of FI</th>
                            <th class="num">Return %</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                        <tr class="total mis-drillable"
                            data-drill-field="category"
                            data-drill-values="${encodeURIComponent(JSON.stringify(["Long term Debt", "Short term debt", "Long Term Debt", "Short Term Debt"]))}"
                            data-drill-label="${encodeURIComponent("Total Fixed Income")}">
                            <td>${fi.total.name}</td>
                            <td class="num">${misFmt(fi.total.aum_cr)}</td>
                            <td class="num">100.00%</td>
                            <td class="num">${misPct(fi.total.ret_pct)}%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }


    // ----- Donut chart renderer -----
    function misRenderDonut(canvasId, items, legendId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || typeof Chart === "undefined") return;

        // Destroy any prior chart on this canvas (re-render case)
        const existing = Chart.getChart(canvas);
        if (existing) existing.destroy();

        new Chart(canvas, {
            type: "doughnut",
            data: {
                labels: items.map(d => d.name),
                datasets: [{
                    data: items.map(d => d.value),
                    backgroundColor: items.map(d => d.color)
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: "70%",
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleFont: { family: "IBM Plex Mono", size: 11, weight: "600" },
                        bodyFont:  { family: "IBM Plex Mono", size: 11 },
                        titleColor: "#e6ebf2",
                        bodyColor:  "#a4adbd",
                        padding: 10,
                        cornerRadius: 4,
                        displayColors: true,
                        boxWidth: 8,
                        boxHeight: 8,
                        callbacks: {
                            label: function(ctx) {
                                const v = ctx.parsed;
                                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                const p = ((v / total) * 100).toFixed(2);
                                return `  ₹${v.toLocaleString("en-IN", {maximumFractionDigits:2})} Cr · ${p}%`;
                            }
                        }
                    }
                },
                elements: { arc: { borderWidth: 2, borderColor: "#ffffff" } },
                animation: { duration: 700, easing: "easeOutCubic" }
            }
        });

        const total = items.reduce((a, d) => a + d.value, 0);
        const legend = document.getElementById(legendId);
        if (legend) {
            legend.innerHTML = items.map(d => `
                <div class="legend-item">
                    <span class="swatch" style="background:${d.color}"></span>
                    <span class="lbl">${d.name}</span>
                    <span class="num">₹${d.value.toLocaleString("en-IN", {maximumFractionDigits:2})} <small>${((d.value / total) * 100).toFixed(2)}%</small></span>
                </div>
            `).join("");
        }
    }

    // ----- Main MIS render -----
    function misRender(data) {
        const m = data.meta;
        const h = data.headline;
        const ac = data.asset_classes;

        // Portfolio Overview — moved here from the Performance tab.
        // Total AUM (clickable → drilldown) + Annualized / Equity / LTD /
        // STD return cards, each with vs Bench / alpha bps.
        const overviewHtml = `
            <div class="section-title">
                <div class="lhs">Portfolio Overview</div>
                <div class="rhs">${m.start_date} → ${m.end_date}</div>
            </div>
            <div class="headline-row" id="mis-headline-row">
                ${renderHeadline(h, ac)}
            </div>
        `;

        // 2x2 grid: top row = mix panels, bottom row = exposure tables
        const html = [
            overviewHtml,
            `<div class="mis-grid-row">
                ${misRenderPortfolioMix(data.asset_classes)}
                ${misRenderEntityMix(data.entity_mix)}
             </div>`,
            `<div class="mis-grid-row">
                ${misRenderEquityExposure(data.equity_instrument)}
                ${misRenderNonEquityExposure(data.fixed_income)}
             </div>`,
        ].join("");

        page.main.find("#mis-content").html(html);
    }

    function misRenderError(err) {
        const msg = (err && err.message) || "Unknown error";
        page.main.find("#mis-content").html(`
            <div class="state-overlay error">
                <div class="glyph">⚠</div>
                <div class="label">Failed to load MIS data</div>
                <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#64748b;max-width:600px;text-align:center;">
                    ${frappe.utils.escape_html(msg)}
                </div>
            </div>
        `);
    }

    function misRenderLoading() {
        page.main.find("#mis-content").html(`
            <div class="state-overlay">
                <div class="spinner"></div>
                <div class="label">Loading portfolio data…</div>
            </div>
        `);
    }

    // Build a cache key that captures dates AND all 6 filters, so the
    // MIS view refetches whenever any of them changes (not just dates).
    function misFilterSnapshot() {
        return JSON.stringify({
            s:  start_date.get_value(),
            e:  end_date.get_value(),
            c:  category.get_value(),
            en: entity.get_value(),
            t:  type_field.get_value(),
            nm: new_mis.get_value(),
            sc: sub_cat.get_value(),
            fn: fund_name.get_value(),
        });
    }

    function misFetch() {
        const startVal = start_date.get_value();
        const endVal = end_date.get_value();

        if (!startVal || !endVal) {
            frappe.show_alert({
                message: __("Please pick both Start Date and End Date"),
                indicator: "orange"
            });
            return;
        }

        misRenderLoading();

        frappe.call({
            method: MIS_API_METHOD,
            args: {
                start_date: startVal,
                end_date:   endVal,
                category:   category.get_value(),
                entity:     entity.get_value(),
                type:       type_field.get_value(),
                new_mis:    new_mis.get_value(),
                sub_cat:    sub_cat.get_value(),
                fund_name:  fund_name.get_value(),
            },
            callback: function(r) {
                if (r && r.message) {
                    try {
                        misRender(r.message);
                        misLoaded = true;
                        misLastDates = misFilterSnapshot();
                    } catch (err) {
                        console.error("MIS Dashboard render error:", err);
                        misRenderError(err);
                    }
                } else {
                    misRenderError(new Error("Empty response from server"));
                }
            },
            error: function(err) {
                console.error("MIS Dashboard API error:", err);
                misRenderError(err);
            }
        });
    }


    // ============================================================
    //  TAB SWITCHER
    //  Two views: Performance (default) and MIS Summary.
    //  Switching to MIS lazy-loads the data on first activation,
    //  and refetches automatically when the date range has changed.
    // ============================================================
    function activateView(view) {
        // Toggle tab visual state
        page.main.find(".endow-tab").removeClass("active");
        page.main.find(`.endow-tab[data-view='${view}']`).addClass("active");

        // Toggle view containers
        if (view === "mis") {
            page.main.find("#view-performance").hide();
            page.main.find("#view-mis").show();

            // Fetch on first activation, or when dates/filters have
            // changed since the last fetch. Skip if unchanged (cached view).
            const currentSnapshot = misFilterSnapshot();
            if (!misLoaded || misLastDates !== currentSnapshot) {
                misFetch();
            }
        } else {
            page.main.find("#view-mis").hide();
            page.main.find("#view-performance").show();
        }
    }

    // Wire the tab buttons
    page.main.on("click", ".endow-tab", function () {
        const view = $(this).data("view");
        activateView(view);
    });

    // Total AUM card (in MIS Portfolio Overview) → open drilldown.
    // Delegated because #mis-content is re-rendered on each MIS fetch.
    page.main.on("click", ".aum-card-clickable", function () {
        const metric = $(this).data("drilldown") || "closing";
        const label = $(this).data("drilldown-label") || "Total AUM";
        loadDrilldown(metric, label);
    });

    // Any MIS panel/table row tagged .mis-drillable → open the drilldown
    // filtered to that row's category / entity / sub_cat. Delegated so it
    // survives the #mis-content re-render on every MIS fetch.
    page.main.on("click", ".mis-drillable", function (e) {
        e.preventDefault();
        e.stopPropagation();

        const field = $(this).data("drill-field");
        const rawValues = $(this).data("drill-values");
        const rawLabel = $(this).data("drill-label");
        if (!field || !rawValues) return;

        let values;
        try {
            values = JSON.parse(decodeURIComponent(rawValues));
        } catch (err) {
            console.error("Bad drill values:", rawValues, err);
            return;
        }
        if (!Array.isArray(values) || !values.length) return;

        const label = rawLabel ? decodeURIComponent(rawLabel) : "Detail";
        loadDrilldownFiltered("closing", label, { field: field, values: values });
    });

    // "Total Portfolio" row → open the full (unfiltered) drilldown, same
    // as the Total AUM card. Uses only the active global filters.
    page.main.on("click", ".mis-total-drillable", function (e) {
        e.preventDefault();
        e.stopPropagation();
        const rawLabel = $(this).data("drill-label");
        const label = rawLabel ? decodeURIComponent(rawLabel) : "Total Portfolio";
        loadDrilldown("closing", label);
    });

    // Backward-compatible handler for the older bar-chart drilldown class
    // (.mis-bar-drillable using a singular data-drill-value attribute).
    // The unified .mis-drillable system above covers bars too, but this
    // keeps any markup using the older convention working.
    page.main.on("click", ".mis-bar-drillable", function (e) {
        e.preventDefault();
        e.stopPropagation();

        const field = $(this).data("drill-field");
        const rawValue = $(this).data("drill-value");
        const rawLabel = $(this).data("drill-label");
        if (!field || rawValue === undefined || rawValue === null || rawValue === "") return;

        const value = decodeURIComponent(String(rawValue));
        const label = rawLabel ? decodeURIComponent(String(rawLabel)) : value;

        loadDrilldownFiltered("closing", label, { field: field, values: [value] });
    });

    // When user clicks Apply on the date range, refresh MIS too if it's
    // the active view (so dates stay in sync between the two views).
    // The existing refresh_btn handler runs refreshCards() for Performance;
    // we piggyback to also refresh MIS when active.
    const _origRefreshHandler = refresh_btn.$input.off("click").on("click", function () {
        const activeView = page.main.find(".endow-tab.active").data("view");
        if (activeView === "mis") {
            misFetch();
        } else {
            refreshCards();
        }
    });



    // ============================================================
    //  INIT  ·  MIS Summary is the default (Performance tab hidden).
    //  Still warm the Performance KPI data in the background so the tab
    //  is instant if it's re-enabled later.
    // ============================================================
    refreshCards();          // populates Performance KPI grid (hidden view)
    activateView("mis");     // show MIS Summary and fetch its data

    // ============================================================
    //  PRICE FRESHNESS BAR — shows the latest available price date
    //  for each price source (Mutual Fund / Other Investment /
    //  OI ISIN-Entity / AIF). Nearest-prior pricing means a source
    //  may lag the report's end_date; this makes that visible.
    // ============================================================
    (function initPriceFreshness() {
        // Inject a slim bar just under the page header if not present.
        if (!page.main.find('#price-freshness').length) {
            const bar = $(`
                <div id="price-freshness" style="
                    display:flex; flex-wrap:wrap; gap:18px; align-items:center;
                    padding:8px 28px; font-family:'IBM Plex Mono',monospace;
                    font-size:11px; color:#64748b;
                    background:#fafbfc; border-bottom:1px solid #e5e7eb;">
                    <span style="font-weight:600; letter-spacing:0.08em;
                        text-transform:uppercase; color:#475569;">Prices as of</span>
                    <span data-fresh="mutual_fund">MF: …</span>
                    <span data-fresh="other_investment">OI: …</span>
                    <span data-fresh="aif">AIF: …</span>
                </div>`);
            // Place at the very top of the page body content.
            page.main.prepend(bar);
        }

        frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_price_freshness",
            callback: function (r) {
                const f = (r && r.message) || {};
                const labels = {
                    mutual_fund: 'MF',
                    other_investment: 'OI',
                    aif: 'AIF',
                };
                Object.keys(labels).forEach(function (k) {
                    const el = page.main.find(`#price-freshness [data-fresh="${k}"]`);
                    const d = f[k] ? String(f[k]).slice(0, 10) : '—';
                    el.text(`${labels[k]}: ${d}`);
                });
            },
            error: function () {
                page.main.find('#price-freshness [data-fresh]').each(function () {
                    $(this).text($(this).text().replace('…', '—'));
                });
            }
        });
    })();

};