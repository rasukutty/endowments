frappe.pages['cashflow-needs-review'].on_page_load = function (wrapper) {

if (!document.getElementById('cfr-inter-font')) {
	$('<link id="cfr-inter-font" rel="stylesheet">')
		.attr('href', 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap')
		.appendTo('head');
}

/* ── Small monochrome icon set (stroke="currentColor"), used instead of
   emoji throughout this page for a flatter, more professional look. ── */
const ICONS = {
	alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
	search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
	check: '<path d="M20 6 9 17l-5-5"/>',
	x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
	minus: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/>',
	trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
	refresh: '<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
	eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>',
};
function icon(name, size) {
	size = size || 18;
	return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

$('<style id="cfr-layout-override">').text(`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="cashflow-needs-review"] .page-content, [data-page-route="cashflow-needs-review"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`).appendTo('head');

$('<style id="cfr-styles">').text(`
  :root {
    /* A restrained, mostly-grayscale palette with a single ink-blue accent
       for interactive/primary elements - status colors are used only as
       small text+tint accents, never as large fills, to keep the page
       looking like enterprise software rather than a marketing page. */
    --ink: #0f172a; --ink-700: #334155; --ink-500: #64748b;
    --accent: #334155; --accent-dk: #1e293b;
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
  .cfr-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .cfr-page-header { padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .cfr-page-header-icon { width: 38px; height: 38px; border-radius: var(--r); background: var(--surface); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--amber); flex-shrink: 0; }
  .cfr-page-title { font-size: 19px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.2px; }
  .cfr-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  .cfr-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: var(--gap); }
  .cfr-stat { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; border-left: 3px solid var(--line); box-shadow: var(--sh-sm); cursor: pointer; transition: border-color .12s, box-shadow .12s; }
  .cfr-stat:hover { box-shadow: var(--sh); }
  .cfr-stat.active { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
  .cfr-stat.amber { border-left-color: var(--amber); } .cfr-stat.amber .cfr-stat-val { color: var(--amber); }
  .cfr-stat.green { border-left-color: var(--green); } .cfr-stat.green .cfr-stat-val { color: var(--green); }
  .cfr-stat.red { border-left-color: var(--red); } .cfr-stat.red .cfr-stat-val { color: var(--red); }
  .cfr-stat.grey { border-left-color: var(--slate); } .cfr-stat.grey .cfr-stat-val { color: var(--ink); }
  .cfr-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px; }
  .cfr-stat-val { font-size: 22px; font-weight: 700; letter-spacing: -.3px; }

  .cfr-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  /* Filters card must allow a Link field's suggestion dropdown (Bank) and
     the Select's native popup to actually extend past the card's edge -
     overflow:hidden above would otherwise clip them invisible. */
  .cfr-card.filters { overflow: visible; }
  .cfr-card-header { padding: 12px 18px; border-bottom: 1px solid var(--line-soft); background: var(--canvas-alt); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .cfr-card-header-icon { color: var(--ink-500); display: flex; align-items: center; }
  .cfr-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .cfr-card-body { padding: 16px 18px; }

  .cfr-filter-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; align-items: end; }
  .cfr-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; }
  .cfr-btn:hover { background: var(--canvas-alt); border-color: var(--ink-500); }

  .cfr-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 18px; background: var(--canvas-alt); border-bottom: 1px solid var(--line); }
  .cfr-toolbar .cfr-selected-count { font-size: 12px; font-weight: 600; color: var(--ink-700); margin-right: 6px; }
  .cfr-toolbar-btn { padding: 6px 12px; border-radius: var(--r-sm); font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); display: inline-flex; align-items: center; gap: 5px; }
  .cfr-toolbar-btn:hover:not(:disabled) { background: var(--canvas-alt); }
  .cfr-toolbar-btn.approve { color: var(--green); border-color: var(--green-line); }
  .cfr-toolbar-btn.approve:hover:not(:disabled) { background: var(--green-tint); }
  .cfr-toolbar-btn.reject { color: var(--red); border-color: var(--red-line); }
  .cfr-toolbar-btn.reject:hover:not(:disabled) { background: var(--red-tint); }
  .cfr-toolbar-btn.not-issue { color: var(--ink-500); }
  .cfr-toolbar-btn.delete { color: #fff; background: var(--red); border-color: var(--red); }
  .cfr-toolbar-btn.delete:hover:not(:disabled) { background: #991b1b; }
  .cfr-toolbar-btn:disabled { opacity: .4; cursor: not-allowed; }

  /* Table wrapped in its own scroll box so it never breaks the page layout,
     and rows read like a document-manager list: a bold title line
     (Particulars) with a wrapped subtitle line (Reason) beneath it,
     instead of one long unreadable strip of text. */
  .cfr-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.cfr-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 900px; }
  table.cfr-tbl thead th { background: var(--accent-dk); color: #fff; padding: 9px 12px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; white-space: nowrap; }
  table.cfr-tbl td { padding: 11px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); vertical-align: top; }
  table.cfr-tbl tbody tr:hover td { background: var(--canvas-alt) !important; }
  table.cfr-tbl tr.cfr-checked td { background: #fffbeb !important; }

  .cfr-id-link { color: var(--ink); font-weight: 600; text-decoration: none; cursor: pointer; white-space: nowrap; }
  .cfr-id-link:hover { text-decoration: underline; }
  .cfr-bank-date { white-space: nowrap; }
  .cfr-bank-date .bank { font-weight: 600; color: var(--ink); display: block; font-size: 12px; }
  .cfr-bank-date .date { font-size: 11px; color: var(--ink-500); }

  .cfr-txn-cell { min-width: 320px; max-width: 460px; }
  .cfr-txn-title {
    font-weight: 500; color: var(--ink); display: -webkit-box;
    -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    white-space: normal; word-break: break-word; margin-bottom: 5px; line-height: 1.35;
  }
  .cfr-txn-reason {
    font-size: 11px; color: var(--amber); background: var(--amber-tint); border: 1px solid var(--amber-line);
    border-radius: var(--r-sm); padding: 2px 7px; display: inline-block; white-space: normal; line-height: 1.4;
  }
  .cfr-view-btn {
    border: 1px solid var(--line); background: var(--surface); color: var(--ink-500); border-radius: var(--r-sm);
    width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .cfr-view-btn:hover { background: var(--canvas-alt); color: var(--ink); border-color: var(--ink-500); }

  .cfr-badge { display: inline-block; padding: 2px 8px; border-radius: var(--r-sm); font-size: 10.5px; font-weight: 600; white-space: nowrap; }
  .cfr-badge-red { background: var(--red-tint); color: var(--red); border: 1px solid var(--red-line); }
  .cfr-badge-amber { background: var(--amber-tint); color: var(--amber); border: 1px solid var(--amber-line); }
  .cfr-badge-grey { background: var(--slate-tint); color: var(--ink-500); border: 1px solid var(--slate-line); }

  .cfr-card .dataTables_wrapper { font-family: inherit; }
  .cfr-card .dataTables_length, .cfr-card .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--ink-500); }
  .cfr-card .dataTables_filter input, .cfr-card .dataTables_length select {
    border: 1px solid var(--line); border-radius: var(--r-sm); padding: 5px 10px; font-size: 12px; outline: none; background: var(--canvas);
  }
  .cfr-card .dataTables_info, .cfr-card .dataTables_paginate { padding: 10px 2px 10px 20px; font-size: 11.5px; color: var(--ink-500); }
  .cfr-card .paginate_button {
    display: inline-flex !important; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: var(--r-sm); border: 1px solid var(--line) !important; background: var(--surface) !important;
    font-size: 11.5px; color: var(--ink-700) !important; margin: 0 2px; padding: 0 7px !important; cursor: pointer; box-shadow: none !important;
  }
  .cfr-card .paginate_button.current, .cfr-card .paginate_button.current:hover {
    background: var(--ink) !important; color: #fff !important; border-color: var(--ink) !important;
  }
  .cfr-card .paginate_button.disabled { opacity: .35; cursor: not-allowed; }

  .modal-dialog.modal-lg, .modal-dialog.modal-xl { max-width: min(900px, 92vw); }
  .modal-content { background: #fff !important; }

  .cfr-detail-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 4px; }
  .cfr-detail-field { min-width: 0; }
  .cfr-detail-lbl { font-size: 10px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
  .cfr-detail-val { font-size: 12.5px; color: var(--ink); font-weight: 600; word-break: break-word; }

  @media (max-width: 1100px) { .cfr-filter-grid { grid-template-columns: repeat(3, 1fr); } .cfr-stat-row { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 600px) { .cfr-wrap { padding: 14px 16px 40px; } .cfr-filter-grid { grid-template-columns: 1fr; } .cfr-stat-row { grid-template-columns: 1fr; } }
`).appendTo('head');

const page = frappe.ui.make_app_page({ parent: wrapper, title: 'Needs Review', single_column: true });
page.add_action_item('Dashboard', () => frappe.set_route('cashflow-management'));
page.add_action_item('Cashflow Summary', () => frappe.set_route('cashflow-summary'));
page.add_action_item('Duplicate Review', () => frappe.set_route('cashflow-duplicate-review'));

$(wrapper).css({ 'max-width': '100%', 'padding': '0' });
$(wrapper).parents('.page-content, .container, .container-fluid').css({ 'max-width': '100%', 'width': '100%', 'padding-left': '0', 'padding-right': '0' });

page.main.html(`
<div class="cfr-wrap">
  <div class="cfr-page-header">
    <div class="cfr-page-header-icon">${icon('alert', 19)}</div>
    <div>
      <h1 class="cfr-page-title">Needs Review</h1>
      <p class="cfr-page-sub">Missing classification, reconciliation mismatches, or soft duplicate flags - approve, reject, mark not-an-issue, or delete, in bulk.</p>
    </div>
  </div>

  <div class="cfr-stat-row" id="cfr-stat-row"></div>

  <div class="cfr-card filters">
    <div class="cfr-card-header">
      <div class="cfr-card-header-icon">${icon('search', 15)}</div>
      <div><h3>Filters</h3></div>
    </div>
    <div class="cfr-card-body">
      <div class="cfr-filter-grid" id="cfr-filters"></div>
    </div>
  </div>

  <div class="cfr-card">
    <div class="cfr-toolbar">
      <span class="cfr-selected-count" id="cfr-selected-count">0 selected</span>
      <button class="cfr-toolbar-btn approve" id="cfr-approve" disabled>${icon('check', 14)} Approve</button>
      <button class="cfr-toolbar-btn reject" id="cfr-reject" disabled>${icon('x', 14)} Reject</button>
      <button class="cfr-toolbar-btn not-issue" id="cfr-not-issue" disabled>${icon('minus', 14)} Not an Issue</button>
      <button class="cfr-toolbar-btn delete" id="cfr-delete" disabled>${icon('trash', 14)} Delete</button>
      <span style="flex:1"></span>
      <button class="cfr-btn" id="cfr-refresh">${icon('refresh', 14)} Refresh</button>
    </div>
    <div class="cfr-card-body" style="padding-top:14px">
      <div class="cfr-tbl-scroll">
        <table class="cfr-tbl" id="cfr-tbl" style="width:100%">
          <thead><tr>
            <th><input type="checkbox" id="cfr-check-all"></th>
            <th>ID</th><th>Bank / Date</th><th>Transaction</th>
            <th>Debit</th><th>Credit</th><th>Total</th>
            <th>Status</th><th></th>
          </tr></thead>
          <tbody id="cfr-tbody"></tbody>
        </table>
      </div>
    </div>
  </div>
</div>
`);

const filters = { review_status: 'Pending' };
const filterControls = {};
const filterFields = [
	['review_status', 'Select', 'Pending\nApproved\nRejected\nNot an Issue', 'Review Status'],
	['bank', 'Link', 'Cashflow Bank', 'Bank'],
	['new_mis', 'Data', null, 'New MIS'],
	['type', 'Data', null, 'Type'],
];
filterFields.forEach(([fieldname, fieldtype, options, label]) => {
	const div = $(`<div></div>`).appendTo($(wrapper).find('#cfr-filters'));
	const ctrl = frappe.ui.form.make_control({ df: { fieldname, fieldtype, options, label }, parent: div, render_input: true, only_input: false });
	filterControls[fieldname] = ctrl;
	if (fieldname === 'review_status') ctrl.set_value('Pending');
	ctrl.$wrapper.find('input, select').on('change', function () {
		filters[fieldname] = $(this).val();
		loadRows();
	});
});

function fmt(v) {
	v = v || 0;
	return v.toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

/* ── DataTables loader ── */
function loadDataTablesCDN() {
	return new Promise((resolve) => {
		if ($.fn && $.fn.DataTable) { resolve(); return; }
		if (!document.getElementById('cfr-dt-css')) {
			$('<link id="cfr-dt-css" rel="stylesheet">')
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

async function loadStats() {
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.needs_review_counts',
		callback: (r) => {
			const c = r.message || {};
			const activeMap = { Pending: 'pending', Approved: 'approved', Rejected: 'rejected', 'Not an Issue': 'not_an_issue' };
			$(wrapper).find('#cfr-stat-row').html([
				statCard('pending', 'Pending', c.pending, 'amber'),
				statCard('approved', 'Approved', c.approved, 'green'),
				statCard('rejected', 'Rejected', c.rejected, 'red'),
				statCard('not_an_issue', 'Not an Issue', c.not_an_issue, 'grey'),
			].join(''));
			$(wrapper).find('.cfr-stat').removeClass('active');
			const activeKey = activeMap[filters.review_status];
			if (activeKey) $(wrapper).find(`.cfr-stat[data-key="${activeKey}"]`).addClass('active');
		},
	});
}

function statCard(key, label, value, cls) {
	return `<div class="cfr-stat ${cls}" data-key="${key}"><div class="cfr-stat-lbl">${label}</div><div class="cfr-stat-val">${value || 0}</div></div>`;
}

$(wrapper).on('click', '.cfr-stat', function () {
	const statusMap = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', not_an_issue: 'Not an Issue' };
	const key = $(this).data('key');
	filters.review_status = statusMap[key];
	if (filterControls.review_status) filterControls.review_status.set_value(filters.review_status);
	loadStats();
	loadRows();
});

function loadRows() {
	selected.clear();
	updateToolbar();
	frappe.dom.freeze(__('Loading...'));
	frappe.call({
		method: 'endowments.endowments.cashflow_utils.api.needs_review_list',
		args: { filters: JSON.stringify(filters), start: 0, page_length: 2000 },
		callback: (r) => { frappe.dom.unfreeze(); renderRows((r.message || {}).rows || []); },
		error: () => frappe.dom.unfreeze(),
	});
}

let rowsByName = {};

async function renderRows(rows) {
	rowsByName = {};
	rows.forEach((r) => { rowsByName[r.name] = r; });

	const tbody = $(wrapper).find('#cfr-tbody');
	tbody.html(rows.map((row) => {
		const particulars = frappe.utils.escape_html(row.particulars || '(no particulars)');
		const dupBadge = row.duplicate_status && row.duplicate_status !== 'Not a Duplicate' && row.duplicate_status !== 'Not Checked'
			? `<span class="cfr-badge ${row.duplicate_status === 'Confirmed Duplicate' ? 'cfr-badge-red' : 'cfr-badge-amber'}">${row.duplicate_status}</span>` : '';
		return `<tr data-name="${row.name}">
			<td><input type="checkbox" class="cfr-row-check" data-name="${row.name}"></td>
			<td><a class="cfr-id-link" data-name="${row.name}">${row.name}</a></td>
			<td class="cfr-bank-date"><span class="bank">${row.bank || ''}</span><span class="date">${row.date || ''}</span></td>
			<td class="cfr-txn-cell">
				<div class="cfr-txn-title">${particulars}</div>
				${row.review_reason ? `<span class="cfr-txn-reason">${frappe.utils.escape_html(row.review_reason)}</span>` : ''}
			</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${fmt(row.total)}</td>
			<td>${dupBadge}</td>
			<td><button class="cfr-view-btn" data-name="${row.name}" title="${__('View full details')}">${icon('eye', 14)}</button></td>
		</tr>`;
	}).join(''));

	await loadDataTablesCDN();
	if (_dt) { _dt.destroy(); _dt = null; }
	if ($.fn && $.fn.DataTable) {
		_dt = $(wrapper).find('#cfr-tbl').DataTable({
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
	$(wrapper).find('#cfr-check-all').prop('checked', false);
}

$(wrapper).on('change', '.cfr-row-check', function () {
	const name = $(this).data('name');
	if (this.checked) selected.add(name); else selected.delete(name);
	$(this).closest('tr').toggleClass('cfr-checked', this.checked);
	updateToolbar();
});

$(wrapper).find('#cfr-check-all').on('change', function () {
	const checked = this.checked;
	$(wrapper).find('.cfr-row-check').each(function () {
		$(this).prop('checked', checked).trigger('change');
	});
});

$(wrapper).on('click', '.cfr-id-link', function () {
	frappe.set_route('Form', 'Cashflow', $(this).data('name'));
});

$(wrapper).on('click', '.cfr-view-btn', function (e) {
	e.stopPropagation();
	showRowDetailDialog(rowsByName[$(this).data('name')]);
});

function showRowDetailDialog(row) {
	if (!row) return;
	const field = (label, value, cls) => `
		<div class="cfr-detail-field">
			<div class="cfr-detail-lbl">${label}</div>
			<div class="cfr-detail-val ${cls || ''}">${value != null && value !== '' ? value : '—'}</div>
		</div>`;
	const dupBadge = row.duplicate_status && row.duplicate_status !== 'Not a Duplicate' && row.duplicate_status !== 'Not Checked'
		? `<span class="cfr-badge ${row.duplicate_status === 'Confirmed Duplicate' ? 'cfr-badge-red' : 'cfr-badge-amber'}">${row.duplicate_status}</span>` : (row.duplicate_status || '—');

	const html = `
		<div class="cfr-detail-grid">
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
			${field(__('Duplicate Status'), dupBadge)}
			${field(__('Classification'), row.classification_status)}
		</div>
		<div class="cfr-detail-field" style="margin-top:4px">
			<div class="cfr-detail-lbl">${__('Particulars (full text)')}</div>
			<div class="cfr-detail-val" style="white-space:normal;word-break:break-word;font-family:monospace;font-size:12px;background:var(--canvas);border:1px solid var(--line);border-radius:6px;padding:10px">${frappe.utils.escape_html(row.particulars || '(none)')}</div>
		</div>
		${row.review_reason ? `<div class="cfr-detail-field" style="margin-top:12px">
			<div class="cfr-detail-lbl">${__('Review Reason')}</div>
			<div class="cfr-txn-reason" style="display:block">${frappe.utils.escape_html(row.review_reason)}</div>
		</div>` : ''}
	`;

	const d = new frappe.ui.Dialog({
		title: __('Cashflow {0}', [row.name]),
		size: 'large',
		fields: [{ fieldname: 'cfr_detail_area', fieldtype: 'HTML' }],
		primary_action_label: __('Open Full Form'),
		primary_action: () => { d.hide(); frappe.set_route('Form', 'Cashflow', row.name); },
	});
	d.fields_dict.cfr_detail_area.$wrapper.html(html);
	d.show();
}

function updateToolbar() {
	const n = selected.size;
	$(wrapper).find('#cfr-selected-count').text(`${n} ${__('selected')}`);
	$(wrapper).find('#cfr-approve, #cfr-reject, #cfr-not-issue, #cfr-delete').prop('disabled', n === 0);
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

$(wrapper).find('#cfr-approve').on('click', () => callBulk('approve_review'));
$(wrapper).find('#cfr-reject').on('click', () => callBulk('reject_review'));
$(wrapper).find('#cfr-not-issue').on('click', () => callBulk('mark_not_an_issue'));
$(wrapper).find('#cfr-delete').on('click', () => {
	callBulk('bulk_delete', __('Permanently delete {0} selected record(s)? This cannot be undone.', [selected.size]));
});
$(wrapper).find('#cfr-refresh').on('click', () => { loadStats(); loadRows(); });

loadStats();
loadRows();

};
