frappe.pages['fund-document-dashboard'].on_page_load = function(wrapper) {

$('<style>').text(`
  .fdd-wrap { padding: 20px; max-width: 1200px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

  /* FILTER BAR */
  .fdd-filters {
    background: #fff; border: 1px solid #e0e7ef; border-radius: 10px;
    padding: 16px 20px; margin-bottom: 20px;
    display: flex; flex-wrap: wrap; gap: 14px; align-items: flex-end;
  }
  .fdd-filter-group { display: flex; flex-direction: column; gap: 4px; min-width: 160px; }
  .fdd-filter-group label { font-size: 11px; font-weight: 600; color: #6b7a8d; text-transform: uppercase; letter-spacing: .4px; }
  .fdd-filter-group select, .fdd-filter-group input {
    border: 1px solid #d1dbe8; border-radius: 6px;
    padding: 7px 10px; font-size: 13px; color: #2c3e50;
    background: #fff; outline: none; cursor: pointer;
  }
  .fdd-filter-group select:focus, .fdd-filter-group input:focus { border-color: #2980b9; }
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
  .fdd-kpi {
    background: #fff; border: 1px solid #e0e7ef; border-radius: 10px;
    padding: 14px 20px; flex: 1; min-width: 150px;
  }
  .fdd-kpi-label { font-size: 11px; font-weight: 600; color: #6b7a8d; text-transform: uppercase; margin-bottom: 4px; }
  .fdd-kpi-value { font-size: 26px; font-weight: 700; color: #1a3a5c; }

  /* RESULTS TABLE */
  .fdd-results {
    background: #fff; border: 1px solid #e0e7ef; border-radius: 10px;
    overflow: hidden;
  }
  .fdd-results-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 18px; background: #f8fafc; border-bottom: 1px solid #e0e7ef;
  }
  .fdd-results-title { font-size: 14px; font-weight: 700; color: #1a3a5c; }
  .fdd-search {
    padding: 6px 12px; border: 1px solid #d1dbe8; border-radius: 6px;
    font-size: 13px; outline: none; width: 220px;
  }
  .fdd-search:focus { border-color: #2980b9; }

  .fdd-table-wrap { overflow-x: auto; }
  table.fdd-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.fdd-table thead th {
    background: #f0f4f8; color: #1a3a5c; font-weight: 700;
    padding: 10px 14px; text-align: left; white-space: nowrap;
    border-bottom: 2px solid #d1dbe8; cursor: pointer; user-select: none;
  }
  table.fdd-table thead th:hover { background: #e2e9f0; }
  table.fdd-table thead th.sorted { color: #2980b9; }
  table.fdd-table thead th.sorted::after { content: ' ▼'; font-size: 10px; }
  table.fdd-table thead th.sorted.asc::after { content: ' ▲'; font-size: 10px; }
  table.fdd-table tbody tr { border-bottom: 1px solid #f0f4f8; transition: .1s; }
  table.fdd-table tbody tr:hover { background: #f5f9ff; }
  table.fdd-table td { padding: 9px 14px; white-space: nowrap; color: #2c3e50; }
  table.fdd-table td.fund-name { font-weight: 600; max-width: 260px; overflow: hidden; text-overflow: ellipsis; }
  table.fdd-table td.file-link a {
    color: #2980b9; text-decoration: none; font-weight: 600;
    display: inline-flex; align-items: center; gap: 4px;
  }
  table.fdd-table td.file-link a:hover { color: #1a5f8a; text-decoration: underline; }
  .fdd-ext { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 10px; font-weight: 700; text-transform: uppercase; }
  .fdd-ext-pdf { background: #fdecea; color: #c0392b; }
  .fdd-ext-xlsx, .fdd-ext-xls, .fdd-ext-xlsm { background: #e8f5e9; color: #1e7e34; }
  .fdd-ext-pptx { background: #fff3e0; color: #e65100; }
  .fdd-ext-docx { background: #e3f2fd; color: #1565c0; }
  .fdd-ext-other { background: #f0f4f8; color: #6b7a8d; }

  .fdd-empty { text-align: center; padding: 60px 20px; color: #aab; font-size: 14px; }
  .fdd-pagination {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 18px; border-top: 1px solid #e0e7ef;
    font-size: 13px; color: #6b7a8d;
  }
  .fdd-page-btns { display: flex; gap: 6px; }
  .fdd-page-btn {
    padding: 5px 12px; border: 1px solid #d1dbe8; border-radius: 5px;
    background: #fff; cursor: pointer; font-size: 12px; color: #2c3e50;
  }
  .fdd-page-btn:hover { background: #f0f4f8; }
  .fdd-page-btn.active { background: #2980b9; color: #fff; border-color: #2980b9; }
  .fdd-page-btn:disabled { opacity: .4; cursor: not-allowed; }
`).appendTo('head');

const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Documents',
    single_column: true
});

// Add upload button to page header
page.add_action_item('Upload Documents', () => {
    frappe.set_route('fund-document-upload');
});

page.main.html(`
<div class="fdd-wrap">

  <!-- FILTERS -->
  <div class="fdd-filters">
    <div class="fdd-filter-group">
      <label>Fund Name</label>
      <select id="f-fund"><option value="">All Funds</option></select>
    </div>
    <div class="fdd-filter-group">
      <label>Financial Year</label>
      <select id="f-fy"><option value="">All Years</option></select>
    </div>
    <div class="fdd-filter-group">
      <label>Quarter</label>
      <select id="f-qtr">
        <option value="">All Quarters</option>
        <option>Q1</option><option>Q2</option><option>Q3</option><option>Q4</option>
      </select>
    </div>
    <div class="fdd-filter-group">
      <label>Month</label>
      <select id="f-month">
        <option value="">All Months</option>
        <option>Jan</option><option>Feb</option><option>Mar</option><option>Apr</option>
        <option>May</option><option>Jun</option><option>Jul</option><option>Aug</option>
        <option>Sep</option><option>Oct</option><option>Nov</option><option>Dec</option>
      </select>
    </div>
    <div class="fdd-filter-group">
      <label>Category</label>
      <select id="f-cat"><option value="">All Categories</option></select>
    </div>
    <div style="display:flex;gap:8px;align-self:flex-end">
      <button class="fdd-btn fdd-btn-primary" id="btn-search">Search</button>
      <button class="fdd-btn fdd-btn-clear" id="btn-clear">Clear</button>
    </div>
  </div>

  <!-- KPI CARDS -->
  <div class="fdd-kpi-row" id="fdd-kpis" style="display:none">
    <div class="fdd-kpi">
      <div class="fdd-kpi-label">Documents</div>
      <div class="fdd-kpi-value" id="kpi-total">—</div>
    </div>
    <div class="fdd-kpi">
      <div class="fdd-kpi-label">Funds</div>
      <div class="fdd-kpi-value" id="kpi-funds">—</div>
    </div>
    <div class="fdd-kpi">
      <div class="fdd-kpi-label">Earliest</div>
      <div class="fdd-kpi-value" id="kpi-earliest" style="font-size:16px;padding-top:5px">—</div>
    </div>
    <div class="fdd-kpi">
      <div class="fdd-kpi-label">Latest</div>
      <div class="fdd-kpi-value" id="kpi-latest" style="font-size:16px;padding-top:5px">—</div>
    </div>
    <div class="fdd-kpi">
      <div class="fdd-kpi-label">Categories</div>
      <div class="fdd-kpi-value" id="kpi-cats">—</div>
    </div>
  </div>

  <!-- RESULTS -->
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
            <th data-col="month">Month</th>
            <th data-col="calendar_year">Year</th>
            <th data-col="quarter">Quarter</th>
            <th data-col="category">Category</th>
            <th>File</th>
          </tr>
        </thead>
        <tbody id="fdd-tbody">
          <tr><td colspan="7" class="fdd-empty">Run a search to load documents</td></tr>
        </tbody>
      </table>
    </div>
    <div class="fdd-pagination" id="fdd-pagination" style="display:none">
      <div id="fdd-page-info"></div>
      <div class="fdd-page-btns" id="fdd-page-btns"></div>
    </div>
  </div>

</div>
`);

// ── STATE ────────────────────────────────────────────────────────────────────
let allRows = [];
let filteredRows = [];
let sortCol = 'financial_year';
let sortAsc = false;
let currentPage = 1;
const PAGE_SIZE = 50;

// ── LOAD FILTER OPTIONS ──────────────────────────────────────────────────────
function loadFilterOptions() {
    frappe.db.get_list('Fund Document Category', { fields: ['category_code', 'category_name'], limit: 100 })
        .then(cats => {
            const sel = document.getElementById('f-cat');
            cats.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.category_code;
                opt.textContent = c.category_code + (c.category_name ? ' — ' + c.category_name : '');
                sel.appendChild(opt);
            });
        });
}

function loadFundOptions(rows) {
    const funds = [...new Set(rows.map(r => r.fund_name).filter(Boolean))].sort();
    const sel = document.getElementById('f-fund');
    sel.innerHTML = '<option value="">All Funds</option>';
    funds.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f;
        opt.textContent = f;
        sel.appendChild(opt);
    });
}

function loadFYOptions(rows) {
    const fys = [...new Set(rows.map(r => r.financial_year).filter(Boolean))].sort().reverse();
    const sel = document.getElementById('f-fy');
    sel.innerHTML = '<option value="">All Years</option>';
    fys.forEach(fy => {
        const opt = document.createElement('option');
        opt.value = fy;
        opt.textContent = fy;
        sel.appendChild(opt);
    });
}

loadFilterOptions();

// ── FETCH ALL DOCUMENTS ──────────────────────────────────────────────────────
function fetchDocuments() {
    document.getElementById('fdd-tbody').innerHTML =
        '<tr><td colspan="7" class="fdd-empty">Loading...</td></tr>';

    frappe.call({
        method: 'frappe.client.get_list',
        args: {
            doctype: 'Fund Document',
            fields: ['name', 'fund_name', 'financial_year', 'month', 'calendar_year',
                     'quarter', 'category', 'file', 'original_filename', 'file_extension', 'parseable'],
            limit_page_length: 0,
            order_by: 'financial_year desc, fund_name asc'
        },
        callback: r => {
            allRows = r.message || [];
            loadFundOptions(allRows);
            loadFYOptions(allRows);
            applyFilters();
        }
    });
}

// ── FILTER & RENDER ──────────────────────────────────────────────────────────
function applyFilters() {
    const fund = document.getElementById('f-fund').value.trim();
    const fy   = document.getElementById('f-fy').value;
    const qtr  = document.getElementById('f-qtr').value;
    const mon  = document.getElementById('f-month').value;
    const cat  = document.getElementById('f-cat').value;
    const search = document.getElementById('fdd-search').value.toLowerCase().trim();

    filteredRows = allRows.filter(r => {
        if (fund && r.fund_name !== fund) return false;
        if (fy   && r.financial_year !== fy) return false;
        if (qtr  && r.quarter !== qtr) return false;
        if (mon  && r.month !== mon) return false;
        if (cat  && r.category !== cat) return false;
        if (search) {
            const haystack = [r.fund_name, r.financial_year, r.month, r.quarter, r.category, r.original_filename]
                .join(' ').toLowerCase();
            if (!haystack.includes(search)) return false;
        }
        return true;
    });

    // Sort
    filteredRows.sort((a, b) => {
        const av = (a[sortCol] || '').toString();
        const bv = (b[sortCol] || '').toString();
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    });

    updateKPIs();
    currentPage = 1;
    renderPage();
}

function updateKPIs() {
    const total = filteredRows.length;
    const funds = new Set(filteredRows.map(r => r.fund_name)).size;
    const cats  = new Set(filteredRows.map(r => r.category).filter(Boolean)).size;

    // Earliest and latest by FY
    const fys = filteredRows.map(r => r.financial_year).filter(Boolean).sort();
    const earliest = fys[0] || '—';
    const latest   = fys[fys.length - 1] || '—';

    document.getElementById('kpi-total').textContent = total.toLocaleString('en-IN');
    document.getElementById('kpi-funds').textContent = funds;
    document.getElementById('kpi-earliest').textContent = earliest;
    document.getElementById('kpi-latest').textContent = latest;
    document.getElementById('kpi-cats').textContent = cats;
    document.getElementById('fdd-kpis').style.display = total ? 'flex' : 'none';

    document.getElementById('fdd-results-title').textContent =
        total === allRows.length ? `All Documents (${total})` : `${total} of ${allRows.length} Documents`;
}

function extClass(ext) {
    if (!ext) return 'fdd-ext-other';
    const e = ext.toLowerCase();
    if (e === 'pdf') return 'fdd-ext-pdf';
    if (['xlsx','xls','xlsm'].includes(e)) return 'fdd-ext-xlsx';
    if (e === 'pptx') return 'fdd-ext-pptx';
    if (e === 'docx') return 'fdd-ext-docx';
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
            ? `<a href="${r.file}" target="_blank" rel="noopener">
                 📄 ${r.original_filename || 'Open File'}
               </a>`
            : '<span style="color:#aab">No file</span>';

        const ext = r.file_extension || '';
        const extBadge = ext ? `<span class="fdd-ext ${extClass(ext)}">${ext}</span>` : '';

        return `<tr>
            <td class="fund-name" title="${r.fund_name || ''}">${r.fund_name || '—'}</td>
            <td>${r.financial_year || '—'}</td>
            <td>${r.month || '—'}</td>
            <td>${r.calendar_year || '—'}</td>
            <td>${r.quarter || '—'}</td>
            <td>${r.category || '—'}</td>
            <td class="file-link">${fileLink} ${extBadge}</td>
        </tr>`;
    }).join('');

    renderPagination();
}

function renderPagination() {
    const total = filteredRows.length;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    const start = (currentPage - 1) * PAGE_SIZE + 1;
    const end = Math.min(currentPage * PAGE_SIZE, total);

    document.getElementById('fdd-page-info').textContent =
        `Showing ${start}–${end} of ${total}`;

    const btns = document.getElementById('fdd-page-btns');
    btns.innerHTML = '';

    // Prev
    const prev = document.createElement('button');
    prev.className = 'fdd-page-btn';
    prev.textContent = '← Prev';
    prev.disabled = currentPage === 1;
    prev.onclick = () => { currentPage--; renderPage(); };
    btns.appendChild(prev);

    // Page numbers (show up to 5)
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    for (let p = startPage; p <= endPage; p++) {
        const btn = document.createElement('button');
        btn.className = 'fdd-page-btn' + (p === currentPage ? ' active' : '');
        btn.textContent = p;
        btn.onclick = ((pg) => () => { currentPage = pg; renderPage(); })(p);
        btns.appendChild(btn);
    }

    // Next
    const next = document.createElement('button');
    next.className = 'fdd-page-btn';
    next.textContent = 'Next →';
    next.disabled = currentPage === totalPages;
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
        document.querySelectorAll('table.fdd-table thead th').forEach(t => {
            t.classList.remove('sorted', 'asc');
        });
        th.classList.add('sorted');
        if (sortAsc) th.classList.add('asc');
        applyFilters();
    });
});

// ── EVENTS ───────────────────────────────────────────────────────────────────
document.getElementById('btn-search').addEventListener('click', applyFilters);
document.getElementById('btn-clear').addEventListener('click', () => {
    document.getElementById('f-fund').value = '';
    document.getElementById('f-fy').value = '';
    document.getElementById('f-qtr').value = '';
    document.getElementById('f-month').value = '';
    document.getElementById('f-cat').value = '';
    document.getElementById('fdd-search').value = '';
    applyFilters();
});
document.getElementById('fdd-search').addEventListener('input', applyFilters);

// Enter key on filters triggers search
['f-fund','f-fy','f-qtr','f-month','f-cat'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => {
        if (e.key === 'Enter') applyFilters();
    });
});

// ── INIT ─────────────────────────────────────────────────────────────────────
fetchDocuments();

};
