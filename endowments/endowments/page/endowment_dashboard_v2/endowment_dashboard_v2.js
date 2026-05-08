frappe.pages['endowment-dashboard-v2'].on_page_load = function(wrapper) {

// ═══════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════
$('<style>').text(`
    :root {
        --blue:      #1a3a5c;
        --accent:    #2980b9;
        --accent2:   #1abc9c;
        --red:       #e74c3c;
        --green:     #27ae60;
        --bg:        #f0f4f8;
        --card-bg:   #ffffff;
        --border:    #dce3eb;
        --text:      #2c3e50;
        --muted:     #7f8c8d;
    }

    .end-page { padding: 16px; background: var(--bg); min-height: 100vh; }

    /* ── FILTER BAR ── */
    .end-filters {
        display: flex; flex-wrap: wrap; gap: 12px;
        background: var(--card-bg); border-radius: 10px;
        padding: 14px 18px; border: 1px solid var(--border);
        margin-bottom: 20px; align-items: flex-end;
    }
    .end-filter-group { display: flex; flex-direction: column; gap: 4px; }
    .end-filter-group label { font-size: 11px; font-weight: 600; color: var(--muted); text-transform: uppercase; }
    .end-filter-group input, .end-filter-group select {
        border: 1px solid var(--border); border-radius: 6px;
        padding: 6px 10px; font-size: 13px; color: var(--text);
        background: #fff; outline: none; min-width: 130px;
    }
    .end-filter-group select[multiple] { min-height: 80px; min-width: 180px; }
    .end-btn {
        padding: 8px 20px; border-radius: 6px; font-size: 13px;
        font-weight: 600; cursor: pointer; border: none;
        background: var(--accent); color: #fff; align-self: flex-end;
        transition: .2s;
    }
    .end-btn:hover { background: var(--blue); }
    .end-btn-secondary {
        background: #fff; color: var(--accent);
        border: 1px solid var(--accent);
    }
    .end-btn-secondary:hover { background: var(--accent); color: #fff; }

    /* ── KPI CARDS ── */
    .end-kpi-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
        gap: 14px; margin-bottom: 24px;
    }
    .end-kpi {
        background: var(--card-bg); border-radius: 10px;
        padding: 16px 18px; border: 1px solid var(--border);
        cursor: pointer; transition: .2s; position: relative;
        overflow: hidden;
    }
    .end-kpi::before {
        content: ''; position: absolute; left: 0; top: 0; bottom: 0;
        width: 4px; background: var(--accent);
    }
    .end-kpi.green::before { background: var(--green); }
    .end-kpi.red::before   { background: var(--red); }
    .end-kpi.active        { box-shadow: 0 0 0 2px var(--accent); }
    .end-kpi:hover         { transform: translateY(-2px); box-shadow: 0 4px 14px rgba(0,0,0,0.1); }
    .end-kpi-label { font-size: 11px; font-weight: 600; color: var(--muted); text-transform: uppercase; margin-bottom: 6px; }
    .end-kpi-value { font-size: 22px; font-weight: 700; color: var(--text); }
    .end-kpi-value.green { color: var(--green); }
    .end-kpi-value.red   { color: var(--red); }
    .end-kpi-value.blue  { color: var(--accent); }

    /* ── DRILLDOWN TABLE ── */
    .end-table-wrap {
        background: var(--card-bg); border-radius: 10px;
        border: 1px solid var(--border); overflow: hidden;
    }
    .end-table-header {
        display: flex; justify-content: space-between; align-items: center;
        padding: 12px 16px; border-bottom: 1px solid var(--border);
        background: var(--blue);
    }
    .end-table-title { color: #fff; font-weight: 700; font-size: 14px; }
    .end-search {
        padding: 5px 10px; border-radius: 6px; border: 1px solid rgba(255,255,255,.3);
        background: rgba(255,255,255,.1); color: #fff; font-size: 13px; outline: none;
        width: 200px;
    }
    .end-search::placeholder { color: rgba(255,255,255,.5); }
    table.end-table {
        width: 100%; border-collapse: collapse; font-size: 13px;
    }
    table.end-table thead th {
        background: #eaf2fb; color: var(--blue); font-weight: 700;
        padding: 9px 12px; text-align: right; border-bottom: 2px solid var(--border);
        white-space: nowrap; cursor: pointer; user-select: none;
    }
    table.end-table thead th:first-child,
    table.end-table thead th:nth-child(2) { text-align: left; }
    table.end-table thead th.sorted { color: var(--accent); }
    table.end-table thead th.sorted::after { content: ' ▼'; font-size: 10px; }
    table.end-table thead th.sorted.asc::after { content: ' ▲'; font-size: 10px; }
    table.end-table tbody tr { border-bottom: 1px solid #f0f4f8; }
    table.end-table tbody tr:hover { background: #f5faff; }
    table.end-table tbody tr.subcat-row { background: #eaf2fb; font-weight: 700; }
    table.end-table tbody tr.fund-row { cursor: pointer; }
    table.end-table tbody tr.fund-row:hover { background: #dbeeff; }
    table.end-table td { padding: 8px 12px; text-align: right; white-space: nowrap; }
    table.end-table td:first-child { text-align: left; max-width: 280px; overflow: hidden; text-overflow: ellipsis; }
    table.end-table td:nth-child(2) { text-align: left; }
    .pos { color: var(--green); } .neg { color: var(--red); }
    .end-table-scroll { max-height: 420px; overflow-y: auto; }

    /* ── FUND DETAIL VIEW ── */
    #end-detail {
        display: none; background: var(--card-bg); border-radius: 10px;
        border: 1px solid var(--border); margin-top: 20px; overflow: hidden;
    }
    .end-detail-header {
        background: var(--blue); padding: 14px 20px;
        display: flex; justify-content: space-between; align-items: center;
    }
    .end-detail-title { color: #fff; font-size: 16px; font-weight: 700; }
    .end-detail-sub { color: rgba(255,255,255,.7); font-size: 12px; margin-top: 2px; }
    .end-metrics-strip {
        display: flex; flex-wrap: wrap; gap: 0;
        border-bottom: 1px solid var(--border);
    }
    .end-metric {
        flex: 1; min-width: 140px; padding: 14px 18px;
        border-right: 1px solid var(--border); text-align: center;
    }
    .end-metric:last-child { border-right: none; }
    .end-metric-label { font-size: 10px; font-weight: 600; color: var(--muted); text-transform: uppercase; margin-bottom: 4px; }
    .end-metric-value { font-size: 18px; font-weight: 700; color: var(--text); }
    .end-metric-value.green { color: var(--green); }
    .end-metric-value.red   { color: var(--red); }

    .end-charts { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; padding: 20px; }
    @media (max-width: 900px) { .end-charts { grid-template-columns: 1fr; } }
    .end-chart-box { background: #f8fbff; border-radius: 8px; border: 1px solid var(--border); padding: 16px; }
    .end-chart-box h4 { margin: 0 0 12px; font-size: 13px; color: var(--blue); font-weight: 700; text-transform: uppercase; letter-spacing: .5px; }

    .end-txn-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
    .end-txn-table th { background: #eaf2fb; color: var(--blue); font-weight: 700; padding: 7px 10px; text-align: right; }
    .end-txn-table th:first-child { text-align: left; }
    .end-txn-table td { padding: 6px 10px; text-align: right; border-bottom: 1px solid #f0f4f8; }
    .end-txn-table td:first-child { text-align: left; }
    .end-txn-scroll { max-height: 260px; overflow-y: auto; }
`).appendTo('head');

// ═══════════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════════
let allRows = [];       // flat closing rows from API
let activeMetric = null;
let sortCol = null;
let sortAsc = false;
let currentFund = null; // {isin, entity, fund_name}

// ═══════════════════════════════════════════════════════════════
// PAGE SCAFFOLD
// ═══════════════════════════════════════════════════════════════
const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Endowment Dashboard',
    single_column: true
});

page.main.html(`
<div class="end-page">

    <!-- FILTERS -->
    <div class="end-filters" id="end-filters">
        <div class="end-filter-group">
            <label>Start Date</label>
            <input type="date" id="f-start" value="2024-03-31">
        </div>
        <div class="end-filter-group">
            <label>End Date</label>
            <input type="date" id="f-end" value="2025-03-31">
        </div>
        <div class="end-filter-group">
            <label>Entity</label>
            <select id="f-entity" multiple size="3"></select>
        </div>
        <div class="end-filter-group">
            <label>Sub Category</label>
            <select id="f-subcat" multiple size="3"></select>
        </div>
        <div class="end-filter-group">
            <label>Fund Name</label>
            <select id="f-fund" multiple size="3"></select>
        </div>
        <div style="display:flex;gap:8px;align-self:flex-end">
            <button class="end-btn" id="btn-refresh">Run</button>
            <button class="end-btn end-btn-secondary" id="btn-clear">Clear</button>
        </div>
    </div>

    <!-- KPI CARDS -->
    <div class="end-kpi-grid" id="end-kpis"></div>

    <!-- DRILLDOWN TABLE -->
    <div class="end-table-wrap" id="end-table-wrap" style="display:none">
        <div class="end-table-header">
            <div class="end-table-title" id="end-table-title">All Funds</div>
            <div style="display:flex;gap:8px;align-items:center">
                <input class="end-search" id="end-search" placeholder="Search…">
                <button class="end-btn" style="padding:5px 14px;font-size:12px" id="btn-export">Export</button>
            </div>
        </div>
        <div class="end-table-scroll">
            <table class="end-table" id="end-table">
                <thead>
                    <tr>
                        <th data-col="fund_name">Fund / Sub-Cat</th>
                        <th data-col="entity">Entity</th>
                        <th data-col="closing_value">Closing Value (₹)</th>
                        <th data-col="avg_investment">Avg Investment (₹)</th>
                        <th data-col="xirr_percent">XIRR %</th>
                        <th data-col="xirr">XIRR (₹)</th>
                        <th data-col="pre_tax_return_pct">Pre-Tax %</th>
                        <th data-col="pre_tax_return">Pre-Tax (₹)</th>
                        <th data-col="total_investment">Total Invested (₹)</th>
                        <th data-col="total_return">Total Return (₹)</th>
                    </tr>
                </thead>
                <tbody id="end-tbody"></tbody>
            </table>
        </div>
    </div>

    <!-- FUND DETAIL -->
    <div id="end-detail">
        <div class="end-detail-header">
            <div>
                <div class="end-detail-title" id="detail-title">Fund Detail</div>
                <div class="end-detail-sub" id="detail-sub"></div>
            </div>
            <button class="end-btn end-btn-secondary" id="btn-back" style="background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.3)">← Back</button>
        </div>

        <!-- METRICS STRIP -->
        <div class="end-metrics-strip" id="detail-metrics"></div>

        <!-- CHARTS + TRANSACTIONS -->
        <div class="end-charts">
            <div class="end-chart-box">
                <h4>Closing Value Over Period</h4>
                <canvas id="chart-price" height="200"></canvas>
            </div>
            <div class="end-chart-box">
                <h4>Cash Flows (Buys ↓ · Returns ↑)</h4>
                <canvas id="chart-cashflow" height="200"></canvas>
            </div>
        </div>

        <div style="padding:0 20px 20px">
            <div class="end-chart-box">
                <h4>Transactions</h4>
                <div class="end-txn-scroll">
                    <table class="end-txn-table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Type</th>
                                <th>Quantity</th>
                                <th>Unit Cost (₹)</th>
                                <th>Total Cost (₹)</th>
                                <th>Signed Value (₹)</th>
                            </tr>
                        </thead>
                        <tbody id="detail-txn-tbody"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

</div>
`);

// ═══════════════════════════════════════════════════════════════
// LOAD FILTER OPTIONS
// ═══════════════════════════════════════════════════════════════
function populateSelect(id, values) {
    const sel = document.getElementById(id);
    sel.innerHTML = values.map(v => `<option value="${v}">${v}</option>`).join('');
}

function loadFilterOptions() {
    frappe.db.get_list('Transactions', { fields: ['distinct entity'], limit: 200 })
        .then(rows => populateSelect('f-entity', [...new Set(rows.map(r => r.entity).filter(Boolean))].sort()));
    frappe.db.get_list('Transactions', { fields: ['distinct sub_cat'], limit: 200 })
        .then(rows => populateSelect('f-subcat', [...new Set(rows.map(r => r.sub_cat).filter(Boolean))].sort()));
    frappe.db.get_list('Transactions', { fields: ['distinct fund_name'], limit: 500 })
        .then(rows => populateSelect('f-fund', [...new Set(rows.map(r => r.fund_name).filter(Boolean))].sort()));
}

loadFilterOptions();

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════
function getSelected(id) {
    return Array.from(document.getElementById(id).selectedOptions).map(o => o.value);
}

function cr(v) {
    if (v === null || v === undefined || v === '') return '—';
    const n = parseFloat(v);
    return isNaN(n) ? '—' : n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

function pct(v) {
    if (v === null || v === undefined || v === '') return '—';
    const n = parseFloat(v);
    return isNaN(n) ? '—' : n.toFixed(2) + ' %';
}

function colorClass(v) {
    const n = parseFloat(v);
    if (isNaN(n)) return '';
    return n >= 0 ? 'pos' : 'neg';
}

// ═══════════════════════════════════════════════════════════════
// KPI CARDS
// ═══════════════════════════════════════════════════════════════
const KPI_DEFS = [
    { metric: 'closing_value',     label: 'Closing Value',    fmt: v => `₹ ${cr(v)} Cr`,  color: 'blue' },
    { metric: 'avg_investment',    label: 'Avg Investment',   fmt: v => `₹ ${cr(v)} Cr`,  color: 'blue' },
    { metric: 'xirr_percent',      label: 'XIRR %',           fmt: v => pct(v),            color: v => parseFloat(v) >= 0 ? 'green' : 'red' },
    { metric: 'xirr',              label: 'XIRR (Abs)',        fmt: v => `₹ ${cr(v)} Cr`,  color: v => parseFloat(v) >= 0 ? 'green' : 'red' },
    { metric: 'pre_tax_return_pct',label: 'Pre-Tax Return %', fmt: v => pct(v),            color: v => parseFloat(v) >= 0 ? 'green' : 'red' },
    { metric: 'pre_tax_return',    label: 'Pre-Tax Return',   fmt: v => `₹ ${cr(v)} Cr`,  color: v => parseFloat(v) >= 0 ? 'green' : 'red' },
    { metric: 'post_tax_return_pct',label:'Post-Tax %',       fmt: v => pct(v),            color: v => parseFloat(v) >= 0 ? 'green' : 'red' },
    { metric: 'total_investment',  label: 'Total Invested',   fmt: v => `₹ ${cr(v)} Cr`,  color: 'blue' },
    { metric: 'total_return',      label: 'Total Return',     fmt: v => `₹ ${cr(v)} Cr`,  color: v => parseFloat(v) >= 0 ? 'green' : 'red' },
];

function renderKPIs(t) {
    const grid = document.getElementById('end-kpis');
    grid.innerHTML = '';
    KPI_DEFS.forEach(def => {
        const val = t[def.metric];
        const col = typeof def.color === 'function' ? def.color(val) : def.color;
        const div = document.createElement('div');
        div.className = `end-kpi ${col}`;
        div.dataset.metric = def.metric;
        if (activeMetric === def.metric) div.classList.add('active');
        div.innerHTML = `
            <div class="end-kpi-label">${def.label}</div>
            <div class="end-kpi-value ${col}">${def.fmt(val)}</div>
        `;
        div.addEventListener('click', () => activateMetric(def.metric));
        grid.appendChild(div);
    });
}

// ═══════════════════════════════════════════════════════════════
// MAIN DATA LOAD
// ═══════════════════════════════════════════════════════════════
function refresh() {
    const args = {
        start_date: document.getElementById('f-start').value,
        end_date:   document.getElementById('f-end').value,
        fund_name:  JSON.stringify(getSelected('f-fund')),
        sub_cat:    JSON.stringify(getSelected('f-subcat')),
    };

    document.getElementById('end-kpis').innerHTML = '<div style="color:var(--muted);padding:20px">Loading…</div>';

    // Load KPI totals
    frappe.call({
        method: 'endowments.endowments.report.transaction_report.transaction_report.get_transaction_totals',
        args,
        callback: r => renderKPIs(r.message || {})
    });

    // Load closing rows (full dataset for table)
    frappe.call({
        method: 'endowments.endowments.report.transaction_report.transaction_report.get_closing_rows',
        args,
        callback: r => {
            const rows = r.message || [];
            // Filter by entity if selected
            const entities = getSelected('f-entity');
            allRows = entities.length
                ? rows.filter(row => !row.entity || entities.includes(row.entity))
                : rows;

            // Only show closing rows (indent=1) and subcat totals (indent=0)
            allRows = allRows.filter(r => r.indent === 0 || r.indent === 1);

            showTable();
        }
    });
}

// ═══════════════════════════════════════════════════════════════
// TABLE RENDER
// ═══════════════════════════════════════════════════════════════
function activateMetric(metric) {
    activeMetric = metric;
    sortCol = metric;
    sortAsc = false;
    document.querySelectorAll('.end-kpi').forEach(el => {
        el.classList.toggle('active', el.dataset.metric === metric);
    });
    renderTableRows();
    updateTableTitle();
}

function updateTableTitle() {
    const def = KPI_DEFS.find(d => d.metric === activeMetric);
    document.getElementById('end-table-title').textContent =
        def ? `Sorted by: ${def.label}` : 'All Funds';
}

function showTable() {
    document.getElementById('end-table-wrap').style.display = '';
    renderTableRows();
}

function renderTableRows() {
    const search = (document.getElementById('end-search').value || '').toLowerCase();
    const tbody = document.getElementById('end-tbody');

    // Separate subcat rows and fund rows
    let subcatRows = allRows.filter(r => r.indent === 0);
    let fundRows   = allRows.filter(r => r.indent === 1);

    // Filter by search
    if (search) {
        fundRows = fundRows.filter(r =>
            (r.fund_name || '').toLowerCase().includes(search) ||
            (r.entity || '').toLowerCase().includes(search) ||
            (r.sub_cat || '').toLowerCase().includes(search)
        );
    }

    // Sort fund rows
    if (sortCol) {
        fundRows.sort((a, b) => {
            const av = parseFloat(a[sortCol]) || 0;
            const bv = parseFloat(b[sortCol]) || 0;
            return sortAsc ? av - bv : bv - av;
        });
    }

    // Group by sub_cat
    const grouped = {};
    fundRows.forEach(r => {
        const sc = r.sub_cat || 'OTHER';
        if (!grouped[sc]) grouped[sc] = [];
        grouped[sc].push(r);
    });

    let html = '';
    Object.keys(grouped).sort().forEach(sc => {
        // Subcat total row
        const scRow = subcatRows.find(r => (r.sub_cat || '').toUpperCase() === sc.toUpperCase());
        if (scRow) {
            html += `<tr class="subcat-row">
                <td colspan="2"><strong>${sc}</strong></td>
                <td>${cr(scRow.closing_value)}</td>
                <td>${cr(scRow.avg_investment)}</td>
                <td class="${colorClass(scRow.xirr_percent)}">${pct(scRow.xirr_percent)}</td>
                <td class="${colorClass(scRow.xirr)}">${cr(scRow.xirr)}</td>
                <td class="${colorClass(scRow.pre_tax_return_pct)}">${pct(scRow.pre_tax_return_pct)}</td>
                <td class="${colorClass(scRow.pre_tax_return)}">${cr(scRow.pre_tax_return)}</td>
                <td>${cr(scRow.total_investment)}</td>
                <td class="${colorClass(scRow.total_return)}">${cr(scRow.total_return)}</td>
            </tr>`;
        }
        // Fund rows
        grouped[sc].forEach(r => {
            html += `<tr class="fund-row" data-isin="${r.isin||''}" data-entity="${r.entity||''}" data-name="${r.fund_name||''}">
                <td title="${r.fund_name||''}">&nbsp;&nbsp;&nbsp;${r.fund_name||''}</td>
                <td>${r.entity||''}</td>
                <td>${cr(r.closing_value)}</td>
                <td>${cr(r.avg_investment)}</td>
                <td class="${colorClass(r.xirr_percent)}">${pct(r.xirr_percent)}</td>
                <td class="${colorClass(r.xirr)}">${cr(r.xirr)}</td>
                <td class="${colorClass(r.pre_tax_return_pct)}">${pct(r.pre_tax_return_pct)}</td>
                <td class="${colorClass(r.pre_tax_return)}">${cr(r.pre_tax_return)}</td>
                <td>${cr(r.total_investment)}</td>
                <td class="${colorClass(r.total_return)}">${cr(r.total_return)}</td>
            </tr>`;
        });
    });

    tbody.innerHTML = html;

    // Fund row click → detail
    tbody.querySelectorAll('.fund-row').forEach(tr => {
        tr.addEventListener('click', () => {
            const isin   = tr.dataset.isin;
            const entity = tr.dataset.entity;
            const name   = tr.dataset.name;
            if (isin) loadFundDetail(isin, entity, name);
        });
    });

    // Column sort on header
    document.querySelectorAll('#end-table thead th').forEach(th => {
        th.onclick = () => {
            const col = th.dataset.col;
            if (sortCol === col) sortAsc = !sortAsc;
            else { sortCol = col; sortAsc = false; }
            activeMetric = null;
            document.querySelectorAll('.end-kpi').forEach(el => el.classList.remove('active'));
            document.querySelectorAll('#end-table thead th').forEach(t => {
                t.classList.remove('sorted', 'asc');
            });
            th.classList.add('sorted');
            if (sortAsc) th.classList.add('asc');
            renderTableRows();
        };
    });
}

// ═══════════════════════════════════════════════════════════════
// FUND DETAIL
// ═══════════════════════════════════════════════════════════════
let priceChart = null;
let cashflowChart = null;

function loadFundDetail(isin, entity, fund_name) {
    currentFund = { isin, entity, fund_name };
    document.getElementById('detail-title').textContent = fund_name;
    document.getElementById('detail-sub').textContent = `${entity}  ·  ISIN: ${isin}`;
    document.getElementById('end-detail').style.display = '';
    document.getElementById('detail-metrics').innerHTML = '<div style="padding:20px;color:var(--muted)">Loading…</div>';

    // Scroll to detail
    document.getElementById('end-detail').scrollIntoView({ behavior: 'smooth' });

    frappe.call({
        method: 'endowments.endowments.report.transaction_report.transaction_report.get_fund_detail',
        args: {
            isin,
            entity,
            start_date: document.getElementById('f-start').value,
            end_date:   document.getElementById('f-end').value,
        },
        callback: r => {
            const data = r.message || {};
            renderDetailMetrics(isin, entity);
            renderPriceChart(data.price_history || []);
            renderCashflowChart(data.transactions || []);
            renderTxnTable(data.transactions || []);
        }
    });
}

function renderDetailMetrics(isin, entity) {
    const row = allRows.find(r => r.isin === isin && r.entity === entity && r.indent === 1);
    if (!row) { document.getElementById('detail-metrics').innerHTML = ''; return; }

    const metrics = [
        { label: 'Closing Value',  value: `₹ ${cr(row.closing_value)} Cr`,           cls: 'blue' },
        { label: 'Avg Investment', value: `₹ ${cr(row.avg_investment)} Cr`,           cls: 'blue' },
        { label: 'XIRR %',         value: pct(row.xirr_percent),                      cls: parseFloat(row.xirr_percent) >= 0 ? 'green' : 'red' },
        { label: 'XIRR (Abs)',     value: `₹ ${cr(row.xirr)} Cr`,                    cls: parseFloat(row.xirr) >= 0 ? 'green' : 'red' },
        { label: 'Pre-Tax %',      value: pct(row.pre_tax_return_pct),                cls: parseFloat(row.pre_tax_return_pct) >= 0 ? 'green' : 'red' },
        { label: 'Pre-Tax (Abs)',  value: `₹ ${cr(row.pre_tax_return)} Cr`,           cls: parseFloat(row.pre_tax_return) >= 0 ? 'green' : 'red' },
        { label: 'Total Invested', value: `₹ ${cr(row.total_investment)} Cr`,         cls: 'blue' },
        { label: 'Total Return',   value: `₹ ${cr(row.total_return)} Cr`,             cls: parseFloat(row.total_return) >= 0 ? 'green' : 'red' },
    ];

    document.getElementById('detail-metrics').innerHTML = metrics.map(m =>
        `<div class="end-metric">
            <div class="end-metric-label">${m.label}</div>
            <div class="end-metric-value ${m.cls}">${m.value}</div>
        </div>`
    ).join('');
}

function renderPriceChart(history) {
    if (priceChart) { priceChart.destroy(); priceChart = null; }
    const canvas = document.getElementById('chart-price');

    if (!history || !history.length) {
        canvas.parentElement.innerHTML += '<p style="color:var(--muted);font-size:12px;margin-top:8px">No price history available for this period.</p>';
        return;
    }

    const labels = history.map(h => h.date);
    const values = history.map(h => h.price);

    priceChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Price / NAV',
                data: values,
                borderColor: '#2980b9',
                backgroundColor: 'rgba(41,128,185,0.08)',
                borderWidth: 2,
                pointRadius: history.length > 60 ? 0 : 3,
                fill: true,
                tension: 0.3,
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { maxTicksLimit: 8, font: { size: 10 } }, grid: { display: false } },
                y: { ticks: { font: { size: 10 } } }
            }
        }
    });
}

function renderCashflowChart(txns) {
    if (cashflowChart) { cashflowChart.destroy(); cashflowChart = null; }
    if (!txns || !txns.length) return;

    // Group by month
    const monthly = {};
    txns.forEach(t => {
        const m = t.date.slice(0, 7); // YYYY-MM
        if (!monthly[m]) monthly[m] = 0;
        monthly[m] += t.signed_value || 0;
    });

    const labels = Object.keys(monthly).sort();
    const values = labels.map(l => monthly[l]);
    const colors = values.map(v => v < 0 ? 'rgba(231,76,60,0.75)' : 'rgba(39,174,96,0.75)');

    cashflowChart = new Chart(document.getElementById('chart-cashflow'), {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Net Cash Flow',
                data: values,
                backgroundColor: colors,
                borderRadius: 3,
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { maxTicksLimit: 12, font: { size: 10 } }, grid: { display: false } },
                y: { ticks: { font: { size: 10 } } }
            }
        }
    });
}

function renderTxnTable(txns) {
    if (!txns || !txns.length) {
        document.getElementById('detail-txn-tbody').innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted)">No transactions</td></tr>';
        return;
    }
    document.getElementById('detail-txn-tbody').innerHTML = txns.map(t => {
        const cls = t.signed_value < 0 ? 'neg' : 'pos';
        return `<tr>
            <td>${t.date}</td>
            <td>${t.type}</td>
            <td style="text-align:right">${t.quantity ? cr(t.quantity) : '—'}</td>
            <td style="text-align:right">${t.unit_cost ? cr(t.unit_cost) : '—'}</td>
            <td style="text-align:right">${cr(t.total_cost)}</td>
            <td style="text-align:right" class="${cls}">${cr(t.signed_value)}</td>
        </tr>`;
    }).join('');
}

// ═══════════════════════════════════════════════════════════════
// CHART.JS LOADER
// ═══════════════════════════════════════════════════════════════
function loadChartJS(cb) {
    if (window.Chart) return cb();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js';
    s.onload = cb;
    document.head.appendChild(s);
}

// ═══════════════════════════════════════════════════════════════
// EVENTS
// ═══════════════════════════════════════════════════════════════
document.getElementById('btn-refresh').addEventListener('click', () => loadChartJS(refresh));

document.getElementById('btn-clear').addEventListener('click', () => {
    ['f-entity','f-subcat','f-fund'].forEach(id => {
        Array.from(document.getElementById(id).options).forEach(o => o.selected = false);
    });
});

document.getElementById('btn-back').addEventListener('click', () => {
    document.getElementById('end-detail').style.display = 'none';
    document.getElementById('end-table-wrap').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('end-search').addEventListener('input', renderTableRows);

document.getElementById('btn-export').addEventListener('click', () => {
    const rows = allRows.filter(r => r.indent === 1);
    const cols = ['fund_name','entity','sub_cat','closing_value','avg_investment','xirr_percent','xirr','pre_tax_return_pct','pre_tax_return','total_investment','total_return'];
    const csv  = [cols.join(','), ...rows.map(r => cols.map(c => r[c] ?? '').join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'endowment_report.csv';
    a.click();
});

// ═══════════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════════
loadChartJS(refresh);

};
