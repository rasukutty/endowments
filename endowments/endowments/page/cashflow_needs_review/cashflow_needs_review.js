frappe.pages["cashflow-needs-review"].on_page_load = function (wrapper) {
	if (!document.getElementById("cfr-poppins-font")) {
		$('<link id="cfr-poppins-font" rel="stylesheet">')
			.attr(
				"href",
				"https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
			)
			.appendTo("head");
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
		refresh:
			'<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>',
		edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
		filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
		chevron: '<polyline points="6 9 12 15 18 9"/>',
	};
	function icon(name, size) {
		size = size || 18;
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
			ICONS[name] || ""
		}</svg>`;
	}

	$('<style id="cfr-layout-override">')
		.text(
			`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="cashflow-needs-review"] .page-content, [data-page-route="cashflow-needs-review"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`
		)
		.appendTo("head");

	$('<style id="cfr-styles">')
		.text(
			`
  :root {
    /* Lighter, airier palette than before - softer near-black instead of
       true black, lighter borders/backgrounds, and status colors now also
       tint their own card background (not just text), closer to a modern
       SaaS dashboard (Stripe/Linear-style KPI tiles) than a dense back-office
       grid - while staying restrained enough to still read as enterprise
       software, not a marketing page. */
    --ink: #1e293b; --ink-700: #475569; --ink-500: #7b8ba1;
    --line: #eceff3; --line-soft: #f4f6f9;
    --surface: #ffffff; --canvas: #fafbfc; --canvas-alt: #f6f8fa;
    --primary: #4f46e5; --primary-dk: #4338ca; --primary-tint: #eef2ff; --primary-line: #e0e7ff;
    --amber: #b45309; --amber-tint: #fef8ed; --amber-line: #fbe8c6;
    --green: #15803d; --green-tint: #f1faf4; --green-line: #d3eedd;
    --red: #b91c1c; --red-tint: #fdf2f2; --red-line: #f6d6d6;
    --slate: #475569; --slate-tint: #f6f8fa; --slate-line: #e9edf2;
    --r-sm: 6px; --r: 10px; --r-lg: 12px;
    --sh-sm: 0 1px 2px rgba(30,41,59,.04);
    --sh: 0 6px 20px rgba(30,41,59,.07);
    --gap: 18px;
  }
  body, body *, .frappe-app .page-head, .frappe-app .page-head * {
    font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }
  .cfr-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .cfr-page-header { padding-bottom: 18px; margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .cfr-page-header-icon { width: 42px; height: 42px; border-radius: 50%; background: var(--amber-tint); display: flex; align-items: center; justify-content: center; color: var(--amber); flex-shrink: 0; }
  .cfr-page-title { font-size: 20px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.3px; }
  .cfr-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  .cfr-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: var(--gap); }
  .cfr-stat { display: flex; align-items: center; gap: 12px; background: var(--surface); border: none; border-radius: var(--r-lg); padding: 14px 16px; box-shadow: var(--sh-sm); cursor: pointer; transition: box-shadow .12s; }
  .cfr-stat:hover { box-shadow: var(--sh); }
  .cfr-stat.active { box-shadow: inset 0 0 0 1.5px var(--primary), var(--sh); }
  .cfr-stat-icon { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cfr-stat.amber .cfr-stat-icon { background: var(--amber-tint); color: var(--amber); }
  .cfr-stat.green .cfr-stat-icon { background: var(--green-tint); color: var(--green); }
  .cfr-stat.red .cfr-stat-icon { background: var(--red-tint); color: var(--red); }
  .cfr-stat.grey .cfr-stat-icon { background: var(--slate-tint); color: var(--ink-500); }
  .cfr-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 3px; }
  .cfr-stat-val { font-size: 21px; font-weight: 700; letter-spacing: -.3px; color: var(--ink); }

  .cfr-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  /* Filters card must allow a Link field's suggestion dropdown (Bank) and
     the Select's native popup to actually extend past the card's edge -
     overflow:hidden above would otherwise clip them invisible. */
  .cfr-card.filters { overflow: visible; }
  .cfr-card-header { padding: 13px 18px; border-bottom: 1px solid var(--line); background: var(--surface); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .cfr-card-header-icon { color: var(--ink-500); display: flex; align-items: center; }
  .cfr-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .cfr-card-body { padding: 16px 18px; }

  .cfr-filter-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; align-items: end; }
  .cfr-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; }
  .cfr-btn:hover { background: var(--canvas-alt); border-color: var(--ink-500); }

  .cfr-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 18px; background: var(--surface); border-bottom: 1px solid var(--line); }
  .cfr-toolbar .cfr-selected-count { font-size: 12px; font-weight: 600; color: var(--ink-700); margin-right: 6px; }
  .cfr-toolbar-btn { padding: 6px 12px; border-radius: var(--r-sm); font-size: 12px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); display: inline-flex; align-items: center; gap: 5px; }
  .cfr-toolbar-btn:hover:not(:disabled) { background: var(--canvas-alt); }
  .cfr-toolbar-btn.approve { color: var(--green); border-color: var(--green-line); background: var(--green-tint); }
  .cfr-toolbar-btn.approve:hover:not(:disabled) { background: var(--green-tint); filter: brightness(.97); }
  .cfr-toolbar-btn.reject { color: var(--red); border-color: var(--red-line); background: var(--red-tint); }
  .cfr-toolbar-btn.reject:hover:not(:disabled) { background: var(--red-tint); filter: brightness(.97); }
  .cfr-toolbar-btn.not-issue { color: var(--ink-500); }
  .cfr-toolbar-btn.delete { color: var(--red); background: var(--surface); border-color: var(--red-line); }
  .cfr-toolbar-btn.delete:hover:not(:disabled) { background: var(--red-tint); }
  .cfr-toolbar-btn.bulk-edit { color: var(--primary); background: var(--primary-tint); border-color: var(--primary-line); }
  .cfr-toolbar-btn.bulk-edit:hover:not(:disabled) { background: var(--primary-tint); filter: brightness(.97); }
  .cfr-toolbar-btn:disabled { opacity: .4; cursor: not-allowed; }

  /* Table wrapped in its own scroll box so it never breaks the page layout,
     and rows read like a document-manager list: a bold title line
     (Particulars) with a wrapped subtitle line (Reason) beneath it,
     instead of one long unreadable strip of text. Header is now a light
     band (not a dark navy bar) to match the overall lighter page. */
  .cfr-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.cfr-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 900px; }
  table.cfr-tbl thead th { background: var(--canvas-alt); color: var(--ink-700); padding: 10px 12px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; white-space: nowrap; border-bottom: 1px solid var(--line); }
  table.cfr-tbl td { padding: 11px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); vertical-align: top; }
  table.cfr-tbl tbody tr:hover td { background: var(--canvas-alt) !important; }
  table.cfr-tbl tr.cfr-checked td { background: var(--amber-tint) !important; }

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
  .cfr-view-btn, .cfr-edit-btn {
    border: 1px solid var(--line); background: var(--surface); color: var(--ink-500); border-radius: var(--r-sm);
    width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .cfr-view-btn:hover, .cfr-edit-btn:hover { background: var(--canvas-alt); color: var(--ink); border-color: var(--ink-500); }
  .cfr-row-actions { display: flex; gap: 6px; }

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
    background: var(--primary) !important; color: #fff !important; border-color: var(--primary) !important;
  }
  .cfr-card .paginate_button.disabled { opacity: .35; cursor: not-allowed; }

  input[type="checkbox"].cfr-row-check, #cfr-check-all { accent-color: var(--primary); width: 15px; height: 15px; cursor: pointer; }

  .cfr-card-header { cursor: default; }
  .cfr-card-header.collapsible { cursor: pointer; justify-content: space-between; }
  .cfr-card-header-left { display: flex; align-items: center; gap: 10px; }
  .cfr-chevron { color: var(--ink-500); display: flex; align-items: center; transition: transform .15s; }
  .cfr-card.collapsed .cfr-chevron { transform: rotate(-90deg); }
  .cfr-card.collapsed .cfr-card-body { display: none; }

  .cfr-filter-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--line); }
  .cfr-btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; }
  .cfr-btn-primary:hover { background: var(--primary-dk); border-color: var(--primary-dk); }

  .modal-dialog.modal-lg, .modal-dialog.modal-xl { max-width: min(900px, 92vw); }
  .modal-content { background: #fff !important; }

  .cfr-detail-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 4px; }
  .cfr-detail-field { min-width: 0; }
  .cfr-detail-lbl { font-size: 10px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
  .cfr-detail-val { font-size: 12.5px; color: var(--ink); font-weight: 600; word-break: break-word; }

  @media (max-width: 1100px) { .cfr-filter-grid { grid-template-columns: repeat(3, 1fr); } .cfr-stat-row { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 600px) { .cfr-wrap { padding: 14px 16px 40px; } .cfr-filter-grid { grid-template-columns: 1fr; } .cfr-stat-row { grid-template-columns: 1fr; } }

  /* ── Edit slide-over panel (replaces the old centered modal for row
     editing) - a right-anchored drawer with collapsible sections, closer to
     a document inspector than a popup dialog. ── */
  .cfr-panel-overlay {
    position: fixed; inset: 0; background: rgba(15,23,42,.35); z-index: 1060;
    opacity: 0; transition: opacity .18s ease; display: flex; justify-content: flex-end;
  }
  .cfr-panel-overlay.open { opacity: 1; }
  .cfr-panel {
    width: min(420px, 100vw); height: 100%; background: var(--surface); box-shadow: -8px 0 32px rgba(15,23,42,.14);
    display: flex; flex-direction: column; transform: translateX(100%); transition: transform .2s ease;
  }
  .cfr-panel-overlay.open .cfr-panel { transform: translateX(0); }
  .cfr-panel-header { display: flex; align-items: center; gap: 10px; padding: 18px 20px; border-bottom: 1px solid var(--line); }
  .cfr-panel-header-icon { width: 34px; height: 34px; border-radius: 50%; background: var(--primary-tint); color: var(--primary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cfr-panel-header h3 { font-size: 15px; font-weight: 700; color: var(--ink); margin: 0; flex: 1; }
  .cfr-panel-close { border: none; background: transparent; color: var(--ink-500); cursor: pointer; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border-radius: var(--r-sm); }
  .cfr-panel-close:hover { background: var(--canvas-alt); color: var(--ink); }
  .cfr-panel-body { flex: 1; overflow-y: auto; padding: 8px 20px 20px; }
  .cfr-panel-section { border-bottom: 1px solid var(--line); padding: 14px 0; }
  .cfr-panel-section:last-child { border-bottom: none; }
  .cfr-panel-section-header { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 12px; font-weight: 700; color: var(--ink); text-transform: uppercase; letter-spacing: .4px; }
  .cfr-panel-section-header .cfr-chevron { margin-left: auto; }
  .cfr-panel-section.collapsed .cfr-panel-section-body { display: none; }
  .cfr-panel-section-body { margin-top: 12px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .cfr-panel-section-body.single { grid-template-columns: 1fr; }
  .cfr-field { min-width: 0; }
  .cfr-field label { display: block; font-size: 11px; font-weight: 600; color: var(--ink-500); margin-bottom: 5px; }
  .cfr-field input, .cfr-field select, .cfr-field textarea {
    width: 100%; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--r-sm); padding: 7px 10px;
    font-size: 12.5px; color: var(--ink); background: var(--surface); outline: none; font-family: inherit;
  }
  .cfr-field input:focus, .cfr-field select:focus, .cfr-field textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary-tint); }
  .cfr-field textarea { resize: vertical; min-height: 60px; }
  .cfr-panel-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--line); background: var(--canvas-alt); }
`
		)
		.appendTo("head");

	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "Cashflow Needs Review",
		single_column: true,
	});
	// Cashflow navigation - the same Actions menu on every Cashflow page
	// (bank-statement-upload, cashflow-needs-review, cashflow-duplicate-review,
	// sync-to-transactions, cashflow-summary, new-mis-map). Keep the lists
	// identical across those files; the current page is skipped.
	(() => {
		const here = "cashflow-needs-review";
		const pages = [
			["Bank Statement Upload", "bank-statement-upload"],
			["Needs Review", "cashflow-needs-review"],
			["Duplicate Review", "cashflow-duplicate-review"],
			["Sync to Transactions", "sync-to-transactions"],
			["Cashflow Summary", "cashflow-summary"],
			["New MIS Map", "new-mis-map"],
		];
		const lists = [
			["Cashflow", "Cashflow"],
			["Transactions", "Transactions"],
			["Cashflow Bank", "Cashflow Bank"],
			["Classification Rules", "Cashflow Classification Rule"],
			["Fund Name", "fund name"],
		];
		pages
			.filter(([, r]) => r !== here)
			.forEach(([label, r]) => page.add_action_item(__(label), () => frappe.set_route(r)));
		$('<li class="dropdown-divider"></li>').appendTo(page.actions);
		lists.forEach(([label, dt]) =>
			page.add_action_item(__(label), () => frappe.set_route("List", dt))
		);
	})();

	$(wrapper).css({ "max-width": "100%", padding: "0" });
	$(wrapper)
		.parents(".page-content, .container, .container-fluid")
		.css({ "max-width": "100%", width: "100%", "padding-left": "0", "padding-right": "0" });

	page.main.html(`
<div class="cfr-wrap">
  <div class="cfr-page-header">
    <div class="cfr-page-header-icon">${icon("alert", 19)}</div>
    <div>
      <h1 class="cfr-page-title">Cashflow Needs Review</h1>
      <p class="cfr-page-sub">Missing classification, reconciliation mismatches, or soft duplicate flags - approve, reject, mark not-an-issue, or delete, in bulk.</p>
    </div>
  </div>

  <div class="cfr-stat-row" id="cfr-stat-row"></div>

  <div class="cfr-card filters" id="cfr-filters-card">
    <div class="cfr-card-header collapsible" id="cfr-filters-toggle">
      <div class="cfr-card-header-left">
        <div class="cfr-card-header-icon">${icon("filter", 14)}</div>
        <div><h3>Filters</h3></div>
      </div>
      <div class="cfr-chevron">${icon("chevron", 16)}</div>
    </div>
    <div class="cfr-card-body">
      <div class="cfr-filter-grid" id="cfr-filters"></div>
      <div class="cfr-filter-actions">
        <button class="cfr-btn" id="cfr-filters-reset">${icon("refresh", 13)} Reset</button>
        <button class="cfr-btn cfr-btn-primary" id="cfr-filters-apply">${icon(
			"check",
			13
		)} Apply Filters</button>
      </div>
    </div>
  </div>

  <div class="cfr-card">
    <div class="cfr-toolbar">
      <span class="cfr-selected-count" id="cfr-selected-count">0 selected</span>
      <button class="cfr-toolbar-btn approve" id="cfr-approve" disabled>${icon(
			"check",
			14
		)} Approve</button>
      <button class="cfr-toolbar-btn reject" id="cfr-reject" disabled>${icon(
			"x",
			14
		)} Reject</button>
      <button class="cfr-toolbar-btn not-issue" id="cfr-not-issue" disabled>${icon(
			"minus",
			14
		)} Not an Issue</button>
      <button class="cfr-toolbar-btn delete" id="cfr-delete" disabled>${icon(
			"trash",
			14
		)} Delete</button>
      <button class="cfr-toolbar-btn bulk-edit" id="cfr-bulk-edit" disabled>${icon(
			"edit",
			14
		)} Bulk Edit</button>
      <span style="flex:1"></span>
      <button class="cfr-btn" id="cfr-refresh">${icon("refresh", 14)} Refresh</button>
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

	const filters = { review_status: "Pending" };
	const filterControls = {};
	const filterFields = [
		["review_status", "Select", "Pending\nApproved\nRejected\nNot an Issue", "Review Status"],
		["bank", "Link", "Cashflow Bank", "Bank"],
		["new_mis", "Data", null, "New MIS"],
		["type", "Data", null, "Type"],
	];
	filterFields.forEach(([fieldname, fieldtype, options, label]) => {
		const div = $(`<div></div>`).appendTo($(wrapper).find("#cfr-filters"));
		const ctrl = frappe.ui.form.make_control({
			df: { fieldname, fieldtype, options, label },
			parent: div,
			render_input: true,
			only_input: false,
		});
		filterControls[fieldname] = ctrl;
		if (fieldname === "review_status") ctrl.set_value("Pending");
		// Values are only committed to `filters` (and the list reloaded) when
		// "Apply Filters" is clicked below - changing a dropdown no longer
		// triggers an immediate reload, so picking several filters at once
		// doesn't refetch the list after every single one.
	});

	/* ── Filters card: collapsible header, explicit Reset / Apply Filters
   (rather than filtering live on every change). ── */
	$(wrapper)
		.find("#cfr-filters-toggle")
		.on("click", () => {
			$(wrapper).find("#cfr-filters-card").toggleClass("collapsed");
		});

	$(wrapper)
		.find("#cfr-filters-apply")
		.on("click", () => {
			Object.keys(filterControls).forEach((fieldname) => {
				const v = filterControls[fieldname].get_value();
				if (v) filters[fieldname] = v;
				else delete filters[fieldname];
			});
			if (!filters.review_status) filters.review_status = "Pending";
			loadStats();
			loadRows();
		});

	$(wrapper)
		.find("#cfr-filters-reset")
		.on("click", () => {
			Object.keys(filterControls).forEach((fieldname) => {
				filterControls[fieldname].set_value(
					fieldname === "review_status" ? "Pending" : ""
				);
			});
			Object.keys(filters).forEach((k) => delete filters[k]);
			filters.review_status = "Pending";
			loadStats();
			loadRows();
		});

	function fmt(v) {
		v = v || 0;
		return v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
	}

	/* ── DataTables loader ── */
	function loadDataTablesCDN() {
		return new Promise((resolve) => {
			if ($.fn && $.fn.DataTable) {
				resolve();
				return;
			}
			if (!document.getElementById("cfr-dt-css")) {
				$('<link id="cfr-dt-css" rel="stylesheet">')
					.attr(
						"href",
						"https://cdn.datatables.net/1.13.7/css/jquery.dataTables.min.css"
					)
					.appendTo("head");
			}
			const s = document.createElement("script");
			s.src = "https://cdn.datatables.net/1.13.7/js/jquery.dataTables.min.js";
			s.onload = resolve;
			s.onerror = resolve;
			document.head.appendChild(s);
		});
	}

	let _dt = null;
	let selected = new Set();

	async function loadStats() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.api.needs_review_counts",
			callback: (r) => {
				const c = r.message || {};
				const activeMap = {
					Pending: "pending",
					Approved: "approved",
					Rejected: "rejected",
					"Not an Issue": "not_an_issue",
				};
				$(wrapper)
					.find("#cfr-stat-row")
					.html(
						[
							statCard("pending", "Pending", c.pending, "amber"),
							statCard("approved", "Approved", c.approved, "green"),
							statCard("rejected", "Rejected", c.rejected, "red"),
							statCard("not_an_issue", "Not an Issue", c.not_an_issue, "grey"),
						].join("")
					);
				$(wrapper).find(".cfr-stat").removeClass("active");
				const activeKey = activeMap[filters.review_status];
				if (activeKey)
					$(wrapper).find(`.cfr-stat[data-key="${activeKey}"]`).addClass("active");
			},
		});
	}

	const STAT_ICONS = {
		pending: "alert",
		approved: "check",
		rejected: "x",
		not_an_issue: "minus",
	};

	function statCard(key, label, value, cls) {
		return `<div class="cfr-stat ${cls}" data-key="${key}">
		<div class="cfr-stat-icon">${icon(STAT_ICONS[key] || "alert", 17)}</div>
		<div><div class="cfr-stat-lbl">${label}</div><div class="cfr-stat-val">${value || 0}</div></div>
	</div>`;
	}

	$(wrapper).on("click", ".cfr-stat", function () {
		const statusMap = {
			pending: "Pending",
			approved: "Approved",
			rejected: "Rejected",
			not_an_issue: "Not an Issue",
		};
		const key = $(this).data("key");
		filters.review_status = statusMap[key];
		if (filterControls.review_status)
			filterControls.review_status.set_value(filters.review_status);
		loadStats();
		loadRows();
	});

	function loadRows() {
		selected.clear();
		updateToolbar();
		frappe.dom.freeze(__("Loading..."));
		frappe.call({
			method: "endowments.endowments.cashflow_utils.api.needs_review_list",
			args: { filters: JSON.stringify(filters), start: 0, page_length: 2000 },
			callback: (r) => {
				frappe.dom.unfreeze();
				renderRows((r.message || {}).rows || []);
			},
			error: () => frappe.dom.unfreeze(),
		});
	}

	let rowsByName = {};

	async function renderRows(rows) {
		rowsByName = {};
		rows.forEach((r) => {
			rowsByName[r.name] = r;
		});

		const tbody = $(wrapper).find("#cfr-tbody");
		tbody.html(
			rows
				.map((row) => {
					const particulars = frappe.utils.escape_html(
						row.particulars || "(no particulars)"
					);
					const dupBadge =
						row.duplicate_status &&
						row.duplicate_status !== "Not a Duplicate" &&
						row.duplicate_status !== "Not Checked"
							? `<span class="cfr-badge ${
									row.duplicate_status === "Confirmed Duplicate"
										? "cfr-badge-red"
										: "cfr-badge-amber"
							  }">${row.duplicate_status}</span>`
							: "";
					return `<tr data-name="${row.name}">
			<td><input type="checkbox" class="cfr-row-check" data-name="${row.name}"></td>
			<td><a class="cfr-id-link" data-name="${row.name}">${row.name}</a></td>
			<td class="cfr-bank-date"><span class="bank">${row.bank || ""}</span><span class="date">${
						row.date || ""
					}</span></td>
			<td class="cfr-txn-cell">
				<div class="cfr-txn-title">${particulars}</div>
				${
					row.review_reason
						? `<span class="cfr-txn-reason">${frappe.utils.escape_html(
								row.review_reason
						  )}</span>`
						: ""
				}
			</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${fmt(row.total)}</td>
			<td>${dupBadge}</td>
			<td><div class="cfr-row-actions">
				<button class="cfr-edit-btn" data-name="${row.name}" title="${__("Edit classification")}">${icon(
						"edit",
						14
					)}</button>
				<button class="cfr-view-btn" data-name="${row.name}" title="${__("View full details")}">${icon(
						"eye",
						14
					)}</button>
			</div></td>
		</tr>`;
				})
				.join("")
		);

		await loadDataTablesCDN();
		if (_dt) {
			_dt.destroy();
			_dt = null;
		}
		if ($.fn && $.fn.DataTable) {
			_dt = $(wrapper)
				.find("#cfr-tbl")
				.DataTable({
					pageLength: 10,
					lengthMenu: [
						[10, 25, 50, -1],
						[10, 25, 50, "All"],
					],
					autoWidth: false,
					order: [],
					columnDefs: [{ orderable: false, targets: [0, 3, 7, 8] }],
					language: {
						search: "",
						searchPlaceholder: __("Search..."),
						paginate: { first: "«", last: "»", next: "›", previous: "‹" },
					},
					drawCallback: function () {
						$(this)
							.closest(".dataTables_wrapper")
							.find(".paginate_button.current")
							.css({
								background: "#0f172a",
								color: "#fff",
								"border-color": "#0f172a",
							});
					},
				});
		}
		$(wrapper).find("#cfr-check-all").prop("checked", false);
	}

	$(wrapper).on("change", ".cfr-row-check", function () {
		const name = $(this).data("name");
		if (this.checked) selected.add(name);
		else selected.delete(name);
		$(this).closest("tr").toggleClass("cfr-checked", this.checked);
		updateToolbar();
	});

	$(wrapper)
		.find("#cfr-check-all")
		.on("change", function () {
			const checked = this.checked;
			$(wrapper)
				.find(".cfr-row-check")
				.each(function () {
					$(this).prop("checked", checked).trigger("change");
				});
		});

	$(wrapper).on("click", ".cfr-id-link", function () {
		frappe.set_route("Form", "Cashflow", $(this).data("name"));
	});

	$(wrapper).on("click", ".cfr-view-btn", function (e) {
		e.stopPropagation();
		showRowDetailDialog(rowsByName[$(this).data("name")]);
	});

	$(wrapper).on("click", ".cfr-edit-btn", function (e) {
		e.stopPropagation();
		showEditDialog(rowsByName[$(this).data("name")]);
	});

	/* ── Inline classification editor - lets a reviewer fix "Missing
   classification" / "Missing Particulars" rows directly from this list,
   instead of having to open the full Cashflow form. Saves via
   update_cashflow_fields(), which re-runs Cashflow.validate() server-side,
   so review_status clears itself automatically once nothing is left to
   flag - this dialog never sets review_status directly. ── */
	/* ── Right-side "Edit" slide-over panel - replaces the old centered modal.
   Classification fields (Asset Nature/Category/New MIS/Type/Sub-Cat/
   Transaction Category) are rendered as <select> dropdowns populated from
   the DISTINCT values already used elsewhere in Cashflow (via the same
   get_filter_values() endpoint the Summary page's filter bar uses), with
   the row's current value added if it isn't already one of them - this
   nudges reviewers toward reusing existing categories instead of typing a
   near-duplicate by hand, while still allowing a brand-new value via the
   free-text option at the top of each list. ── */
	const EDIT_SELECT_FIELDS = [
		"asset_nature",
		"category",
		"new_mis",
		"type",
		"sub_cat",
		"transaction_category",
	];

	function getFilterValues(fieldname) {
		return new Promise((resolve) => {
			frappe.call({
				method: "endowments.endowments.cashflow_utils.api.get_filter_values",
				args: { fieldname },
				callback: (r) => resolve(r.message || []),
				error: () => resolve([]),
			});
		});
	}

	async function showEditDialog(row) {
		if (!row) return;

		const optionLists = {};
		await Promise.all(
			EDIT_SELECT_FIELDS.map(async (f) => {
				optionLists[f] = await getFilterValues(f);
			})
		);

		const selectOptions = (fieldname, current) => {
			const opts = new Set(optionLists[fieldname] || []);
			if (current) opts.add(current);
			return [""]
				.concat(Array.from(opts))
				.map(
					(v) =>
						`<option value="${frappe.utils.escape_html(v)}" ${
							v === (current || "") ? "selected" : ""
						}>${v ? frappe.utils.escape_html(v) : __("(none)")}</option>`
				)
				.join("");
		};
		const field = (fieldname, label, current) => `
		<div class="cfr-field">
			<label>${label}</label>
			<select data-field="${fieldname}">${selectOptions(fieldname, current)}</select>
		</div>`;

		const overlay = $(`
		<div class="cfr-panel-overlay">
			<div class="cfr-panel">
				<div class="cfr-panel-header">
					<div class="cfr-panel-header-icon">${icon("edit", 16)}</div>
					<h3>${__("Edit {0}", [row.name])}</h3>
					<button class="cfr-panel-close">${icon("x", 16)}</button>
				</div>
				<div class="cfr-panel-body">
					<div class="cfr-panel-section">
						<div class="cfr-panel-section-header">${icon("eye", 14)} ${__(
			"Transaction Details"
		)}<span class="cfr-chevron">${icon("chevron", 15)}</span></div>
						<div class="cfr-panel-section-body single">
							<div class="cfr-field">
								<label>${__("Particulars")}</label>
								<textarea data-field="particulars">${frappe.utils.escape_html(row.particulars || "")}</textarea>
							</div>
						</div>
					</div>
					<div class="cfr-panel-section">
						<div class="cfr-panel-section-header">${icon("filter", 13)} ${__(
			"Classification"
		)}<span class="cfr-chevron">${icon("chevron", 15)}</span></div>
						<div class="cfr-panel-section-body">
							${field("asset_nature", __("Asset Nature"), row.asset_nature)}
							${field("category", __("Category"), row.category)}
							<div class="cfr-field">
								<label>${__("ISIN")}</label>
								<input type="text" data-field="isin" value="${frappe.utils.escape_html(row.isin || "")}">
							</div>
						</div>
					</div>
					<div class="cfr-panel-section">
						<div class="cfr-panel-section-header">${icon("refresh", 13)} ${__(
			"MIS & Type"
		)}<span class="cfr-chevron">${icon("chevron", 15)}</span></div>
						<div class="cfr-panel-section-body">
							${field("new_mis", __("New MIS"), row.new_mis)}
							${field("type", __("Type"), row.type)}
							${field("sub_cat", __("Sub-Cat"), row.sub_cat)}
							${field("transaction_category", __("Transaction Category"), row.transaction_category)}
						</div>
					</div>
				</div>
				<div class="cfr-panel-footer">
					<button class="cfr-btn" id="cfr-panel-cancel">${__("Cancel")}</button>
					<button class="cfr-btn cfr-btn-primary" id="cfr-panel-save">${icon("check", 13)} ${__(
			"Save"
		)}</button>
				</div>
			</div>
		</div>
	`).appendTo("body");

		requestAnimationFrame(() => overlay.addClass("open"));

		const close = () => {
			overlay.removeClass("open");
			setTimeout(() => overlay.remove(), 180);
		};
		overlay.on("click", (e) => {
			if (e.target === overlay[0]) close();
		});
		overlay.find(".cfr-panel-close, #cfr-panel-cancel").on("click", close);
		overlay.find(".cfr-panel-section-header").on("click", function () {
			$(this).closest(".cfr-panel-section").toggleClass("collapsed");
		});

		overlay.find("#cfr-panel-save").on("click", function () {
			const $btn = $(this).prop("disabled", true);
			const values = {};
			overlay.find("[data-field]").each(function () {
				values[$(this).data("field")] = $(this).val();
			});
			frappe.call({
				method: "endowments.endowments.cashflow_utils.api.update_cashflow_fields",
				args: { name: row.name, values: JSON.stringify(values) },
				callback: () => {
					frappe.show_alert({ message: __("Saved"), indicator: "green" });
					close();
					loadStats();
					loadRows();
				},
				error: () => $btn.prop("disabled", false),
			});
		});
	}

	/* ── Bulk Edit panel - same visual language as the single-row edit panel,
   but every field starts blank ("leave unchanged") rather than prefilled
   from one row, since the selection can span many different transactions.
   Only fields the reviewer actually fills in get applied, to every
   selected row, via bulk_update_cashflow_fields() - Particulars is
   deliberately left out here (unlike the single-row editor), since
   overwriting many different transactions' narration with one shared
   piece of text would almost never be the intent. ── */
	async function showBulkEditDialog(names) {
		if (!names || !names.length) return;

		const optionLists = {};
		await Promise.all(
			EDIT_SELECT_FIELDS.map(async (f) => {
				optionLists[f] = await getFilterValues(f);
			})
		);

		const blankSelectOptions = (fieldname) => {
			const opts = optionLists[fieldname] || [];
			return [`<option value="">${__("(leave unchanged)")}</option>`]
				.concat(
					opts.map(
						(v) =>
							`<option value="${frappe.utils.escape_html(
								v
							)}">${frappe.utils.escape_html(v)}</option>`
					)
				)
				.join("");
		};
		const field = (fieldname, label) => `
		<div class="cfr-field">
			<label>${label}</label>
			<select data-field="${fieldname}">${blankSelectOptions(fieldname)}</select>
		</div>`;

		const overlay = $(`
		<div class="cfr-panel-overlay">
			<div class="cfr-panel">
				<div class="cfr-panel-header">
					<div class="cfr-panel-header-icon">${icon("edit", 16)}</div>
					<h3>${__("Bulk Edit ({0} selected)", [names.length])}</h3>
					<button class="cfr-panel-close">${icon("x", 16)}</button>
				</div>
				<div class="cfr-panel-body">
					<p style="font-size:12px;color:var(--ink-500);margin:0 0 14px">
						${__(
							"Only fields you set below are applied - every other field is left exactly as it is on each of the {0} selected rows.",
							[names.length]
						)}
					</p>
					<div class="cfr-panel-section">
						<div class="cfr-panel-section-header">${icon("filter", 13)} ${__(
			"Classification"
		)}<span class="cfr-chevron">${icon("chevron", 15)}</span></div>
						<div class="cfr-panel-section-body">
							${field("asset_nature", __("Asset Nature"))}
							${field("category", __("Category"))}
							<div class="cfr-field">
								<label>${__("ISIN")}</label>
								<input type="text" data-field="isin" placeholder="${__("(leave unchanged)")}">
							</div>
						</div>
					</div>
					<div class="cfr-panel-section">
						<div class="cfr-panel-section-header">${icon("refresh", 13)} ${__(
			"MIS & Type"
		)}<span class="cfr-chevron">${icon("chevron", 15)}</span></div>
						<div class="cfr-panel-section-body">
							${field("new_mis", __("New MIS"))}
							${field("type", __("Type"))}
							${field("sub_cat", __("Sub-Cat"))}
							${field("transaction_category", __("Transaction Category"))}
						</div>
					</div>
				</div>
				<div class="cfr-panel-footer">
					<button class="cfr-btn" id="cfr-panel-cancel">${__("Cancel")}</button>
					<button class="cfr-btn cfr-btn-primary" id="cfr-panel-save">${icon("check", 13)} ${__(
			"Apply to {0} rows",
			[names.length]
		)}</button>
				</div>
			</div>
		</div>
	`).appendTo("body");

		requestAnimationFrame(() => overlay.addClass("open"));

		const close = () => {
			overlay.removeClass("open");
			setTimeout(() => overlay.remove(), 180);
		};
		overlay.on("click", (e) => {
			if (e.target === overlay[0]) close();
		});
		overlay.find(".cfr-panel-close, #cfr-panel-cancel").on("click", close);
		overlay.find(".cfr-panel-section-header").on("click", function () {
			$(this).closest(".cfr-panel-section").toggleClass("collapsed");
		});

		overlay.find("#cfr-panel-save").on("click", function () {
			const values = {};
			overlay.find("[data-field]").each(function () {
				const v = $(this).val();
				if (v) values[$(this).data("field")] = v;
			});
			if (!Object.keys(values).length) {
				frappe.msgprint(__("Set at least one field before applying."));
				return;
			}
			const $btn = $(this).prop("disabled", true);
			frappe.call({
				method: "endowments.endowments.cashflow_utils.api.bulk_update_cashflow_fields",
				args: { names: JSON.stringify(names), values: JSON.stringify(values) },
				callback: (r) => {
					const res = r.message || {};
					frappe.show_alert({
						message: res.failed
							? __("{0} updated, {1} failed - see Error Log", [
									res.updated,
									res.failed,
							  ])
							: __("{0} row(s) updated", [res.updated]),
						indicator: res.failed ? "orange" : "green",
					});
					close();
					loadStats();
					loadRows();
				},
				error: () => $btn.prop("disabled", false),
			});
		});
	}

	function showRowDetailDialog(row) {
		if (!row) return;
		const field = (label, value, cls) => `
		<div class="cfr-detail-field">
			<div class="cfr-detail-lbl">${label}</div>
			<div class="cfr-detail-val ${cls || ""}">${value != null && value !== "" ? value : "—"}</div>
		</div>`;
		const dupBadge =
			row.duplicate_status &&
			row.duplicate_status !== "Not a Duplicate" &&
			row.duplicate_status !== "Not Checked"
				? `<span class="cfr-badge ${
						row.duplicate_status === "Confirmed Duplicate"
							? "cfr-badge-red"
							: "cfr-badge-amber"
				  }">${row.duplicate_status}</span>`
				: row.duplicate_status || "—";

		const html = `
		<div class="cfr-detail-grid">
			${field(__("ID"), row.name)}
			${field(__("Bank"), row.bank)}
			${field(__("Date"), row.date)}
			${field(__("Debit"), fmt(row.debit_amt))}
			${field(__("Credit"), fmt(row.credit_amt))}
			${field(__("Total"), fmt(row.total))}
			${field(__("Asset Nature"), row.asset_nature)}
			${field(__("Category"), row.category)}
			${field(__("New MIS"), row.new_mis)}
			${field(__("Type"), row.type)}
			${field(__("Duplicate Status"), dupBadge)}
			${field(__("Classification"), row.classification_status)}
		</div>
		<div class="cfr-detail-field" style="margin-top:4px">
			<div class="cfr-detail-lbl">${__("Particulars (full text)")}</div>
			<div class="cfr-detail-val" style="white-space:normal;word-break:break-word;font-family:monospace;font-size:12px;background:var(--canvas);border:1px solid var(--line);border-radius:6px;padding:10px">${frappe.utils.escape_html(
				row.particulars || "(none)"
			)}</div>
		</div>
		${
			row.review_reason
				? `<div class="cfr-detail-field" style="margin-top:12px">
			<div class="cfr-detail-lbl">${__("Review Reason")}</div>
			<div class="cfr-txn-reason" style="display:block">${frappe.utils.escape_html(
				row.review_reason
			)}</div>
		</div>`
				: ""
		}
	`;

		const d = new frappe.ui.Dialog({
			title: __("Cashflow {0}", [row.name]),
			size: "large",
			fields: [{ fieldname: "cfr_detail_area", fieldtype: "HTML" }],
			primary_action_label: __("Open Full Form"),
			primary_action: () => {
				d.hide();
				frappe.set_route("Form", "Cashflow", row.name);
			},
		});
		d.fields_dict.cfr_detail_area.$wrapper.html(html);
		d.show();
	}

	function updateToolbar() {
		const n = selected.size;
		$(wrapper)
			.find("#cfr-selected-count")
			.text(`${n} ${__("selected")}`);
		$(wrapper)
			.find("#cfr-approve, #cfr-reject, #cfr-not-issue, #cfr-delete, #cfr-bulk-edit")
			.prop("disabled", n === 0);
	}

	function callBulk(method, confirmMsg, cb) {
		const names = Array.from(selected);
		if (!names.length) return;
		const run = () => {
			frappe.dom.freeze(__("Working..."));
			frappe.call({
				method: `endowments.endowments.cashflow_utils.api.${method}`,
				args: { names: JSON.stringify(names) },
				callback: (r) => {
					frappe.dom.unfreeze();
					frappe.show_alert({ message: __("Done"), indicator: "green" });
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

	$(wrapper)
		.find("#cfr-approve")
		.on("click", () => callBulk("approve_review"));
	$(wrapper)
		.find("#cfr-reject")
		.on("click", () => callBulk("reject_review"));
	$(wrapper)
		.find("#cfr-not-issue")
		.on("click", () => callBulk("mark_not_an_issue"));
	$(wrapper)
		.find("#cfr-delete")
		.on("click", () => {
			callBulk(
				"bulk_delete",
				__("Permanently delete {0} selected record(s)? This cannot be undone.", [
					selected.size,
				])
			);
		});
	$(wrapper)
		.find("#cfr-bulk-edit")
		.on("click", () => showBulkEditDialog(Array.from(selected)));
	$(wrapper)
		.find("#cfr-refresh")
		.on("click", () => {
			loadStats();
			loadRows();
		});

	loadStats();
	loadRows();
};
