frappe.pages['mis-dashboard'].on_page_load = function(wrapper) {

	const page = frappe.ui.make_app_page({
        parent: wrapper,
        title: "Endowments Portfolio",
        single_column: true
    });


    // ================= FONTS =================
    if (!document.getElementById('mis-dashboard-fonts')) {
        const link = document.createElement('link');
        link.id = 'mis-dashboard-fonts';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap';
        document.head.appendChild(link);
    }


    // ================= STYLES =================
    if (!document.getElementById('mis-dashboard-style')) {
        $('<style id="mis-dashboard-style">').text(`

            /* ============ TOKENS (scoped under .mis-wrap) ============ */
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
                --neutral-soft: #fef3c7;
                --info:       #0891b2;

                --equity:     #2563eb;
                --ltd:        #0891b2;
                --std:        #15803d;
                --aif:        #b45309;
                --pe:         #7c3aed;
                --mf:         #db2777;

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
                margin: 0;
                padding: 0;
            }

            .mis-wrap *, .mis-wrap *::before, .mis-wrap *::after { box-sizing: border-box; }

            /* hide default page title — our header replaces it */
            .layout-main-section:has(.mis-wrap) .page-head .title-area,
            .layout-main-section:has(.mis-wrap) .page-head .page-title { display: none !important; }

            .layout-main-section:has(.mis-wrap) { padding: 0 !important; background: var(--bg-0); }
            .page-head:has(~ .layout-main-section .mis-wrap),
            .page-head { background: #ffffff !important; border-bottom: 1px solid #e5e7eb !important; }

            /* ============ TOP BAR ============ */
            .mis-wrap .topbar {
                background: var(--bg-1);
                border-bottom: 1px solid var(--line);
                padding: 14px 28px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 24px;
            }

            .mis-wrap .ident { display: flex; align-items: center; gap: 14px; }
            .mis-wrap .ident .glyph {
                width: 36px; height: 36px; border-radius: 6px;
                background: linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%);
                display: flex; align-items: center; justify-content: center;
                font-family: var(--mono); font-weight: 700; font-size: 13px; color: #fff;
                box-shadow: var(--shadow-sm);
                letter-spacing: -0.02em;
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

            /* ============ MAIN LAYOUT ============ */
            .mis-wrap .content {
                padding: 20px 28px 40px;
                max-width: 1640px;
                margin: 0 auto;
                display: flex;
                flex-direction: column;
                gap: 22px;
            }

            .mis-wrap .section-title {
                display: flex; align-items: center; justify-content: space-between;
                gap: 12px; margin-bottom: 4px;
            }
            .mis-wrap .section-title .lhs {
                display: flex; align-items: center; gap: 10px;
                font-size: 13px; font-weight: 600; color: var(--fg-1);
                letter-spacing: -0.005em;
            }
            .mis-wrap .section-title .lhs::before {
                content: ""; width: 3px; height: 14px;
                background: var(--brand); border-radius: 2px;
            }
            .mis-wrap .section-title .rhs {
                font-family: var(--mono); font-size: 10px; color: var(--fg-2);
                text-transform: uppercase; letter-spacing: 0.1em;
            }

            /* ============ HEADLINE ROW ============ */
            .mis-wrap .headline-row {
                display: grid;
                grid-template-columns: minmax(380px, 1.6fr) repeat(3, 1fr);
                gap: 12px;
            }

            .mis-wrap .aum-card {
                background: var(--bg-1);
                border: 1px solid var(--line);
                border-left: 3px solid var(--brand);
                border-radius: var(--radius);
                padding: 22px 26px;
                position: relative;
                overflow: hidden;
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
                color: var(--brand-2); font-size: 9px; letter-spacing: 0.08em;
                font-weight: 700;
            }
            .mis-wrap .aum-card .value {
                font-family: var(--mono); font-size: 44px; font-weight: 500;
                line-height: 1; letter-spacing: -0.025em;
                display: flex; align-items: baseline; gap: 6px;
                font-variant-numeric: tabular-nums;
                color: var(--fg-0);
            }
            .mis-wrap .aum-card .value .ccy { font-size: 22px; color: var(--fg-2); font-weight: 400; }
            .mis-wrap .aum-card .value .unit {
                font-family: var(--sans); font-size: 13px; color: var(--fg-1); font-weight: 500;
                margin-left: 2px;
            }
            .mis-wrap .aum-card .meta {
                margin-top: 16px; display: flex; gap: 22px;
                font-family: var(--mono); font-size: 11px; color: var(--fg-2);
                flex-wrap: wrap;
            }
            .mis-wrap .aum-card .meta .delta.pos { color: var(--positive); }
            .mis-wrap .aum-card .meta .delta.neg { color: var(--negative); }
            .mis-wrap .aum-card .meta .delta::before { content: "▲"; margin-right: 4px; font-size: 9px; }
            .mis-wrap .aum-card .meta .delta.neg::before { content: "▼"; }

            .mis-wrap .kpi-card {
                background: var(--bg-1);
                border: 1px solid var(--line);
                border-radius: var(--radius);
                padding: 18px 20px;
                box-shadow: var(--shadow-sm);
                display: flex; flex-direction: column; justify-content: space-between;
                position: relative;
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
                font-variant-numeric: tabular-nums;
                color: var(--fg-0);
            }
            .mis-wrap .kpi-card .value .ccy { font-size: 14px; color: var(--fg-2); font-weight: 400; }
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

            /* ============ ALLOCATION ROW ============ */
            .mis-wrap .allocation-row {
                display: grid;
                grid-template-columns: 1.1fr 1fr;
                gap: 12px;
            }

            .mis-wrap .card {
                background: var(--bg-1);
                border: 1px solid var(--line);
                border-radius: var(--radius);
                box-shadow: var(--shadow-sm);
                overflow: hidden;
            }

            .mis-wrap .card .card-head {
                padding: 14px 18px;
                border-bottom: 1px solid var(--line);
                display: flex; align-items: center; justify-content: space-between;
                background: var(--bg-2);
            }
            .mis-wrap .card .card-head .title {
                font-size: 13px; font-weight: 600; color: var(--fg-0);
                letter-spacing: -0.005em;
            }
            .mis-wrap .card .card-head .sub {
                font-family: var(--mono); font-size: 10px;
                color: var(--fg-2); text-transform: uppercase; letter-spacing: 0.08em;
            }

            .mis-wrap .card .card-body { padding: 18px; }

            .mis-wrap .alloc-bar-wrap { display: flex; flex-direction: column; gap: 14px; }

            .mis-wrap .alloc-row {
                display: grid;
                grid-template-columns: 130px 1fr auto;
                gap: 14px;
                align-items: center;
            }
            .mis-wrap .alloc-row .name {
                font-size: 12.5px; font-weight: 500; color: var(--fg-0);
                display: flex; align-items: center; gap: 8px;
            }
            .mis-wrap .alloc-row .name .swatch {
                width: 10px; height: 10px; border-radius: 2px; flex-shrink: 0;
            }
            .mis-wrap .alloc-row .bar {
                height: 22px; background: var(--bg-3);
                border-radius: 3px; position: relative; overflow: hidden;
            }
            .mis-wrap .alloc-row .bar .fill {
                position: absolute; left: 0; top: 0; bottom: 0;
                border-radius: 3px;
                display: flex; align-items: center; padding: 0 8px;
                color: #fff; font-family: var(--mono); font-size: 11px;
                font-weight: 600; font-variant-numeric: tabular-nums;
                transition: width 0.6s cubic-bezier(.2,.8,.2,1);
            }
            .mis-wrap .alloc-row .vals {
                font-family: var(--mono); font-size: 11.5px;
                color: var(--fg-1); display: flex; flex-direction: column;
                align-items: flex-end; gap: 2px;
                font-variant-numeric: tabular-nums;
            }
            .mis-wrap .alloc-row .vals .aum { color: var(--fg-0); font-weight: 600; }
            .mis-wrap .alloc-row .vals .pct { color: var(--fg-2); font-size: 10.5px; }

            /* ============ DONUT CARD ============ */
            .mis-wrap .donut-wrap {
                display: flex; align-items: center; gap: 22px;
                padding: 8px;
            }
            .mis-wrap .donut-canvas-wrap {
                position: relative;
                width: 220px; height: 220px;
                flex-shrink: 0;
            }
            .mis-wrap .donut-center {
                position: absolute; inset: 0;
                display: flex; flex-direction: column;
                align-items: center; justify-content: center;
                pointer-events: none;
            }
            .mis-wrap .donut-center .total-label {
                font-family: var(--mono); font-size: 9.5px;
                color: var(--fg-2); text-transform: uppercase;
                letter-spacing: 0.12em; font-weight: 600;
                margin-bottom: 4px;
            }
            .mis-wrap .donut-center .total-value {
                font-family: var(--mono); font-size: 26px;
                font-weight: 500; color: var(--fg-0);
                letter-spacing: -0.02em; font-variant-numeric: tabular-nums;
            }
            .mis-wrap .donut-center .total-unit {
                font-size: 11px; color: var(--fg-2); font-weight: 500;
                margin-top: 2px;
            }
            .mis-wrap .donut-legend {
                flex: 1;
                display: flex; flex-direction: column; gap: 10px;
            }
            .mis-wrap .donut-legend .legend-item {
                display: grid;
                grid-template-columns: 14px 1fr auto;
                gap: 10px;
                align-items: center;
                padding: 8px 0;
                border-bottom: 1px solid var(--line);
            }
            .mis-wrap .donut-legend .legend-item:last-child { border-bottom: none; }
            .mis-wrap .donut-legend .legend-item .swatch {
                width: 10px; height: 10px; border-radius: 2px;
            }
            .mis-wrap .donut-legend .legend-item .lbl {
                font-size: 12px; color: var(--fg-1); font-weight: 500;
            }
            .mis-wrap .donut-legend .legend-item .num {
                font-family: var(--mono); font-size: 11.5px; color: var(--fg-0);
                font-weight: 600; font-variant-numeric: tabular-nums;
                text-align: right;
            }
            .mis-wrap .donut-legend .legend-item .num small {
                font-weight: 400; color: var(--fg-2); font-size: 10px;
                margin-left: 4px;
            }

            /* ============ TABLE ============ */
            .mis-wrap .table-card { padding: 0; }
            .mis-wrap .tbl {
                width: 100%; border-collapse: collapse;
                font-family: var(--sans);
            }
            .mis-wrap .tbl thead th {
                padding: 11px 14px;
                background: var(--bg-2);
                border-bottom: 1px solid var(--line-2);
                font-family: var(--mono);
                font-size: 9.5px; font-weight: 700;
                letter-spacing: 0.12em; text-transform: uppercase;
                color: var(--fg-2);
                text-align: left;
            }
            .mis-wrap .tbl thead th.num { text-align: right; }
            .mis-wrap .tbl tbody td {
                padding: 10px 14px;
                border-bottom: 1px solid var(--line);
                font-size: 12.5px; color: var(--fg-0);
                vertical-align: middle;
            }
            .mis-wrap .tbl tbody tr:hover td { background: var(--bg-2); }
            .mis-wrap .tbl tbody tr.subtotal td {
                background: var(--bg-3);
                font-weight: 600;
                border-bottom: 1px solid var(--line-2);
            }
            .mis-wrap .tbl tbody tr.total td {
                background: var(--brand-soft);
                border-top: 2px solid var(--brand);
                border-bottom: none;
                font-weight: 700;
                color: var(--brand-2);
            }
            .mis-wrap .tbl td.num {
                text-align: right;
                font-family: var(--mono);
                font-variant-numeric: tabular-nums;
                font-size: 12px;
            }
            .mis-wrap .tbl td.cat {
                display: flex; align-items: center; gap: 8px;
            }
            .mis-wrap .tbl td.cat .swatch {
                width: 8px; height: 8px; border-radius: 2px; flex-shrink: 0;
            }
            .mis-wrap .tbl td .pct-bar {
                display: inline-block;
                width: 60px; height: 4px;
                background: var(--bg-3);
                border-radius: 2px; overflow: hidden;
                margin-right: 8px; vertical-align: middle;
            }
            .mis-wrap .tbl td .pct-bar .fill {
                height: 100%;
                background: var(--brand);
                border-radius: 2px;
            }
            .mis-wrap .tbl td .ret-pos { color: var(--positive); }
            .mis-wrap .tbl td .ret-neg { color: var(--negative); }
            .mis-wrap .tbl td .ret-pos::before, .mis-wrap .tbl td .ret-neg::before {
                font-size: 9px; margin-right: 3px;
            }
            .mis-wrap .tbl td .ret-pos::before { content: "▲"; }
            .mis-wrap .tbl td .ret-neg::before { content: "▼"; }

            .mis-wrap .tbl td .bench-pill {
                display: inline-block;
                padding: 2px 7px;
                border-radius: 3px;
                font-family: var(--mono);
                font-size: 10.5px;
                font-weight: 600;
            }
            .mis-wrap .tbl td .bench-pill.beat {
                background: var(--positive-soft);
                color: var(--positive);
            }
            .mis-wrap .tbl td .bench-pill.miss {
                background: var(--negative-soft);
                color: var(--negative);
            }

            /* ============ SPLIT ============ */
            .mis-wrap .split-row {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 12px;
            }

            /* ============ STATUS BAR ============ */
            .mis-wrap .statusbar {
                padding: 9px 28px;
                background: var(--bg-1);
                border-top: 1px solid var(--line);
                display: flex; justify-content: space-between; align-items: center;
                font-family: var(--mono); font-size: 10px; color: var(--fg-2);
                text-transform: uppercase; letter-spacing: 0.08em;
            }
            .mis-wrap .statusbar .left,
            .mis-wrap .statusbar .right { display: flex; gap: 18px; align-items: center; }
            .mis-wrap .statusbar .dot {
                display: inline-block; width: 6px; height: 6px;
                border-radius: 50%; margin-right: 6px; vertical-align: middle;
            }
            .mis-wrap .statusbar .dot.green { background: var(--positive-2); }

            /* ============ RESPONSIVE ============ */
            @media (max-width: 1280px) {
                .mis-wrap .headline-row { grid-template-columns: 1fr 1fr; }
                .mis-wrap .aum-card { grid-column: 1 / -1; }
                .mis-wrap .allocation-row,
                .mis-wrap .split-row { grid-template-columns: 1fr; }
            }
            @media (max-width: 720px) {
                .mis-wrap .topbar { flex-direction: column; align-items: flex-start; gap: 12px; padding: 12px 16px; }
                .mis-wrap .live-strip { width: 100%; gap: 16px; flex-wrap: wrap; }
                .mis-wrap .content { padding: 16px 14px 30px; }
                .mis-wrap .headline-row { grid-template-columns: 1fr; }
                .mis-wrap .aum-card .value { font-size: 32px; }
                .mis-wrap .aum-card .value .ccy { font-size: 16px; }
                .mis-wrap .donut-wrap { flex-direction: column; align-items: stretch; }
                .mis-wrap .donut-canvas-wrap { width: 180px; height: 180px; margin: 0 auto; }
                .mis-wrap .alloc-row { grid-template-columns: 100px 1fr auto; }
            }

        `).appendTo('head');
    }


    // ================= MARKUP =================
    page.main.append(`
        <div class="mis-wrap">

            <div class="topbar">
                <div class="ident">
                    <div class="glyph">EM</div>
                    <div class="titles">
                        <div class="name">Endowments Portfolio · MIS</div>
                        <div class="sub">Azim Premji Foundation</div>
                    </div>
                </div>
                <div class="live-strip">
                    <div class="item"><span class="k">Period</span><span class="v">31 Mar 2024 → 31 Jan 2025</span></div>
                    <div class="item"><span class="k">Reporting Date</span><span class="v live">30 Apr 2025</span></div>
                    <div class="item"><span class="k">Currency</span><span class="v">INR · CRORE</span></div>
                </div>
            </div>

            <div class="content">

                <!-- ============ HEADLINE ============ -->
                <div class="section-title">
                    <div class="lhs">Portfolio Overview</div>
                    <div class="rhs">YTD performance · 10 months</div>
                </div>

                <div class="headline-row">

                    <div class="aum-card">
                        <div class="label">
                            Total AUM
                            <span class="badge">PRIMARY</span>
                        </div>
                        <div class="value">
                            <span class="ccy">₹</span>37,588.92
                            <span class="unit">Cr</span>
                        </div>
                        <div class="meta">
                            <span>Across 3 asset classes</span>
                            <span class="delta pos">12.85% annualized</span>
                            <span>Avg AUM ₹37,193.31 Cr</span>
                        </div>
                    </div>

                    <div class="kpi-card">
                        <div>
                            <div class="label">Annualized Return</div>
                            <div class="value pos">12.85<span class="unit">%</span></div>
                        </div>
                        <div class="foot">
                            <span class="vs">vs Bench</span>
                            <span>13.78%</span>
                            <span class="alpha neg">−93 bps</span>
                        </div>
                    </div>

                    <div class="kpi-card">
                        <div>
                            <div class="label">Equity Return</div>
                            <div class="value pos">2.52<span class="unit">%</span></div>
                        </div>
                        <div class="foot">
                            <span class="vs">vs Sensex</span>
                            <span>3.67%</span>
                            <span class="alpha neg">−115 bps</span>
                        </div>
                    </div>

                    <div class="kpi-card">
                        <div>
                            <div class="label">Long Term Debt Return</div>
                            <div class="value pos">20.82<span class="unit">%</span></div>
                        </div>
                        <div class="foot">
                            <span class="vs">vs CRISIL</span>
                            <span>22.00%</span>
                            <span class="alpha neg">−118 bps</span>
                        </div>
                    </div>

                </div>

                <!-- ============ ALLOCATION + DONUT ============ -->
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
                            <div class="alloc-bar-wrap">
                                <div class="alloc-row">
                                    <div class="name"><span class="swatch" style="background:var(--equity)"></span>Equity</div>
                                    <div class="bar"><div class="fill" style="width:39.92%; background:var(--equity)">39.92%</div></div>
                                    <div class="vals"><span class="aum">₹15,005.11 Cr</span><span class="pct">Avg ₹14,732.50 Cr</span></div>
                                </div>
                                <div class="alloc-row">
                                    <div class="name"><span class="swatch" style="background:var(--ltd)"></span>Long Term Debt</div>
                                    <div class="bar"><div class="fill" style="width:54.41%; background:var(--ltd)">54.41%</div></div>
                                    <div class="vals"><span class="aum">₹20,452.60 Cr</span><span class="pct">Avg ₹20,213.91 Cr</span></div>
                                </div>
                                <div class="alloc-row">
                                    <div class="name"><span class="swatch" style="background:var(--std)"></span>Short Term Debt</div>
                                    <div class="bar"><div class="fill" style="width:5.67%; background:var(--std)">5.67%</div></div>
                                    <div class="vals"><span class="aum">₹2,131.22 Cr</span><span class="pct">Avg ₹2,246.90 Cr</span></div>
                                </div>
                            </div>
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
                                <tr>
                                    <td class="cat"><span class="swatch" style="background:var(--equity)"></span>Equity</td>
                                    <td class="num">2.52%</td>
                                    <td class="num">3.67%</td>
                                    <td class="num"><span class="bench-pill miss">−115 bps</span></td>
                                </tr>
                                <tr>
                                    <td class="cat"><span class="swatch" style="background:var(--ltd)"></span>Long Term Debt</td>
                                    <td class="num">20.82%</td>
                                    <td class="num">22.00%</td>
                                    <td class="num"><span class="bench-pill miss">−118 bps</span></td>
                                </tr>
                                <tr>
                                    <td class="cat"><span class="swatch" style="background:var(--std)"></span>Short Term Debt</td>
                                    <td class="num">8.87%</td>
                                    <td class="num">6.08%</td>
                                    <td class="num"><span class="bench-pill beat">+279 bps</span></td>
                                </tr>
                                <tr class="total">
                                    <td>Total Portfolio</td>
                                    <td class="num">12.85%</td>
                                    <td class="num">13.78%</td>
                                    <td class="num"><span class="bench-pill miss">−93 bps</span></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                </div>

                <!-- ============ EQUITY DONUT + MARKET CAP ============ -->
                <div class="section-title">
                    <div class="lhs">Equity Composition</div>
                    <div class="rhs">₹15,005.11 Cr · 39.92% of portfolio</div>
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
                                        <div class="total-value">15,005</div>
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
                                <tr><td>Large Cap</td><td class="num">81.39%</td><td class="num">81.72%</td><td class="num ret-neg">−33 bps</td></tr>
                                <tr><td>Mid Cap</td><td class="num">4.70%</td><td class="num">4.82%</td><td class="num ret-neg">−12 bps</td></tr>
                                <tr><td>Small Cap</td><td class="num">3.27%</td><td class="num">3.11%</td><td class="num ret-pos">+17 bps</td></tr>
                                <tr><td>Others</td><td class="num">10.64%</td><td class="num">10.35%</td><td class="num ret-pos">+28 bps</td></tr>
                                <tr class="total"><td>Grand Total</td><td class="num">100.00%</td><td class="num">100.00%</td><td class="num">—</td></tr>
                            </tbody>
                        </table>
                    </div>

                </div>

                <!-- ============ EQUITY DETAIL TABLE ============ -->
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
                                <th class="num">Abs Return</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td class="cat"><span class="swatch" style="background:#2563eb"></span>Direct Holdings</td>
                                <td class="num">542.67</td>
                                <td class="num">897.52</td>
                                <td class="num">3.62%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:3.62%; background:#2563eb"></span></span></td>
                                <td class="num"><span class="ret-neg">−3.54%</span></td>
                            </tr>
                            <tr>
                                <td class="cat"><span class="swatch" style="background:#0891b2"></span>Mutual Funds</td>
                                <td class="num">3,326.27</td>
                                <td class="num">2,978.96</td>
                                <td class="num">22.17%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:22.17%; background:#0891b2"></span></span></td>
                                <td class="num"><span class="ret-pos">2.60%</span></td>
                            </tr>
                            <tr>
                                <td class="cat"><span class="swatch" style="background:#15803d"></span>ETFs</td>
                                <td class="num">6,082.77</td>
                                <td class="num">5,868.76</td>
                                <td class="num">40.54%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:40.54%; background:#15803d"></span></span></td>
                                <td class="num"><span class="ret-pos">3.55%</span></td>
                            </tr>
                            <tr>
                                <td class="cat"><span class="swatch" style="background:#b45309"></span>Funds (AIF)</td>
                                <td class="num">4,260.15</td>
                                <td class="num">4,153.94</td>
                                <td class="num">28.39%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:28.39%; background:#b45309"></span></span></td>
                                <td class="num"><span class="ret-pos">2.66%</span></td>
                            </tr>
                            <tr class="subtotal">
                                <td>Listed Total</td>
                                <td class="num">14,211.85</td>
                                <td class="num">13,899.18</td>
                                <td class="num">94.71%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:94.71%; background:var(--fg-1)"></span></span></td>
                                <td class="num"><span class="ret-pos">2.62%</span></td>
                            </tr>
                            <tr>
                                <td class="cat"><span class="swatch" style="background:#7c3aed"></span>Private Equity</td>
                                <td class="num">793.25</td>
                                <td class="num">833.32</td>
                                <td class="num">5.29%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:5.29%; background:#7c3aed"></span></span></td>
                                <td class="num"><span class="ret-pos">0.77%</span></td>
                            </tr>
                            <tr class="total">
                                <td>Equity Total</td>
                                <td class="num">15,005.11</td>
                                <td class="num">14,732.50</td>
                                <td class="num">100.00%</td>
                                <td>—</td>
                                <td class="num">2.52%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- ============ FIXED INCOME ============ -->
                <div class="section-title">
                    <div class="lhs">Fixed Income Holdings · Detail</div>
                    <div class="rhs">₹22,583.82 Cr · 60.08% of portfolio</div>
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
                                <th class="num">Annualized Return</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Short-term MF</td>
                                <td class="num">1,059.08</td>
                                <td class="num">1,082.36</td>
                                <td class="num">4.69%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:4.69%; background:var(--std)"></span></span></td>
                                <td class="num"><span class="ret-pos">8.24%</span></td>
                            </tr>
                            <tr>
                                <td>Commercial Paper</td>
                                <td class="num">1,072.14</td>
                                <td class="num">1,164.53</td>
                                <td class="num">4.75%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:4.75%; background:var(--std)"></span></span></td>
                                <td class="num"><span class="ret-pos">9.45%</span></td>
                            </tr>
                            <tr class="subtotal">
                                <td>Short Term Debt (A)</td>
                                <td class="num">2,131.22</td>
                                <td class="num">2,246.90</td>
                                <td class="num">9.44%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:9.44%; background:var(--std)"></span></span></td>
                                <td class="num"><span class="ret-pos">8.87%</span></td>
                            </tr>
                            <tr>
                                <td>Long-term MF (Gilt Funds)</td>
                                <td class="num">5,913.26</td>
                                <td class="num">5,872.65</td>
                                <td class="num">26.18%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:26.18%; background:var(--ltd)"></span></span></td>
                                <td class="num"><span class="ret-pos">38.39%</span></td>
                            </tr>
                            <tr>
                                <td>Other Long-term · M2M GSEC</td>
                                <td class="num">7,561.71</td>
                                <td class="num">7,544.37</td>
                                <td class="num">33.48%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:33.48%; background:var(--ltd)"></span></span></td>
                                <td class="num"><span class="ret-pos">16.89%</span></td>
                            </tr>
                            <tr>
                                <td>Other Long-term · M2M Others</td>
                                <td class="num">1,957.29</td>
                                <td class="num">1,828.75</td>
                                <td class="num">8.67%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:8.67%; background:var(--ltd)"></span></span></td>
                                <td class="num"><span class="ret-pos">14.84%</span></td>
                            </tr>
                            <tr>
                                <td>Tax Free Bonds · HTM</td>
                                <td class="num">1,591.71</td>
                                <td class="num">1,596.01</td>
                                <td class="num">7.05%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:7.05%; background:var(--ltd)"></span></span></td>
                                <td class="num"><span class="ret-pos">10.60%</span></td>
                            </tr>
                            <tr class="subtotal">
                                <td>Total Direct Holding (B)</td>
                                <td class="num">17,023.97</td>
                                <td class="num">16,841.78</td>
                                <td class="num">75.38%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:75.38%; background:var(--ltd)"></span></span></td>
                                <td class="num"><span class="ret-pos">23.57%</span></td>
                            </tr>
                            <tr>
                                <td>AIF (C)</td>
                                <td class="num">3,428.63</td>
                                <td class="num">3,372.13</td>
                                <td class="num">15.18%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:15.18%; background:var(--aif)"></span></span></td>
                                <td class="num"><span class="ret-pos">7.09%</span></td>
                            </tr>
                            <tr class="subtotal">
                                <td>Long Term Debt (D = B+C)</td>
                                <td class="num">20,452.60</td>
                                <td class="num">20,213.91</td>
                                <td class="num">90.56%</td>
                                <td><span class="pct-bar"><span class="fill" style="width:90.56%; background:var(--ltd)"></span></span></td>
                                <td class="num"><span class="ret-pos">20.82%</span></td>
                            </tr>
                            <tr class="total">
                                <td>Total Fixed Income (E = A+D)</td>
                                <td class="num">22,583.82</td>
                                <td class="num">22,460.81</td>
                                <td class="num">100.00%</td>
                                <td>—</td>
                                <td class="num">19.63%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <!-- ============ CREDIT RATING ============ -->
                <div class="section-title">
                    <div class="lhs">Credit Quality</div>
                    <div class="rhs">₹19,155.19 Cr rated debt</div>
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
                                        <div class="total-value">19,155</div>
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
                            <div class="sub">Apr '25 vs FY24-25 average</div>
                        </div>
                        <table class="tbl">
                            <thead>
                                <tr>
                                    <th>Rating</th>
                                    <th class="num">AUM (₹ Cr)</th>
                                    <th class="num">Apr'25 %</th>
                                    <th class="num">FY24-25 %</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td><strong>AAA</strong></td><td class="num">18,324.03</td><td class="num">95.66%</td><td class="num">96.51%</td></tr>
                                <tr><td><strong>AA+</strong></td><td class="num">474.58</td><td class="num">2.48%</td><td class="num">1.62%</td></tr>
                                <tr><td><strong>AA</strong></td><td class="num">154.61</td><td class="num">0.81%</td><td class="num">0.81%</td></tr>
                                <tr><td><strong>A+</strong></td><td class="num">201.97</td><td class="num">1.05%</td><td class="num">1.06%</td></tr>
                                <tr class="total"><td>Total</td><td class="num">19,155.19</td><td class="num">100.00%</td><td class="num">100.00%</td></tr>
                            </tbody>
                        </table>
                    </div>

                </div>

            </div>

            <div class="statusbar">
                <div class="left">
                    <span><span class="dot green"></span>Source · Apr '25 MIS Workbook</span>
                    <span>5 tables · 30 line items</span>
                </div>
                <div class="right">
                    <span>Endowment Portfolio · Treasury</span>
                    <span id="mis-gen-time">—</span>
                </div>
            </div>

        </div>
    `);

    page.main.find('#mis-gen-time').text(
        new Date().toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
        })
    );


    // ================= CHART.js (lazy-load) =================
    function loadChartJs() {
        return new Promise((resolve, reject) => {
            if (typeof Chart !== 'undefined') return resolve();
            const s = document.createElement('script');
            s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
            s.onload = () => resolve();
            s.onerror = () => reject(new Error('Chart.js failed to load'));
            document.head.appendChild(s);
        });
    }

    function renderCharts() {

        const colors = {
            direct: '#2563eb',
            mf:     '#0891b2',
            etf:    '#15803d',
            aif:    '#b45309',
            pe:     '#7c3aed',
            aaa:    '#15803d',
            aaPlus: '#0891b2',
            aa:     '#b45309',
            aPlus:  '#dc2626'
        };

        const commonDonutOpts = {
            responsive: true,
            maintainAspectRatio: true,
            cutout: '70%',
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#0f172a',
                    titleFont: { family: 'IBM Plex Mono', size: 11, weight: '600' },
                    bodyFont:  { family: 'IBM Plex Mono', size: 11 },
                    titleColor: '#e6ebf2',
                    bodyColor:  '#a4adbd',
                    padding: 10,
                    cornerRadius: 4,
                    displayColors: true,
                    boxWidth: 8,
                    boxHeight: 8,
                    callbacks: {
                        label: function(ctx) {
                            const v = ctx.parsed;
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = ((v / total) * 100).toFixed(2);
                            return `  ₹${v.toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr · ${pct}%`;
                        }
                    }
                }
            },
            elements: { arc: { borderWidth: 2, borderColor: '#ffffff' } },
            animation: { duration: 800, easing: 'easeOutCubic' }
        };

        // ----- Equity donut -----
        const equityData = [
            { name: 'ETFs',           value: 6082.77, color: colors.etf },
            { name: 'Funds (AIF)',    value: 4260.15, color: colors.aif },
            { name: 'Mutual Funds',   value: 3326.27, color: colors.mf },
            { name: 'Private Equity', value:  793.25, color: colors.pe },
            { name: 'Direct',         value:  542.67, color: colors.direct }
        ];

        const equityCanvas = document.getElementById('mis-equity-donut');
        if (equityCanvas) {
            new Chart(equityCanvas, {
                type: 'doughnut',
                data: {
                    labels: equityData.map(d => d.name),
                    datasets: [{
                        data: equityData.map(d => d.value),
                        backgroundColor: equityData.map(d => d.color)
                    }]
                },
                options: commonDonutOpts
            });

            const equityTotal = equityData.reduce((a, d) => a + d.value, 0);
            const eqLegend = document.getElementById('mis-equity-legend');
            if (eqLegend) {
                eqLegend.innerHTML = equityData.map(d => `
                    <div class="legend-item">
                        <span class="swatch" style="background:${d.color}"></span>
                        <span class="lbl">${d.name}</span>
                        <span class="num">₹${d.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })} <small>${((d.value / equityTotal) * 100).toFixed(1)}%</small></span>
                    </div>
                `).join('');
            }
        }

        // ----- Credit donut -----
        const creditData = [
            { name: 'AAA', value: 18324.03, color: colors.aaa },
            { name: 'AA+', value:   474.58, color: colors.aaPlus },
            { name: 'AA',  value:   154.61, color: colors.aa },
            { name: 'A+',  value:   201.97, color: colors.aPlus }
        ];

        const creditCanvas = document.getElementById('mis-credit-donut');
        if (creditCanvas) {
            new Chart(creditCanvas, {
                type: 'doughnut',
                data: {
                    labels: creditData.map(d => d.name),
                    datasets: [{
                        data: creditData.map(d => d.value),
                        backgroundColor: creditData.map(d => d.color)
                    }]
                },
                options: commonDonutOpts
            });

            const creditTotal = creditData.reduce((a, d) => a + d.value, 0);
            const crLegend = document.getElementById('mis-credit-legend');
            if (crLegend) {
                crLegend.innerHTML = creditData.map(d => `
                    <div class="legend-item">
                        <span class="swatch" style="background:${d.color}"></span>
                        <span class="lbl">${d.name}</span>
                        <span class="num">₹${d.value.toLocaleString('en-IN', { maximumFractionDigits: 2 })} <small>${((d.value / creditTotal) * 100).toFixed(2)}%</small></span>
                    </div>
                `).join('');
            }
        }
    }

    loadChartJs()
        .then(renderCharts)
        .catch(err => {
            console.error('MIS Dashboard: Chart.js load failed', err);
            // Fallback: hide canvas containers if charts can't render
            page.main.find('.donut-canvas-wrap').hide();
        });
};