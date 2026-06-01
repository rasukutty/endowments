frappe.pages['fund-document-dashboard'].on_page_load = function(wrapper) {

$('<style>').text(`
  .fdd-wrap { padding: 20px; max-width: 1200px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

  /* TABS */
  .fdd-tabs { display: flex; gap: 0; margin-bottom: 20px; border-bottom: 2px solid #e0e7ef; }
  .fdd-tab { padding: 10px 24px; font-size: 14px; font-weight: 600; cursor: pointer; color: #6b7a8d; border-bottom: 3px solid transparent; margin-bottom: -2px; transition: .15s; }
  .fdd-tab:hover { color: #2980b9; }
  .fdd-tab.active { color: #2980b9; border-bottom-color: #2980b9; }

  /* FILTER BAR */
  .fdd-filters { background: #fff; border: 1px solid #e0e7ef; border-radius: 10px; padding: 16px 20px; margin-bottom: 20px; display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end; }
  .fdd-filter-group { display: flex; flex-direction: column; gap: 4px; min-width: 160px; position: relative; }
  .fdd-filter-group label { font-size: 11px; font-weight: 600; color: #6b7a8d; text-transform: uppercase; letter-spacing: .4px; }
  .fdd-ms-trigger { border: 1px solid #d1dbe8; border-radius: 6px; padding: 7px 28px 7px 10px; font-size: 13px; color: #2c3e50; background: #fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236b7a8d' d='M6 8L1 3h10z'/%3E%3C/svg%3E") no-repeat right 8px center; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; user-select: none; }
  .fdd-ms-trigger:hover { border-color: #2980b9; }
  .fdd-ms-dropdown { position: absolute; top: 100%; left: 0; right: 0; z-index: 1000; background: #fff; border: 1px solid #d1dbe8; border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,.1); max-height: 220px; overflow-y: auto; display: none; margin-top: 2px; min-width: 200px; }
  .fdd-ms-dropdown.open { display: block; }
  .fdd-ms-item { display: flex; align-items: center; gap: 8px; padding: 7px 12px; font-size: 13px; cursor: pointer; color: #2c3e50; }
  .fdd-ms-item:hover { background: #f5f9ff; }
  .fdd-ms-item input[type=checkbox] { cursor: pointer; flex-shrink: 0; }
  .fdd-ms-search { width: 100%; border: none; border-bottom: 1px solid #e0e7ef; padding: 7px 12px; font-size: 13px; outline: none; box-sizing: border-box; }
  .fdd-btn { padding: 8px 20px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: .15s; }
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
  .fdd-results { background: #fff; border: 1px solid #e0e7ef; border-radius: 10px; overflow: hidden; }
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
  table.fdd-table thead th.sorted.asc::after { content: ' ▲'; }
  table.fdd-table tbody tr { border-bottom: 1px solid #f0f4f8; }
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
  .fdd-page-btn { padding: 5px 12px; border: 1px solid #d1dbe8; border-radius: 5px; background: #fff; cursor: pointer; font-size: 12px; }
  .fdd-page-btn:hover { background: #f0f4f8; }
  .fdd-page-btn.active { background: #2980b9; color: #fff; border-color: #2980b9; }

  /* INLINE EDIT TABLE (Needs Review tab) */
  .fdd-edit-table-wrap { overflow-x: auto; }
  table.fdd-edit-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.fdd-edit-tbl thead th { background: #f0b429; color: #fff; padding: 8px 10px; text-align: left; white-space: nowrap; position: sticky; top: 0; }
  table.fdd-edit-tbl tbody tr { border-bottom: 1px solid #f0f4f8; }
  table.fdd-edit-tbl tbody tr:hover { background: #fffbf0; }
  table.fdd-edit-tbl td { padding: 4px 6px; }
  table.fdd-edit-tbl input, table.fdd-edit-tbl select { width: 100%; border: 1px solid #dce3eb; border-radius: 4px; padding: 4px 6px; font-size: 12px; box-sizing: border-box; }
  table.fdd-edit-tbl input:focus, table.fdd-edit-tbl select:focus { outline: none; border-color: #2980b9; }
  .fdd-fname-cell { max-width: 180px; overflow: hidden; text-overflow: ellipsis; color: #7f8c8d; font-size: 11px; white-space: nowrap; }
  .btn-delete-row { background: none; border: none; cursor: pointer; color: #e74c3c; font-size: 16px; padding: 4px 8px; border-radius: 4px; }
  .btn-delete-row:hover { background: #fdecea; }
  .btn-rename-row { background: none; border: none; cursor: pointer; color: #2980b9; font-size: 12px; padding: 4px 6px; border-radius: 4px; white-space: nowrap; }
  .btn-rename-row:hover { background: #e3f0fb; }
  .fdd-edit-actions { display: flex; gap: 8px; padding: 12px 18px; border-top: 1px solid #e0e7ef; background: #f8fafc; }
`).appendTo('head');

const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Documents',
    single_column: true
});
page.add_action_item('Upload Documents', () => frappe.set_route('fund-document-upload'));

page.main.html(`
<div class="fdd-wrap">

  <!-- TABS -->
  <div class="fdd-tabs">
    <div class="fdd-tab active" data-tab="clean">✅ Clean Documents</div>
    <div class="fdd-tab" data-tab="review">⚠ Needs Review</div>
    <div class="fdd-tab" data-tab="all">All Documents</div>
  </div>

  <!-- FILTERS (shown on clean + all tabs) -->
  <div id="fdd-filter-bar">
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
        <div class="fdd-ms-dropdown" id="ms-fy-drop"><div id="ms-fy-items"></div></div>
      </div>
      <div class="fdd-filter-group">
        <label>Quarter</label>
        <div class="fdd-ms-trigger" id="ms-qtr-trigger">All Quarters</div>
        <div class="fdd-ms-dropdown" id="ms-qtr-drop"><div id="ms-qtr-items"></div></div>
      </div>
      <div class="fdd-filter-group">
        <label>Month</label>
        <div class="fdd-ms-trigger" id="ms-mon-trigger">All Months</div>
        <div class="fdd-ms-dropdown" id="ms-mon-drop"><div id="ms-mon-items"></div></div>
      </div>
      <div class="fdd-filter-group">
        <label>Category</label>
        <div class="fdd-ms-trigger" id="ms-cat-trigger">All Categories</div>
        <div class="fdd-ms-dropdown" id="ms-cat-drop"><div id="ms-cat-items"></div></div>
      </div>
      <div style="display:flex;gap:8px;align-self:flex-end">
        <button class="fdd-btn fdd-btn-primary" id="btn-search">Search</button>
        <button class="fdd-btn fdd-btn-clear" id="btn-clear">Clear</button>
      </div>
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

  <!-- CLEAN / ALL RESULTS TABLE -->
  <div class="fdd-results" id="fdd-results-panel">
    <div class="fdd-results-header">
      <div class="fdd-results-title" id="fdd-results-title">All Documents</div>
      <input class="fdd-search" id="fdd-search" placeholder="Search results...">
    </div>
    <div class="fdd-table-wrap">
      <table class="fdd-table">
        <thead><tr>
          <th data-col="fund_name">Fund Name</th>
          <th data-col="financial_year">FY</th>
          <th data-col="quarter">Quarter</th>
          <th data-col="month">Month</th>
          <th data-col="calendar_year">Year</th>
          <th data-col="category">Category</th>
          <th>File</th>
        </tr></thead>
        <tbody id="fdd-tbody"><tr><td colspan="7" class="fdd-empty">Loading...</td></tr></tbody>
      </table>
    </div>
    <div class="fdd-pagination" id="fdd-pagination" style="display:none">
      <div id="fdd-page-info"></div>
      <div class="fdd-page-btns" id="fdd-page-btns"></div>
    </div>
  </div>

  <!-- NEEDS REVIEW PANEL -->
  <div id="fdd-review-panel" style="display:none">
    <div class="fdd-results">
      <div class="fdd-results-header">
        <div class="fdd-results-title" id="fdd-review-title">Files Needing Review</div>
      </div>
      <div class="fdd-edit-table-wrap">
        <table class="fdd-edit-tbl">
          <thead><tr>
            <th>Filename</th>
            <th>Fund Name</th>
            <th>FY</th>
            <th>Month</th>
            <th>Cal Year</th>
            <th>Quarter</th>
            <th>Category</th>
            <th>Notes</th>
            <th></th>
          </tr></thead>
          <tbody id="fdd-review-tbody"><tr><td colspan="9" class="fdd-empty">Loading...</td></tr></tbody>
        </table>
      </div>
      <div class="fdd-edit-actions">
        <button class="fdd-btn fdd-btn-primary" id="btn-rename-all" style="background:#1e7e34">↩ Rename All</button>
      </div>
    </div>
  </div>

</div>
`);

// ── STATE ─────────────────────────────────────────────────────────────────────
let allRows = [], filteredRows = [], reviewRows = [];
let allCats = [];
let sortCol = 'financial_year', sortAsc = false;
let currentPage = 1, currentTab = 'clean';
const PAGE_SIZE = 50;
const MONTH_ORDER = ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'];
const QTR_ORDER = ['Q1','Q2','Q3','Q4'];
const selections = { fund: new Set(), fy: new Set(), qtr: new Set(), mon: new Set(), cat: new Set() };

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
    const isReview = currentTab === 'review';
    document.getElementById('fdd-filter-bar').style.display = isReview ? 'none' : '';
    document.getElementById('fdd-results-panel').style.display = isReview ? 'none' : '';
    document.getElementById('fdd-review-panel').style.display = isReview ? '' : 'none';
    document.getElementById('fdd-kpis').style.display = isReview ? 'none' : (filteredRows.length ? 'flex' : 'none');
    if (isReview) renderReviewTable();
    else applyFilters();
}

// ── MULTISELECT ───────────────────────────────────────────────────────────────
function makeMultiselect(triggerId, dropId, itemsId, key, searchId) {
    const trigger = document.getElementById(triggerId);
    const drop = document.getElementById(dropId);
    const itemsEl = document.getElementById(itemsId);

    trigger.addEventListener('click', e => {
        e.stopPropagation();
        document.querySelectorAll('.fdd-ms-dropdown.open').forEach(d => { if (d !== drop) d.classList.remove('open'); });
        drop.classList.toggle('open');
    });
    drop.addEventListener('click', e => e.stopPropagation());

    if (searchId) {
        document.getElementById(searchId).addEventListener('input', function() {
            const q = this.value.toLowerCase();
            itemsEl.querySelectorAll('.fdd-ms-item').forEach(item => {
                item.style.display = item.dataset.val.toLowerCase().includes(q) ? '' : 'none';
            });
        });
    }

    const labels = { fund: 'All Funds', fy: 'All Years', qtr: 'All Quarters', mon: 'All Months', cat: 'All Categories' };

    return {
        populate(values) {
            itemsEl.innerHTML = '';
            values.forEach(v => {
                const item = document.createElement('div');
                item.className = 'fdd-ms-item'; item.dataset.val = v;
                const cb = document.createElement('input');
                cb.type = 'checkbox'; cb.checked = selections[key].has(v);
                cb.addEventListener('change', () => {
                    if (cb.checked) selections[key].add(v); else selections[key].delete(v);
                    trigger.textContent = selections[key].size === 0 ? labels[key] : selections[key].size === 1 ? [...selections[key]][0] : `${selections[key].size} selected`;
                });
                item.appendChild(cb);
                item.appendChild(document.createTextNode(v));
                item.addEventListener('click', e => { if (e.target !== cb) cb.click(); });
                itemsEl.appendChild(item);
            });
        },
        clear() {
            selections[key].clear();
            itemsEl.querySelectorAll('input').forEach(cb => cb.checked = false);
            trigger.textContent = labels[key];
        }
    };
}

document.addEventListener('click', () => document.querySelectorAll('.fdd-ms-dropdown.open').forEach(d => d.classList.remove('open')));

const msFund = makeMultiselect('ms-fund-trigger','ms-fund-drop','ms-fund-items','fund','ms-fund-search');
const msFy   = makeMultiselect('ms-fy-trigger','ms-fy-drop','ms-fy-items','fy');
const msQtr  = makeMultiselect('ms-qtr-trigger','ms-qtr-drop','ms-qtr-items','qtr');
const msMon  = makeMultiselect('ms-mon-trigger','ms-mon-drop','ms-mon-items','mon');
const msCat  = makeMultiselect('ms-cat-trigger','ms-cat-drop','ms-cat-items','cat');

// ── FETCH ─────────────────────────────────────────────────────────────────────
function fetchDocuments() {
    frappe.call({
        method: 'frappe.client.get_list',
        args: {
            doctype: 'Fund Document',
            fields: ['name','fund_name','financial_year','month','calendar_year','quarter','category','file','original_filename','file_extension','parseable'],
            limit_page_length: 0,
            order_by: 'financial_year desc, fund_name asc'
        },
        callback: r => {
            allRows = r.message || [];
            reviewRows = allRows.filter(x => !x.parseable);
            populateFilters();
            applyFilters();
            document.getElementById('fdd-review-title').textContent = `⚠ ${reviewRows.length} Files Needing Review`;
        }
    });
}

function fetchCategories(cb) {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
        callback: r => { allCats = r.message || []; if (cb) cb(); }
    });
}

function populateFilters() {
    const cleanRows = allRows.filter(r => r.parseable);
    const src = currentTab === 'all' ? allRows : cleanRows;
    msFund.populate([...new Set(src.map(r => r.fund_name).filter(Boolean))].sort());
    msFy.populate([...new Set(src.map(r => r.financial_year).filter(Boolean))].sort().reverse());
    msQtr.populate(['Q1','Q2','Q3','Q4']);
    msMon.populate(MONTH_ORDER);
    msCat.populate([...new Set(src.map(r => r.category).filter(Boolean))].sort());
}

// ── FILTER & SORT ─────────────────────────────────────────────────────────────
function applyFilters() {
    const src = currentTab === 'all' ? allRows : allRows.filter(r => r.parseable);
    const search = document.getElementById('fdd-search').value.toLowerCase().trim();

    filteredRows = src.filter(r => {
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

    filteredRows.sort((a, b) => {
        if (['financial_year','quarter','month'].includes(sortCol)) {
            const fyD = (b.financial_year||'').localeCompare(a.financial_year||'');
            if (fyD) return fyD;
            const qA = QTR_ORDER.indexOf(a.quarter), qB = QTR_ORDER.indexOf(b.quarter);
            if (qA !== qB) return qA - qB;
            return MONTH_ORDER.indexOf(a.month) - MONTH_ORDER.indexOf(b.month);
        }
        const av = (a[sortCol]||'').toString(), bv = (b[sortCol]||'').toString();
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });

    updateKPIs();
    currentPage = 1;
    renderPage();
}

function updateKPIs() {
    const n = filteredRows.length;
    document.getElementById('kpi-total').textContent = n.toLocaleString('en-IN');
    document.getElementById('kpi-funds').textContent = new Set(filteredRows.map(r => r.fund_name)).size;
    document.getElementById('kpi-cats').textContent = new Set(filteredRows.map(r => r.category).filter(Boolean)).size;
    const fys = filteredRows.map(r => r.financial_year).filter(Boolean).sort();
    document.getElementById('kpi-earliest').textContent = fys[0]||'—';
    document.getElementById('kpi-latest').textContent = fys[fys.length-1]||'—';
    document.getElementById('fdd-kpis').style.display = n ? 'flex' : 'none';
    document.getElementById('fdd-results-title').textContent = n === allRows.filter(r => currentTab !== 'all' ? r.parseable : true).length ? `All Documents (${n})` : `${n} filtered`;
}

function extClass(ext) {
    if (!ext) return 'fdd-ext-other';
    if (ext.toLowerCase() === 'pdf') return 'fdd-ext-pdf';
    if (['xlsx','xls','xlsm'].includes(ext.toLowerCase())) return 'fdd-ext-xlsx';
    return 'fdd-ext-other';
}

function renderPage() {
    const tbody = document.getElementById('fdd-tbody');
    const pageRows = filteredRows.slice((currentPage-1)*PAGE_SIZE, currentPage*PAGE_SIZE);
    if (!pageRows.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="fdd-empty">No documents found</td></tr>';
        document.getElementById('fdd-pagination').style.display = 'none';
        return;
    }
    tbody.innerHTML = pageRows.map(r => {
        const link = r.file
            ? `<a href="/api/method/frappe.utils.file_manager.download_file?file_url=${encodeURIComponent(r.file)}" target="_blank">📄 ${r.original_filename||'Open'}</a>`
            : '<span style="color:#aab">No file</span>';
        const ext = r.file_extension||'';
        return `<tr>
            <td class="fund-name" title="${r.fund_name||''}">${r.fund_name||'—'}</td>
            <td>${r.financial_year||'—'}</td><td>${r.quarter||'—'}</td>
            <td>${r.month||'—'}</td><td>${r.calendar_year||'—'}</td>
            <td>${r.category||'—'}</td>
            <td class="file-link">${link} ${ext ? `<span class="fdd-ext ${extClass(ext)}">${ext}</span>` : ''}</td>
        </tr>`;
    }).join('');
    renderPagination();
}

function renderPagination() {
    const total = filteredRows.length, totalPages = Math.ceil(total/PAGE_SIZE);
    const s = (currentPage-1)*PAGE_SIZE+1, e = Math.min(currentPage*PAGE_SIZE, total);
    document.getElementById('fdd-page-info').textContent = `Showing ${s}–${e} of ${total}`;
    const btns = document.getElementById('fdd-page-btns'); btns.innerHTML = '';
    const prev = document.createElement('button'); prev.className='fdd-page-btn'; prev.textContent='← Prev'; prev.disabled=currentPage===1;
    prev.onclick=()=>{ currentPage--; renderPage(); }; btns.appendChild(prev);
    for (let p=Math.max(1,currentPage-2); p<=Math.min(totalPages,Math.max(1,currentPage-2)+4); p++) {
        const b=document.createElement('button'); b.className='fdd-page-btn'+(p===currentPage?' active':''); b.textContent=p;
        b.onclick=((pg)=>()=>{ currentPage=pg; renderPage(); })(p); btns.appendChild(b);
    }
    const next=document.createElement('button'); next.className='fdd-page-btn'; next.textContent='Next →'; next.disabled=currentPage===totalPages;
    next.onclick=()=>{ currentPage++; renderPage(); }; btns.appendChild(next);
    document.getElementById('fdd-pagination').style.display='flex';
}

// ── SORT ──────────────────────────────────────────────────────────────────────
document.querySelectorAll('table.fdd-table thead th[data-col]').forEach(th => {
    th.addEventListener('click', () => {
        if (sortCol === th.dataset.col) sortAsc = !sortAsc; else { sortCol = th.dataset.col; sortAsc = false; }
        document.querySelectorAll('table.fdd-table thead th').forEach(t => t.classList.remove('sorted','asc'));
        th.classList.add('sorted'); if (sortAsc) th.classList.add('asc');
        applyFilters();
    });
});

// ── REVIEW TABLE ──────────────────────────────────────────────────────────────
function renderReviewTable() {
    if (!allRows.length) {
        // Data not loaded yet, fetch first
        fetchDocuments();
        return;
    }
    fetchCategories(() => {
        const docs = allRows.filter(r => !r.parseable);
        document.getElementById('fdd-review-title').textContent = `⚠ ${docs.length} Files Needing Review`;
        if (!docs.length) {
            document.getElementById('fdd-review-tbody').innerHTML = '<tr><td colspan="9" class="fdd-empty">No files need review 🎉</td></tr>';
            return;
        }

        const monthOpts = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map(m=>`<option value="${m}">${m}</option>`).join('');
        const qtrOpts = ['','Q1','Q2','Q3','Q4'].map(q=>`<option value="${q}">${q}</option>`).join('');

        function buildCatOptions() {
            return '<option value=""></option>' +
                allCats.map(c=>`<option value="${c.category_code}">${c.category_code}${c.category_name?' — '+c.category_name:''}</option>`).join('') +
                '<option value="__new__">+ New category...</option>';
        }

        const tbody = document.getElementById('fdd-review-tbody');
        tbody.innerHTML = '';
        docs.forEach(d => {
            const tr = document.createElement('tr');
            tr.dataset.name = d.name;
            tr.innerHTML = `
                <td class="fdd-fname-cell" title="${d.original_filename}">${d.original_filename}</td>
                <td><input name="fund_name" value="${d.fund_name||''}" placeholder="Fund Name"></td>
                <td><input name="financial_year" value="${d.financial_year||''}" placeholder="FY2324" style="width:70px"></td>
                <td><select name="month">${monthOpts}</select></td>
                <td><input name="calendar_year" type="number" value="${d.calendar_year||''}" style="width:60px" placeholder="2023"></td>
                <td><select name="quarter">${qtrOpts}</select></td>
                <td><select name="category">${buildCatOptions()}</select></td>
                <td><input name="notes" value="${d.notes||''}" placeholder="Notes"></td>
                <td style="white-space:nowrap">
                    <button class="btn-rename-row" title="Save & rename file" onmousedown="document.activeElement.blur()">↩ Rename</button>
                    <button class="btn-delete-row" title="Delete record and file">🗑</button>
                </td>`;
            tbody.appendChild(tr);

            tr.querySelector('select[name="month"]').value = d.month||'';
            tr.querySelector('select[name="quarter"]').value = d.quarter||'';
            tr.querySelector('select[name="category"]').value = d.category||'';

            // Category new option
            tr.querySelector('select[name="category"]').addEventListener('change', function() {
                if (this.value === '__new__') {
                    frappe.prompt([
                        { fieldname: 'category_code', label: 'Category Code (e.g. SOA)', fieldtype: 'Data', reqd: 1 },
                        { fieldname: 'category_name', label: 'English Name (e.g. Statement of Account)', fieldtype: 'Data', reqd: 1 }
                    ], vals => {
                        frappe.call({
                            method: 'endowments.endowments.page.fund_document_upload.fund_document_api.create_category',
                            args: { category_code: vals.category_code, category_name: vals.category_name },
                            callback: () => {
                                allCats.push({ category_code: vals.category_code, category_name: vals.category_name });
                                // Rebuild all category selects
                                tbody.querySelectorAll('select[name="category"]').forEach(sel => {
                                    const cur = sel.value === '__new__' ? vals.category_code : sel.value;
                                    sel.innerHTML = buildCatOptions();
                                    sel.value = cur;
                                });
                            }
                        });
                    }, 'New Category');
                    this.value = '';
                }
            });

            // Delete
            tr.querySelector('.btn-delete-row').addEventListener('click', () => {
                frappe.confirm(`Delete "${d.original_filename}" and its file permanently?`, () => {
                    frappe.call({
                        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.delete_fund_document',
                        args: { name: d.name },
                        callback: () => {
                            tr.remove();
                            allRows = allRows.filter(r => r.name !== d.name);
                            frappe.show_alert({ message: 'Deleted', indicator: 'green' });
                        }
                    });
                });
            });

            // Rename
            tr.querySelector('.btn-rename-row').addEventListener('click', (e) => {
                // Save first then rename
                const row = document.querySelector('#fdd-review-tbody tr[data-name="' + d.name + '"]');
                const rec = {
                    name: d.name,
                    fund_name: row.querySelector('[name="fund_name"]').value,
                    financial_year: row.querySelector('[name="financial_year"]').value,
                    month: row.querySelector('[name="month"]').value,
                    calendar_year: row.querySelector('[name="calendar_year"]').value,
                    quarter: row.querySelector('[name="quarter"]').value,
                    category: row.querySelector('[name="category"]').value,
                    notes: row.querySelector('[name="notes"]').value,
                };
                frappe.call({
                    method: 'endowments.endowments.page.fund_document_upload.fund_document_api.bulk_update_documents',
                    args: { records: JSON.stringify([rec]) },
                    callback: () => {
                        frappe.call({
                            method: 'endowments.endowments.page.fund_document_upload.fund_document_api.rename_fund_document_file',
                            args: { name: d.name },
                            callback: r => {
                                if (r.message.error) frappe.msgprint('Rename error: ' + r.message.error);
                                else {
                                    frappe.show_alert({ message: 'Renamed to ' + r.message.renamed, indicator: 'green' });
                                    tr.remove();
                                    fetchDocuments();
                                }
                            }
                        });
                    }
                });
            });
        });

        // Tab nav between cells
        setTimeout(() => {
            const inputs = tbody.querySelectorAll('input, select');
            inputs.forEach((el, i) => {
                el.addEventListener('keydown', e => {
                    if (e.key === 'Tab') { e.preventDefault(); const n = inputs[i+(e.shiftKey?-1:1)]; if (n) n.focus(); }
                });
            });
        }, 100);
    });
}

// Rename All
document.getElementById('btn-rename-all').addEventListener('click', async () => {
    const rows = [...document.querySelectorAll('#fdd-review-tbody tr[data-name]')];
    let renamed = 0, skipped = 0, errors = 0;

    for (const tr of rows) {
        const fund_name = tr.querySelector('[name="fund_name"]').value.trim();
        const financial_year = tr.querySelector('[name="financial_year"]').value.trim();
        const month = tr.querySelector('[name="month"]').value;
        const category = tr.querySelector('[name="category"]').value;

        if (!fund_name || !financial_year || !month || !category) {
            skipped++;
            continue;
        }

        const rec = {
            name: tr.dataset.name,
            fund_name, financial_year, month,
            calendar_year: tr.querySelector('[name="calendar_year"]').value,
            quarter: tr.querySelector('[name="quarter"]').value,
            category,
            notes: tr.querySelector('[name="notes"]').value,
        };

        try {
            await new Promise((resolve, reject) => {
                frappe.call({
                    method: 'endowments.endowments.page.fund_document_upload.fund_document_api.bulk_update_documents',
                    args: { records: JSON.stringify([rec]) },
                    callback: r => r.message.errors && r.message.errors.length ? reject(r.message.errors[0]) : resolve()
                });
            });
            await new Promise((resolve, reject) => {
                frappe.call({
                    method: 'endowments.endowments.page.fund_document_upload.fund_document_api.rename_fund_document_file',
                    args: { name: tr.dataset.name },
                    callback: r => {
                        if (r.message.error) reject(r.message.error);
                        else { tr.remove(); renamed++; resolve(); }
                    }
                });
            });
        } catch(e) {
            errors++;
        }
    }

    let msg = `✅ ${renamed} files renamed.`;
    if (skipped) msg += ` ⚠ ${skipped} rows skipped (missing fields).`;
    if (errors) msg += ` ❌ ${errors} errors.`;
    frappe.msgprint({ title: 'Rename All Complete', message: msg, indicator: errors ? 'orange' : 'green' });
    fetchDocuments();
});

// ── EVENTS ────────────────────────────────────────────────────────────────────
document.getElementById('btn-search').addEventListener('click', applyFilters);
document.getElementById('btn-clear').addEventListener('click', () => {
    [msFund,msFy,msQtr,msMon,msCat].forEach(ms => ms.clear());
    document.getElementById('fdd-search').value = '';
    applyFilters();
});
document.getElementById('fdd-search').addEventListener('input', applyFilters);

// ── INIT ──────────────────────────────────────────────────────────────────────
fetchDocuments();
fetchCategories();

};
