frappe.pages["cashflow-summary"].on_page_load = function (wrapper) {
	if (!document.getElementById("cfs-inter-font")) {
		$('<link id="cfs-inter-font" rel="stylesheet">')
			.attr(
				"href",
				"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
			)
			.appendTo("head");
	}

	/* ── Small monochrome icon set (stroke="currentColor"), used instead of
   emoji throughout this page for a flatter, more professional look -
   matches the icon set on the Needs Review / Duplicate Review pages. ── */
	const ICONS = {
		chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
		search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		dollar: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
		bank: '<path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/>',
		folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
		grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
		calendar:
			'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
		info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
		pointer:
			'<path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V9a2 2 0 0 0-2-2a2 2 0 0 0-2 2v1"/><path d="M10 9.5V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v10"/><path d="M8 10.5 5.1 9.1a2 2 0 0 0-2.6 3l3.9 5.2A8 8 0 0 0 13 21h1a8 8 0 0 0 8-8v-1a2 2 0 0 0-3.8-.9"/>',
		refresh:
			'<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
		chevronRight: '<polyline points="9 18 15 12 9 6"/>',
		download:
			'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
		externalLink:
			'<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
		// Same KPI icons as Cashflow Overview.
		wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
		down: '<line x1="7" y1="7" x2="17" y2="17"/><polyline points="17 7 17 17 7 17"/>',
		up: '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
		list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
	};
	function icon(name, size) {
		size = size || 18;
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${
			ICONS[name] || ""
		}</svg>`;
	}

	$('<style id="cfs-layout-override">')
		.text(
			`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="cashflow-summary"] .page-content, [data-page-route="cashflow-summary"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`
		)
		.appendTo("head");

	$('<style id="cfs-styles">')
		.text(
			`
  :root {
    /* Restrained, mostly-grayscale palette with a single ink accent for
       interactive elements - matches the Needs Review / Duplicate Review
       pages. Status colors (amber/green/red) are used only as small
       text+tint accents, never as large fills or rainbow card borders. */
    --ink: #0f172a; --ink-700: #334155; --ink-500: #64748b;
    --accent-dk: #1e293b;
    --line: #e2e8f0; --line-soft: #E8ECF1;
    --surface: #ffffff; --canvas: #F7F8FA; --canvas-alt: #f1f5f9;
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
  .cfs-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .cfs-page-header { padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .cfs-page-header-icon { width: 38px; height: 38px; border-radius: var(--r); background: var(--surface); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--ink-700); flex-shrink: 0; }
  .cfs-page-title { font-size: 19px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.2px; }
  .cfs-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  .cfs-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  .cfs-card.filters { overflow: visible; }
  .cfs-card-header { padding: 12px 18px; border-bottom: 1px solid var(--line-soft); background: var(--canvas-alt); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .cfs-card-header-icon { color: var(--ink-500); display: flex; align-items: center; flex-shrink: 0; }
  .cfs-card-header-text { flex: 1; min-width: 140px; }
  .cfs-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .cfs-card-header .cfs-hint { font-size: 11.5px; color: var(--ink-500); font-weight: 500; margin-top: 2px; text-transform: none; letter-spacing: normal; }
  .cfs-card-body { padding: 18px; }

  .cfs-export-btn {
    margin-left: auto; padding: 5px 12px; border-radius: var(--r-sm); font-size: 11.5px; font-weight: 600;
    cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700);
    display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
  }
  .cfs-export-btn:hover { background: var(--canvas-alt); border-color: var(--ink-500); color: var(--ink); }

  /* align-items: start (not end) - Frappe's own control widgets (Bank,
     From Date, etc) reserve invisible space below the input for a
     help-text row even when empty, making them taller than our plain
     Years dropdown block; bottom-aligning would then push Years down
     below the others' label line, which is exactly the misalignment
     this was fixed from. */
  .cfs-filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 14px; align-items: start; }
  .cfs-filter-grid > div { padding-top: 0; }
  .cfs-filter-actions { margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--line); display: flex; gap: 10px; }

  .cfs-yearselect { position: relative; display: flex; flex-direction: column; }
  .cfs-yearselect label { font-size: 12px; color: var(--ink-700); margin-bottom: 4px; font-weight: 500; }
  .cfs-yearselect-btn {
    height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: var(--r-sm); background: var(--surface);
    text-align: left; font-size: 13px; color: var(--ink-700); cursor: pointer; white-space: nowrap;
  }
  .cfs-yearselect-btn:hover { border-color: var(--ink-500); }
  .cfs-yearselect-panel {
    display: none; position: absolute; top: 100%; left: 0; margin-top: 6px; z-index: 500;
    background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-sm); box-shadow: var(--sh);
    width: 240px; max-height: 260px; overflow-y: auto; padding: 10px;
  }
  .cfs-yearselect-actions { display: flex; gap: 6px; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--line-soft); }
  .cfs-yearselect-action {
    flex: 1; border: 1px solid var(--line); background: var(--canvas); border-radius: 4px;
    font-size: 11.5px; padding: 5px 6px; cursor: pointer; color: var(--ink-700);
  }
  .cfs-yearselect-action:hover { background: var(--canvas-alt); }
  .cfs-yearselect-item { display: flex; align-items: center; gap: 8px; padding: 6px 4px; font-size: 13px; color: var(--ink-700); cursor: pointer; border-radius: 4px; }
  .cfs-yearselect-item:hover { background: var(--canvas); }
  .cfs-yearselect-item input { cursor: pointer; }
  .cfs-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; }
  .cfs-btn:hover { background: var(--canvas-alt); border-color: var(--ink-500); }
  .cfs-btn-outline { background: var(--surface); color: var(--ink-500); border: 1px solid var(--line); box-shadow: none; }
  .cfs-btn-outline:hover { background: var(--canvas-alt); }

  .cfs-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  .cfs-stat { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; border-left: 3px solid var(--line); box-shadow: var(--sh-sm); transition: box-shadow .12s; }
  .cfs-stat:hover { box-shadow: var(--sh); }
  .cfs-stat.red { border-left-color: var(--red); } .cfs-stat.red .cfs-stat-val { color: var(--red); }
  .cfs-stat.green { border-left-color: var(--green); } .cfs-stat.green .cfs-stat-val { color: var(--green); }
  .cfs-stat.blue { border-left-color: var(--ink); } .cfs-stat.blue .cfs-stat-val { color: var(--ink); }
  .cfs-stat.grey { border-left-color: var(--slate); } .cfs-stat.grey .cfs-stat-val { color: var(--ink); }
  .cfs-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px; }
  .cfs-stat-val { font-size: 22px; font-weight: 700; color: var(--ink); letter-spacing: -.3px; }

  .cfs-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.cfs-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.cfs-tbl thead th { background: var(--accent-dk); color: #fff; padding: 10px 14px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; white-space: nowrap; }
  table.cfs-tbl thead th:first-child { border-top-left-radius: var(--r-sm); }
  table.cfs-tbl td { padding: 10px 14px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); white-space: nowrap; }
  table.cfs-tbl tbody tr:hover td { background: var(--canvas-alt) !important; }
  table.cfs-tbl tr.cfs-parent-row td { background: var(--canvas-alt) !important; font-weight: 600; color: var(--ink); }
  table.cfs-tbl tr.cfs-drill-row { cursor: pointer; }
  /* Monthly pivot: collapsible New MIS groups */
  .cfs-pivot-bar { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
  .cfs-pivot-bar .cfs-drill-hint { margin-bottom: 0; flex: 1 1 360px; }
  .cfs-pivot-actions { display: flex; gap: 8px; }
  .cfs-blank { font-style: italic; font-weight: 500; color: var(--ink-500); cursor: help; }
  .cfs-pivot-note { margin-top: 10px; font-size: 12.5px; color: var(--ink-500); }
  .cfs-pivot-note a { color: var(--primary, #335FFF); font-weight: 600; }
  table.cfs-tbl tr.cfs-child-row.cfs-hidden { display: none; }
  table.cfs-tbl.cfs-searching tr.cfs-child-row.cfs-hidden { display: table-row; }
  table.cfs-tbl td.cfs-group-toggle { cursor: pointer; user-select: none; white-space: nowrap; }
  table.cfs-tbl td.cfs-group-toggle:hover .cfs-group-name { text-decoration: underline; }
  table.cfs-tbl td.cfs-group-toggle:focus-visible { outline: 2px solid var(--primary, #335FFF); outline-offset: -2px; }
  .cfs-caret { display: inline-flex; width: 18px; color: var(--ink-500); transition: transform .15s; vertical-align: -2px; }
  tr.cfs-open .cfs-caret { transform: rotate(90deg); }
  .cfs-group-count { display: inline-block; margin-left: 8px; padding: 0 7px; border-radius: 99px; font-size: 11px; font-weight: 600;
    line-height: 18px; background: var(--line-soft, #E8ECF1); color: var(--ink-500); }
  body table.cfs-tbl.cfs-pivot td.cfs-child-label { padding-left: 44px !important; color: var(--ink-700); }
  body table.cfs-tbl.cfs-pivot td.cfs-sub-toggle { cursor: pointer; user-select: none; white-space: nowrap; padding-left: 30px !important; }
  body table.cfs-tbl.cfs-pivot td.cfs-sub-toggle:hover .cfs-group-name { text-decoration: underline; }
  body table.cfs-tbl.cfs-pivot td.cfs-sub-toggle:focus-visible { outline: 2px solid var(--primary, #335FFF); outline-offset: -2px; }
  body table.cfs-tbl.cfs-pivot td.cfs-sub-toggle .cfs-group-name { font-weight: 500; }
  body table.cfs-tbl.cfs-pivot td.cfs-tc-label { padding-left: 70px !important; color: var(--ink-500); white-space: nowrap; }
  body table.cfs-tbl.cfs-pivot tr.cfs-tc-row td { background: #ffffff; font-size: 12.5px !important; }
  table.cfs-tbl tr.cfs-tc-row.cfs-hidden { display: none; }
  table.cfs-tbl.cfs-searching tr.cfs-tc-row.cfs-hidden { display: table-row; }
  body table.cfs-tbl.cfs-pivot tr.cfs-child-row td { background: #fbfcfd; }
  table.cfs-tbl tfoot tr.cfs-total-row td { background: var(--canvas-alt) !important; font-weight: 600; color: var(--ink);
    border-top: 1px solid var(--line); padding: 10px 12px; white-space: nowrap; }
  table.cfs-tbl tfoot tr.cfs-total-row td:not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; }
  table.cfs-tbl td.cfs-drill-cell { cursor: pointer; }
  table.cfs-tbl td.cfs-drill-cell:hover { text-decoration: underline; color: var(--ink); }

  .cfs-drill-hint { font-size: 11.5px; color: var(--ink-500); margin-bottom: 12px; display: flex; align-items: center; gap: 6px; background: var(--canvas-alt); border: 1px solid var(--line); border-radius: var(--r-sm); padding: 7px 12px; }

  /* Drill-down dialog table: cap the Particulars column so one long bank
     narration can't stretch the whole table (and the modal) past its box. */
  table.cfs-drill-tbl td, table.cfs-drill-tbl th { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  table.cfs-drill-tbl td.cfs-particulars-cell { max-width: 260px; cursor: help; }
  /* Only this page's drill-down dialog (was an unscoped rule that capped
     every large dialog on the site once this page had loaded). */
  .cfs-drill-modal .modal-dialog { max-width: min(1500px, 96vw) !important; width: min(1500px, 96vw) !important; }
  .cfs-drill-modal .form-layout, .cfs-drill-modal .form-page, .cfs-drill-modal .form-section, .cfs-drill-modal .section-body,
  .cfs-drill-modal .form-column, .cfs-drill-modal .frappe-control { max-width: none !important; width: 100% !important; }
  /* Fixed column widths that fit the values; the wrapper scrolls sideways
     on a narrow screen instead of cutting dates and amounts to "...". */
  table.cfs-drill-tbl { min-width: 1180px; }
  table.cfs-drill-tbl td.cfs-num, table.cfs-drill-tbl th.cfs-num { text-align: right; font-variant-numeric: tabular-nums; }
  .modal-content { background: #fff !important; }

  .cfs-drill-totals { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
  .cfs-drill-totals > div { background: var(--canvas); border: 1px solid var(--line); border-radius: var(--r-sm); padding: 10px 14px; }
  .cfs-drill-totals-lbl { display: block; font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
  .cfs-drill-totals-val { display: block; font-size: 16px; font-weight: 700; color: var(--ink); }
  .cfs-drill-totals-val.red { color: var(--red); }
  .cfs-drill-totals-val.green { color: var(--green); }
  .cfs-drill-totals-val.blue { color: var(--ink); }

  /* DataTables overrides */
  .cfs-card .dataTables_wrapper { font-family: inherit; }
  .cfs-card .dataTables_length, .cfs-card .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--ink-500); }
  .cfs-card .dataTables_filter input, .cfs-card .dataTables_length select {
    border: 1px solid var(--line); border-radius: var(--r-sm); padding: 5px 10px; font-size: 12px; outline: none; background: var(--canvas);
  }
  .cfs-card .dataTables_filter input:focus { border-color: var(--ink-500); background: var(--surface); }
  .cfs-card .dataTables_info, .cfs-card .dataTables_paginate { padding: 10px 2px; font-size: 11.5px; color: var(--ink-500); }
  .cfs-card table.dataTable { border: 1px solid var(--line); border-radius: var(--r); overflow: hidden; }
  .cfs-card .paginate_button {
    display: inline-flex !important; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: var(--r-sm); border: 1px solid var(--line) !important; background: var(--surface) !important;
    font-size: 11.5px; color: var(--ink-700) !important; margin: 0 2px; padding: 0 7px !important; cursor: pointer; box-shadow: none !important;
  }
  .cfs-card .paginate_button:hover { background: var(--canvas-alt) !important; color: var(--ink) !important; }
  .cfs-card .paginate_button.current, .cfs-card .paginate_button.current:hover {
    background: var(--ink) !important; color: #fff !important; border-color: var(--ink) !important;
  }
  .cfs-card .paginate_button.disabled, .cfs-card .paginate_button.disabled:hover { opacity: .35; cursor: not-allowed; background: var(--surface) !important; color: var(--ink-500) !important; }

  /* ── Header scope line + last updated ── */
  .cfs-page-header > div:nth-child(2) { flex: 1; min-width: 0; }
  .cfs-scope { font-size: 12.5px; color: var(--ink-500); margin: 4px 0 0; }
  .cfs-scope b { color: var(--ink-700); font-weight: 600; }
  .cfs-updated { font-size: 12px; color: var(--ink-500); white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; }
  .cfs-spin { width: 12px; height: 12px; border: 2px solid var(--line); border-top-color: var(--ink-500); border-radius: 50%;
    animation: cfs-spin .7s linear infinite; display: none; }
  .cfs-wrap.is-loading .cfs-spin { display: inline-block; }
  @keyframes cfs-spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .cfs-spin { animation: none; } }
  /* Refreshing: keep the old figures, dimmed, instead of blanking the page. */
  .cfs-wrap.is-loading .cfs-data { opacity: .55; pointer-events: none; transition: opacity .15s; }

  /* ── Filter actions: Apply (primary) + Reset, unapplied note, active chips ── */
  .cfs-filter-actions { align-items: center; flex-wrap: wrap; }
  .cfs-dirty-note { font-size: 12px; color: var(--amber); font-weight: 500; display: none; }
  .cfs-wrap.is-dirty .cfs-dirty-note { display: inline; }
  .cfs-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
  .cfs-chips:empty { display: none; }
  .cfs-chip { display: inline-flex; align-items: center; gap: 6px; padding: 3px 4px 3px 10px; border-radius: 99px; font-size: 12px;
    background: var(--canvas-alt); border: 1px solid var(--line); color: var(--ink-700); max-width: 100%; }
  .cfs-chip b { font-weight: 600; color: var(--ink); }
  .cfs-chip-x { border: 0; background: transparent; color: var(--ink-500); cursor: pointer; width: 20px; height: 20px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center; padding: 0; }
  .cfs-chip-x:hover { background: var(--line); color: var(--ink); }
  .cfs-chip-clear { border: 0; background: transparent; color: var(--ink-500); font-size: 12px; cursor: pointer; text-decoration: underline; }

  /* ── KPI cards (same design as Cashflow Overview) ── */
  .cfs-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: var(--gap); }
  .cfs-kpi { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 18px 20px; min-height: 124px; min-width: 0; }
  .cfs-kpi-top { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .cfs-kpi-ico { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cfs-kpi.is-net .cfs-kpi-ico { background: #E5EBFF; color: #335FFF; }
  .cfs-kpi.is-in .cfs-kpi-ico { background: #e7f7f5; color: #0f766e; }
  .cfs-kpi.is-out .cfs-kpi-ico { background: #fdf0ea; color: #c2410c; }
  .cfs-kpi.is-count .cfs-kpi-ico { background: #eef2f7; color: #334155; }
  .cfs-kpi-lbl { font-size: 13px; font-weight: 500; color: var(--ink-500); }
  .cfs-kpi-val { font-size: 26px; font-weight: 700; letter-spacing: -.6px; color: var(--ink); line-height: 1.15;
    font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cfs-kpi-val.pos { color: var(--green); } .cfs-kpi-val.neg { color: var(--red); }
  .cfs-kpi-foot { font-size: 12px; color: var(--ink-500); margin-top: 6px; }

  /* ── Monthly cash movement chart ── */
  .cfs-flow-legend { display: flex; gap: 18px; font-size: 12.5px; color: var(--ink-700); margin-bottom: 10px; flex-wrap: wrap; }
  .cfs-flow-legend span { display: inline-flex; align-items: center; gap: 7px; }
  .cfs-wrap i.cfs-sw-in, .cfs-wrap i.cfs-sw-out { display: inline-block; width: 10px; height: 10px; border-radius: 3px; }
  .cfs-wrap i.cfs-sw-in { background: #335FFF; } .cfs-wrap i.cfs-sw-out { background: #eb6834; }
  .cfs-flow-plot { position: relative; min-width: 0; }
  .cfs-flow-plot svg { width: 100%; height: 260px; display: block; overflow: visible; }
  .cfs-flow-grid { stroke: #E8ECF1; stroke-width: 1; }
  .cfs-flow-axis { fill: #8a96a8; font-size: 11px; }
  .cfs-flow-in { fill: #335FFF; } .cfs-flow-out { fill: #eb6834; }
  .cfs-flow-hit { fill: transparent; }
  .cfs-flow-hit.on { fill: rgba(15, 27, 45, .04); }
  .cfs-flow-tip { position: absolute; pointer-events: none; background: #0b2e55; color: #fff; border-radius: 10px; padding: 10px 12px;
    font-size: 12px; min-width: 200px; box-shadow: 0 8px 24px rgba(15, 27, 45, .2); z-index: 5; }
  .cfs-flow-tip b { display: block; margin-bottom: 6px; font-size: 12.5px; }
  .cfs-flow-tip div { display: flex; align-items: center; gap: 7px; margin-top: 3px; }
  .cfs-flow-tip div span { margin-left: auto; font-variant-numeric: tabular-nums; font-weight: 600; }
  .cfs-flow-tip div.net { border-top: 1px solid rgba(255, 255, 255, .15); padding-top: 5px; margin-top: 6px; }
  .cfs-flow-summary { font-size: 12.5px; color: var(--ink-500); margin: 10px 0 0; }
  .cfs-toggle-btn { margin-left: 8px; }

  /* ── Bank table: share-of-volume meter, numbers right-aligned ── */
  table.cfs-tbl td.cfs-r, table.cfs-tbl th.cfs-r { text-align: right; font-variant-numeric: tabular-nums; }
  .cfs-share { display: flex; align-items: center; gap: 8px; min-width: 140px; }
  .cfs-share-bar { flex: 1; height: 6px; border-radius: 99px; background: #E8ECF1; overflow: hidden; }
  .cfs-share-bar span { display: block; height: 100%; border-radius: 99px; background: #335FFF; }
  .cfs-share-pct { font-size: 11.5px; color: var(--ink-500); width: 38px; text-align: right; font-variant-numeric: tabular-nums; }
  .cfs-net-pos { color: var(--green); } .cfs-net-neg { color: var(--red); }
  .cfs-card-header .cfs-hint .cfs-hint-click { color: var(--ink-500); }

  /* ── Block states ── */
  .cfs-state { padding: 28px; text-align: center; color: var(--ink-500); font-size: 13.5px; }
  .cfs-state.error { color: var(--red); }
  .cfs-state button { margin-top: 10px; }

  @media (max-width: 1100px) { .cfs-filter-grid { grid-template-columns: repeat(3, 1fr); } .cfs-stat-row, .cfs-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 600px) { .cfs-wrap { padding: 14px 16px 40px; } .cfs-filter-grid { grid-template-columns: 1fr; } .cfs-stat-row, .cfs-kpis { grid-template-columns: 1fr; }
    .cfs-page-header { flex-wrap: wrap; } }
`
		)
		.appendTo("head");

	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "Cashflow Summary",
		single_column: true,
	});
	// Cashflow navigation - the same Actions menu on every Cashflow page
	// (bank-statement-upload, cashflow-needs-review, cashflow-duplicate-review,
	// sync-to-transactions, cashflow-summary, new-mis-map). Keep the lists
	// identical across those files; the current page is skipped.
	(() => {
		const here = "cashflow-summary";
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

	const filters = {};

	// Every categorical field gets the same multiselect-with-Select-All/Clear
	// widget as Years; fetchMethod is the whitelisted API that returns its list
	// of possible values (get_available_years for years, get_filter_values for
	// the rest - see api.py). From/To Date stay as plain native date pickers
	// since a date is a range, not a list of discrete choices.
	const MULTISELECT_FIELDS = [
		{
			key: "years",
			label: "Years",
			fetchMethod: "endowments.endowments.cashflow_utils.api.get_available_years",
			fetchArgs: {},
		},
		{
			key: "bank",
			label: "Bank",
			fetchMethod: "endowments.endowments.cashflow_utils.api.get_filter_values",
			fetchArgs: { fieldname: "bank" },
		},
		{
			key: "asset_nature",
			label: "Asset Nature",
			fetchMethod: "endowments.endowments.cashflow_utils.api.get_filter_values",
			fetchArgs: { fieldname: "asset_nature" },
		},
		{
			key: "category",
			label: "Category",
			fetchMethod: "endowments.endowments.cashflow_utils.api.get_filter_values",
			fetchArgs: { fieldname: "category" },
		},
		{
			key: "new_mis",
			label: "New MIS",
			fetchMethod: "endowments.endowments.cashflow_utils.api.get_filter_values",
			fetchArgs: { fieldname: "new_mis" },
		},
		{
			key: "type",
			label: "Type",
			fetchMethod: "endowments.endowments.cashflow_utils.api.get_filter_values",
			fetchArgs: { fieldname: "type" },
		},
	];
	const DATE_FIELDS = [
		["from_date", "Date", null, "From Date"],
		["to_date", "Date", null, "To Date"],
	];

	page.main.html(`
<div class="cfs-wrap">
  <div class="cfs-page-header">
    <div class="cfs-page-header-icon">${icon("chart", 19)}</div>
    <div>
      <h1 class="cfs-page-title">${__("Cashflow Summary")}</h1>
      <p class="cfs-scope" id="cfs-scope">${__("Loading…")}</p>
    </div>
    <span class="cfs-updated"><span class="cfs-spin" aria-hidden="true"></span><span id="cfs-updated"></span></span>
  </div>

  <div class="cfs-card filters">
    <div class="cfs-card-header">
      <div class="cfs-card-header-icon">${icon("search", 15)}</div>
      <div class="cfs-card-header-text"><h3>${__("Filters")}</h3></div>
    </div>
    <div class="cfs-card-body">
      <div class="cfs-filter-grid" id="cf-summary-filters"></div>
      <div class="cfs-filter-actions">
        <button class="cfs-btn cfs-btn-primary" id="cf-apply-filters">${icon(
			"refresh",
			14
		)} <span id="cf-apply-label">${__("Apply")}</span></button>
        <button class="cfs-btn cfs-btn-outline" id="cf-clear-filters">${icon("x", 14)} ${__(
		"Reset"
	)}</button>
        <span class="cfs-dirty-note">${__("Unapplied changes")}</span>
      </div>
      <div class="cfs-chips" id="cfs-chips" aria-label="${__("Active filters")}"></div>
    </div>
  </div>

  <div class="cfs-data">
    <div class="cfs-kpis" id="cf-overall" aria-live="polite"></div>

    <div class="cfs-card flow">
      <div class="cfs-card-header">
        <div class="cfs-card-header-icon">${icon("chart", 15)}</div>
        <div class="cfs-card-header-text"><h3>${__(
			"Monthly cash movement"
		)}</h3><div class="cfs-hint">${__(
		"Money in vs money out per month, for the filters above"
	)}</div></div>
        <button class="cfs-export-btn" id="cfs-flow-toggle" type="button">${icon(
			"grid",
			13
		)} <span>${__("Table")}</span></button>
      </div>
      <div class="cfs-card-body" id="cf-flow"></div>
    </div>

    <div class="cfs-card bank">
      <div class="cfs-card-header">
        <div class="cfs-card-header-icon">${icon("bank", 15)}</div>
        <div class="cfs-card-header-text"><h3>${__("Bank Summary")}</h3><div class="cfs-hint">${__(
		"Money moved through each bank account · click a bank to see its transactions"
	)}</div></div>
        <button class="cfs-export-btn" data-section="bank">${icon("download", 13)} ${__(
		"Export CSV"
	)}</button>
      </div>
      <div class="cfs-card-body" id="cf-bank-summary"></div>
    </div>

    <div class="cfs-card monthly">
      <div class="cfs-card-header">
        <div class="cfs-card-header-icon">${icon("calendar", 15)}</div>
        <div class="cfs-card-header-text"><h3>${__(
			"Monthly Summary"
		)}</h3><div class="cfs-hint">${__(
		"Net cashflow by month, grouped by New MIS → Sub Category → Transaction Category"
	)}</div></div>
        <button class="cfs-export-btn" data-section="monthly">${icon("download", 13)} ${__(
		"Export CSV"
	)}</button>
      </div>
      <div class="cfs-card-body" id="cf-monthly-summary"></div>
    </div>
  </div>
</div>
`);

	/* ── Generic multiselect-with-Select-All/Clear, used for every categorical
   filter (Years, Bank, Asset Nature, Category, New MIS, Type). Each one
   gets its own dropdown panel with its own Select All/Clear buttons,
   independent of the page-wide "Clear Filters" button below. ── */
	const multiselectState = {}; // { bank: ['1 - CITI APT', ...], years: [2021, ...], ... }

	function multiselectLabel(key, values) {
		if (!values.length) return __("All");
		if (values.length === 1) return String(values[0]);
		return __("{0} selected", [values.length]);
	}

	function refreshMultiselectButton(key) {
		const values = multiselectState[key] || [];
		$(wrapper)
			.find(`#cfs-ms-btn-${key}`)
			.text(`${multiselectLabel(key, values)} ▾`);
	}

	function buildMultiselect(field) {
		multiselectState[field.key] = [];
		const $container = $(`
		<div class="cfs-yearselect" id="cfs-ms-${field.key}">
			<label class="control-label">${__(field.label)}</label>
			<button type="button" class="cfs-yearselect-btn" id="cfs-ms-btn-${field.key}">${__(
			"All"
		)} ▾</button>
			<div class="cfs-yearselect-panel" id="cfs-ms-panel-${field.key}">
				<div class="cfs-yearselect-actions">
					<button type="button" class="cfs-yearselect-action cfs-ms-selectall" data-key="${field.key}">${__(
			"Select All"
		)}</button>
					<button type="button" class="cfs-yearselect-action cfs-ms-clear" data-key="${field.key}">${__(
			"Clear"
		)}</button>
				</div>
				<div class="cfs-yearselect-list" id="cfs-ms-list-${field.key}"></div>
			</div>
		</div>
	`).appendTo($(wrapper).find("#cf-summary-filters"));

		frappe.call({
			method: field.fetchMethod,
			args: field.fetchArgs,
			callback: (r) => {
				const values = r.message || [];
				$container.find(`#cfs-ms-list-${field.key}`).html(
					values
						.map(
							(v) => `
				<label class="cfs-yearselect-item">
					<input type="checkbox" class="cfs-ms-cb" data-key="${field.key}" value="${frappe.utils.escape_html(
								String(v)
							)}"> ${frappe.utils.escape_html(String(v))}
				</label>
			`
						)
						.join("")
				);
			},
		});

		$container.find(`#cfs-ms-btn-${field.key}`).on("click", function (e) {
			e.stopPropagation();
			// Close any other open panel before opening this one.
			$(wrapper).find(".cfs-yearselect-panel").not(`#cfs-ms-panel-${field.key}`).hide();
			$(wrapper).find(`#cfs-ms-panel-${field.key}`).toggle();
		});
	}

	MULTISELECT_FIELDS.forEach(buildMultiselect);

	$(document)
		.off("click.cfsms")
		.on("click.cfsms", function (e) {
			if (!$(e.target).closest(".cfs-yearselect").length) {
				$(wrapper).find(".cfs-yearselect-panel").hide();
			}
		});

	$(wrapper).on("change", ".cfs-ms-cb", function () {
		const key = $(this).data("key");
		multiselectState[key] = $(wrapper)
			.find(`.cfs-ms-cb[data-key="${key}"]:checked`)
			.map(function () {
				return $(this).val();
			})
			.get();
		refreshMultiselectButton(key);
		updateDirty();
	});
	$(wrapper).on("click", ".cfs-ms-selectall", function () {
		const key = $(this).data("key");
		$(wrapper).find(`.cfs-ms-cb[data-key="${key}"]`).prop("checked", true);
		multiselectState[key] = $(wrapper)
			.find(`.cfs-ms-cb[data-key="${key}"]`)
			.map(function () {
				return $(this).val();
			})
			.get();
		refreshMultiselectButton(key);
		updateDirty();
	});
	$(wrapper).on("click", ".cfs-ms-clear", function () {
		const key = $(this).data("key");
		$(wrapper).find(`.cfs-ms-cb[data-key="${key}"]`).prop("checked", false);
		multiselectState[key] = [];
		refreshMultiselectButton(key);
		updateDirty();
	});

	/* ── Draft vs applied filters ──
   Changing a control fetches nothing; Apply sends everything at once.
   `filters` is the APPLIED state (what every block on the page shows);
   multiselectState + draftDates are the DRAFT the controls hold. */
	const draftDates = {};
	function draftFilters() {
		const out = {};
		MULTISELECT_FIELDS.forEach((f) => {
			if ((multiselectState[f.key] || []).length)
				out[f.key] = multiselectState[f.key].slice();
		});
		DATE_FIELDS.forEach(([k]) => {
			if (draftDates[k]) out[k] = draftDates[k];
		});
		return out;
	}
	function appliedFilters() {
		const out = {};
		Object.entries(filters).forEach(([k, v]) => {
			if (Array.isArray(v) ? v.length : v) out[k] = v;
		});
		return out;
	}
	const sameValue = (a, b) =>
		JSON.stringify(
			[]
				.concat(a || [])
				.map(String)
				.sort()
		) ===
		JSON.stringify(
			[]
				.concat(b || [])
				.map(String)
				.sort()
		);
	function updateDirty() {
		const d = draftFilters(),
			a = appliedFilters();
		const keys = new Set([...Object.keys(d), ...Object.keys(a)]);
		const n = [...keys].filter((k) => !sameValue(d[k], a[k])).length;
		$(wrapper)
			.find(".cfs-wrap")
			.toggleClass("is-dirty", n > 0);
		$(wrapper)
			.find("#cf-apply-label")
			.text(
				n
					? __("Apply ({0} {1})", [n, n === 1 ? __("change") : __("changes")])
					: __("Apply")
			);
	}

	const FILTER_LABELS = Object.fromEntries([
		...MULTISELECT_FIELDS.map((f) => [f.key, __(f.label)]),
		["from_date", __("From")],
		["to_date", __("To")],
	]);
	const fmtDate = (v) => (v ? frappe.datetime.str_to_user(v) : "");
	function filterValueText(key, v) {
		if (key === "from_date" || key === "to_date") return fmtDate(v);
		return v.length === 1 ? String(v[0]) : __("{0} selected", [v.length]);
	}

	// Chips for the applied filters, each removable; plus the header scope line.
	function renderChips() {
		const a = appliedFilters();
		const esc = (v) => frappe.utils.escape_html(String(v));
		const chips = Object.keys(a).map((k) => {
			const full = Array.isArray(a[k]) ? a[k].join(", ") : fmtDate(a[k]);
			return `<span class="cfs-chip" title="${esc(full)}">${esc(
				FILTER_LABELS[k] || k
			)}: <b>${esc(filterValueText(k, a[k]))}</b>
			<button type="button" class="cfs-chip-x" data-key="${esc(k)}" aria-label="${esc(
				__("Remove filter {0}", [FILTER_LABELS[k] || k])
			)}">${icon("x", 12)}</button></span>`;
		});
		if (chips.length > 1)
			chips.push(
				`<button type="button" class="cfs-chip-clear" id="cfs-chips-clear">${__(
					"Clear all"
				)}</button>`
			);
		$(wrapper).find("#cfs-chips").html(chips.join(""));

		const parts = [];
		parts.push(a.bank ? `<b>${esc(filterValueText("bank", a.bank))}</b>` : __("All banks"));
		if (a.years) parts.push(`<b>${esc(a.years.join(", "))}</b>`);
		if (a.from_date || a.to_date)
			parts.push(
				`<b>${esc(fmtDate(a.from_date) || "…")} → ${esc(
					fmtDate(a.to_date) || __("today")
				)}</b>`
			);
		if (!a.years && !a.from_date && !a.to_date) parts.push(__("All dates"));
		const others = ["asset_nature", "category", "new_mis", "type"].filter((k) => a[k]);
		if (others.length) parts.push(__("{0} more filter(s)", [others.length]));
		parts.push(__("confirmed duplicates excluded"));
		$(wrapper).find("#cfs-scope").html(parts.join(" · "));
	}

	function setMultiselect(key, values) {
		multiselectState[key] = values.slice();
		$(wrapper)
			.find(`.cfs-ms-cb[data-key="${key}"]`)
			.each(function () {
				$(this).prop("checked", values.map(String).includes($(this).val()));
			});
		refreshMultiselectButton(key);
	}

	$(wrapper).on("click", ".cfs-chip-x", function () {
		const key = $(this).attr("data-key");
		delete filters[key];
		if (dateControls[key]) {
			draftDates[key] = "";
			dateControls[key].set_value("");
		} else setMultiselect(key, []);
		applyAndLoad();
	});
	$(wrapper).on("click", "#cfs-chips-clear", () =>
		$(wrapper).find("#cf-clear-filters").trigger("click")
	);

	/* ── From/To Date: plain native date pickers, appended after the
   multiselects since a date range isn't a discrete list of choices. ── */
	const dateControls = {};
	DATE_FIELDS.forEach(([fieldname, fieldtype, options, label]) => {
		const div = $(`<div></div>`).appendTo($(wrapper).find("#cf-summary-filters"));
		const ctrl = frappe.ui.form.make_control({
			df: { fieldname, fieldtype, options, label },
			parent: div,
			render_input: true,
			only_input: false,
		});
		dateControls[fieldname] = ctrl;
		// ctrl.get_value(), not $(input).val() - the input shows the user's
		// display format (e.g. "01-07-2026" for dd-mm-yyyy), while the backend
		// SQL comparison (`date` >= %s / <= %s) needs the normalised system
		// format (yyyy-mm-dd) Frappe's own date control tracks separately.
		// Reading the raw DOM value sent the display string straight into that
		// comparison, which silently matched nothing.
		// Draft only - nothing is fetched until Apply.
		ctrl.$wrapper.find("input").on("change", function () {
			draftDates[fieldname] = ctrl.get_value();
			updateDirty();
		});
		ctrl.$wrapper.find("input").on("keydown", (e) => {
			if (e.key === "Enter") {
				draftDates[fieldname] = ctrl.get_value();
				applyAndLoad();
			}
		});
	});

	// Copy the draft into the applied state, then fetch once.
	function applyAndLoad() {
		Object.keys(filters).forEach((k) => delete filters[k]);
		Object.assign(filters, draftFilters());
		renderChips();
		updateDirty();
		loadSummary();
	}

	$(wrapper).find("#cf-apply-filters").on("click", applyAndLoad);

	$(wrapper)
		.find("#cf-clear-filters")
		.on("click", () => {
			Object.values(dateControls).forEach((ctrl) => ctrl.set_value(""));
			DATE_FIELDS.forEach(([k]) => {
				draftDates[k] = "";
			});
			MULTISELECT_FIELDS.forEach((f) => setMultiselect(f.key, []));
			applyAndLoad();
		});

	renderChips();
	// First load runs at the end of on_page_load, once every helper below is defined.

	function fmt(v) {
		v = v || 0;
		return v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
	}

	/* ── CSV export - built straight from the data each section was rendered
   with (not scraped from the DOM), so it always contains every row, not
   just whatever page DataTables currently has visible. ── */
	const exportData = { bank: null, asset: null, mis: null, monthly: null };

	function csvCell(v) {
		let s = v == null ? "" : String(v);
		// Block spreadsheet formula injection: text (bank names, category labels
		// come from imported data) starting with = + - @ tab or CR is prefixed
		// with '. Real numbers - including negative debits - stay numeric.
		if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
		return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	}

	function toCSV(headerRow, bodyRows) {
		return [headerRow, ...bodyRows].map((row) => row.map(csvCell).join(",")).join("\r\n");
	}

	function downloadCSV(filename, csvText) {
		const blob = new Blob(["﻿" + csvText], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	}

	$(wrapper).on("click", ".cfs-export-btn", function () {
		const section = $(this).data("section");
		const data = exportData[section];
		if (!data || !data.rows.length) {
			frappe.show_alert({ message: __("Nothing to export yet."), indicator: "orange" });
			return;
		}
		downloadCSV(data.filename, toCSV(data.header, data.rows));
	});

	// Refreshing keeps the old figures visible (dimmed) instead of freezing the
	// whole screen; only the newest response is drawn if Apply is clicked twice.
	let loadSeq = 0;
	function loadSummary() {
		const seq = ++loadSeq;
		const $wrap = $(wrapper).find(".cfs-wrap").addClass("is-loading");
		frappe.call({
			method: "endowments.endowments.cashflow_utils.api.cashflow_summary",
			args: { filters: JSON.stringify(filters) },
			callback: (r) => {
				if (seq !== loadSeq) return;
				$wrap.removeClass("is-loading");
				renderSummary(r.message);
				$(wrapper)
					.find("#cfs-updated")
					.text(__("Updated {0}", [frappe.datetime.now_time().slice(0, 5)]));
			},
			error: () => {
				if (seq !== loadSeq) return;
				$wrap.removeClass("is-loading");
				// Never show stale or zero figures as if they were current.
				const err = `<div class="cfs-state error">${__(
					"Could not load the Cashflow figures."
				)}<br>
				<button type="button" class="cfs-btn cfs-btn-outline cfs-retry">${icon("refresh", 14)} ${__(
					"Retry"
				)}</button></div>`;
				$(wrapper)
					.find("#cf-overall")
					.html(`<div style="grid-column:1/-1" class="cfs-card">${err}</div>`);
				$(wrapper).find("#cf-flow, #cf-bank-summary, #cf-monthly-summary").html("");
				$(wrapper).find("#cfs-updated").text("");
			},
		});
	}
	$(wrapper).on("click", ".cfs-retry", () => loadSummary());

	/* ── Money formatting (same as Cashflow Overview) ── */
	// Compact Indian style for cards: ₹ 33.12 Cr / ₹ 4.50 L / ₹ 12,345
	function money(v, { sign = false } = {}) {
		const n = Number(v) || 0,
			a = Math.abs(n);
		let s;
		if (a >= 1e7)
			s =
				(a / 1e7).toLocaleString("en-IN", {
					maximumFractionDigits: 2,
					minimumFractionDigits: 2,
				}) + " Cr";
		else if (a >= 1e5)
			s =
				(a / 1e5).toLocaleString("en-IN", {
					maximumFractionDigits: 2,
					minimumFractionDigits: 2,
				}) + " L";
		else s = a.toLocaleString("en-IN", { maximumFractionDigits: 0 });
		return (n < 0 ? "−" : sign && n > 0 ? "+" : "") + "₹ " + s;
	}
	// Exact amount, for tooltips and tables.
	const fullMoney = (v) => {
		const n = Number(v) || 0;
		return (
			(n < 0 ? "−" : "") +
			"₹ " +
			Math.abs(n).toLocaleString("en-IN", {
				minimumFractionDigits: 2,
				maximumFractionDigits: 2,
			})
		);
	};
	function axisLabel(v) {
		if (!v) return "0";
		if (v >= 1e7) return `${(+(v / 1e7).toFixed(1)).toLocaleString("en-IN")} Cr`;
		if (v >= 1e5) return `${(+(v / 1e5).toFixed(1)).toLocaleString("en-IN")} L`;
		return v.toLocaleString("en-IN");
	}
	function niceStep(raw) {
		const p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
		const f = raw / p;
		return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
	}

	/* ── DataTables loader (same CDN pattern as Fund Document Upload) ── */
	function loadDataTablesCDN() {
		return new Promise((resolve) => {
			if ($.fn && $.fn.DataTable) {
				resolve();
				return;
			}
			if (!document.getElementById("cfs-dt-css")) {
				$('<link id="cfs-dt-css" rel="stylesheet">')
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

	const _dtInstances = {};

	async function applyDataTable(id, opts) {
		await loadDataTablesCDN();
		if (!$.fn || !$.fn.DataTable) return;
		if (_dtInstances[id]) {
			_dtInstances[id].destroy();
			_dtInstances[id] = null;
		}
		if (!$(wrapper).find("#" + id).length) return;
		_dtInstances[id] = $(wrapper)
			.find("#" + id)
			.DataTable(
				Object.assign(
					{
						pageLength: 10,
						lengthMenu: [
							[10, 25, 50, -1],
							[10, 25, 50, "All"],
						],
						autoWidth: false,
						language: {
							search: "",
							searchPlaceholder: __("Search..."),
							paginate: { first: "«", last: "»", next: "›", previous: "‹" },
						},
						// Belt-and-suspenders: force the active page button's color inline,
						// in case the site theme's own CSS out-specifies our stylesheet.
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
					},
					opts
				)
			);
	}

	/* Month header: "1 - Apr-21" (sequence number, short month, 2-digit year) */
	/* Table header: "Jul 2026". (The CSV keeps monthLabel's "1 - Jul-26" so
   exports still line up with the original APT Summary sheet.) */
	function monthHeader(period) {
		const d = new Date(period);
		return d.toLocaleString("en-IN", { month: "short", year: "numeric" });
	}

	function monthLabel(period, idx) {
		const d = new Date(period);
		const months = [
			"Jan",
			"Feb",
			"Mar",
			"Apr",
			"May",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Oct",
			"Nov",
			"Dec",
		];
		const yy = String(d.getFullYear()).slice(2);
		return `${idx + 1} - ${months[d.getMonth()]}-${yy}`;
	}

	function buildDrillFilters(extraFilters) {
		const out = Object.assign({}, extraFilters);
		if (!out.period) {
			if (filters.from_date && filters.to_date)
				out.date = ["between", [filters.from_date, filters.to_date]];
			else if (filters.from_date) out.date = [">=", filters.from_date];
			else if (filters.to_date) out.date = ["<=", filters.to_date];
		}
		// filters.bank is now a multiselect array (possibly several banks) - a
		// frappe filter needs the "in" operator for that, not a raw array.
		if (filters.bank && filters.bank.length && !out.bank) {
			out.bank = filters.bank.length === 1 ? filters.bank[0] : ["in", filters.bank];
		}
		Object.keys(out).forEach((k) => {
			if (out[k] === "" || out[k] == null) delete out[k];
		});
		return out;
	}

	/* ── Drill-down: inline dialog instead of navigating away ── */
	function drillDown(extraFilters) {
		const listFilters = buildDrillFilters(extraFilters);
		frappe.dom.freeze(__("Loading transactions..."));
		frappe.call({
			method: "frappe.client.get_list",
			args: {
				doctype: "Cashflow",
				filters: listFilters,
				fields: [
					"name",
					"bank",
					"date",
					"particulars",
					"debit_amt",
					"credit_amt",
					"total",
					"asset_nature",
					"category",
					"new_mis",
					"type",
					"duplicate_status",
					"review_status",
				],
				order_by: "date desc",
				limit_page_length: 500,
			},
			callback: (r) => {
				frappe.dom.unfreeze();
				showDrillDownDialog(r.message || [], listFilters);
			},
			error: () => frappe.dom.unfreeze(),
		});
	}

	function showDrillDownDialog(rows, listFilters) {
		const d = new frappe.ui.Dialog({
			title: __("Cashflow Transactions ({0})", [rows.length >= 500 ? "500+" : rows.length]),
			size: "extra-large",
			fields: [{ fieldname: "cfs_drill_area", fieldtype: "HTML" }],
			primary_action_label: __("Open Full List View"),
			// Opens in a new tab rather than frappe.set_route (which would
			// navigate the current tab away from this Summary page) - built as
			// a plain query-string URL (Frappe's own list view already reads
			// filters this way for shareable filtered-list links), since
			// frappe.route_options only lives in this tab's JS memory and a
			// new tab can't see it.
			primary_action: () => {
				const params = new URLSearchParams();
				Object.entries(listFilters).forEach(([k, v]) => {
					params.set(k, typeof v === "string" ? v : JSON.stringify(v));
				});
				window.open(
					`/app/${frappe.router.slug("Cashflow")}?${params.toString()}`,
					"_blank",
					"noopener"
				);
			},
		});

		// Pixel widths sized to the values (DD-MM-YYYY, crore amounts); Particulars
		// takes the rest. See table.cfs-drill-tbl min-width.
		const NUM = ["debit_amt", "credit_amt", "total"];
		const cols = [
			{ key: "date", label: "Date", width: "104px" },
			{ key: "bank", label: "Bank", width: "150px" },
			{ key: "particulars", label: "Particulars", width: "auto" },
			{ key: "debit_amt", label: "Debit", width: "140px" },
			{ key: "credit_amt", label: "Credit", width: "140px" },
			{ key: "total", label: "Total", width: "140px" },
			{ key: "asset_nature", label: "Asset Nature", width: "120px" },
			{ key: "category", label: "Category", width: "140px" },
		];
		const head =
			cols
				.map(
					(c) =>
						`<th${NUM.includes(c.key) ? ' class="cfs-num"' : ""} style="width:${
							c.width
						}">${c.label}</th>`
				)
				.join("") + `<th style="width:44px"></th>`;
		const body = rows
			.map((row) => {
				const cells = cols
					.map((c) => {
						let v = row[c.key];
						if (NUM.includes(c.key)) return `<td class="cfs-num">${fmt(v)}</td>`;
						// shown DD-MM-YYYY, sorted by the ISO date (DataTables reads data-order)
						if (c.key === "date")
							return `<td data-order="${frappe.utils.escape_html(v || "")}">${
								v ? frappe.datetime.str_to_user(v) : ""
							}</td>`;
						if (c.key === "particulars") {
							const full = frappe.utils.escape_html(v || "");
							return `<td class="cfs-particulars-cell" title="${full}">${full}</td>`;
						}
						const text = frappe.utils.escape_html(v != null ? String(v) : "");
						return `<td title="${text}">${text}</td>`;
					})
					.join("");
				// target="_blank" + rel="noopener" opens the record in a new tab,
				// never navigating away from this dialog/page.
				const openCell = `<td><a href="${frappe.utils.get_form_link(
					"Cashflow",
					row.name
				)}" target="_blank" rel="noopener" title="${__("Open")}">${icon(
					"externalLink",
					13
				)}</a></td>`;
				return `<tr>${cells}${openCell}</tr>`;
			})
			.join("");

		const sumDebit = rows.reduce((s, r) => s + (r.debit_amt || 0), 0);
		const sumCredit = rows.reduce((s, r) => s + (r.credit_amt || 0), 0);
		const sumTotal = rows.reduce((s, r) => s + (r.total || 0), 0);
		const totalsCaveat =
			rows.length >= 500
				? ` <span style="color:var(--amber)">(${__("first 500 rows only")})</span>`
				: "";
		const totalsBar = `
		<div class="cfs-drill-totals">
			<div><span class="cfs-drill-totals-lbl">${__(
				"Total Debit"
			)}</span><span class="cfs-drill-totals-val red">${fmt(sumDebit)}</span></div>
			<div><span class="cfs-drill-totals-lbl">${__(
				"Total Credit"
			)}</span><span class="cfs-drill-totals-val green">${fmt(sumCredit)}</span></div>
			<div><span class="cfs-drill-totals-lbl">${__(
				"Net"
			)}</span><span class="cfs-drill-totals-val blue">${fmt(sumTotal)}</span></div>
			<div><span class="cfs-drill-totals-lbl">${__("Rows")}</span><span class="cfs-drill-totals-val">${
			rows.length
		}${totalsCaveat}</span></div>
		</div>`;

		const tableId = "cfs-drill-dialog-tbl";
		const note =
			rows.length >= 500
				? `<div class="cfs-drill-hint">${icon("info", 14)} ${__(
						'Showing the most recent 500 matching rows - totals below are for these 500 rows only. Use "Open Full List View" for the complete set.'
				  )}</div>`
				: "";
		// Fixed layout + a capped Particulars column keep the table from
		// stretching past the dialog's width (raw bank narrations can be 150+
		// characters long) - the horizontal scrollbar on the wrapper below
		// handles anything that still doesn't fit.
		d.fields_dict.cfs_drill_area.$wrapper.html(
			`${note}${totalsBar}<div style="overflow-x:auto;max-width:100%">
			<table class="cfs-tbl cfs-drill-tbl" id="${tableId}" style="width:100%;table-layout:fixed">
				<thead><tr>${head}</tr></thead><tbody>${body}</tbody>
			</table>
		</div>`
		);
		d.$wrapper.addClass("cfs-drill-modal");
		d.show();
		applyDataTable(tableId, {
			pageLength: 10,
			order: [[0, "desc"]],
			scrollX: false,
			autoWidth: false,
		});
	}

	function renderSummary(data) {
		const o = data.overall;
		const esc = (v) => frappe.utils.escape_html(String(v));
		// Debit is stored negative, credit positive (see api.cashflow_summary).
		const moneyIn = o.total_credit || 0,
			moneyOut = Math.abs(o.total_debit || 0),
			net = o.net_cashflow || 0;
		const card = (cls, ico, label, value, title, foot, valCls = "") => `
		<div class="cfs-kpi ${cls}">
			<div class="cfs-kpi-top"><span class="cfs-kpi-ico">${icon(
				ico,
				18
			)}</span><span class="cfs-kpi-lbl">${label}</span></div>
			<div class="cfs-kpi-val ${valCls}" title="${esc(title)}">${value}</div>
			<div class="cfs-kpi-foot">${foot}</div>
		</div>`;
		const netArrow = net > 0 ? "▲ " : net < 0 ? "▼ " : "";
		$(wrapper)
			.find("#cf-overall")
			.html(
				o.transaction_count
					? [
							card(
								"is-net",
								"wallet",
								__("Net cashflow"),
								netArrow + money(net, { sign: true }),
								fullMoney(net),
								net >= 0
									? __("More money in than out")
									: __("More money out than in"),
								net > 0 ? "pos" : net < 0 ? "neg" : ""
							),
							card(
								"is-in",
								"down",
								__("Money in (credit)"),
								money(moneyIn),
								fullMoney(moneyIn),
								__("Credits received")
							),
							card(
								"is-out",
								"up",
								__("Money out (debit)"),
								money(moneyOut),
								fullMoney(moneyOut),
								__("Debits paid")
							),
							card(
								"is-count",
								"list",
								__("Transactions"),
								(o.transaction_count || 0).toLocaleString("en-IN"),
								String(o.transaction_count || 0),
								__("Confirmed duplicates excluded")
							),
					  ].join("")
					: `<div class="cfs-card" style="grid-column:1/-1"><div class="cfs-state">${__(
							"No Cashflow rows match these filters. Try a wider date range or fewer filters."
					  )}</div></div>`
			);

		renderFlow(data.monthly_flow || []);
		renderBankSummary(data.bank_summary);
		renderMonthlyPivot(data.monthly_summary);
	}

	/* ── Monthly cash movement: grouped bars, money in vs money out ── */
	let flowRows = [];
	let flowAsTable = false;
	function renderFlow(rows) {
		flowRows = rows.map((r) => ({
			label: monthHeader(r.period),
			credit: Number(r.credit) || 0,
			debit: Math.abs(Number(r.debit) || 0),
			cnt: r.cnt || 0,
		}));
		drawFlow();
	}
	$(wrapper).on("click", "#cfs-flow-toggle", () => {
		flowAsTable = !flowAsTable;
		$(wrapper)
			.find("#cfs-flow-toggle span")
			.text(flowAsTable ? __("Chart") : __("Table"));
		drawFlow();
	});
	function drawFlow() {
		const $c = $(wrapper).find("#cf-flow");
		const esc = (v) => frappe.utils.escape_html(String(v));
		const rows = flowRows;
		if (!rows.length || rows.every((r) => !r.credit && !r.debit)) {
			$c.html(`<div class="cfs-state">${__("No money moved in this period.")}</div>`);
			return;
		}
		// One-line text summary - also the chart's text alternative.
		const best = rows.reduce(
			(m, r) => (r.credit - r.debit > m.credit - m.debit ? r : m),
			rows[0]
		);
		const worst = rows.reduce(
			(m, r) => (r.credit - r.debit < m.credit - m.debit ? r : m),
			rows[0]
		);
		const summary =
			rows.length > 1
				? __("{0} months. Best month: {1} ({2} net). Weakest: {3} ({4} net).", [
						rows.length,
						esc(best.label),
						money(best.credit - best.debit, { sign: true }),
						esc(worst.label),
						money(worst.credit - worst.debit, { sign: true }),
				  ])
				: __("{0}: {1} in, {2} out.", [
						esc(rows[0].label),
						money(rows[0].credit),
						money(rows[0].debit),
				  ]);

		if (flowAsTable) {
			$c.html(`<div class="cfs-tbl-scroll"><table class="cfs-tbl" style="width:100%"><thead><tr>
			<th>${__("Month")}</th><th class="cfs-r">${__("Money in")}</th><th class="cfs-r">${__(
				"Money out"
			)}</th><th class="cfs-r">${__("Net")}</th><th class="cfs-r">${__(
				"Transactions"
			)}</th></tr></thead><tbody>${rows
				.map((r) => {
					const n = r.credit - r.debit;
					return `<tr><td>${esc(r.label)}</td><td class="cfs-r">${fullMoney(
						r.credit
					)}</td><td class="cfs-r">${fullMoney(r.debit)}</td>
				<td class="cfs-r ${n < 0 ? "cfs-net-neg" : "cfs-net-pos"}">${fullMoney(
						n
					)}</td><td class="cfs-r">${r.cnt.toLocaleString("en-IN")}</td></tr>`;
				})
				.join("")}</tbody></table></div><p class="cfs-flow-summary">${summary}</p>`);
			return;
		}
		const W = 900,
			H = 260,
			L = 64,
			R = 12,
			T = 12,
			B = 30;
		const pw = W - L - R,
			ph = H - T - B;
		const max = Math.max(...rows.map((r) => Math.max(r.credit, r.debit)), 1);
		const step = niceStep(max / 4);
		const top = Math.ceil(max / step) * step;
		const y = (v) => T + ph - (v / top) * ph;
		const gw = pw / rows.length;
		const bw = Math.max(2, Math.min(26, gw * 0.3));
		// Thin out month labels when there are many months (never rotate them).
		const every = Math.max(1, Math.ceil(rows.length / 12));
		const bar = (x, v, cls) => {
			if (v <= 0) return "";
			const h = Math.max(2, (v / top) * ph),
				yy = T + ph - h,
				r = Math.min(4, bw / 2, h);
			return `<path class="${cls}" d="M${x},${T + ph} V${yy + r} Q${x},${yy} ${
				x + r
			},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${T + ph} Z"/>`;
		};
		let grid = "";
		for (let v = 0; v <= top + 1e-6; v += step) {
			grid +=
				`<line class="cfs-flow-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>` +
				`<text class="cfs-flow-axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${esc(
					axisLabel(v)
				)}</text>`;
		}
		let bars = "",
			hits = "",
			labels = "";
		rows.forEach((r, i) => {
			const cx = L + gw * i + gw / 2;
			bars +=
				bar(cx - bw - 1, r.credit, "cfs-flow-in") + bar(cx + 1, r.debit, "cfs-flow-out");
			if (i % every === 0)
				labels += `<text class="cfs-flow-axis" x="${cx}" y="${
					H - 8
				}" text-anchor="middle">${esc(r.label)}</text>`;
			hits += `<rect class="cfs-flow-hit" data-i="${i}" x="${
				L + gw * i
			}" y="${T}" width="${gw}" height="${ph}"/>`;
		});
		$c.html(`
		<div class="cfs-flow-legend"><span><i class="cfs-sw-in"></i>${__(
			"Money in (credit)"
		)}</span><span><i class="cfs-sw-out"></i>${__("Money out (debit)")}</span></div>
		<div class="cfs-flow-plot">
			<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(
			__("Monthly money in and out")
		)}. ${esc(summary.replace(/<[^>]+>/g, ""))}">${grid}${bars}${labels}${hits}</svg>
			<div class="cfs-flow-tip" hidden></div>
		</div>
		<p class="cfs-flow-summary">${summary}</p>`);
		const $tip = $c.find(".cfs-flow-tip");
		$c.find(".cfs-flow-hit")
			.on("mouseenter mousemove", (e) => {
				const r = rows[$(e.currentTarget).data("i")];
				const box = $c.find(".cfs-flow-plot")[0].getBoundingClientRect();
				$c.find(".cfs-flow-hit").removeClass("on");
				$(e.currentTarget).addClass("on");
				$tip.html(
					`<b>${esc(r.label)}</b>
			<div><i class="cfs-sw-in"></i>${__("Money in")}<span>${fullMoney(r.credit)}</span></div>
			<div><i class="cfs-sw-out"></i>${__("Money out")}<span>${fullMoney(r.debit)}</span></div>
			<div class="net">${__("Net")}<span>${fullMoney(r.credit - r.debit)}</span></div>`
				).prop("hidden", false);
				const x = e.clientX - box.left,
					w = $tip.outerWidth();
				$tip.css({ left: Math.min(Math.max(x - w / 2, 0), box.width - w), top: 6 });
			})
			.on("mouseleave", () => {
				$tip.prop("hidden", true);
				$c.find(".cfs-flow-hit").removeClass("on");
			});
	}

	function renderBankSummary(rows) {
		const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
		exportData.bank = {
			filename: "cashflow-bank-summary.csv",
			header: ["Bank", "Debit", "Credit", "Net", "Transactions"],
			rows: rows.map((r) => [
				r.bank || "",
				r.debit || 0,
				r.credit || 0,
				(r.debit || 0) + (r.credit || 0),
				r.cnt || 0,
			]),
		};
		if (!rows.length) {
			$(wrapper)
				.find("#cf-bank-summary")
				.html(`<div class="cfs-state">${__("No bank activity for these filters.")}</div>`);
			return;
		}
		// Share = this bank's money moved (in + out) out of all banks'.
		const volume = (r) => Math.abs(r.debit || 0) + Math.abs(r.credit || 0);
		const totalVol = rows.reduce((s, r) => s + volume(r), 0) || 1;
		const tot = rows.reduce(
			(t, r) => ({
				debit: t.debit + (r.debit || 0),
				credit: t.credit + (r.credit || 0),
				cnt: t.cnt + (r.cnt || 0),
			}),
			{ debit: 0, credit: 0, cnt: 0 }
		);
		const body = rows
			.map((r) => {
				const net = (r.debit || 0) + (r.credit || 0);
				const share = (volume(r) / totalVol) * 100;
				return `<tr class="cfs-drill-row" data-bank="${esc(
					r.bank
				)}" tabindex="0" title="${esc(__("Show transactions for {0}", [r.bank || ""]))}">
			<td>${esc(r.bank)}</td>
			<td class="cfs-r">${fmt(Math.abs(r.debit || 0))}</td>
			<td class="cfs-r">${fmt(r.credit)}</td>
			<td class="cfs-r ${net < 0 ? "cfs-net-neg" : "cfs-net-pos"}" data-order="${net}">${
					net < 0 ? "−" : ""
				}${fmt(Math.abs(net))}</td>
			<td class="cfs-r">${(r.cnt || 0).toLocaleString("en-IN")}</td>
			<td data-order="${share}"><div class="cfs-share"><div class="cfs-share-bar"><span style="width:${share.toFixed(
					1
				)}%"></span></div><span class="cfs-share-pct">${share.toFixed(
					0
				)}%</span></div></td>
		</tr>`;
			})
			.join("");
		const totNet = tot.debit + tot.credit;
		$(wrapper).find("#cf-bank-summary").html(`
		<div class="cfs-tbl-scroll">
			<table class="cfs-tbl" id="cf-bank-summary-tbl" style="width:100%;min-width:720px">
				<thead><tr><th>${__("Bank")}</th><th class="cfs-r">${__(
			"Money out (₹)"
		)}</th><th class="cfs-r">${__("Money in (₹)")}</th><th class="cfs-r">${__("Net (₹)")}</th>
					<th class="cfs-r">${__("Transactions")}</th><th>${__("Share of money moved")}</th></tr></thead>
				<tbody>${body}</tbody>
				<tfoot><tr class="cfs-total-row"><td>${__("Total ({0} banks)", [rows.length])}</td><td>${fmt(
			Math.abs(tot.debit)
		)}</td><td>${fmt(tot.credit)}</td>
					<td>${totNet < 0 ? "−" : ""}${fmt(Math.abs(totNet))}</td><td>${tot.cnt.toLocaleString(
			"en-IN"
		)}</td><td></td></tr></tfoot>
			</table>
		</div>`);
		// Default sort answers "where did most money move?" - largest share first.
		applyDataTable("cf-bank-summary-tbl", { order: [[5, "desc"]] });
		$(wrapper)
			.find("#cf-bank-summary-tbl tbody")
			.off("click keydown")
			.on("click", "tr[data-bank]", function () {
				drillDown({ bank: $(this).attr("data-bank") });
			})
			.on("keydown", "tr[data-bank]", function (e) {
				if (e.key === "Enter") drillDown({ bank: $(this).attr("data-bank") });
			});
	}

	function renderMonthlyPivot(rows) {
		const months = [...new Set(rows.map((r) => r.period))].sort();
		const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
		const UNCLASSIFIED = "(Unclassified)";

		// mis -> sub_cat -> transaction_category -> period -> total
		const tree = {};
		rows.forEach((r) => {
			const mis = r.new_mis || UNCLASSIFIED;
			const sub = r.sub_cat || UNCLASSIFIED;
			const tc = r.transaction_category || UNCLASSIFIED;
			tree[mis] = tree[mis] || {};
			tree[mis][sub] = tree[mis][sub] || {};
			tree[mis][sub][tc] = tree[mis][sub][tc] || {};
			tree[mis][sub][tc][r.period] = (tree[mis][sub][tc][r.period] || 0) + (r.total || 0);
		});
		const sumMonths = (byPeriod) => months.reduce((s, m) => s + (byPeriod[m] || 0), 0);
		const addInto = (acc, byPeriod) => {
			months.forEach((m) => {
				acc[m] = (acc[m] || 0) + (byPeriod[m] || 0);
			});
			return acc;
		};

		// Placeholder/junk classification codes ("0") in the source data sum to
		// zero across the whole range - drop all-zero rows at every level.
		const nonZero = (obj) =>
			Object.keys(obj)
				.filter((k) => sumMonths(obj[k]) !== 0)
				.sort();
		const subTotals = {}; // mis -> sub -> period totals
		const misTotals = {}; // mis -> period totals
		Object.keys(tree).forEach((mis) => {
			subTotals[mis] = {};
			misTotals[mis] = {};
			Object.keys(tree[mis]).forEach((sub) => {
				subTotals[mis][sub] = {};
				Object.values(tree[mis][sub]).forEach((byPeriod) =>
					addInto(subTotals[mis][sub], byPeriod)
				);
				addInto(misTotals[mis], subTotals[mis][sub]);
			});
		});
		// Real categories first, "not classified yet" last.
		const misKeys = nonZero(misTotals).sort(
			(a, b) => (a === UNCLASSIFIED) - (b === UNCLASSIFIED)
		);

		// A blank field shows what is missing at that level, not "(Unclassified)".
		const BLANK = {
			1: [
				__("Not classified yet"),
				__(
					"These Cashflow rows have no New MIS yet - classify them in Needs Review or Bank Statement Upload (step 3)"
				),
			],
			2: [__("No Sub Category"), __("These rows have a New MIS but no Sub Category")],
			3: [
				__("No Transaction Category"),
				__(
					"Bank statement rows have no Transaction Category; only Bulk Pre-Classified files carry one"
				),
			],
		};
		const label = (value, level) =>
			value === UNCLASSIFIED
				? `<span class="cfs-blank" title="${esc(BLANK[level][1])}">${esc(
						BLANK[level][0]
				  )}</span>`
				: esc(value);
		const csvLabel = (value, level) => (value === UNCLASSIFIED ? BLANK[level][0] : value);
		const chip = (n, one, many) =>
			`<span class="cfs-group-count" title="${n} ${n === 1 ? one : many}">${n}</span>`;

		const head =
			`<th>${__("Category")}</th>` +
			months.map((m) => `<th>${monthHeader(m)}</th>`).join("") +
			`<th>${__("Total")}</th>`;
		const cells = (byPeriod, attrs, bold) =>
			months
				.map(
					(m) =>
						`<td data-period="${m}" ${attrs} class="cfs-drill-cell">${
							bold ? "<b>" : ""
						}${fmt(byPeriod[m] || 0)}${bold ? "</b>" : ""}</td>`
				)
				.join("");
		const caret = `<span class="cfs-caret">${icon("chevronRight", 14)}</span>`;

		let body = "";
		const colTotals = {};
		const csvRows = [];

		misKeys.forEach((mis, gi) => {
			const group = `g${gi}`;
			const subs = nonZero(subTotals[mis]);
			const misAttr = `data-new-mis="${esc(mis)}"`;
			const misTotal = sumMonths(misTotals[mis]);
			addInto(colTotals, misTotals[mis]);

			// Level 1 - New MIS. Clicking the name opens its sub categories;
			// clicking an amount drills into the transactions.
			body +=
				`<tr class="cfs-parent-row cfs-group-row" data-group="${group}">` +
				`<td class="cfs-group-toggle" role="button" tabindex="0" aria-expanded="false" title="${__(
					"Show / hide sub categories"
				)}">` +
				`${caret}<span class="cfs-group-name">${label(mis, 1)}</span>${chip(
					subs.length,
					__("sub category"),
					__("sub categories")
				)}</td>` +
				`${cells(misTotals[mis], misAttr)}<td><b>${fmt(misTotal)}</b></td></tr>`;
			csvRows.push([
				csvLabel(mis, 1),
				...months.map((m) => misTotals[mis][m] || 0),
				misTotal,
			]);

			subs.forEach((sub, si) => {
				const subKey = `${group}s${si}`;
				const tcs = nonZero(tree[mis][sub]);
				const subAttr = `${misAttr} data-sub-cat="${esc(sub)}"`;
				const subTotal = sumMonths(subTotals[mis][sub]);

				// Level 2 - Sub Category, itself collapsible into its
				// Transaction Categories (Buy / Sell / ...).
				body +=
					`<tr class="cfs-child-row cfs-sub-row cfs-hidden" data-parent="${group}" data-sub="${subKey}">` +
					`<td class="cfs-sub-toggle cfs-child-label" role="button" tabindex="0" aria-expanded="false" title="${__(
						"Show / hide transaction categories"
					)}">` +
					`${caret}<span class="cfs-group-name">${label(sub, 2)}</span>${chip(
						tcs.length,
						__("transaction category"),
						__("transaction categories")
					)}</td>` +
					`${cells(subTotals[mis][sub], subAttr)}<td>${fmt(subTotal)}</td></tr>`;
				csvRows.push([
					`    ${csvLabel(sub, 2)}`,
					...months.map((m) => subTotals[mis][sub][m] || 0),
					subTotal,
				]);

				// Level 3 - Transaction Category.
				tcs.forEach((tc) => {
					const tcAttr = `${subAttr} data-txn-cat="${esc(tc)}"`;
					const tcTotal = sumMonths(tree[mis][sub][tc]);
					body +=
						`<tr class="cfs-tc-row cfs-hidden" data-parent="${group}" data-sub="${subKey}">` +
						`<td ${tcAttr} class="cfs-drill-cell cfs-tc-label">${label(tc, 3)}</td>` +
						`${cells(tree[mis][sub][tc], tcAttr)}<td>${fmt(tcTotal)}</td></tr>`;
					csvRows.push([
						`        ${csvLabel(tc, 3)}`,
						...months.map((m) => tree[mis][sub][tc][m] || 0),
						tcTotal,
					]);
				});
			});
		});

		const grandTotal = sumMonths(colTotals);
		const colTotalsRow = months
			.map((m) => `<td><b>${fmt(colTotals[m] || 0)}</b></td>`)
			.join("");
		const footer = `<tr class="cfs-parent-row cfs-total-row"><td><b>${__(
			"Grand Total"
		)}</b></td>${colTotalsRow}<td><b>${fmt(grandTotal)}</b></td></tr>`;
		csvRows.push(["Grand Total", ...months.map((m) => colTotals[m] || 0), grandTotal]);

		exportData.monthly = {
			filename: "cashflow-monthly-summary.csv",
			header: ["Row Labels", ...months.map((m, i) => monthLabel(m, i)), "Grand Total"],
			rows: csvRows,
		};

		$(wrapper).find("#cf-monthly-summary").html(`
		<div class="cfs-pivot-bar">
			<div class="cfs-drill-hint">${icon("pointer", 14)} ${__(
			"Click a category to open its breakdown (New MIS › Sub Category › Transaction Category). Click any amount to see the transactions behind it."
		)}</div>
			<div class="cfs-pivot-actions">
				<button type="button" class="cfs-btn cfs-btn-outline" data-pivot="expand">${__(
					"Expand all"
				)}</button>
				<button type="button" class="cfs-btn cfs-btn-outline" data-pivot="collapse">${__(
					"Collapse all"
				)}</button>
			</div>
		</div>
		<div class="cfs-tbl-scroll"><table class="cfs-tbl cfs-pivot" id="cf-monthly-summary-tbl" style="width:100%"><thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot>${footer}</tfoot></table></div>
		${
			misKeys.includes(UNCLASSIFIED)
				? `<div class="cfs-pivot-note">${__(
						'<b>Not classified yet</b> = Cashflow rows with no New MIS. Classify them in <a href="{0}">Cashflow Needs Review</a> or Bank Statement Upload (step 3) and they move into their category here.',
						[frappe.router.make_url(["cashflow-needs-review"])]
				  )}</div>`
				: ""
		}`);

		// No paging: with groups collapsed the table is short, and paging would
		// split a group's rows across pages.
		applyDataTable("cf-monthly-summary-tbl", {
			scrollX: true,
			ordering: false,
			searching: true,
			paging: false,
			info: false,
		});

		const $monthly = $(wrapper).find("#cf-monthly-summary");
		const setSub = ($row, open) => {
			$row.toggleClass("cfs-open", open)
				.find(".cfs-sub-toggle")
				.attr("aria-expanded", open ? "true" : "false");
			$monthly
				.find(`tr.cfs-tc-row[data-sub="${$row.attr("data-sub")}"]`)
				.toggleClass("cfs-hidden", !open);
		};
		const setGroup = ($row, open) => {
			const group = $row.attr("data-group");
			$row.toggleClass("cfs-open", open)
				.find(".cfs-group-toggle")
				.attr("aria-expanded", open ? "true" : "false");
			$monthly
				.find(`tr.cfs-sub-row[data-parent="${group}"]`)
				.toggleClass("cfs-hidden", !open);
			// Closing a group also closes its sub categories.
			if (!open)
				$monthly.find(`tr.cfs-sub-row[data-parent="${group}"]`).each(function () {
					setSub($(this), false);
				});
		};
		$monthly
			.off("click.pivot keydown.pivot")
			.on("click.pivot", ".cfs-group-toggle", function (e) {
				e.stopPropagation();
				const $row = $(this).closest("tr");
				setGroup($row, !$row.hasClass("cfs-open"));
			})
			.on("click.pivot", ".cfs-sub-toggle", function (e) {
				e.stopPropagation();
				const $row = $(this).closest("tr");
				setSub($row, !$row.hasClass("cfs-open"));
			})
			.on("keydown.pivot", ".cfs-group-toggle, .cfs-sub-toggle", function (e) {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					$(this).trigger("click");
				}
			})
			.on("click.pivot", "[data-pivot]", function () {
				const open = $(this).attr("data-pivot") === "expand";
				$monthly.find("tr.cfs-group-row").each(function () {
					setGroup($(this), open);
				});
				if (open)
					$monthly.find("tr.cfs-sub-row").each(function () {
						setSub($(this), true);
					});
			});
		// While searching, show every matching row even inside a collapsed
		// group; clearing the search restores the open/closed state.
		$monthly
			.find("#cf-monthly-summary-tbl")
			.off("search.dt")
			.on("search.dt", function () {
				const dt = _dtInstances["cf-monthly-summary-tbl"];
				const q = dt ? dt.search() : "";
				$monthly.find("table.cfs-pivot").toggleClass("cfs-searching", !!q);
			});

		$(wrapper)
			.find("#cf-monthly-summary-tbl tbody")
			.off("click")
			.on("click", ".cfs-drill-cell", function (e) {
				e.stopPropagation();
				const $t = $(this);
				// "(Unclassified)" is just the display label for a blank field - no
				// real Cashflow row stores that text, so a blank needs Frappe's
				// "is not set" filter instead of a plain equality match. attr() (not
				// data()) keeps values like "0" as text rather than numbers.
				const fieldFilter = (value) =>
					value === UNCLASSIFIED ? ["is", "not set"] : value;
				const df = { new_mis: fieldFilter($t.attr("data-new-mis")) };
				if ($t.attr("data-sub-cat") != null)
					df.sub_cat = fieldFilter($t.attr("data-sub-cat"));
				if ($t.attr("data-txn-cat") != null)
					df.transaction_category = fieldFilter($t.attr("data-txn-cat"));
				if ($t.attr("data-period")) df.period = $t.attr("data-period");
				drillDown(df);
			});
	}

	loadSummary();
};
