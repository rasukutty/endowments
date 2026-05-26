frappe.pages['fund-document-dashboard'].on_page_load = function(wrapper) {

$('<style>').text(`
  .fdd-wrap { padding: 20px; max-width: 1200px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

  /* FILTER BAR */
  .fdd-filters {
    background: #fff; border: 1px solid #e0e7ef; border-radius: 10px;
    padding: 16px 20px; margin-bottom: 20px;
    display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end;
  }
  .fdd-filter-group { display: flex; flex-direction: column; gap: 4px; min-width: 160px; position: relative; }
  .fdd-filter-group label { font-size: 11px; font-weight: 600; color: #6b7a8d; text-transform: uppercase; letter-spacing: .4px; }

  /* MULTISELECT */
  .fdd-ms-trigger {
    border: 1px solid #d1dbe8; border-radius: 6px;
    padding: 7px 28px 7px 10px; font-size: 13px; color: #2c3e50;
    background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236b7a8d' d='M6 8L1 3h10z'/%3E%3C/svg%3E") no-repeat right 8px center;
    cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    user-select: none;
  }
  .fdd-ms-trigger:hover { border-color: #2980b9; }
  .fdd-ms-dropdown {
    position: absolute; top: 100%; left: 0; right: 0; z-index: 1000;
    background: #fff; border: 1px solid #d1dbe8; border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,.1); max-height: 220px; overflow-y: auto;
    display: none; margin-top: 2px;
  }
  .fdd-ms-dropdown.open { display: block; }
  .fdd-ms-item {
    display: flex; align-items: center; gap: 8px;
    padding: 7px 12px; font-size: 13px; cursor: pointer; color: #2c3e50;
  }
  .fdd-ms-item:hover { background: #f5f9ff; }
  .fdd-ms-item input[type=checkbox] { cursor: pointer; }
  .fdd-ms-search {
    width: 100%; border: none; border-bottom: 1px solid #e0e7ef;
    padding: 7px 12px; font-size: 13px; outline: none;
  }

  .fdd-btn {
    padding: 8px 20px; border-radius: 6px; font-size: 13px;
    font-weight: 600; cursor: pointer; border: none; transition: .15s;
  }
  .fdd-btn-primary { background: #2980b9; color: #fff; }
  .fdd-btn-primary:hover { background: #1a5f8a; }
  .fdd-btn-clear { background: #f0f4f8; color: #6b7a8d; border: 1px solid #d1dbe8; }
  .fdd-btn-clear:hover { background: #e2e9f0; }

  /* KPI CARDS */
  .fdd-kpi-row { display: flex; gap: 14px; margin-bottom: 20px; flex-wrap: wrap; }
  .fdd-kpi { background: #fff; border: 1px solid #e0e7ef; border-radius: 10px; padding: 14px 20px; flex: 1; min-width: 150px; }
  .fdd-kpi-label { font-size: 11px; font-weight: 600; color: #6b7a8d; text-transform: uppercase; margin-bottom: 4px; }
  .fdd-kpi-value { font-size: 26px; font-weight: 700; color: #1a3a5c; }

  /* RESULTS TABLE */
  .fdd-results { background: #fff; border: 1px solid #e0e7ef; border-radius: 10px; overflow: hidden; margin-bottom: 20px; }
  .fdd-results-header { display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; background: #f8fafc; border-bottom: 1px solid #e0e7ef; }
  .fdd-results-title { font-size: 14px; font-weight: 700; color: #1a3a5c; }
  .fdd-search { padding: 6px 12px; border: 1px solid #d1dbe8; border-radius: 6px; font-size: 13px; outline: none; width: 220px; }
  .fdd-search:focus { border-color: #2980b9; }
  .fdd-table-wrap { overflow-x: auto; }
  table.fdd-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.fdd-table thead th { background: #f0f4f8; color: #1a3a5c; font-weight: 700; padding: 10px 14px; text-align: left; white-space: nowrap; border-bottom: 2px solid #d1dbe8; cursor: pointer; user-select: none; }
  table.fdd-table thead th:hover { background: #e2e9f0; }
  table.fdd-table thead th.sorted { color: #2980b9; }
  table.fdd-table thead th.sorted::after { content: ' ▼'; font-size: 10px; }
  table.fdd-table thead th.sorted.asc::after { content: ' ▲'; font-size: 10px; }
  table.fdd-table tbody tr { border-bottom: 1px solid #f0f4f8; transition: .1s; }
  table.fdd-table tbody tr:hover { background: #f5f9ff; }
  table.fdd-table td { padding: 9px 14px; white-space: nowrap; color: #2c3e50; }
  td.fund-name { font-weight: 600; max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
  td.file-link a { color: #2980b9; text-decoration: none; font-weight: 600; }
  td.file-link a:hover { text-decoration: underline; }
  .fdd-ext { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; }
  .fdd-ext-pdf { background: #fdecea; color: #c0392b; }
  .fdd-ext-xlsx, .fdd-ext-xls, .fdd-ext-xlsm { background: #e8f5e9; color: #1e7e34; }
  .fdd-ext-other { background: #f0f4f8; color: #6b7a8d; }
  .fdd-empty { text-align: center; padding: 60px 20px; color: #aab; font-size: 14px; }
  .fdd-pagination { display: flex; justify-content: space-between; align-items: center; padding: 12px 18px; border-top: 1px solid #e0e7ef; font-size: 13px; color: #6b7a8d; }
  .fdd-page-btns { display: flex; gap: 6px; }
  .fdd-page-btn { padding: 5px 12px; border: 1px solid #d1dbe8; border-radius: 5px; background: #fff; cursor: pointer; font-size: 12px; color: #2c3e50; }
  .fdd-page-btn:hover { background: #f0f4f8; }
  .fdd-page-btn.active { background: #2980b9; color: #fff; border-color: #2980b9; }

  /* REJECTION EDITOR */
  .fdd-reject-section { background: #fff; border: 1px solid #f0b429; border-radius: 10px; padding: 20px; margin-bottom: 20px; display: none; }
  .fdd-reject-title { font-size: 15px; font-weight: 700; color: #d35400; margin-bottom: 4px; }
  .fdd-reject-sub { font-size: 12px; color: #7f8c8d; margin-bottom: 14px; }
  .fdd-reject-scroll { max-height: 400px; overflow: auto; border: 1px solid #eee; border-radius: 6px; }
  table.fdd-reject-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.fdd-reject-tbl th { background: #f0b429; color: #fff; padding: 8px 10px; text-align: left; white-space: nowrap; position: sticky; top: 0; }
  table.fdd-reject-tbl td { padding: 4px 6px; border-bottom: 1px solid #f0f4f8; }
  table.fdd-reject-tbl input, table.fdd-reject-tbl select { width: 100%; border: 1px solid #dce3eb; border-radius: 4px; padding: 4px 6px; font-size: 12px; }
  table.fdd-reject-tbl input:focus, table.fdd-reject-tbl select:focus { outline: none; border-color: #2980b9; }
  .fdd-fname-cell { max-width: 180px; overflow: hidden; text-overflow: ellipsis; color: #7f8c8d; font-size: 11px; }
`).appendTo('head');

const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Documents',
    single_column: true
});

page.add_action_item('Upload Documents', () => frappe.set_route('fund-document-upload'));

page.main.html(`
<div class="fdd-wrap">

  <!-- FILTERS -->
  <div class="fdd-filters">
    <div class="fdd-filter-group" style="min-width:200px">
      <label>Fund Name</label>
      <div class="fdd-ms-trigger" id="ms-fund-trigger">All Funds</div>
      <div class="fdd-ms-dropdown" id="ms-fund-drop">
        <input class="fdd-ms-search" placeholder="Search..." id="ms-fund-search">
        <div id="ms-fund-items"></div>
      </div>
    </div>
    <div class="fdd-filter-group">
      <label>Financial Year</label>
      <div class="fdd-ms-trigger" id="ms-fy-trigger">All Years</div>
      <div class="fdd-ms-dropdown" id="ms-fy-drop">
        <div id="ms-fy-items"></div>
      </div>
    </div>
    <div class="fdd-filter-group">
      <label>Quarter</label>
      <div class="fdd-ms-trigger" id="ms-qtr-trigger">All Quarters</div>
      <div class="fdd-ms-dropdown" id="ms-qtr-drop">
        <div id="ms-qtr-items"></div>
      </div>
    </div>
    <div class="fdd-filter-group">
      <label>Month</label>
      <div class="fdd-ms-trigger" id="ms-mon-trigger">All Months</div>
      <div class="fdd-ms-dropdown" id="ms-mon-drop">
        <div id="ms-mon-items"></div>
      </div>
    </div>
    <div class="fdd-filter-group">
      <label>Category</label>
      <div class="fdd-ms-trigger" id="ms-cat-trigger">All Categories</div>
      <div class="fdd-ms-dropdown" id="ms-cat-drop">
        <div id="ms-cat-items"></div>
      </div>
    </div>
    <div style="display:flex;gap:8px;align-self:flex-end">
      <button class="fdd-btn fdd-btn-primary" id="btn-search">Search</button>
      <button class="fdd-btn fdd-btn-clear" id="btn-clear">Clear</button>
    </div>
  </div>

  <!-- KPI CARDS -->
  <div class="fdd-kpi-row" id="fdd-kpis" style="display:none">
    <div class="fdd-kpi"><div class="fdd-kpi-label">Documents</div><div class="fdd-kpi-value" id="kpi-total">—</div></div>
    <div class="fdd-kpi"><div class="fdd-kpi-label">Funds</div><div class="fdd-kpi-value" id="kpi-funds">—</div></div>
    <div class="fdd-kpi"><div class="fdd-kpi-label">Earliest</div><div class="fdd-kpi-value" id="kpi-earliest" style="font-size:16px;padding-top:5px">—</div></div>
    <div class="fdd-kpi"><div class="fdd-kpi-label">Latest</div><div class="fdd-kpi-value" id="kpi-latest" style="font-size:16px;padding-top:5px">—</div></div>
    <div class="fdd-kpi"><div class="fdd-kpi-label">Categories</div><div class="fdd-kpi-value" id="kpi-cats">—</div></div>
  </div>

  <!-- RESULTS TABLE -->
  <div class="fdd-results">
    <div class="fdd-results-header">
      <div class="fdd-results-title" id="fdd-results-title">All Documents</div>
      <input class="fdd-search" id="fdd-search" placeholder="Search results...">
    </div>
    <div class="fdd-table-wrap">
      <table class="fdd-table">
        <thead>
          <tr>
            <th data-col="fund_name">Fund Name</th>
            <th data-col="financial_year">FY</th>
            <th data-col="quarter">Quarter</th>
            <th data-col="month">Month</th>
            <th data-col="calendar_year">Year</th>
            <th data-col="category">Category</th>
            <th>File</th>
          </tr>
        </thead>
        <tbody id="fdd-tbody">
          <tr><td colspan="7" class="fdd-empty">Loading documents...</td></tr>
        </tbody>
      </table>
    </div>
    <div class="fdd-pagination" id="fdd-pagination" style="display:none">
      <div id="fdd-page-info"></div>
      <div class="fdd-page-btns" id="fdd-page-btns"></div>
    </div>
  </div>

  <!-- REJECTION EDITOR -->
  <div class="fdd-reject-section" id="fdd-reject-section">
    <div class="fdd-reject-title">⚠ Files Needing Manual Review</div>
    <div class="fdd-reject-sub" id="fdd-reject-sub"></div>
    <div class="fdd-reject-scroll">
      <table class="fdd-reject-tbl">
        <thead>
          <tr>
            <th>Filename</th>
            <th>Fund Name</th>
            <th>Financial Year</th>
            <th>Month</th>
            <th>Cal Year</th>
            <th>Quarter</th>
            <th>Category</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody id="fdd-reject-tbody"></tbody>
      </table>
    </div>
    <div style="margin-top:14px;display:flex;gap:8px">
      <button class="fdd-btn fdd-btn-primary" id="btn-save-rejects">💾 Save All</button>
    </div>
  </div>

</div>
`);

// ── MULTISELECT WIDGET ────────────────────────────────────────────────────────
const selections = { fund: new Set(), fy: new Set(), qtr: new Set(), mon: new Set(), cat: new Set() };

const MONTH_ORDER = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'];
const QTR_ORDER = ['Q1','Q2','Q3','Q4'];

function makeMultiselect(triggerId, dropId, itemsId, key, searchId) {
    const trigger = document.getElementById(triggerId);
    const drop = document.getElementById(dropId);
    const itemsEl = document.getElementById(itemsId);

    trigger.addEventListener('click', e => {
        e.stopPropagation();
        document.querySelectorAll('.fdd-ms-dropdown.open').forEach(d => { if (d !== drop) d.classList.remove('open'); });
        drop.classList.toggle('open');
    });

    if (searchId) {
        document.getElementById(searchId).addEventListener('input', function() {
            const q = this.value.toLowerCase();
            itemsEl.querySelectorAll('.fdd-ms-item').forEach(item => {
                item.style.display = item.dataset.val.toLowerCase().includes(q) ? '' : 'none';
            });
        });
    }

    return {
        populate(values) {
            itemsEl.innerHTML = '';
            values.forEach(v => {
                const item = document.createElement('div');
                item.className = 'fdd-ms-item';
                item.dataset.val = v;
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = selections[key].has(v);
                cb.addEventListener('change', () => {
                    if (cb.checked) selections[key].add(v);
                    else selections[key].delete(v);
                    updateTriggerLabel(trigger, selections[key], triggerId.replace('ms-','').replace('-trigger',''));
                });
                item.appendChild(cb);
                item.appendChild(document.createTextNode(v));
                item.addEventListener('click', e => { if (e.target !== cb) { cb.click(); } });
                itemsEl.appendChild(item);
            });
        },
        clear() {
            selections[key].clear();
            itemsEl.querySelectorAll('input[type=checkbox]').forEach(cb => cb.checked = false);
            updateTriggerLabel(trigger, selections[key], key);
        }
    };
}

function updateTriggerLabel(trigger, set, key) {
    const labels = { fund: 'All Funds', fy: 'All Years', qtr: 'All Quarters', mon: 'All Months', cat: 'All Categories' };
    if (set.size === 0) trigger.textContent = labels[key] || 'All';
    else if (set.size === 1) trigger.textContent = [...set][0];
    else trigger.textContent = `${set.size} selected`;
}

const msFund = makeMultiselect('ms-fund-trigger', 'ms-fund-drop', 'ms-fund-items', 'fund', 'ms-fund-search');
const msFy   = makeMultiselect('ms-fy-trigger',   'ms-fy-drop',   'ms-fy-items',   'fy');
const msQtr  = makeMultiselect('ms-qtr-trigger',  'ms-qtr-drop',  'ms-qtr-items',  'qtr');
const msMon  = makeMultiselect('ms-mon-trigger',  'ms-mon-drop',  'ms-mon-items',  'mon');
const msCat  = makeMultiselect('ms-cat-trigger',  'ms-cat-drop',  'ms-cat-items',  'cat');

// Close dropdowns on outside click
document.addEventListener('click', () => {
    document.querySelectorAll('.fdd-ms-dropdown.open').forEach(d => d.classList.remove('open'));
});

// ── STATE ────────────────────────────────────────────────────────────────────
let allRows = [];
let filteredRows = [];
let sortCol = 'financial_year';
let sortAsc = false;
let currentPage = 1;
const PAGE_SIZE = 50;

// ── FETCH ────────────────────────────────────────────────────────────────────
function fetchDocuments() {
    frappe.call({
        method: 'frappe.client.get_list',
        args: {
            doctype: 'Fund Document',
            fields: ['name','fund_name','financial_year','month','calendar_year',
                     'quarter','category','file','original_filename','file_extension','parseable'],
            limit_page_length: 0,
            order_by: 'financial_year desc, fund_name asc'
        },
        callback: r => {
            allRows = r.message || [];
            populateFilters();
            applyFilters();
            loadRejectionsForEdit();
        }
    });
}

function populateFilters() {
    const funds = [...new Set(allRows.map(r => r.fund_name).filter(Boolean))].sort();
    const fys   = [...new Set(allRows.map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const cats  = [...new Set(allRows.map(r => r.category).filter(Boolean))].sort();

    msFund.populate(funds);
    msFy.populate(fys);
    msQtr.populate(['Q1','Q2','Q3','Q4']);
    msMon.populate(MONTH_ORDER);
    msCat.populate(cats);
}

// ── FILTER ───────────────────────────────────────────────────────────────────
function applyFilters() {
    const search = document.getElementById('fdd-search').value.toLowerCase().trim();

    filteredRows = allRows.filter(r => {
        if (selections.fund.size && !selections.fund.has(r.fund_name)) return false;
        if (selections.fy.size   && !selections.fy.has(r.financial_year)) return false;
        if (selections.qtr.size  && !selections.qtr.has(r.quarter)) return false;
        if (selections.mon.size  && !selections.mon.has(r.month)) return false;
        if (selections.cat.size  && !selections.cat.has(r.category)) return false;
        if (search) {
            const hay = [r.fund_name,r.financial_year,r.month,r.quarter,r.category,r.original_filename].join(' ').toLowerCase();
            if (!hay.includes(search)) return false;
        }
        return true;
    });

    // Sort: FY desc, then Quarter (Q1-Q4), then Month (Indian FY order)
    filteredRows.sort((a, b) => {
        if (sortCol === 'financial_year' || sortCol === 'quarter' || sortCol === 'month') {
            // Default smart sort
            const fyDiff = (b.financial_year || '').localeCompare(a.financial_year || '');
            if (fyDiff !== 0) return fyDiff;
            const qA = QTR_ORDER.indexOf(a.quarter), qB = QTR_ORDER.indexOf(b.quarter);
            if (qA !== qB) return qA - qB;
            const mA = MONTH_ORDER.indexOf(a.month), mB = MONTH_ORDER.indexOf(b.month);
            return mA - mB;
        }
        const av = (a[sortCol] || '').toString();
        const bv = (b[sortCol] || '').toString();
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });

    updateKPIs();
    currentPage = 1;
    renderPage();
}

// ── KPIs ─────────────────────────────────────────────────────────────────────
function updateKPIs() {
    const total = filteredRows.length;
    const funds = new Set(filteredRows.map(r => r.fund_name)).size;
    const cats  = new Set(filteredRows.map(r => r.category).filter(Boolean)).size;
    const fys   = filteredRows.map(r => r.financial_year).filter(Boolean).sort();
    document.getElementById('kpi-total').textContent = total.toLocaleString('en-IN');
    document.getElementById('kpi-funds').textContent = funds;
    document.getElementById('kpi-earliest').textContent = fys[0] || '—';
    document.getElementById('kpi-latest').textContent = fys[fys.length-1] || '—';
    document.getElementById('kpi-cats').textContent = cats;
    document.getElementById('fdd-kpis').style.display = total ? 'flex' : 'none';
    document.getElementById('fdd-results-title').textContent =
        total === allRows.length ? `All Documents (${total})` : `${total} of ${allRows.length} Documents`;
}

// ── RENDER TABLE ──────────────────────────────────────────────────────────────
function extClass(ext) {
    if (!ext) return 'fdd-ext-other';
    const e = ext.toLowerCase();
    if (e === 'pdf') return 'fdd-ext-pdf';
    if (['xlsx','xls','xlsm'].includes(e)) return 'fdd-ext-xlsx';
    return 'fdd-ext-other';
}

function renderPage() {
    const tbody = document.getElementById('fdd-tbody');
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageRows = filteredRows.slice(start, start + PAGE_SIZE);

    if (!pageRows.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="fdd-empty">No documents found</td></tr>';
        document.getElementById('fdd-pagination').style.display = 'none';
        return;
    }

    tbody.innerHTML = pageRows.map(r => {
        const fileLink = r.file
            ? `<a href="/api/method/frappe.utils.file_manager.download_file?file_url=${encodeURIComponent(r.file)}" target="_blank" rel="noopener">📄 ${r.original_filename || 'Open'}</a>`
            : '<span style="color:#aab">No file</span>';
        const ext = r.file_extension || '';
        const extBadge = ext ? `<span class="fdd-ext ${extClass(ext)}">${ext}</span>` : '';
        return `<tr>
            <td class="fund-name" title="${r.fund_name||''}">${r.fund_name||'—'}</td>
            <td>${r.financial_year||'—'}</td>
            <td>${r.quarter||'—'}</td>
            <td>${r.month||'—'}</td>
            <td>${r.calendar_year||'—'}</td>
            <td>${r.category||'—'}</td>
            <td class="file-link">${fileLink} ${extBadge}</td>
        </tr>`;
    }).join('');

    renderPagination();
}

function renderPagination() {
    const total = filteredRows.length;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage-1)*PAGE_SIZE+1;
    const end = Math.min(currentPage*PAGE_SIZE, total);
    document.getElementById('fdd-page-info').textContent = `Showing ${start}–${end} of ${total}`;
    const btns = document.getElementById('fdd-page-btns');
    btns.innerHTML = '';
    const prev = document.createElement('button');
    prev.className = 'fdd-page-btn'; prev.textContent = '← Prev'; prev.disabled = currentPage === 1;
    prev.onclick = () => { currentPage--; renderPage(); };
    btns.appendChild(prev);
    const startP = Math.max(1, currentPage-2), endP = Math.min(totalPages, startP+4);
    for (let p = startP; p <= endP; p++) {
        const btn = document.createElement('button');
        btn.className = 'fdd-page-btn' + (p===currentPage?' active':'');
        btn.textContent = p;
        btn.onclick = ((pg) => () => { currentPage=pg; renderPage(); })(p);
        btns.appendChild(btn);
    }
    const next = document.createElement('button');
    next.className = 'fdd-page-btn'; next.textContent = 'Next →'; next.disabled = currentPage===totalPages;
    next.onclick = () => { currentPage++; renderPage(); };
    btns.appendChild(next);
    document.getElementById('fdd-pagination').style.display = 'flex';
}

// ── SORT ─────────────────────────────────────────────────────────────────────
document.querySelectorAll('table.fdd-table thead th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (sortCol === col) sortAsc = !sortAsc;
        else { sortCol = col; sortAsc = false; }
        document.querySelectorAll('table.fdd-table thead th').forEach(t => t.classList.remove('sorted','asc'));
        th.classList.add('sorted');
        if (sortAsc) th.classList.add('asc');
        applyFilters();
    });
});

// ── REJECTION EDITOR ──────────────────────────────────────────────────────────
function loadRejectionsForEdit() {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_unparseable_documents',
        callback: r => {
            const docs = r.message || [];
            if (!docs.length) { document.getElementById('fdd-reject-section').style.display = 'none'; return; }
            frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
                callback: cr => renderRejectTable(docs, cr.message || [])
            });
        }
    });
}

function renderRejectTable(docs, cats) {
    const catOptions = cats.map(c => `<option value="${c.category_code}">${c.category_code}${c.category_name ? ' — '+c.category_name : ''}</option>`).join('');
    const monthOptions = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map(m => `<option value="${m}">${m}</option>`).join('');
    const qtrOptions = ['','Q1','Q2','Q3','Q4'].map(q => `<option value="${q}">${q}</option>`).join('');
    const tbody = document.getElementById('fdd-reject-tbody');
    tbody.innerHTML = '';
    docs.forEach(d => {
        tbody.innerHTML += `<tr data-name="${d.name}">
            <td class="fdd-fname-cell" title="${d.original_filename}">${d.original_filename}</td>
            <td><input name="fund_name" value="${d.fund_name||''}" placeholder="Fund Name"></td>
            <td><input name="financial_year" value="${d.financial_year||''}" placeholder="FY2324"></td>
            <td><select name="month">${monthOptions}</select></td>
            <td><input name="calendar_year" type="number" value="${d.calendar_year||''}" style="width:65px" placeholder="2023"></td>
            <td><select name="quarter">${qtrOptions}</select></td>
            <td><select name="category"><option value=""></option>${catOptions}</select></td>
            <td><input name="notes" value="${d.notes||''}" placeholder="Notes"></td>
        </tr>`;
        const row = tbody.querySelector(`tr[data-name="${d.name}"]`);
        row.querySelector('select[name="month"]').value = d.month || '';
        row.querySelector('select[name="quarter"]').value = d.quarter || '';
        row.querySelector('select[name="category"]').value = d.category || '';
    });
    document.getElementById('fdd-reject-sub').textContent = `${docs.length} files need manual review. Fill in fields and click Save All.`;
    document.getElementById('fdd-reject-section').style.display = 'block';

    // Tab nav
    setTimeout(() => {
        const inputs = tbody.querySelectorAll('input, select');
        inputs.forEach((el, idx) => {
            el.addEventListener('keydown', e => {
                if (e.key === 'Tab') { e.preventDefault(); const n = inputs[idx + (e.shiftKey ? -1 : 1)]; if (n) n.focus(); }
            });
        });
    }, 100);
}

document.getElementById('btn-save-rejects').addEventListener('click', () => {
    const records = [];
    document.querySelectorAll('#fdd-reject-tbody tr').forEach(row => {
        records.push({
            name: row.dataset.name,
            fund_name: row.querySelector('[name="fund_name"]').value,
            financial_year: row.querySelector('[name="financial_year"]').value,
            month: row.querySelector('[name="month"]').value,
            calendar_year: row.querySelector('[name="calendar_year"]').value,
            quarter: row.querySelector('[name="quarter"]').value,
            category: row.querySelector('[name="category"]').value,
            notes: row.querySelector('[name="notes"]').value,
        });
    });
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.bulk_update_documents',
        args: { records: JSON.stringify(records) },
        callback: r => {
            frappe.msgprint({ title: 'Saved', message: `✅ ${r.message.updated} records updated.`, indicator: 'green' });
            document.getElementById('fdd-reject-section').style.display = 'none';
            fetchDocuments();
        }
    });
});

// ── EVENTS ───────────────────────────────────────────────────────────────────
document.getElementById('btn-search').addEventListener('click', applyFilters);
document.getElementById('btn-clear').addEventListener('click', () => {
    [msFund, msFy, msQtr, msMon, msCat].forEach(ms => ms.clear());
    document.getElementById('fdd-search').value = '';
    applyFilters();
});
document.getElementById('fdd-search').addEventListener('input', applyFilters);

// ── INIT ─────────────────────────────────────────────────────────────────────
fetchDocuments();

};
