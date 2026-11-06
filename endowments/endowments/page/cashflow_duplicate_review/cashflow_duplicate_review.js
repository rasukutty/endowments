frappe.pages['cashflow-duplicate-review'].on_page_load = function (wrapper) {

if (!document.getElementById('cfd-inter-font')) {
	$('<link id="cfd-inter-font" rel="stylesheet">')
		.attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap')
		.appendTo('head');
}

/* ── Small monochrome icon set (stroke="currentColor"), used instead of
   emoji throughout this page for a flatter, more professional look. ── */
const ICONS = {
	copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
	search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
	check: '<path d="M20 6 9 17l-5-5"/>',
	x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
	trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
	refresh: '<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
	eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>',
};
function icon(name, size) {
	size = size || 18;
	return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

$('<style id="cfd-layout-override">').text(`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="cashflow-duplicate-review"] .page-content, [data-page-route="cashflow-duplicate-review"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`).appendTo('head');

$('<style id="cfd-styles">').text(`
  :root {
    --ink: #0f172a; --ink-700: #334155; --ink-500: #64748b;
    --accent-dk: #1e293b;
    --line: #e2e8f0; --line-soft: #eef1f5;
    --surface: #ffffff; --canvas: #f8fafc; --canvas-alt: #f1f5f9;
    --amber: #b45309; --amber-tint: #fef3e2; --amber-line: #fde6bf;
    --green: #15803d; --green-tint: #eefcf3; --green-line: #c8ecd6;
    --red: #b91c1c; --red-tint: #fdeeee; --red-line: #f5caca;
    --slate: #475569; --slate-tint: #f1f5f9; --slate-line: #e2e8f0;
    --r-sm: 5px; --r: 8px; --r-lg: 10px;
    --sh-sm: 0 1px 2px rgba(15,23,42,.05);
    --sh: 0 4px 16px rgba(15,23,42,.08);
    --gap: 18px;
  }
  body, body *, .frappe-app .page-head, .frappe-app .page-head * {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }
  .cfd-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .cfd-page-header { padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .cfd-page-header-icon { width: 38px; height: 38px; border-radius: var(--r); background: var(--surface); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--red); flex-shrink: 0; }
  .cfd-page-title { font-size: 19px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.2px; }
  .cfd-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  .cfd-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: var(--gap); }
  .cfd-stat { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; border-left: 3px solid var(--line); box-shadow: var(--sh-sm); cursor: pointer; transition: border-color .12s, box-shadow .12s; }
  .cfd-stat:hover { box-shadow: var(--sh); }
  .cfd-stat.active { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  .cfd-stat.amber { border-left-color: var(--amber); } .cfd-stat.amber .cfd-stat-val { color: var(--amber); }
  .cfd-stat.red { border-left-color: var(--red); } .cfd-stat.red .cfd-stat-val { color: var(--red); }
  .cfd-stat.green { border-left-color: var(--green); } .cfd-stat.green .cfd-stat-val { color: var(--green); }
  .cfd-stat.grey { border-left-color: var(--slate); } .cfd-stat.grey .cfd-stat-val { color: var(--ink); }
  .cfd-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px; }
  .cfd-stat-val { font-size: 22px; font-weight: 700; letter-spacing: -.3px; }

  .cfd-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  /* Filters card must allow a Link field's suggestion dropdown (Bank) and
     the Select's native popup to actually extend past the card's edge -
     overflow:hidden above would otherwise clip them invisible. */
  .cfd-card.filters { overflow: visible; }
  .cfd-card-header { padding: 12px 18px; border-bottom: 1px solid var(--line-soft); background: var(--canvas-alt); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .cfd-card-header-icon { color: var(--ink-500); display: flex; align-items: center; }
  .cfd-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .cfd-card-body { padding: 16px 18px; }

  .cfd-filter-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; align-items: end; }
  .cfd-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; }
  .cfd-btn:hover { background: var(--canvas-alt); border-color: var(--ink-500); }

  .cfd-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 18px; background: var(--canvas-alt); border-bottom: 1px solid var(--line); }
  .cfd-toolbar .cfd-selected-count { font-size: 12px; font-weight: 600; color: var(--ink-700); margin-right: 6px; }
  .cfd-toolbar-btn { padding: 6px 12px; border-radius: var(--r-sm); font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); display: inline-flex; align-items: center; gap: 5px; }
  .cfd-toolbar-btn:hover:not(:disabled) { background: var(--canvas-alt); }
  .cfd-toolbar-btn.confirm { color: #fff; background: var(--red); border-color: var(--red); }
  .cfd-toolbar-btn.confirm:hover:not(:disabled) { background: #991b1b; }
  .cfd-toolbar-btn.not-dup { color: var(--green); border-color: var(--green-line); }
  .cfd-toolbar-btn.not-dup:hover:not(:disabled) { background: var(--green-tint); }
  .cfd-toolbar-btn.delete { color: #fff; background: var(--ink); border-color: var(--ink); }
  .cfd-toolbar-btn.delete:hover:not(:disabled) { background: var(--accent-dk); }
  .cfd-toolbar-btn:disabled { opacity: .4; cursor: not-allowed; }

  .cfd-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.cfd-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 900px; }
  table.cfd-tbl thead th { background: var(--accent-dk); color: #fff; padding: 9px 12px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; white-space: nowrap; }
  table.cfd-tbl td { padding: 11px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); vertical-align: top; }
  table.cfd-tbl tbody tr:hover td { background: var(--canvas-alt) !important; }
  table.cfd-tbl tr.cfd-checked td { background: #fffbeb !important; }

  .cfd-id-link { color: var(--ink); font-weight: 600; text-decoration: none; cursor: pointer; white-space: nowrap; }
  .cfd-id-link:hover { text-decoration: underline; }
  .cfd-bank-date { white-space: nowrap; }
  .cfd-bank-date .bank { font-weight: 600; color: var(--ink); display: block; font-size: 12px; }
  .cfd-bank-date .date { font-size: 11px; color: var(--ink-500); }

  .cfd-txn-cell { min-width: 320px; max-width: 460px; }
  .cfd-txn-title {
    font-weight: 500; color: var(--ink); display: -webkit-box;
    -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    white-space: normal; word-break: break-word; margin-bottom: 4px; line-height: 1.35;
  }
  .cfd-txn-ref { font-size: 11px; color: var(--ink-500); }
  .cfd-view-btn {
    border: 1px solid var(--line); background: var(--surface); color: var(--ink-500); border-radius: var(--r-sm);
    width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .cfd-view-btn:hover { background: var(--canvas-alt); color: var(--ink); border-color: var(--ink-500); }

  .cfd-badge { display: inline-block; padding: 2px 8px; border-radius: var(--r-sm); font-size: 10.5px; font-weight: 600; white-space: nowrap; }
  .cfd-badge-red { background: var(--red-tint); color: var(--red); border: 1px solid var(--red-line); }
  .cfd-badge-amber { background: var(--amber-tint); color: var(--amber); border: 1px solid var(--amber-line); }
  .cfd-badge-green { background: var(--green-tint); color: var(--green); border: 1px solid var(--green-line); }
  .cfd-badge-grey { background: var(--slate-tint); color: var(--ink-500); border: 1px solid var(--slate-line); }

  .cfd-card .dataTables_wrapper { font-family: inherit; }
  .cfd-card .dataTables_length, .cfd-card .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--ink-500); }
  .cfd-card .dataTables_filter input, .cfd-card .dataTables_length select {
    border: 1px solid var(--line); border-radius: var(--r-sm); padding: 5px 10px; font-size: 12px; outline: none; background: var(--canvas);
  }
  .cfd-card .dataTables_info, .cfd-card .dataTables_paginate { padding: 10px 2px 10px 20px; font-size: 11.5px; color: var(--ink-500); }
  .cfd-card .paginate_button {
    display: inline-flex !important; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: var(--r-sm); border: 1px solid var(--line) !important; background: var(--surface) !important;
    font-size: 11.5px; color: var(--ink-700) !important; margin: 0 2px; padding: 0 7px !important; cursor: pointer; box-shadow: none !important;
  }
  .cfd-card .paginate_button.current, .cfd-card .paginate_button.current:hover {
    background: var(--ink) !important; color: #fff !important; border-color: var(--ink) !important;
  }
  .cfd-card .paginate_button.disabled { opacity: .35; cursor: not-allowed; }

  .modal-dialog.modal-lg, .modal-dialog.modal-xl { max-width: min(900px, 92vw); }
  .modal-content { background: #fff !important; }

  .cfd-detail-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 4px; }
  .cfd-detail-field { min-width: 0; }
  .cfd-detail-lbl { font-size: 10px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
  .cfd-detail-val { font-size: 12.5px; color: var(--ink); font-weight: 600; word-break: break-word; }
  .cfd-group-tbl { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 6px; }
  .cfd-group-tbl th { background: var(--canvas-alt); color: var(--ink-500); padding: 6px 10px; text-align: left; font-size: 10px; text-transform: uppercase; }
  .cfd-group-tbl td { padding: 6px 10px; border-bottom: 1px solid var(--line-soft); }

  @media (max-width: 1100px) { .cfd-filter-grid { grid-template-columns: repeat(3, 1fr); } .cfd-stat-row { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 600px) { .cfd-wrap { padding: 14px 16px 40px; } .cfd-filter-grid { grid-template-columns: 1fr; } .cfd-stat-row { grid-template-columns: 1fr; } }
`).appendTo('head');

const page = frappe.ui.make_app_page({ parent: wrapper, title: 'Duplicate Review', single_column: true });
page.add_action_item('Dashboard', () => frappe.set_route('cashflow-management'));
page.add_action_item('Needs Review', () => frappe.set_route('cashflow-needs-review'));
page.add_action_item('Cashflow Summary', () => frappe.set_route('cashflow-summary'));

$(wrapper).css({ 'max-width': '100%', 'padding': '0' });
$(wrapper).parents('.page-content, .container, .container-fluid').css({ 'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0' });

page.main.html(`
<div class="cfd-wrap">
  <div class="cfd-page-header">
    <div class="cfd-page-header-icon">${icon('copy', 19)}</div>
    <div>
      <h1 class="cfd-page-title">Duplicate Review</h1>
      <p class="cfd-page-sub">Confirmed duplicates (exact reference/row match) and potential duplicates (same bank/date/amount, similar wording) - confirm, clear, or delete, in bulk.</p>
    </div>
  </div>

  <div class="cfd-stat-row" id="cfd-stat-row"></div>

  <div class="cfd-card filters">
    <div class="cfd-card-header">
      <div class="cfd-card-header-icon">${icon('search', 15)}</div>
      <div><h3>Filters</h3></div>
    </div>
    <div class="cfd-card-body">
      <div class="cfd-filter-grid" id="cfd-filters"></div>
    </div>
  </div>

  <div class="cfd-card">
    <div class="cfd-toolbar">
      <span class="cfd-selected-count" id="cfd-selected-count">0 selected</span>
      <button class="cfd-toolbar-btn confirm" id="cfd-confirm" disabled>${icon('check', 14)} Confirm Duplicate</button>
      <button class="cfd-toolbar-btn not-dup" id="cfd-not-dup" disabled>${icon('x', 14)} Not a Duplicate</button>
      <button class="cfd-toolbar-btn delete" id="cfd-delete" disabled>${icon('trash', 14)} Delete</button>
      <span style="flex:1"></span>
      <button class="cfd-btn" id="cfd-refresh">${icon('refresh', 14)} Refresh</button>
    </div>
    <div class="cfd-card-body" style="padding-top:14px">
      <div class="cfd-tbl-scroll">
        <table class="cfd-tbl" id="cfd-tbl" style="width:100%">
          <thead><tr>
            <th><input type="checkbox" id="cfd-check-all"></th>
            <th>ID</th><th>Bank / Date</th><th>Transaction</th>
            <th>Debit</th><th>Credit</th><th>Total</th>
            <th>Status</th><th></th>
          </tr></thead>
          <tbody id="cfd-tbody"></tbody>
        </table>
      </div>
    </div>
  </div>
</div>
`);

const filters = { duplicate_status: '' };
const filterControls = {};
const filterFields = [
	['duplicate_status', 'Select', '\nPotential Duplicate\nConfirmed Duplicate\nNot a Duplicate\nNot Checked', 'Duplicate Status'],
	['bank', 'Link', 'Cashflow Bank', 'Bank'],
	['new_mis', 'Data', null, 'New MIS'],
	['type', 'Data', null, 'Type'],
];
filterFields.forEach(([fieldname, fieldtype, options, label]) => {
	const div = $(`<div></div>`).appendTo($(wrapper).find('#cfd-filters'));
	const ctrl = frappe.ui.form.make_control({ df: { fieldname, fieldtype, options, label }, parent: div, render_input: true, only_input: false });
	filterControls[fieldname] = ctrl;
	ctrl.$wrapper.find('input, select').on('change', function () {
		filters[fieldname] = $(this).val();
		loadRows();
	});
});

function fmt(v) {
	v = v || 0;
	return v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

function loadDataTablesCDN() {
	return new Promise((resolve) => {
		if ($.fn && $.fn.DataTable) { resolve(); return; }
		if (!document.getElementById('cfd-dt-css')) {
			$('<link id="cfd-dt-css" rel="stylesheet">')
				.attr('href', 'https://cdn.datatables.net/1.13.7/css/jquery.dataTables.min.css')
				.appendTo('head');
		}
		const s = document.createElement('script');
		s.src = 'https://cdn.datatables.net/1.13.7/js/jquery.dataTables.min.js';
		s.onload = resolve;
		s.onerror = resolve;
		document.head.appendChild(s);
	});
}

let _dt = null;
let selected = new Set();

function badgeFor(status) {
	if (status === 'Confirmed Duplicate') return `<span class="cfd-badge cfd-badge-red">${status}</span>`;
	if (status === 'Potential Duplicate') return `<span class="cfd-badge cfd-badge-amber">${status}</span>`;
	if (status === 'Not a Duplicate') return `<span class="cfd-badge cfd-badge-green">${status}</span>`;
	return `<span class="cfd-badge cfd-badge-grey">${status || 'Not Checked'}</span>`;
}

function loadStats() {
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.duplicate_review_counts',
		callback: (r) => {
			const c = r.message || {};
			const activeMap = { 'Potential Duplicate': 'potential', 'Confirmed Duplicate': 'confirmed', 'Not a Duplicate': 'not_duplicate', 'Not Checked': 'not_checked' };
			$(wrapper).find('#cfd-stat-row').html([
				statCard('potential', 'Potential Duplicate', c.potential, 'amber'),
				statCard('confirmed', 'Confirmed Duplicate', c.confirmed, 'red'),
				statCard('not_duplicate', 'Not a Duplicate', c.not_duplicate, 'green'),
				statCard('not_checked', 'Not Checked', c.not_checked, 'grey'),
			].join(''));
			$(wrapper).find('.cfd-stat').removeClass('active');
			const activeKey = activeMap[filters.duplicate_status];
			if (activeKey) $(wrapper).find(`.cfd-stat[data-key="${activeKey}"]`).addClass('active');
		},
	});
}

function statCard(key, label, value, cls) {
	return `<div class="cfd-stat ${cls}" data-key="${key}"><div class="cfd-stat-lbl">${label}</div><div class="cfd-stat-val">${value || 0}</div></div>`;
}

$(wrapper).on('click', '.cfd-stat', function () {
	const statusMap = { potential: 'Potential Duplicate', confirmed: 'Confirmed Duplicate', not_duplicate: 'Not a Duplicate', not_checked: 'Not Checked' };
	const key = $(this).data('key');
	filters.duplicate_status = statusMap[key];
	if (filterControls.duplicate_status) filterControls.duplicate_status.set_value(filters.duplicate_status);
	loadStats();
	loadRows();
});

function loadRows() {
	selected.clear();
	updateToolbar();
	frappe.dom.freeze(__('Loading...'));
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.duplicate_review_list',
		args: { filters: JSON.stringify(filters), start: 0, page_length: 2000 },
		callback: (r) => { frappe.dom.unfreeze(); renderRows((r.message || {}).rows || []); },
		error: () => frappe.dom.unfreeze(),
	});
}

let rowsByName = {};

async function renderRows(rows) {
	rowsByName = {};
	rows.forEach((r) => { rowsByName[r.name] = r; });

	const tbody = $(wrapper).find('#cfd-tbody');
	tbody.html(rows.map((row) => {
		const particulars = frappe.utils.escape_html(row.particulars || '(no particulars)');
		return `<tr data-name="${row.name}">
			<td><input type="checkbox" class="cfd-row-check" data-name="${row.name}"></td>
			<td><a class="cfd-id-link" data-name="${row.name}">${row.name}</a></td>
			<td class="cfd-bank-date"><span class="bank">${row.bank || ''}</span><span class="date">${row.date || ''}</span></td>
			<td class="cfd-txn-cell">
				<div class="cfd-txn-title">${particulars}</div>
				${row.reference_no ? `<span class="cfd-txn-ref">Ref: ${frappe.utils.escape_html(row.reference_no)}</span>` : ''}
			</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${fmt(row.total)}</td>
			<td>${badgeFor(row.duplicate_status)}</td>
			<td><button class="cfd-view-btn" data-name="${row.name}" title="${__('View full details & duplicate group')}">${icon('eye', 14)}</button></td>
		</tr>`;
	}).join(''));

	await loadDataTablesCDN();
	if (_dt) { _dt.destroy(); _dt = null; }
	if ($.fn && $.fn.DataTable) {
		_dt = $(wrapper).find('#cfd-tbl').DataTable({
			pageLength: 10,
			lengthMenu: [[10, 25, 50, -1], [10, 25, 50, 'All']],
			autoWidth: false,
			order: [],
			columnDefs: [{ orderable: false, targets: [0, 3, 7, 8] }],
			language: { search: '', searchPlaceholder: __('Search...'), paginate: { first: '«', last: '»', next: '›', previous: '‹' } },
			drawCallback: function () {
				$(this).closest('.dataTables_wrapper').find('.paginate_button.current').css({ background: '#0f172a', color: '#fff', 'border-color': '#0f172a' });
			},
		});
	}
	$(wrapper).find('#cfd-check-all').prop('checked', false);
}

$(wrapper).on('change', '.cfd-row-check', function () {
	const name = $(this).data('name');
	if (this.checked) selected.add(name); else selected.delete(name);
	$(this).closest('tr').toggleClass('cfd-checked', this.checked);
	updateToolbar();
});

$(wrapper).find('#cfd-check-all').on('change', function () {
	const checked = this.checked;
	$(wrapper).find('.cfd-row-check').each(function () {
		$(this).prop('checked', checked).trigger('change');
	});
});

$(wrapper).on('click', '.cfd-id-link', function () {
	frappe.set_route('Form', 'Cashflow', $(this).data('name'));
});

$(wrapper).on('click', '.cfd-view-btn', function (e) {
	e.stopPropagation();
	showRowDetailDialog(rowsByName[$(this).data('name')]);
});

function showRowDetailDialog(row) {
	if (!row) return;
	const field = (label, value) => `
		<div class="cfd-detail-field">
			<div class="cfd-detail-lbl">${label}</div>
			<div class="cfd-detail-val">${value != null && value !== '' ? value : '—'}</div>
		</div>`;

	const html = `
		<div class="cfd-detail-grid">
			${field(__('ID'), row.name)}
			${field(__('Bank'), row.bank)}
			${field(__('Date'), row.date)}
			${field(__('Debit'), fmt(row.debit_amt))}
			${field(__('Credit'), fmt(row.credit_amt))}
			${field(__('Total'), fmt(row.total))}
			${field(__('Asset Nature'), row.asset_nature)}
			${field(__('Category'), row.category)}
			${field(__('New MIS'), row.new_mis)}
			${field(__('Type'), row.type)}
			${field(__('Duplicate Status'), badgeFor(row.duplicate_status))}
			${field(__('Reference No.'), row.reference_no)}
		</div>
		<div class="cfd-detail-field" style="margin-top:4px">
			<div class="cfd-detail-lbl">${__('Particulars (full text)')}</div>
			<div class="cfd-detail-val" style="white-space:normal;word-break:break-word;font-family:monospace;font-size:12px;background:var(--canvas);border:1px solid var(--line);border-radius:6px;padding:10px">${frappe.utils.escape_html(row.particulars || '(none)')}</div>
		</div>
		<div class="cfd-detail-field" style="margin-top:14px">
			<div class="cfd-detail-lbl">${__('Other transactions in this duplicate group')}</div>
			<div id="cfd-group-area">${row.duplicate_group ? __('Loading...') : __('This record is not part of a duplicate group.')}</div>
		</div>
	`;

	const d = new frappe.ui.Dialog({
		title: __('Cashflow {0}', [row.name]),
		size: 'large',
		fields: [{ fieldname: 'cfd_detail_area', fieldtype: 'HTML' }],
		primary_action_label: __('Open Full Form'),
		primary_action: () => { d.hide(); frappe.set_route('Form', 'Cashflow', row.name); },
	});
	d.fields_dict.cfd_detail_area.$wrapper.html(html);
	d.show();

	if (row.duplicate_group) {
		frappe.call({
			method: 'endowments.endowments.cashflow_utils.api.get_duplicate_group_members',
			args: { duplicate_group: row.duplicate_group, exclude: row.name },
			callback: (r) => {
				const members = r.message || [];
				const area = d.$wrapper.find('#cfd-group-area');
				if (!members.length) { area.text(__('No other members found.')); return; }
				const rowsHtml = members.map((m) => `<tr>
					<td><a class="cfd-id-link" data-name="${m.name}">${m.name}</a></td>
					<td>${m.bank || ''}</td><td>${m.date || ''}</td>
					<td>${fmt(m.debit_amt)}</td><td>${fmt(m.credit_amt)}</td>
					<td>${badgeFor(m.duplicate_status)}</td>
				</tr>`).join('');
				area.html(`<table class="cfd-group-tbl"><thead><tr><th>ID</th><th>Bank</th><th>Date</th><th>Debit</th><th>Credit</th><th>Status</th></tr></thead><tbody>${rowsHtml}</tbody></table>`);
			},
		});
	}
}

function updateToolbar() {
	const n = selected.size;
	$(wrapper).find('#cfd-selected-count').text(`${n} ${__('selected')}`);
	$(wrapper).find('#cfd-confirm, #cfd-not-dup, #cfd-delete').prop('disabled', n === 0);
}

function callBulk(method, confirmMsg, cb) {
	const names = Array.from(selected);
	if (!names.length) return;
	const run = () => {
		frappe.dom.freeze(__('Working...'));
		frappe.call({
			method: `endowments.endowments.cashflow_utils.api.${method}`,
			args: { names: JSON.stringify(names) },
			callback: (r) => {
				frappe.dom.unfreeze();
				frappe.show_alert({ message: __('Done'), indicator: 'green' });
				loadStats();
				loadRows();
				if (cb) cb(r);
			},
			error: () => frappe.dom.unfreeze(),
		});
	};
	if (confirmMsg) frappe.confirm(confirmMsg, run);
	else run();
}

$(wrapper).find('#cfd-confirm').on('click', () => callBulk('confirm_duplicate'));
$(wrapper).find('#cfd-not-dup').on('click', () => callBulk('mark_not_a_duplicate'));
$(wrapper).find('#cfd-delete').on('click', () => {
	callBulk('bulk_delete', __('Permanently delete {0} selected record(s)? This cannot be undone.', [selected.size]));
});
$(wrapper).find('#cfd-refresh').on('click', () => { loadStats(); loadRows(); });

loadStats();
loadRows();

};
