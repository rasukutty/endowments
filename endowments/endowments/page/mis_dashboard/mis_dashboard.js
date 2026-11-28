frappe.pages['mis-dashboard'].on_page_load = function(wrapper) {

    // ============================================================
    //  MIS DASHBOARD — Endowment Portfolio
    //  Dynamic version — pulls data from get_mis_summary()
    // ============================================================

    const page = frappe.ui.make_app_page({
        parent: wrapper,
        title: "MIS Dashboard · Endowment Portfolio",
        single_column: true
    });

    // Adjust this if your app/module path differs
    const API_METHOD = "endowments.endowments.report.transaction_report.mis_dashboard_data.get_mis_summary";

    // Default period — fiscal year start to current month-end
    const defaultStart = "2024-04-01";
    const defaultEnd = "2025-01-31";


    // ================= FILTERS (page header) =================
    const startField = page.add_field({
        label: "Start Date",
        fieldtype: "Date",
        default: defaultStart
    });

    const endField = page.add_field({
        label: "End Date",
        fieldtype: "Date",
        default: defaultEnd
    });

    const refreshBtn = page.add_field({ fieldtype: "Button" });
    refreshBtn.$input.addClass("btn-mis-refresh").text("Apply");


    // ================= MONTH-END-ONLY DATE PICKER =================
    function isMonthEnd(date) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const next = new Date(d);
        next.setDate(d.getDate() + 1);
        return next.getDate() === 1;
    }

    function snapToMonthEnd(date) {
        const d = new Date(date);
        return new Date(d.getFullYear(), d.getMonth() + 1, 0);
    }

    function ymd(date) {
        const d = new Date(date);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
    }

    function restrictToMonthEnds(field) {
        const $input = field.$input;
        if (!$input || !$input.length) return;

        if (!document.getElementById("mis-datepicker-style")) {
            $('<style id="mis-datepicker-style">').text(`
                .datepicker--cell.month-end-faded {
                    color: #cbd5e1 !important;
                    opacity: 0.4 !important;
                }
                .datepicker--cell.month-end-faded:hover {
                    background: transparent !important;
                    color: #cbd5e1 !important;
                }
            `).appendTo("head");
        }

        const fadeCells = () => {
            document.querySelectorAll(".datepicker--cell.-day-").forEach(cell => {
                const yr = parseInt(cell.getAttribute("data-year"), 10);
                const mo = parseInt(cell.getAttribute("data-month"), 10);
                const dy = parseInt(cell.getAttribute("data-date"), 10);
                if (isNaN(yr) || isNaN(mo) || isNaN(dy)) return;
                if (!isMonthEnd(new Date(yr, mo, dy))) {
                    cell.classList.add("month-end-faded");
                } else {
                    cell.classList.remove("month-end-faded");
                }
            });
        };

        const snapValue = () => {
            const cur = field.get_value();
            if (!cur) return;
            const d = new Date(cur);
            if (isNaN(d) || isMonthEnd(d)) return;
            field.set_value(ymd(snapToMonthEnd(d)));
        };

        snapValue();

        const tryHook = () => {
            const dp = $input.data("datepicker");
            if (!dp || !dp.opts || dp._misHooked) return !!dp;
            const userOnSelect = dp.opts.onSelect;
            dp.opts.onSelect = function(formattedDate, date, instance) {
                if (date && !isMonthEnd(date)) {
                    const snapped = snapToMonthEnd(date);
                    field.set_value(ymd(snapped));
                    try { instance.selectDate && instance.selectDate(snapped); } catch (e) {}
                }
                if (typeof userOnSelect === "function") {
                    return userOnSelect.apply(this, arguments);
                }
            };
            dp._misHooked = true;
            return true;
        };

        let calBound = false;
        $input.on("focus click", () => {
            tryHook();
            fadeCells();
            setTimeout(fadeCells, 60);
            setTimeout(fadeCells, 200);

            if (!calBound) {
                const findCal = () => {
                    const cals = document.querySelectorAll(".datepicker, .datepickers-container .datepicker");
                    for (const c of cals) if (c.offsetParent !== null) return c;
                    return null;
                };
                const cal = findCal();
                if (cal && !cal._misNavBound) {
                    cal._misNavBound = true;
                    cal.addEventListener("click", (e) => {
                        const t = e.target.closest(".datepicker--nav-action, .datepicker--nav-title");
                        if (t) {
                            setTimeout(fadeCells, 0);
                            setTimeout(fadeCells, 50);
                            setTimeout(fadeCells, 150);
                        }
                    }, true);
                    calBound = true;
                }
            }
        });

        $input.on("change blur", snapValue);
    }

    restrictToMonthEnds(startField);
    restrictToMonthEnds(endField);


    // ================= FONTS =================
    if (!document.getElementById("mis-dashboard-fonts")) {
        const link = document.createElement("link");
        link.id = "mis-dashboard-fonts";
        link.rel = "stylesheet";
        link.href = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap";
        document.head.appendChild(link);
    }


    // ================= STYLES =================
    if (!document.getElementById("mis-dashboard-style")) {
        $('<style id="mis-dashboard-style">').text(`

            .mis-wrap {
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
                --positive-2: #16a34a;
                --positive-soft: #dcfce7;
                --negative:   #b91c1c;
                --negative-2: #dc2626;
                --negative-soft: #fee2e2;
                --neutral:    #b45309;
                --info:       #0891b2;
                --equity:     #2563eb;
                --ltd:        #0891b2;
                --std:        #15803d;
                --aif:        #b45309;
                --pe:         #7c3aed;
                --sans:       'IBM Plex Sans', -apple-system, sans-serif;
                --mono:       'IBM Plex Mono', 'SF Mono', monospace;
                --radius:     6px;
                --shadow-sm:  0 1px 2px rgba(15, 23, 42, 0.04);
                --shadow:     0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
                background: var(--bg-0);
                color: var(--fg-0);
                font-family: var(--sans);
                -webkit-font-smoothing: antialiased;
                line-height: 1.45;
            }
            .mis-wrap *, .mis-wrap *::before, .mis-wrap *::after { box-sizing: border-box; }

            .layout-main-section:has(.mis-wrap) .page-head .title-area,
            .layout-main-section:has(.mis-wrap) .page-head .page-title { display: none !important; }
            .layout-main-section:has(.mis-wrap) { padding: 0 !important; background: var(--bg-0); }

            /* Filter bar */
            [data-page-route="mis-dashboard"] .page-head .page-form, [data-page-route="mis-dashboard"] .page-form {
                background: #ffffff !important;
                border: none !important;
                border-bottom: 1px solid #e5e7eb !important;
                padding: 12px 28px !important;
                margin: 0 !important;
                display: flex !important;
                gap: 12px !important;
                align-items: flex-end !important;
            }
            [data-page-route="mis-dashboard"] .page-form .frappe-control {
                margin: 0 !important;
                flex: 0 1 200px;
                min-width: 160px;
                display: flex !important;
                flex-direction: column !important;
            }
            [data-page-route="mis-dashboard"] .page-form .frappe-control label {
                display: block !important;
                font-family: 'IBM Plex Mono', monospace !important;
                font-size: 9.5px !important;
                font-weight: 600 !important;
                letter-spacing: 0.12em !important;
                text-transform: uppercase !important;
                color: #64748b !important;
                margin: 0 0 5px 0 !important;
            }
            [data-page-route="mis-dashboard"] .page-form .frappe-control input.input-with-feedback, 
            [data-page-route="mis-dashboard"] .page-form .frappe-control .form-control {
                border: 1px solid #e5e7eb !important;
                border-radius: 4px !important;
                background: #ffffff !important;
                font-family: 'IBM Plex Mono', monospace !important;
                font-size: 12.5px !important;
                color: #0f172a !important;
                padding: 7px 10px !important;
                min-height: 34px !important;
                box-shadow: 0 1px 2px rgba(15,23,42,0.04) !important;
            }
            [data-page-route="mis-dashboard"] .page-form .frappe-control input:focus {
                border-color: #2563eb !important;
                box-shadow: 0 0 0 3px rgba(37,99,235,0.12) !important;
                outline: none !important;
            }
            [data-page-route="mis-dashboard"] .page-form .btn-mis-refresh {
                background: #2563eb !important;
                color: #fff !important;
                border: 1px solid #2563eb !important;
                border-radius: 4px !important;
                font-size: 11.5px !important;
                font-weight: 600 !important;
                padding: 8px 18px !important;
                min-height: 34px !important;
                cursor: pointer;
            }
            [data-page-route="mis-dashboard"] .page-form .btn-mis-refresh:hover { background: #1d4ed8 !important; }

            /* Top bar */
            .mis-wrap .topbar {
                background: var(--bg-1);
                border-bottom: 1px solid var(--line);
                padding: 14px 28px;
                display: flex; align-items: center; justify-content: space-between;
                gap: 24px;
            }
            .mis-wrap .ident { display: flex; align-items: center; gap: 14px; }
            .mis-wrap .ident .glyph {
                width: 36px; height: 36px; border-radius: 6px;
                background: linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%);
                display: flex; align-items: center; justify-content: center;
                font-family: var(--mono); font-weight: 700; font-size: 13px; color: #fff;
                box-shadow: var(--shadow-sm);
            }
            .mis-wrap .ident .titles .name {
                font-size: 16px; font-weight: 600; line-height: 1.2;
                letter-spacing: -0.01em; color: var(--fg-0);
            }
            .mis-wrap .ident .titles .sub {
                font-family: var(--mono); font-size: 10.5px; font-weight: 500;
                color: var(--fg-2); text-transform: uppercase; letter-spacing: 0.08em;
                margin-top: 2px;
            }
            .mis-wrap .live-strip { display: flex; gap: 32px; }
            .mis-wrap .live-strip .item { display: flex; flex-direction: column; gap: 2px; }
            .mis-wrap .live-strip .k {
                color: var(--fg-2); font-size: 9.5px; text-transform: uppercase;
                letter-spacing: 0.12em; font-weight: 600; font-family: var(--mono);
            }
            .mis-wrap .live-strip .v {
                color: var(--fg-0); font-weight: 500; font-size: 12px;
                font-family: var(--mono); font-variant-numeric: tabular-nums;
            }
            .mis-wrap .live-strip .v.live::before {
                content: ""; display: inline-block; width: 7px; height: 7px;
                background: var(--positive-2); border-radius: 50%; margin-right: 6px;
                box-shadow: 0 0 0 0 rgba(22,163,74,0.4);
                animation: mis-pulse 2s infinite; vertical-align: middle;
            }
            @keyframes mis-pulse {
                0%, 100% { box-shadow: 0 0 0 0 rgba(22,163,74,0.4); }
                50% { box-shadow: 0 0 0 6px rgba(22,163,74,0); }
            }

            /* Content */
            .mis-wrap .content {
                padding: 20px 28px 40px;
                max-width: 1640px; margin: 0 auto;
                display: flex; flex-direction: column; gap: 22px;
            }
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

            /* Headline */
            .mis-wrap .headline-row {
                display: grid;
                grid-template-columns: minmax(380px, 1.6fr) repeat(3, 1fr);
                gap: 12px;
            }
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
                font-family: var(--mono); font-size: 44px; font-weight: 500;
                line-height: 1; letter-spacing: -0.025em;
                display: flex; align-items: baseline; gap: 6px;
                font-variant-numeric: tabular-nums; color: var(--fg-0);
            }
            .mis-wrap .aum-card .value .ccy { font-size: 22px; color: var(--fg-2); font-weight: 400; }
            .mis-wrap .aum-card .value .unit { font-family: var(--sans); font-size: 13px; color: var(--fg-1); font-weight: 500; }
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

            /* Cards */
            .mis-wrap .allocation-row { display: grid; grid-template-columns: 1.1fr 1fr; gap: 12px; }
            .mis-wrap .split-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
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

            /* Tables */
            .mis-wrap .table-card { padding: 0; }
            .mis-wrap .tbl { width: 100%; border-collapse: collapse; font-family: var(--sans); }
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

            /* States */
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

            /* Status bar */
            .mis-wrap .statusbar {
                padding: 9px 28px; background: var(--bg-1);
                border-top: 1px solid var(--line);
                display: flex; justify-content: space-between; align-items: center;
                font-family: var(--mono); font-size: 10px; color: var(--fg-2);
                text-transform: uppercase; letter-spacing: 0.08em;
            }
            .mis-wrap .statusbar .left, .mis-wrap .statusbar .right {
                display: flex; gap: 18px; align-items: center;
            }
            .mis-wrap .statusbar .dot {
                display: inline-block; width: 6px; height: 6px;
                border-radius: 50%; margin-right: 6px; vertical-align: middle;
                background: var(--fg-3);
            }
            .mis-wrap .statusbar .dot.green { background: var(--positive-2); }
            .mis-wrap .statusbar .dot.red { background: var(--negative-2); }

            /* Responsive */
            @media (max-width: 1280px) {
                .mis-wrap .headline-row { grid-template-columns: 1fr 1fr; }
                .mis-wrap .aum-card { grid-column: 1 / -1; }
                .mis-wrap .allocation-row, .mis-wrap .split-row { grid-template-columns: 1fr; }
            }
            @media (max-width: 720px) {
                .mis-wrap .topbar { flex-direction: column; align-items: flex-start; gap: 12px; padding: 12px 16px; }
                .mis-wrap .live-strip { width: 100%; gap: 16px; flex-wrap: wrap; }
                .mis-wrap .content { padding: 16px 14px 30px; }
                .mis-wrap .headline-row { grid-template-columns: 1fr; }
                .mis-wrap .aum-card .value { font-size: 32px; }
                .mis-wrap .donut-wrap { flex-direction: column; align-items: stretch; }
                .mis-wrap .donut-canvas-wrap { width: 180px; height: 180px; margin: 0 auto; }
            }

        `).appendTo("head");
    }


    // ================= MARKUP (placeholders only) =================
    page.main.append(`
        <div class="mis-wrap">

            <div class="topbar">
                <div class="ident">
                    <div class="glyph">EM</div>
                    <div class="titles">
                        <div class="name">Endowment Portfolio · MIS</div>
                        <div class="sub" data-mis="period_label">—</div>
                    </div>
                </div>
                <div class="live-strip">
                    <div class="item"><span class="k">Period</span><span class="v" data-mis="period_range">—</span></div>
                    <div class="item"><span class="k">As Of</span><span class="v live" data-mis="as_of">—</span></div>
                    <div class="item"><span class="k">Currency</span><span class="v">INR · CRORE</span></div>
                </div>
            </div>

            <div class="content" id="mis-content">
                <div class="state-overlay">
                    <div class="spinner"></div>
                    <div class="label">Loading portfolio data…</div>
                </div>
            </div>

            <div class="statusbar">
                <div class="left">
                    <span><span class="dot" id="mis-status-dot"></span><span id="mis-status-text">Connecting…</span></span>
                    <span data-mis="row_count">— positions</span>
                </div>
                <div class="right">
                    <span>Endowment Portfolio · Treasury</span>
                    <span id="mis-gen-time">—</span>
                </div>
            </div>

        </div>
    `);


    // ================= CHART.js (lazy-load) =================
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


    // ================= HELPERS =================
    const PALETTE = {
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

    function fmt(v, decimals = 2) {
        const n = parseFloat(v || 0);
        return n.toLocaleString("en-IN", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    }

    function pct(v, decimals = 2) {
        return parseFloat(v || 0).toFixed(decimals);
    }

    function bpsLabel(bps) {
        const sign = bps > 0 ? "+" : (bps < 0 ? "−" : "");
        return `${sign}${Math.abs(bps)} bps`;
    }

    function bpsClass(bps) {
        if (bps > 0) return "beat";
        if (bps < 0) return "miss";
        return "flat";
    }

    function returnClass(v) {
        const n = parseFloat(v || 0);
        if (n > 0) return "ret-pos";
        if (n < 0) return "ret-neg";
        return "";
    }

    function assetSwatch(key) {
        if (key === "EQUITY") return PALETTE.equity;
        if (key === "LONG TERM DEBT") return PALETTE.ltd;
        if (key === "SHORT TERM DEBT") return PALETTE.std;
        return "#64748b";
    }


    // ================= RENDER FRAGMENTS =================
    function renderHeadline(h, ac) {
        const top = ac.rows.find(r => r.key === "EQUITY") || ac.rows[0];
        const ltd = ac.rows.find(r => r.key === "LONG TERM DEBT");

        return `
            <div class="section-title">
                <div class="lhs">Portfolio Overview</div>
                <div class="rhs">Annualized · period view</div>
            </div>

            <div class="headline-row">

                <div class="aum-card">
                    <div class="label">
                        Total AUM
                        <span class="badge">PRIMARY</span>
                    </div>
                    <div class="value">
                        <span class="ccy">₹</span>${fmt(h.total_aum_cr)}
                        <span class="unit">Cr</span>
                    </div>
                    <div class="meta">
                        <span>Across ${h.asset_class_count} asset classes</span>
                        <span class="delta ${h.annualized_pct >= 0 ? "pos" : "neg"}">${pct(h.annualized_pct)}% annualized</span>
                        <span>Avg AUM ₹${fmt(h.total_avg_aum_cr)} Cr</span>
                    </div>
                </div>

                <div class="kpi-card">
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

                ${top ? `
                <div class="kpi-card">
                    <div>
                        <div class="label">${top.name} Return</div>
                        <div class="value ${top.annualized_pct >= 0 ? "pos" : "neg"}">${pct(top.annualized_pct)}<span class="unit">%</span></div>
                    </div>
                    <div class="foot">
                        <span class="vs">vs ${top.benchmark_label}</span>
                        <span>${pct(top.benchmark_pct)}%</span>
                        <span class="alpha ${top.alpha_bps >= 0 ? "pos" : "neg"}">${bpsLabel(top.alpha_bps)}</span>
                    </div>
                </div>` : ""}

                ${ltd ? `
                <div class="kpi-card">
                    <div>
                        <div class="label">${ltd.name} Return</div>
                        <div class="value ${ltd.annualized_pct >= 0 ? "pos" : "neg"}">${pct(ltd.annualized_pct)}<span class="unit">%</span></div>
                    </div>
                    <div class="foot">
                        <span class="vs">vs ${ltd.benchmark_label}</span>
                        <span>${pct(ltd.benchmark_pct)}%</span>
                        <span class="alpha ${ltd.alpha_bps >= 0 ? "pos" : "neg"}">${bpsLabel(ltd.alpha_bps)}</span>
                    </div>
                </div>` : ""}

            </div>
        `;
    }

    function renderAllocation(ac) {
        const bars = ac.rows.map(r => `
            <div class="alloc-row">
                <div class="name"><span class="swatch" style="background:${assetSwatch(r.key)}"></span>${r.name}</div>
                <div class="bar"><div class="fill" style="width:${r.pct}%; background:${assetSwatch(r.key)}">${pct(r.pct)}%</div></div>
                <div class="vals">
                    <span class="aum">₹${fmt(r.aum_cr)} Cr</span>
                    <span class="pct">Avg ₹${fmt(r.avg_aum_cr)} Cr</span>
                </div>
            </div>
        `).join("");

        const tableRows = ac.rows.map(r => `
            <tr>
                <td class="cat"><span class="swatch" style="background:${assetSwatch(r.key)}"></span>${r.name}</td>
                <td class="num">${pct(r.annualized_pct)}%</td>
                <td class="num">${pct(r.benchmark_pct)}%</td>
                <td class="num"><span class="bench-pill ${bpsClass(r.alpha_bps)}">${bpsLabel(r.alpha_bps)}</span></td>
            </tr>
        `).join("");

        return `
            <div class="section-title">
                <div class="lhs">Asset Allocation</div>
                <div class="rhs">By closing AUM</div>
            </div>

            <div class="allocation-row">

                <div class="card">
                    <div class="card-head">
                        <div class="title">Asset Class Breakdown</div>
                        <div class="sub">% of total AUM</div>
                    </div>
                    <div class="card-body">
                        <div class="alloc-bar-wrap">${bars}</div>
                    </div>
                </div>

                <div class="card table-card">
                    <div class="card-head">
                        <div class="title">Performance vs Benchmark</div>
                        <div class="sub">Annualized returns</div>
                    </div>
                    <table class="tbl">
                        <thead>
                            <tr>
                                <th>Asset Class</th>
                                <th class="num">Return</th>
                                <th class="num">Benchmark</th>
                                <th class="num">Alpha</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows}
                            <tr class="total">
                                <td>Total Portfolio</td>
                                <td class="num">${pct(ac.total.annualized_pct)}%</td>
                                <td class="num">${pct(ac.total.benchmark_pct)}%</td>
                                <td class="num"><span class="bench-pill ${bpsClass(ac.total.alpha_bps)}">${bpsLabel(ac.total.alpha_bps)}</span></td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>
        `;
    }

    function renderEquityComposition(eq, mc, equityAum) {
        const mcRows = mc.rows.map(r => `
            <tr>
                <td>${r.name}</td>
                <td class="num">${pct(r.closing_pct)}%</td>
                <td class="num">${pct(r.ytd_pct)}%</td>
                <td class="num ${r.delta_bps > 0 ? "ret-pos" : (r.delta_bps < 0 ? "ret-neg" : "")}">${bpsLabel(r.delta_bps)}</td>
            </tr>
        `).join("");

        return `
            <div class="section-title">
                <div class="lhs">Equity Composition</div>
                <div class="rhs">₹${fmt(equityAum)} Cr</div>
            </div>

            <div class="split-row">

                <div class="card">
                    <div class="card-head">
                        <div class="title">Equity by Instrument</div>
                        <div class="sub">AUM split</div>
                    </div>
                    <div class="card-body">
                        <div class="donut-wrap">
                            <div class="donut-canvas-wrap">
                                <canvas id="mis-equity-donut"></canvas>
                                <div class="donut-center">
                                    <div class="total-label">Equity AUM</div>
                                    <div class="total-value">${fmt(equityAum, 0)}</div>
                                    <div class="total-unit">₹ Cr</div>
                                </div>
                            </div>
                            <div class="donut-legend" id="mis-equity-legend"></div>
                        </div>
                    </div>
                </div>

                <div class="card table-card">
                    <div class="card-head">
                        <div class="title">Equity by Market Cap</div>
                        <div class="sub">Closing % vs YTD %</div>
                    </div>
                    <table class="tbl">
                        <thead>
                            <tr>
                                <th>Category</th>
                                <th class="num">Closing %</th>
                                <th class="num">YTD Avg %</th>
                                <th class="num">Δ</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${mcRows}
                            <tr class="total">
                                <td>Grand Total</td>
                                <td class="num">100.00%</td>
                                <td class="num">100.00%</td>
                                <td class="num">—</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>
        `;
    }

    function renderEquityDetail(eq) {
        const detailRows = eq.rows.map(r => `
            <tr>
                <td class="cat"><span class="swatch" style="background:${r.swatch}"></span>${r.name}</td>
                <td class="num">${fmt(r.aum_cr)}</td>
                <td class="num">${fmt(r.avg_aum_cr)}</td>
                <td class="num">${pct(r.pct)}%</td>
                <td><span class="pct-bar"><span class="fill" style="width:${r.pct}%; background:${r.swatch}"></span></span></td>
                <td class="num"><span class="${returnClass(r.ret_pct)}">${pct(r.ret_pct)}%</span></td>
            </tr>
        `).join("");

        return `
            <div class="section-title">
                <div class="lhs">Equity Holdings · Detail</div>
                <div class="rhs">By instrument type</div>
            </div>

            <div class="card table-card">
                <table class="tbl">
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th class="num">AUM (₹ Cr)</th>
                            <th class="num">Avg AUM (₹ Cr)</th>
                            <th class="num">% of Equity</th>
                            <th>Distribution</th>
                            <th class="num">Return</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${detailRows}
                        <tr class="subtotal">
                            <td>Listed Total</td>
                            <td class="num">${fmt(eq.listed_subtotal.aum_cr)}</td>
                            <td class="num">${fmt(eq.listed_subtotal.avg_aum_cr)}</td>
                            <td class="num">${pct(eq.listed_subtotal.pct)}%</td>
                            <td><span class="pct-bar"><span class="fill" style="width:${eq.listed_subtotal.pct}%; background:#334155"></span></span></td>
                            <td class="num"><span class="${returnClass(eq.listed_subtotal.ret_pct)}">${pct(eq.listed_subtotal.ret_pct)}%</span></td>
                        </tr>
                        <tr class="total">
                            <td>Equity Total</td>
                            <td class="num">${fmt(eq.total.aum_cr)}</td>
                            <td class="num">${fmt(eq.total.avg_aum_cr)}</td>
                            <td class="num">100.00%</td>
                            <td>—</td>
                            <td class="num">${pct(eq.total.ret_pct)}%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderFixedIncome(fi, fiPct) {
        const rows = fi.rows.map(r => {
            const cls = r.level === 1 ? "subtotal" : "";
            const barColor = r.name.toLowerCase().includes("short") ? PALETTE.std :
                             r.name.toLowerCase().includes("aif") ? PALETTE.aif :
                             PALETTE.ltd;
            return `
                <tr class="${cls}">
                    <td>${r.name}</td>
                    <td class="num">${fmt(r.aum_cr)}</td>
                    <td class="num">${fmt(r.avg_aum_cr)}</td>
                    <td class="num">${pct(r.pct)}%</td>
                    <td><span class="pct-bar"><span class="fill" style="width:${r.pct}%; background:${barColor}"></span></span></td>
                    <td class="num"><span class="${returnClass(r.ret_pct)}">${pct(r.ret_pct)}%</span></td>
                </tr>
            `;
        }).join("");

        return `
            <div class="section-title">
                <div class="lhs">Fixed Income Holdings · Detail</div>
                <div class="rhs">₹${fmt(fi.total.aum_cr)} Cr · ${pct(fiPct)}% of portfolio</div>
            </div>

            <div class="card table-card">
                <table class="tbl">
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th class="num">AUM (₹ Cr)</th>
                            <th class="num">Avg AUM (₹ Cr)</th>
                            <th class="num">% of FI</th>
                            <th>Distribution</th>
                            <th class="num">Return</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                        <tr class="total">
                            <td>${fi.total.name}</td>
                            <td class="num">${fmt(fi.total.aum_cr)}</td>
                            <td class="num">${fmt(fi.total.avg_aum_cr)}</td>
                            <td class="num">100.00%</td>
                            <td>—</td>
                            <td class="num">${pct(fi.total.ret_pct)}%</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    }

    function renderCreditRating(cr) {
        const rows = cr.rows.map(r => `
            <tr>
                <td><strong>${r.name}</strong></td>
                <td class="num">${fmt(r.aum_cr)}</td>
                <td class="num">${pct(r.closing_pct)}%</td>
                <td class="num">${pct(r.ytd_pct)}%</td>
            </tr>
        `).join("");

        return `
            <div class="section-title">
                <div class="lhs">Credit Quality</div>
                <div class="rhs">₹${fmt(cr.total.aum_cr)} Cr rated debt</div>
            </div>

            <div class="split-row">

                <div class="card">
                    <div class="card-head">
                        <div class="title">Credit Rating Distribution</div>
                        <div class="sub">% of rated debt</div>
                    </div>
                    <div class="card-body">
                        <div class="donut-wrap">
                            <div class="donut-canvas-wrap">
                                <canvas id="mis-credit-donut"></canvas>
                                <div class="donut-center">
                                    <div class="total-label">Rated Debt</div>
                                    <div class="total-value">${fmt(cr.total.aum_cr, 0)}</div>
                                    <div class="total-unit">₹ Cr</div>
                                </div>
                            </div>
                            <div class="donut-legend" id="mis-credit-legend"></div>
                        </div>
                    </div>
                </div>

                <div class="card table-card">
                    <div class="card-head">
                        <div class="title">Credit Rating Detail</div>
                        <div class="sub">Closing vs YTD average</div>
                    </div>
                    <table class="tbl">
                        <thead>
                            <tr>
                                <th>Rating</th>
                                <th class="num">AUM (₹ Cr)</th>
                                <th class="num">Closing %</th>
                                <th class="num">YTD %</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows}
                            <tr class="total">
                                <td>Total</td>
                                <td class="num">${fmt(cr.total.aum_cr)}</td>
                                <td class="num">100.00%</td>
                                <td class="num">100.00%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>
        `;
    }


    // ================= CHART RENDERING =================
    function renderDonut(canvasId, items, legendId) {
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


    // ================= MAIN RENDER =================
    function render(data) {
        const equityRow = data.asset_classes.rows.find(r => r.key === "EQUITY");
        const equityAum = equityRow ? equityRow.aum_cr : 0;

        const fiPct = data.headline.total_aum_cr
            ? (data.fixed_income.total.aum_cr / data.headline.total_aum_cr) * 100
            : 0;

        // Top-bar metadata
        const m = data.meta;
        page.main.find('[data-mis="period_label"]').text(`${m.start_date} → ${m.end_date}`);
        page.main.find('[data-mis="period_range"]').text(`${m.start_date} → ${m.end_date}`);
        page.main.find('[data-mis="as_of"]').text(m.end_date);
        page.main.find('[data-mis="row_count"]').text(`${m.row_count} positions`);

        // Build content
        const html = [
            renderHeadline(data.headline, data.asset_classes),
            renderAllocation(data.asset_classes),
            renderEquityComposition(data.equity_instrument, data.market_cap, equityAum),
            renderEquityDetail(data.equity_instrument),
            renderFixedIncome(data.fixed_income, fiPct),
            renderCreditRating(data.credit_rating),
        ].join("");

        page.main.find("#mis-content").html(html);

        // Charts after canvases mount
        loadChartJs().then(() => {
            const eqItems = data.equity_instrument.rows.map(r => ({
                name: r.name,
                value: r.aum_cr,
                color: r.swatch
            })).sort((a, b) => b.value - a.value);
            renderDonut("mis-equity-donut", eqItems, "mis-equity-legend");

            const crItems = data.credit_rating.rows.map(r => ({
                name: r.name,
                value: r.aum_cr,
                color: PALETTE[r.name] || PALETTE.Other
            }));
            renderDonut("mis-credit-donut", crItems, "mis-credit-legend");
        }).catch(err => {
            console.error("MIS Dashboard: Chart.js load failed", err);
            page.main.find(".donut-canvas-wrap").hide();
        });

        // Status bar
        page.main.find("#mis-status-dot").addClass("green").removeClass("red");
        page.main.find("#mis-status-text").text("Data loaded");
        page.main.find("#mis-gen-time").text(
            new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
        );
    }

    function renderError(err) {
        const msg = (err && err.message) || "Unknown error";
        page.main.find("#mis-content").html(`
            <div class="state-overlay error">
                <div class="glyph">⚠</div>
                <div class="label">Failed to load data</div>
                <div style="font-family:'IBM Plex Mono',monospace;font-size:11px;color:#64748b;max-width:600px;text-align:center;">
                    ${frappe.utils.escape_html(msg)}
                </div>
            </div>
        `);
        page.main.find("#mis-status-dot").addClass("red").removeClass("green");
        page.main.find("#mis-status-text").text("Connection error");
    }

    function renderLoading() {
        page.main.find("#mis-content").html(`
            <div class="state-overlay">
                <div class="spinner"></div>
                <div class="label">Loading portfolio data…</div>
            </div>
        `);
        page.main.find("#mis-status-dot").removeClass("green red");
        page.main.find("#mis-status-text").text("Fetching…");
    }


    // ================= FETCH =================
    function fetchAndRender() {
        const startVal = startField.get_value();
        const endVal = endField.get_value();

        if (!startVal || !endVal) {
            frappe.show_alert({
                message: __("Please pick both Start Date and End Date"),
                indicator: "orange"
            });
            return;
        }

        renderLoading();

        frappe.call({
            method: API_METHOD,
            args: {
                start_date: startVal,
                end_date: endVal,
            },
            callback: function(r) {
                if (r && r.message) {
                    try {
                        render(r.message);
                    } catch (err) {
                        console.error("MIS Dashboard render error:", err);
                        renderError(err);
                    }
                } else {
                    renderError(new Error("Empty response from server"));
                }
            },
            error: function(err) {
                console.error("MIS Dashboard API error:", err);
                renderError(err);
            }
        });
    }

    refreshBtn.$input.on("click", fetchAndRender);


    // ================= INITIAL LOAD =================
    fetchAndRender();
};
