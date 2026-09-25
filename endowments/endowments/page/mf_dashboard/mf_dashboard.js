frappe.pages['mf-dashboard'].on_page_load = function(wrapper) {

    // ================= FONTS =================
    if (!document.getElementById('mf-fonts')) {
        const link = document.createElement('link');
        link.id = 'mf-fonts';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600;700&display=swap';
        document.head.appendChild(link);
    }

    // ================= STYLES ================= (light institutional theme)
    $('<style id="mf-style">').text(`
        .mf-wrap {
            --bg-0:#f5f6f8; --bg-1:#ffffff; --bg-2:#fafbfc; --bg-3:#f0f2f5;
            --fg-0:#0f172a; --fg-1:#334155; --fg-2:#64748b; --fg-3:#94a3b8;
            --line:#e5e7eb; --line-2:#d1d5db; --brand:#2563eb; --brand-2:#1d4ed8;
            --sans:'IBM Plex Sans',sans-serif; --mono:'IBM Plex Mono',monospace;
            --radius:6px; --shadow-sm:0 1px 2px rgba(15,23,42,0.04);
            --shadow:0 1px 3px rgba(15,23,42,0.06),0 1px 2px rgba(15,23,42,0.04);
            background:var(--bg-0); color:var(--fg-0); font-family:var(--sans);
            min-height:100vh; -webkit-font-smoothing:antialiased;
        }
        .layout-main-section { background:var(--bg-0); padding:0 !important; }
        .mf-wrap * { box-sizing:border-box; }
        .mf-content { padding:20px 28px 40px; display:flex; flex-direction:column; gap:22px; max-width:1640px; margin:0 auto; }

        .mf-section-title { display:flex; align-items:center; justify-content:space-between; gap:12px; }
        .mf-section-title .lhs { display:flex; align-items:center; gap:10px; font-size:13px; font-weight:600; color:var(--fg-1); }
        .mf-section-title .lhs::before { content:""; width:3px; height:14px; background:var(--brand); border-radius:2px; }
        .mf-section-title .rhs { font-family:var(--mono); font-size:10px; color:var(--fg-2); text-transform:uppercase; letter-spacing:0.1em; display:flex; align-items:center; gap:16px; }
        .mf-cr-toggle { display:inline-flex; align-items:center; gap:6px; cursor:pointer; font-family:var(--mono); font-size:10px; letter-spacing:0.08em; text-transform:uppercase; color:var(--fg-1); margin:0; padding:4px 10px; border:1px solid var(--line); border-radius:var(--radius); background:var(--bg-1); }
        .mf-cr-toggle:hover { border-color:var(--brand); color:var(--brand-2); }
        .mf-cr-toggle input { cursor:pointer; accent-color:var(--brand); margin:0; }

        /* filters */
        .mf-filters { display:grid; grid-template-columns:repeat(7,1fr); gap:10px; }
        .mf-filter { background:var(--bg-1); border:1px solid var(--line); border-radius:var(--radius); padding:12px 14px; box-shadow:var(--shadow-sm); }
        .mf-filter .flabel { font-family:var(--mono); font-size:10px; font-weight:600; letter-spacing:0.12em; text-transform:uppercase; color:var(--fg-2); margin-bottom:8px; }
        .mf-filter input[type="date"] { width:100%; padding:8px 10px; background:var(--bg-2); color:var(--fg-0); border:1px solid var(--line); border-radius:var(--radius); font-family:var(--sans); font-size:12.5px; font-weight:500; cursor:pointer; }
        .mf-filter input[type="date"]:focus { outline:none; border-color:var(--brand); }

        /* multiselect */
        .mf-ms { position:relative; }
        .mf-ms-btn { width:100%; padding:8px 10px; text-align:left; background:var(--bg-2); color:var(--fg-0); border:1px solid var(--line); border-radius:var(--radius); font-family:var(--sans); font-size:12.5px; font-weight:500; cursor:pointer; display:flex; align-items:center; justify-content:space-between; gap:6px; }
        .mf-ms-btn:hover { border-color:var(--line-2); }
        .mf-ms.open .mf-ms-btn { border-color:var(--brand); }
        .mf-ms-summary { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .mf-ms-caret { color:var(--fg-3); font-size:10px; flex-shrink:0; }
        .mf-ms-panel { position:absolute; z-index:50; left:0; right:0; top:calc(100% + 4px); background:var(--bg-1); border:1px solid var(--line-2); border-radius:var(--radius); box-shadow:var(--shadow); max-height:280px; display:flex; flex-direction:column; }
        .mf-ms-search { padding:8px 10px 4px; border-bottom:1px solid var(--line); }
        .mf-ms-search-input { width:100%; padding:6px 8px; font-size:12px; font-family:var(--sans); border:1px solid var(--line); border-radius:var(--radius); background:var(--bg-2); color:var(--fg-0); }
        .mf-ms-search-input:focus { outline:none; border-color:var(--brand); }
        .mf-ms-actions { display:flex; gap:8px; padding:8px 10px; border-bottom:1px solid var(--line); }
        .mf-ms-actions button { flex:1; padding:5px 8px; font-size:11px; font-weight:600; font-family:var(--sans); cursor:pointer; background:var(--bg-2); color:var(--brand); border:1px solid var(--line); border-radius:var(--radius); }
        .mf-ms-actions button:hover { border-color:var(--brand); }
        .mf-ms-list { overflow-y:auto; padding:4px 0; }
        .mf-ms-item { display:flex; align-items:center; gap:8px; padding:7px 12px; font-size:12.5px; color:var(--fg-0); cursor:pointer; margin:0; }
        .mf-ms-item:hover { background:var(--bg-3); }
        .mf-ms-item input { cursor:pointer; accent-color:var(--brand); margin:0; }
        .mf-ms-empty { padding:10px 12px; font-size:12px; color:var(--fg-3); }

        /* chips */
        .mf-chips { display:flex; gap:12px; }
        .mf-chip { background:var(--bg-1); border:1px solid var(--line); border-left:3px solid var(--brand); border-radius:var(--radius); padding:10px 18px; box-shadow:var(--shadow-sm); min-width:120px; }
        .mf-chip .lbl { font-family:var(--mono); font-size:9.5px; font-weight:600; letter-spacing:0.12em; text-transform:uppercase; color:var(--fg-2); margin-bottom:4px; }
        .mf-chip .val { font-family:var(--mono); font-size:18px; font-weight:500; color:var(--fg-0); font-variant-numeric:tabular-nums; }

        /* kpi cards */
        .mf-kpi-grid { display:grid; gap:12px; }
        .mf-kpi-grid.cols-3 { grid-template-columns:repeat(3,1fr); }
        .mf-kpi-grid.cols-5 { grid-template-columns:repeat(5,1fr); }
        .mf-kpi { background:var(--bg-1); border:1px solid var(--line); border-radius:var(--radius); padding:18px 20px; box-shadow:var(--shadow-sm); display:flex; flex-direction:column; justify-content:space-between; transition:border-color .15s,box-shadow .15s; }
        .mf-kpi:hover { border-color:var(--line-2); box-shadow:var(--shadow); }
        .mf-kpi .label { font-family:var(--mono); font-size:10px; font-weight:600; letter-spacing:0.12em; text-transform:uppercase; color:var(--fg-2); margin-bottom:12px; }
        .mf-kpi .value { font-family:var(--mono); font-size:26px; font-weight:500; line-height:1; letter-spacing:-0.02em; display:flex; align-items:baseline; gap:4px; font-variant-numeric:tabular-nums; color:var(--fg-0); }
        .mf-kpi .value .unit { font-family:var(--sans); font-size:11px; color:var(--fg-1); font-weight:500; margin-left:2px; }

        /* fees table */
        .mf-ft-card { background:var(--bg-1); border:1px solid var(--line); border-radius:var(--radius); box-shadow:var(--shadow-sm); overflow:hidden; }
        .mf-ft-scroll { overflow-x:auto; max-height:620px; overflow-y:auto; }
        table.mf-ft-table { border-collapse:collapse; width:100%; font-size:12px; }
        .mf-ft-table th, .mf-ft-table td { padding:8px 12px; text-align:left; vertical-align:top; border-bottom:1px solid var(--line); white-space:nowrap; }
        .mf-ft-table thead th { position:sticky; top:0; z-index:2; background:var(--bg-2); font-family:var(--mono); font-size:10px; font-weight:600; letter-spacing:0.05em; text-transform:uppercase; color:var(--fg-2); border-bottom:1px solid var(--line-2); }
        .mf-ft-table td.ft-fund { position:sticky; left:0; background:var(--bg-1); z-index:1; font-weight:600; color:var(--fg-0); border-right:1px solid var(--line); }
        .mf-ft-table thead th:first-child { left:0; z-index:3; }
        .mf-ft-table tbody tr:hover td { background:var(--bg-3); }
        .mf-ft-table tbody tr:hover td.ft-fund { background:var(--bg-3); }
        .ft-empty { color:var(--fg-3); }
        .ft-none { text-align:center; color:var(--fg-3); padding:20px; }
        #mf-results { display:flex; flex-direction:column; gap:12px; }
        .mf-ret-label { font-family:var(--mono); font-size:11px; font-weight:600; letter-spacing:0.1em; text-transform:uppercase; color:var(--fg-1); margin:18px 0 0 2px; display:flex; align-items:center; gap:8px; }
        .mf-ret-label::before { content:""; width:3px; height:12px; background:var(--brand); border-radius:2px; }
        .mf-kpi.mf-kpi-empty { visibility:hidden; }

        .mf-loading { text-align:center; color:var(--fg-2); padding:50px; font-family:var(--mono); font-size:12px; letter-spacing:0.06em; text-transform:uppercase; }

        @media (max-width:1400px){ .mf-filters { grid-template-columns:repeat(4,1fr); } }
        @media (max-width:1100px){
            .mf-filters { grid-template-columns:repeat(2,1fr); }
            .mf-kpi-grid.cols-5 { grid-template-columns:repeat(3,1fr); }
        }
    `).appendTo('head');

    // ================= PAGE =================
    const page = frappe.ui.make_app_page({ parent: wrapper, title: 'MF Fund Level Summary', single_column: true });

    const API = {
        summary: "endowments.endowments.report.transaction_report.mf_dashboard_data.get_mf_fund_level_summary",
        options: "endowments.endowments.report.transaction_report.mf_dashboard_data.get_mf_filter_options",
    };

    const root = $(`<div class="mf-wrap"><div class="mf-content" id="mf-view"></div></div>`).appendTo(page.body);

    let filterOptions = {};
    let showInCrores = true;
    let openDropdown = null;
    const state = {
        end_date: '', status: [], asset_type: [], asset_sub_type: [],
        fund_benchmark: [], fund_house: [], fund_name: [],
    };

    // ---------- helpers ----------
    function esc(s) { return frappe.utils.escape_html(String(s == null ? '' : s)); }
    function fmtNum(n) { return (Math.round(Number(n) || 0)).toLocaleString('en-IN'); }
    function fmtPct(n) { return (Number(n) || 0).toFixed(2); }
    function fmtRatio(n) { return (Number(n) || 0).toFixed(2); }
    // Money stored in RAW RUPEES; crores mode divides by 1e7, full shows as-is.
    function fmtMoney(n) {
        const rupees = Number(n) || 0;
        return showInCrores ? (Math.round(rupees / 1e7)).toLocaleString('en-IN')
                            : (Math.round(rupees)).toLocaleString('en-IN');
    }
    function moneyUnit() { return showInCrores ? 'Cr' : '₹'; }
    function fmtDMY(iso) { if (!iso) return ''; const p = String(iso).slice(0,10).split('-'); return p.length===3 ? `${p[2]}-${p[1]}-${p[0]}` : iso; }
    function monthEnd(iso) { if (!iso) return iso; const p = String(iso).slice(0,10).split('-'); if (p.length!==3) return iso; const y=+p[0],m=+p[1]; const last=new Date(y,m,0).getDate(); return `${y}-${String(m).padStart(2,'0')}-${String(last).padStart(2,'0')}`; }

    function kpiCard(label, value, unit) {
        const u = unit ? `<span class="unit">${esc(unit)}</span>` : '';
        return `<div class="mf-kpi"><div class="label">${esc(label)}</div><div class="value">${value}${u}</div></div>`;
    }

    function multiSelect(key, label, options, searchable) {
        const sel = state[key] || [];
        const opts = options || [];
        const summary = sel.length === 0 ? 'All' : (sel.length === 1 ? sel[0] : `${sel.length} selected`);
        const items = opts.map(o => {
            const checked = sel.indexOf(o) !== -1 ? 'checked' : '';
            return `<label class="mf-ms-item"><input type="checkbox" value="${esc(o)}" ${checked} data-key="${key}"><span>${esc(o)}</span></label>`;
        }).join('');
        const searchBox = searchable ? `<div class="mf-ms-search"><input type="text" class="mf-ms-search-input" placeholder="Search…"></div>` : '';
        return `
            <div class="mf-filter mf-ms" data-ms="${key}">
                <div class="flabel">${esc(label)}</div>
                <button type="button" class="mf-ms-btn" data-key="${key}"><span class="mf-ms-summary">${esc(summary)}</span><span class="mf-ms-caret">▾</span></button>
                <div class="mf-ms-panel" style="display:none;">
                    ${searchBox}
                    <div class="mf-ms-actions"><button type="button" class="mf-ms-all" data-key="${key}">Select all</button><button type="button" class="mf-ms-clear" data-key="${key}">Clear</button></div>
                    <div class="mf-ms-list">${items || '<div class="mf-ms-empty">No options</div>'}</div>
                </div>
            </div>`;
    }

    function endDateFilter() {
        const cur = state.end_date || (filterOptions.max_end_date || '');
        const minD = filterOptions.min_end_date || '';
        const maxD = filterOptions.max_end_date || '';
        return `<div class="mf-filter"><div class="flabel">End Date</div><input type="date" data-key="end_date" value="${esc(cur)}" ${minD?`min="${esc(minD)}"`:''} ${maxD?`max="${esc(maxD)}"`:''}></div>`;
    }

    function feesTable(rows) {
        const cols = [
            ['fund_name','Fund Name'], ['fund_house','Fund House'], ['isin','ISIN'],
            ['asset_type','Asset Type'], ['fund_benchmark','Benchmark'],
            ['first_investment','First Investment'], ['end_date','End Date'],
            ['total_expenses_ratio','Total Expenses Ratio'],
        ];
        const dateCols = new Set(['first_investment','end_date']);
        let head = '<tr>' + cols.map(c => `<th>${esc(c[1])}</th>`).join('') + '</tr>';
        let body = '';
        (rows || []).forEach(r => {
            body += '<tr>' + cols.map(c => {
                let v = r[c[0]];
                if (dateCols.has(c[0])) v = v ? fmtDMY(v) : '';
                else if (c[0] === 'total_expenses_ratio') v = (v || v === 0) ? fmtRatio(v) : '';
                else v = v || '';
                const cls = c[0] === 'fund_name' ? 'ft-fund' : '';
                return `<td class="${cls}">${esc(v) || '<span class="ft-empty">—</span>'}</td>`;
            }).join('') + '</tr>';
        });
        if (!rows || !rows.length) body = `<tr><td colspan="${cols.length}" class="ft-none">No funds</td></tr>`;
        return `<div class="mf-ft-card"><div class="mf-ft-scroll"><table class="mf-ft-table"><thead>${head}</thead><tbody>${body}</tbody></table></div></div>`;
    }

    // ================= RENDER =================
    // Build the STATIC shell once (title + filter bar). Results go in a
    // separate #mf-results zone that updates without touching filters — this
    // removes the whole-page re-render "shake".
    function renderShell() {
        $('#mf-view').html(`
            <div class="mf-section-title">
                <div class="lhs">MF Fund Level Summary</div>
                <div class="rhs">
                    <label class="mf-cr-toggle" title="Show full numbers or in crores">
                        <input type="checkbox" id="mf-crores-check" ${showInCrores ? 'checked' : ''}><span>Show in Crores</span>
                    </label>
                    <span id="mf-fund-count"></span>
                </div>
            </div>
            <div class="mf-filters" id="mf-filters">
                ${endDateFilter()}
                ${multiSelect('status', 'Status', filterOptions.status)}
                ${multiSelect('asset_type', 'Asset Type', filterOptions.asset_type)}
                ${multiSelect('asset_sub_type', 'Asset Sub Type', filterOptions.asset_sub_type)}
                ${multiSelect('fund_benchmark', 'Fund Benchmark', filterOptions.fund_benchmark)}
                ${multiSelect('fund_house', 'Fund House', filterOptions.fund_house, true)}
                ${multiSelect('fund_name', 'Fund Name', filterOptions.fund_name, true)}
            </div>
            <div id="mf-results"></div>
        `);
        bindShellHandlers();
        bindFilterHandlers();
    }

    // Update ONLY the results zone (cards + table). No filter re-render, no
    // full-page wipe -> no visible flicker.
    function renderResults(d) {
        const h = d.headline || {};
        const r = d.returns || {};
        $('#mf-fund-count').text(`${fmtNum(d.row_count)} Funds`);
        $('#mf-results').html(`
            <div class="mf-kpi-grid cols-3" style="margin-top:10px;">
                ${kpiCard('Invested Amount', fmtMoney(h.invested_amount), moneyUnit())}
                ${kpiCard('Received', fmtMoney(h.received), moneyUnit())}
                ${kpiCard('Value', fmtMoney(h.value), moneyUnit())}
            </div>

            <div class="mf-ret-label">Fund Returns</div>
            <div class="mf-kpi-grid cols-5">
                ${kpiCard('FYTD Ret', fmtPct(r.fytd_ret), '%')}
                ${kpiCard('1 Yr. Ret', fmtPct(r.one_yr_ret), '%')}
                ${kpiCard('3 Yr. Ret', fmtPct(r.three_yr_ret), '%')}
                ${kpiCard('5 Yr. Ret', fmtPct(r.five_yr_ret), '%')}
                <div class="mf-kpi mf-kpi-empty"></div>
            </div>

            <div class="mf-ret-label">Sensex Returns</div>
            <div class="mf-kpi-grid cols-5">
                ${kpiCard('FYTD Sensex', fmtPct(r.fytd_sensex_ret), '%')}
                ${kpiCard('1 Yr. Sensex', fmtPct(r.one_yr_sensex_ret), '%')}
                ${kpiCard('3 Yr. Sensex', fmtPct(r.three_yr_sensex_ret), '%')}
                ${kpiCard('5 Yr. Sensex', fmtPct(r.five_yr_sensex_ret), '%')}
                ${kpiCard('Sensex Since Incep', fmtPct(r.since_inception_sensex_ret), '%')}
            </div>

            <div class="mf-ret-label">Benchmark Returns</div>
            <div class="mf-kpi-grid cols-5">
                ${kpiCard('FYTD Benchmark', fmtPct(r.fytd_benchmark_ret), '%')}
                ${kpiCard('1 Yr. Benchmark', fmtPct(r.one_yr_benchmark_ret), '%')}
                ${kpiCard('3 Yr. Benchmark', fmtPct(r.three_yr_benchmark_ret), '%')}
                ${kpiCard('5 Yr. Benchmark', fmtPct(r.five_yr_benchmark_ret), '%')}
                ${kpiCard('Benchmark Since Incep', fmtPct(r.since_inception_benchmark_ret), '%')}
            </div>

            <div class="mf-section-title" style="margin-top:18px;">
                <div class="lhs">Fees &amp; Terms</div>
                <div class="rhs">${fmtNum((d.fee_table_rows || []).length)} funds</div>
            </div>
            ${feesTable(d.fee_table_rows)}
        `);
    }

    // Refresh the OPTION LIST inside each dropdown in place (for cascading),
    // preserving current selections and the open/search state — no filter-bar
    // rebuild, so nothing shakes.
    function refreshFilterOptions() {
        const specs = [
            ['status', filterOptions.status, false],
            ['asset_type', filterOptions.asset_type, false],
            ['asset_sub_type', filterOptions.asset_sub_type, false],
            ['fund_benchmark', filterOptions.fund_benchmark, false],
            ['fund_house', filterOptions.fund_house, true],
            ['fund_name', filterOptions.fund_name, true],
        ];
        specs.forEach(([key, options]) => {
            const sel = state[key] || [];
            // keep only still-valid selections
            const valid = (options || []);
            state[key] = sel.filter(v => valid.indexOf(v) !== -1);
            const items = valid.map(o => {
                const checked = state[key].indexOf(o) !== -1 ? 'checked' : '';
                return `<label class="mf-ms-item"><input type="checkbox" value="${esc(o)}" ${checked} data-key="${key}"><span>${esc(o)}</span></label>`;
            }).join('');
            const $ms = $(`#mf-view .mf-ms[data-ms="${key}"]`);
            $ms.find('.mf-ms-list').html(items || '<div class="mf-ms-empty">No options</div>');
            updateSummary(key);
        });
        // re-bind the checkbox/search handlers for the fresh option nodes
        bindFilterHandlers();
    }

    // ================= DATA LOAD =================
    function buildArgs() {
        const out = {};
        Object.keys(state).forEach(k => {
            const v = state[k];
            out[k] = Array.isArray(v) ? JSON.stringify(v) : (v || '');
        });
        return out;
    }

    // Load results into #mf-results only. First load builds the shell; later
    // loads just swap the results zone -> no filter re-render, no flicker. A
    // faint dimming gives feedback without layout shift.
    let shellReady = false;
    function load() {
        if (!shellReady) { renderShell(); shellReady = true; }
        const $res = $('#mf-results');
        $res.css('opacity', '0.55');
        frappe.call({
            method: API.summary, args: buildArgs(),
            callback: (res) => { renderResults(res.message || {}); $res.css('opacity', '1'); },
            error: () => { $res.html(`<div class="mf-loading">Failed to load — check MF Fund Level Summary data</div>`); $res.css('opacity', '1'); },
        });
    }

    // CASCADING: refetch option lists narrowed by ALL current selections, then
    // update every dropdown's options in place AND reload results. This is what
    // makes all six filters interdependent.
    function cascade() {
        frappe.call({
            method: API.options,
            args: {
                status: JSON.stringify(state.status || []),
                asset_type: JSON.stringify(state.asset_type || []),
                asset_sub_type: JSON.stringify(state.asset_sub_type || []),
                fund_benchmark: JSON.stringify(state.fund_benchmark || []),
                fund_house: JSON.stringify(state.fund_house || []),
                fund_name: JSON.stringify(state.fund_name || []),
            },
            callback: (res) => {
                filterOptions = res.message || filterOptions;
                refreshFilterOptions();   // update dropdown lists in place
                load();                   // refresh results
            },
            error: () => load(),
        });
    }

    // ================= EVENTS =================
    function closeAll() { $('#mf-view .mf-ms-panel').hide(); $('#mf-view .mf-ms').removeClass('open'); openDropdown = null; }
    function updateSummary(key) {
        const sel = state[key] || [];
        const txt = sel.length === 0 ? 'All' : (sel.length === 1 ? sel[0] : `${sel.length} selected`);
        $(`#mf-view .mf-ms[data-ms="${key}"] .mf-ms-summary`).text(txt);
    }

    // Shell-level handlers (bound once): crores toggle, dropdown open/close.
    function bindShellHandlers() {
        $('#mf-view #mf-crores-check').off('change').on('change', function () {
            showInCrores = this.checked;
            load();   // only results change; filters untouched
        });

        $('#mf-view').off('click.msbtn').on('click.msbtn', '.mf-ms-btn', function (e) {
            e.stopPropagation();
            const panel = $(this).siblings('.mf-ms-panel');
            const isOpen = panel.is(':visible');
            closeAll();
            if (!isOpen) { panel.show(); $(this).closest('.mf-ms').addClass('open'); openDropdown = 1; }
        });
        // keep clicks inside a panel from closing it
        $('#mf-view').off('click.mspanel').on('click.mspanel', '.mf-ms-panel', e => e.stopPropagation());

        // End Date (in the static shell)
        $('#mf-view').off('change.msdate').on('change.msdate', 'input[type="date"][data-key="end_date"]', function () {
            let val = $(this).val();
            if (val) { val = monthEnd(val); const maxD = filterOptions.max_end_date || ''; if (maxD && val > maxD) val = maxD; $(this).val(val); }
            state.end_date = val;
            load();   // end date isn't a cascade axis; just reload results
        });
    }

    // Filter-content handlers (re-bound whenever option nodes are rebuilt).
    // Every one of the six filters cascades (narrows the others) + reloads.
    function bindFilterHandlers() {
        $('#mf-view .mf-ms-list input[type="checkbox"]').off('change').on('change', function (e) {
            e.stopPropagation();
            const key = $(this).data('key'); const val = $(this).val();
            const arr = state[key] || [];
            if (this.checked) { if (arr.indexOf(val) === -1) arr.push(val); }
            else { const i = arr.indexOf(val); if (i !== -1) arr.splice(i, 1); }
            state[key] = arr; updateSummary(key);
            cascade();
        });

        $('#mf-view .mf-ms-search-input').off('input').on('input', function (e) {
            e.stopPropagation();
            const q = ($(this).val() || '').toLowerCase();
            $(this).closest('.mf-ms-panel').find('.mf-ms-item').each(function () {
                $(this).css('display', $(this).text().toLowerCase().indexOf(q) !== -1 ? '' : 'none');
            });
        });
        $('#mf-view .mf-ms-search-input').off('click').on('click', e => e.stopPropagation());

        $('#mf-view .mf-ms-all').off('click').on('click', function (e) {
            e.stopPropagation();
            const key = $(this).data('key'); const box = $(this).closest('.mf-ms-panel');
            const cur = (state[key] || []).slice();
            box.find('.mf-ms-item').each(function () {
                if ($(this).css('display') === 'none') return;
                const cb = $(this).find('input[type="checkbox"]'); const val = cb.val();
                cb.prop('checked', true); if (cur.indexOf(val) === -1) cur.push(val);
            });
            state[key] = cur; updateSummary(key);
            cascade();
        });

        $('#mf-view .mf-ms-clear').off('click').on('click', function (e) {
            e.stopPropagation();
            const key = $(this).data('key'); const box = $(this).closest('.mf-ms-panel');
            let cur = state[key] || [];
            box.find('.mf-ms-item').each(function () {
                if ($(this).css('display') === 'none') return;
                const cb = $(this).find('input[type="checkbox"]'); const val = cb.val();
                cb.prop('checked', false); cur = cur.filter(v => v !== val);
            });
            state[key] = cur; updateSummary(key);
            cascade();
        });
    }

    $(document).off('click.mfms').on('click.mfms', function () { if (openDropdown) closeAll(); });

    // ================= INIT =================
    frappe.call({
        method: API.options,
        callback: (res) => {
            filterOptions = res.message || {};
            if (filterOptions.max_end_date && !state.end_date) state.end_date = filterOptions.max_end_date;
            load();
        },
        error: () => { filterOptions = {}; load(); },
    });
};