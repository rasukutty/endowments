frappe.pages["bank-statement-upload"].on_page_load = function (wrapper) {
	if (!document.getElementById("bsu-poppins-font")) {
		$('<link id="bsu-poppins-font" rel="stylesheet">')
			.attr(
				"href",
				"https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
			)
			.appendTo("head");
	}

	const ICONS = {
		folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
		upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
		bank: '<path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/>',
		check: '<path d="M20 6 9 17l-5-5"/>',
		x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
		edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
		alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
		chevron: '<polyline points="6 9 12 15 18 9"/>',
		filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
		refresh:
			'<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
		arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
		eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>',
		lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
		download:
			'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
	};
	function icon(name, size) {
		size = size || 18;
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
			ICONS[name] || ""
		}</svg>`;
	}

	$('<style id="bsu-layout-override">')
		.text(
			`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="bank-statement-upload"] .page-content, [data-page-route="bank-statement-upload"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`
		)
		.appendTo("head");

	$('<style id="bsu-styles">')
		.text(
			`
  :root {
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
  .bsu-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .bsu-page-header { padding-bottom: 18px; margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .bsu-page-header-icon { width: 42px; height: 42px; border-radius: 50%; background: var(--primary-tint); display: flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }
  .bsu-page-title { font-size: 20px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.3px; }
  .bsu-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  /* Connected-circle stepper, one accent color only (indigo) - matches the
     reference design: circles joined by a thin line, label underneath,
     no separate "done" color, just filled (reached) vs outlined (ahead). */
  .bsu-tabs { display: flex; align-items: flex-start; margin-bottom: calc(var(--gap) + 6px); padding: 4px 24px; }
  .bsu-tab { position: relative; flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; font-size: 11.5px; font-weight: 600; color: var(--ink-500); cursor: default; }
  .bsu-tab:not(:last-child)::after {
    content: ''; position: absolute; top: 15px; left: calc(50% + 16px); right: calc(-50% + 16px);
    height: 1.5px; background: var(--line);
  }
  .bsu-tab.done:not(:last-child)::after, .bsu-tab.active:not(:last-child)::after { background: var(--primary-line); }
  .bsu-tab-num { width: 30px; height: 30px; border-radius: 50%; background: var(--surface); border: 1.5px solid var(--line); color: var(--ink-500); display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700; z-index: 1; }
  .bsu-tab-label { text-align: center; max-width: 110px; line-height: 1.3; }
  .bsu-tab.done { color: var(--ink-700); cursor: pointer; }
  .bsu-tab.done .bsu-tab-num { background: var(--primary-tint); border-color: var(--primary-line); color: var(--primary); }
  .bsu-tab.active { color: var(--ink); }
  .bsu-tab.active .bsu-tab-num { background: var(--primary); border-color: var(--primary); color: #fff; }

  .bsu-panel { display: none; }
  .bsu-panel.active { display: block; }

  .bsu-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  #bsu-tab1-card { overflow: visible; }
  .bsu-card-header { padding: 13px 18px; border-bottom: 1px solid var(--line); background: var(--surface); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .bsu-card-header-icon { color: var(--ink-500); display: flex; align-items: center; }
  .bsu-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .bsu-card-header p { font-size: 11.5px; color: var(--ink-500); margin: 2px 0 0; }
  .bsu-card-header.collapsible { cursor: pointer; justify-content: space-between; }
  .bsu-card-header-left { display: flex; align-items: center; gap: 10px; }
  .bsu-chevron { color: var(--ink-500); display: flex; align-items: center; transition: transform .15s; }
  .bsu-card.collapsed .bsu-chevron { transform: rotate(-90deg); }
  .bsu-card.collapsed .bsu-card-body { display: none; }
  .bsu-card-body { padding: 18px; }

  .bsu-type-toggle { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 18px; }
  .bsu-type-btn { text-align: left; border: 1px solid var(--line); background: var(--surface); border-radius: var(--r); padding: 10px 14px; cursor: pointer; font-size: 12.5px; font-weight: 600; color: var(--ink-700); display: flex; flex-direction: column; gap: 3px; }
  .bsu-type-btn small { font-weight: 400; color: var(--ink-500); font-size: 11px; }
  .bsu-type-btn.active { border-color: var(--primary); background: var(--primary-tint); color: var(--primary); }
  .bsu-type-btn.active small { color: var(--primary); opacity: .8; }

  .bsu-dropzone { width: 100%; box-sizing: border-box; border: 2px dashed var(--line); border-radius: var(--r-lg); background: var(--canvas); padding: 40px 30px; text-align: center; cursor: pointer; transition: all .2s ease; }
  .bsu-dropzone:hover { border-color: var(--primary); background: var(--primary-tint); }
  .bsu-dropzone.dragover { border-color: var(--primary); background: var(--primary-tint); }
  .bsu-dz-icon { color: var(--ink-500); display: inline-flex; margin-bottom: 10px; }
  .bsu-dz-title { font-weight: 600; color: var(--ink); margin-bottom: 4px; }
  .bsu-dz-title span { color: var(--primary); text-decoration: underline; }
  .bsu-dz-sub { font-size: 12px; color: var(--ink-500); margin-bottom: 14px; }
  .bsu-dz-chips { display: flex; justify-content: center; gap: 8px; }
  .bsu-dz-chip { font-size: 10.5px; font-weight: 700; letter-spacing: .3px; color: var(--ink-500); border: 1px solid var(--line); border-radius: 999px; padding: 3px 10px; background: var(--surface); }
  .bsu-file-input { display: none; }
  .bsu-file-picked { margin-top: 10px; }
  .bsu-file-picked-chip {
    display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 600; color: var(--primary);
    background: var(--primary-tint); border: 1px solid var(--primary-line); border-radius: 999px; padding: 6px 14px;
  }
  .bsu-file-picked-chip .bsu-file-picked-tick {
    width: 18px; height: 18px; border-radius: 50%; background: var(--primary); color: #fff;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  }

  .bsu-bank-note { display: flex; align-items: center; gap: 8px; margin-bottom: 18px; font-size: 12.5px; color: var(--ink-500); }
  .bsu-bank-note b { color: var(--ink-700); font-weight: 600; }
  #bsu-bulk-row .bsu-btn { margin-left: auto; flex-shrink: 0; }

  .bsu-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; }
  .bsu-btn:hover:not(:disabled) { background: var(--canvas-alt); border-color: var(--ink-500); }
  .bsu-btn:disabled { opacity: .4; cursor: not-allowed; }
  .bsu-btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; }
  .bsu-btn-primary:hover:not(:disabled) { background: var(--primary-dk); border-color: var(--primary-dk); }

  .bsu-nav-row { display: flex; justify-content: space-between; margin-top: var(--gap); }

  .bsu-stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: var(--gap); }
  #bsu-quantity-stat-row { grid-template-columns: repeat(3, 1fr); }
  .bsu-stat { display: flex; align-items: center; gap: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 14px 16px; box-shadow: var(--sh-sm); }
  .bsu-stat.clickable { cursor: pointer; transition: box-shadow .12s; }
  .bsu-stat.clickable:hover { box-shadow: var(--sh); }
  .bsu-stat.clickable.active { box-shadow: inset 0 0 0 1.5px var(--primary), var(--sh); }
  .bsu-stat-icon { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .bsu-stat.neutral .bsu-stat-icon { background: var(--slate-tint); color: var(--ink-500); }
  .bsu-stat.blue .bsu-stat-icon { background: var(--primary-tint); color: var(--primary); }
  .bsu-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 3px; }
  .bsu-stat-val { font-size: 19px; font-weight: 700; letter-spacing: -.3px; color: var(--ink); }

  .bsu-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 18px; background: var(--surface); border-bottom: 1px solid var(--line); }
  .bsu-toolbar .bsu-selected-count { font-size: 12px; font-weight: 600; color: var(--ink-700); margin-right: 6px; }

  .bsu-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.bsu-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 1000px; }
  table.bsu-tbl thead th { background: var(--canvas-alt); color: var(--ink-700); padding: 10px 12px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; white-space: nowrap; border-bottom: 1px solid var(--line); }
  table.bsu-tbl td { padding: 10px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); vertical-align: top; }
  table.bsu-tbl tbody tr:hover td { background: var(--canvas-alt) !important; }
  .bsu-txn-cell { min-width: 280px; max-width: 400px; white-space: normal; word-break: break-word; }

  .bsu-badge { display: inline-block; padding: 2px 8px; border-radius: var(--r-sm); font-size: 10.5px; font-weight: 600; white-space: nowrap; }
  .bsu-badge-green { background: var(--green-tint); color: var(--green); border: 1px solid var(--green-line); }
  .bsu-badge-amber { background: var(--amber-tint); color: var(--amber); border: 1px solid var(--amber-line); }
  .bsu-badge-grey { background: var(--slate-tint); color: var(--ink-500); border: 1px solid var(--slate-line); }
  .bsu-res-done { font-size: 13.5px; color: var(--ink, #0f1b2d); margin-bottom: 12px; }
  .bsu-res-sub { font-size: 12.5px; color: var(--ink-500, #6b7a90); margin-bottom: 6px; }
  .bsu-res-tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
  .bsu-res-tbl td { padding: 8px 10px; border-top: 1px solid var(--line, #e4e8ee); vertical-align: top; }
  .bsu-res-n { width: 64px; text-align: right; font-weight: 700; font-size: 15px; color: var(--ink, #0f1b2d); font-variant-numeric: tabular-nums; }
  .bsu-res-todo { font-size: 12px; color: var(--ink-500, #6b7a90); margin-top: 2px; }
  .bsu-push-detail { border: 1px solid var(--line); background: var(--canvas-alt); border-radius: 8px; padding: 12px 14px; font-size: 13px; color: var(--ink-700); margin-bottom: 8px; }
  .bsu-push-detail-main { color: var(--ink); margin-bottom: 8px; } .bsu-push-detail-main b { font-size: 15px; }
  .bsu-push-detail-grid { display: grid; grid-template-columns: 1fr auto; gap: 4px 16px; font-size: 12.5px; }
  .bsu-push-detail-grid b { text-align: right; font-weight: 600; color: var(--ink); font-variant-numeric: tabular-nums; }
  .bsu-push-detail-note { margin-top: 8px; font-size: 12px; color: var(--ink-500); }
  button.bsu-via-btn { cursor: pointer; font: inherit; display: inline-flex; align-items: center; gap: 5px; }
  button.bsu-via-btn:hover, button.bsu-via-btn:focus-visible { border-color: var(--primary); color: var(--primary); outline: none; }
  .bsu-via-q { display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; border-radius: 50%;
    border: 1px solid currentColor; font-size: 9px; font-weight: 700; line-height: 1; opacity: .7; }
  .bsu-via-pop { position: fixed; z-index: 1080; width: 300px; max-width: calc(100vw - 16px); background: #fff; color: #3c4a5d;
    border: 1px solid #e4e8ee; border-radius: 10px; box-shadow: 0 12px 32px rgba(15, 27, 45, .16); padding: 12px 14px;
    font-size: 12.5px; line-height: 1.5; text-align: left; white-space: normal; }
  .bsu-via-pop-title { font-weight: 700; color: #0f1b2d; font-size: 13px; margin-bottom: 4px; }
  .bsu-via-pop-conf { margin-top: 8px; padding-top: 8px; border-top: 1px solid #eef1f5; color: #6b7a90; font-size: 12px; }

  .bsu-edit-btn { border: 1px solid var(--line); background: var(--surface); color: var(--ink-500); border-radius: var(--r-sm); width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .bsu-edit-btn:hover { background: var(--canvas-alt); color: var(--ink); border-color: var(--ink-500); }

  input[type="checkbox"].bsu-row-check, #bsu-check-all { accent-color: var(--primary); width: 15px; height: 15px; cursor: pointer; }
  input[type="checkbox"].bsu-qty-row-check, #bsu-qty-check-all { accent-color: var(--primary); width: 15px; height: 15px; cursor: pointer; }
  .bsu-qty-input {
    width: 110px; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--r-sm); padding: 6px 8px;
    font-size: 12.5px; color: var(--ink); background: var(--surface); outline: none; font-family: inherit;
  }
  .bsu-select {
    box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--r-sm); padding: 6px 10px;
    font-size: 12.5px; color: var(--ink); background: var(--surface); outline: none; font-family: inherit; cursor: pointer;
  }
  .bsu-qty-input:focus { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary-tint); }

  .bsu-readonly-banner {
    display: flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 500; color: var(--ink-700);
    background: var(--canvas-alt); border: 1px solid var(--line); border-radius: var(--r-sm); padding: 10px 14px; margin-bottom: var(--gap);
  }

  .bsu-history-modal .modal-dialog { max-width: 98vw !important; width: 98vw !important; margin-left: auto !important; margin-right: auto !important; }
  .bsu-guide-modal .modal-dialog { max-width: 82vw !important; width: 82vw !important; margin-left: auto !important; margin-right: auto !important; }
  .bsu-history-modal .modal-content, .bsu-guide-modal .modal-content { max-height: 88vh; }
  /* The table must use the dialog's full width. Older Frappe (live) caps the
     form containers inside dialogs, which squeezed the table into the middle
     and pushed the Edit & Push column behind a scrollbar. */
  .bsu-history-modal .form-layout, .bsu-history-modal .form-page, .bsu-history-modal .form-section,
  .bsu-history-modal .section-body, .bsu-history-modal .form-column, .bsu-history-modal .frappe-control,
  .bsu-history-modal .bsu-tbl-scroll, .bsu-history-modal .dataTables_wrapper {
    max-width: none !important; width: 100% !important; margin-left: 0 !important; margin-right: 0 !important;
    flex: 1 1 100% !important; }
  .bsu-history-modal .form-section { padding-left: 0 !important; padding-right: 0 !important; }
  .bsu-history-modal .modal-body, .bsu-guide-modal .modal-body { max-height: calc(88vh - 130px); overflow-y: auto; }

  .bsu-view-btn {
    border: 1px solid var(--line); background: var(--surface); color: var(--ink-500); border-radius: var(--r-sm);
    width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
  }
  .bsu-view-btn:hover { background: var(--canvas-alt); color: var(--ink); border-color: var(--ink-500); }
  .bsu-insert-edit-btn { border: 1px solid var(--line); background: var(--surface); color: var(--ink-500); border-radius: var(--r-sm); width: 26px; height: 26px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
  .bsu-insert-edit-btn:hover { background: var(--canvas-alt); color: var(--ink); border-color: var(--ink-500); }
  .bsu-row-actions { display: flex; gap: 6px; }

  .modal-dialog.modal-lg, .modal-dialog.modal-xl { max-width: min(900px, 92vw); }
  .modal-content { background: #fff !important; }
  .bsu-detail-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 4px; }
  .bsu-detail-field { min-width: 0; }
  .bsu-detail-lbl { font-size: 10px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 4px; }
  .bsu-detail-val { font-size: 12.5px; color: var(--ink); font-weight: 600; word-break: break-word; }

  .bsu-card .dataTables_wrapper, .bsu-history-modal .dataTables_wrapper { font-family: inherit; }
  .bsu-card .dataTables_length, .bsu-card .dataTables_filter,
  .bsu-history-modal .dataTables_length, .bsu-history-modal .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--ink-500); }
  .bsu-card .dataTables_filter input, .bsu-card .dataTables_length select,
  .bsu-history-modal .dataTables_filter input, .bsu-history-modal .dataTables_length select {
    border: 1px solid var(--line); border-radius: var(--r-sm); padding: 5px 10px; font-size: 12px; outline: none; background: var(--canvas);
  }
  .bsu-card .dataTables_info, .bsu-card .dataTables_paginate,
  .bsu-history-modal .dataTables_info, .bsu-history-modal .dataTables_paginate { padding: 10px 2px 10px 20px; font-size: 11.5px; color: var(--ink-500); }
  .bsu-card .paginate_button, .bsu-history-modal .paginate_button {
    display: inline-flex !important; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: var(--r-sm); border: 1px solid var(--line) !important; background: var(--surface) !important;
    font-size: 11.5px; color: var(--ink-700) !important; margin: 0 2px; padding: 0 7px !important; cursor: pointer; box-shadow: none !important;
  }
  .bsu-card .paginate_button.current, .bsu-card .paginate_button.current:hover,
  .bsu-history-modal .paginate_button.current, .bsu-history-modal .paginate_button.current:hover {
    background: var(--primary) !important; color: #fff !important; border-color: var(--primary) !important;
  }
  .bsu-card .paginate_button:hover:not(.current), .bsu-card .paginate_button:not(.disabled):hover:not(.current),
  .bsu-history-modal .paginate_button:hover:not(.current), .bsu-history-modal .paginate_button:not(.disabled):hover:not(.current) {
    background: var(--canvas-alt) !important; color: var(--ink-700) !important; border-color: var(--line) !important;
  }

  .bsu-progress { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 18px 22px; margin-bottom: var(--gap); box-shadow: var(--sh-sm); }
  .bsu-progress-top { display: flex; align-items: center; gap: 12px; }
  .bsu-progress-spin { width: 18px; height: 18px; border: 2.5px solid var(--line); border-top-color: var(--primary); border-radius: 50%; animation: bsu-spin .7s linear infinite; }
  .bsu-progress-count { margin-left: auto; font-size: 12.5px; font-weight: 600; color: var(--ink-700); white-space: nowrap; }
  .bsu-progress-bar-track { margin-top: 14px; height: 6px; border-radius: 3px; background: var(--canvas-alt); overflow: hidden; }
  .bsu-progress-bar-fill { height: 100%; background: var(--primary); border-radius: 3px; transition: width .3s ease; width: 0%; }
  .bsu-progress-inline { margin: 14px 0 0; box-shadow: none; padding: 14px 16px; }
  @keyframes bsu-spin { to { transform: rotate(360deg); } }

  .bsu-panel-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.35); z-index: 1060; opacity: 0; transition: opacity .18s ease; display: flex; justify-content: flex-end; }
  .bsu-panel-overlay.open { opacity: 1; }
  .bsu-side-panel { width: min(420px, 100vw); height: 100%; background: var(--surface); box-shadow: -8px 0 32px rgba(15,23,42,.14); display: flex; flex-direction: column; transform: translateX(100%); transition: transform .2s ease; }
  .bsu-panel-overlay.open .bsu-side-panel { transform: translateX(0); }
  .bsu-panel-header { display: flex; align-items: center; gap: 10px; padding: 18px 20px; border-bottom: 1px solid var(--line); }
  .bsu-panel-header-icon { width: 34px; height: 34px; border-radius: 50%; background: var(--primary-tint); color: var(--primary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .bsu-panel-header h3 { font-size: 15px; font-weight: 700; color: var(--ink); margin: 0; flex: 1; }
  .bsu-panel-close { border: none; background: transparent; color: var(--ink-500); cursor: pointer; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; border-radius: var(--r-sm); }
  .bsu-panel-close:hover { background: var(--canvas-alt); color: var(--ink); }
  .bsu-panel-body { flex: 1; overflow-y: auto; padding: 16px 20px 20px; }
  .bsu-field { min-width: 0; margin-bottom: 14px; }
  .bsu-field label { display: block; font-size: 11px; font-weight: 600; color: var(--ink-500); margin-bottom: 5px; }
  .bsu-field input, .bsu-field select, .bsu-field textarea {
    width: 100%; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--r-sm); padding: 7px 10px;
    font-size: 12.5px; color: var(--ink); background: var(--surface); outline: none; font-family: inherit;
  }
  .bsu-field input:focus, .bsu-field select:focus, .bsu-field textarea:focus { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary-tint); }
  .bsu-field textarea { resize: vertical; min-height: 60px; }
  .bsu-panel-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 14px 20px; border-top: 1px solid var(--line); background: var(--canvas-alt); }

  @media (max-width: 1100px) { .bsu-stat-row { grid-template-columns: repeat(2, 1fr); } #bsu-quantity-stat-row { grid-template-columns: repeat(2, 1fr); } }
  @media (max-width: 600px) { .bsu-wrap { padding: 14px 16px 40px; } .bsu-stat-row { grid-template-columns: 1fr; } }
`
		)
		.appendTo("head");

	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "Bank Statement Upload",
		single_column: true,
	});
	page.add_inner_button("Column Guide", () => showColumnGuideDialog());
	page.add_inner_button("Import History", () => showHistoryDialog());
	// Cashflow navigation - the same Actions menu on every Cashflow page
	// (bank-statement-upload, cashflow-needs-review, cashflow-duplicate-review,
	// sync-to-transactions, cashflow-summary, new-mis-map). Keep the lists
	// identical across those files; the current page is skipped.
	(() => {
		const here = "bank-statement-upload";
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
<div class="bsu-wrap">
  <div class="bsu-page-header">
    <div class="bsu-page-header-icon">${icon("upload", 19)}</div>
    <div>
      <h1 class="bsu-page-title">Bank Statement Upload</h1>
      <p class="bsu-page-sub">Upload -> insert into Cashflow -> review & fix unmapped -> push to Transactions.</p>
    </div>
  </div>

  <div class="bsu-tabs" id="bsu-tabs">
    <div class="bsu-tab active" data-tab="1"><span class="bsu-tab-num">1</span><span class="bsu-tab-label">Upload</span></div>
    <div class="bsu-tab" data-tab="2"><span class="bsu-tab-num">2</span><span class="bsu-tab-label">Insert into Cashflow</span></div>
    <div class="bsu-tab" data-tab="3"><span class="bsu-tab-num">3</span><span class="bsu-tab-label">Review & fix unmapped</span></div>
    <div class="bsu-tab" data-tab="4"><span class="bsu-tab-num">4</span><span class="bsu-tab-label">Quantity</span></div>
    <div class="bsu-tab" data-tab="5"><span class="bsu-tab-num">5</span><span class="bsu-tab-label">Push to Transactions</span></div>
  </div>

  <!-- Tab 1: Upload -->
  <div class="bsu-panel active" id="bsu-panel-1">
    <div class="bsu-card" id="bsu-tab1-card">
      <div class="bsu-card-header">
        <div class="bsu-card-header-icon">${icon("folder", 15)}</div>
        <div><h3>Upload</h3></div>
      </div>
      <div class="bsu-card-body">
        <div class="bsu-type-toggle" id="bsu-type-toggle">
          <button class="bsu-type-btn active" data-type="bank_statement">${icon(
				"bank",
				14
			)} Bank Statement<small>Raw export - auto-mapped by ISIN/keyword rules</small></button>
          <button class="bsu-type-btn" data-type="bulk">${icon(
				"upload",
				14
			)} Bulk Pre-Classified Excel<small>Already has Bank + full classification per row</small></button>
        </div>
        <div class="bsu-bank-note" id="bsu-bank-row">
          ${icon("bank", 14)}
          <span>${__(
				"The bank for each row is taken from its <b>Account Number</b>, matched to the Account Number on <b>Cashflow Bank</b>. One file can hold several accounts."
			)}</span>
        </div>
        <div class="bsu-bank-note" id="bsu-bulk-row" style="display:none">
          ${icon("download", 14)}
          <span>${__(
				"Use the sample template so the columns match: fill the <b>APT Cash Flow</b> sheet; Bank and Date are required, Debit is negative."
			)}</span>
          <button class="bsu-btn" id="bsu-bulk-template" type="button">${icon(
				"download",
				14
			)} ${__("Download sample template")}</button>
        </div>
        <div class="bsu-dropzone" id="bsu-dropzone">
          <div class="bsu-dz-icon">${icon("folder", 36)}</div>
          <div class="bsu-dz-title"><span>Click to select a file</span> or drag and drop here</div>
          <div class="bsu-dz-sub" id="bsu-dz-sub">Each row is auto-mapped by extracting the ISIN and matching it against historical Transactions, plus keyword rules as a fallback.</div>
          <div class="bsu-dz-chips" id="bsu-dz-chips">
            <span class="bsu-dz-chip">XLSX</span><span class="bsu-dz-chip">XLS</span>
            <span class="bsu-dz-chip">CSV</span><span class="bsu-dz-chip">PDF</span>
          </div>
          <input type="file" id="bsu-file-input" class="bsu-file-input" accept=".xlsx,.xls,.csv,.pdf">
        </div>
        <div class="bsu-file-picked" id="bsu-file-picked"></div>
      </div>
    </div>

    <div class="bsu-nav-row">
      <span></span>
      <button class="bsu-btn bsu-btn-primary" id="bsu-tab1-next" disabled>${__("Next")} ${icon(
		"arrowRight",
		14
	)}</button>
    </div>
  </div>

  <!-- Tab 2: Insert into Cashflow -->
  <div class="bsu-panel" id="bsu-panel-2">
    <div class="bsu-progress" id="bsu-insert-progress">
      <div class="bsu-progress-top">
        <div class="bsu-progress-spin"></div>
        <div id="bsu-insert-progress-label">Parsing and inserting into Cashflow...</div>
        <div class="bsu-progress-count" id="bsu-insert-progress-count"></div>
      </div>
      <div class="bsu-progress-bar-track"><div class="bsu-progress-bar-fill" id="bsu-insert-progress-bar"></div></div>
    </div>
    <div class="bsu-stat-row" id="bsu-insert-stat-row" style="display:none"></div>
    <div class="bsu-card" id="bsu-insert-tbl-card" style="display:none">
      <div class="bsu-toolbar">
        <span style="font-size:12px;font-weight:600;color:var(--ink-700)" id="bsu-insert-tbl-title">${__(
			"All rows"
		)}</span>
        <span class="bsu-selected-count" id="bsu-insert-selected-count">0 selected</span>
        <button class="bsu-btn" id="bsu-insert-bulk-edit" disabled>${icon("edit", 14)} ${__(
		"Bulk Edit"
	)}</button>
        <select class="bsu-select" id="bsu-insert-bank-filter" style="min-width:160px">
          <option value="">${__("All Banks")}</option>
        </select>
        <span style="flex:1"></span>
      </div>
      <div class="bsu-card-body" style="padding-top:14px">
        <div class="bsu-tbl-scroll">
          <table class="bsu-tbl" id="bsu-insert-tbl" style="width:100%">
            <thead><tr>
              <th><input type="checkbox" id="bsu-insert-check-all" autocomplete="off"></th>
              <th>Bank</th><th>Date</th><th>Particulars</th>
              <th>Debit</th><th>Credit</th><th>ISIN</th>
              <th>New MIS / Sub-Cat</th><th>Status</th><th>Matched Via</th><th>Conf.</th><th></th>
            </tr></thead>
            <tbody id="bsu-insert-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
    <div class="bsu-nav-row">
      <button class="bsu-btn" id="bsu-tab2-back">${icon("arrowLeft", 14)} ${__("Back")}</button>
      <button class="bsu-btn bsu-btn-primary" id="bsu-tab2-next" disabled>${__("Next")} ${icon(
		"arrowRight",
		14
	)}</button>
    </div>
  </div>

  <!-- Tab 3: Review & fix unmapped -->
  <div class="bsu-panel" id="bsu-panel-3">
    <div class="bsu-readonly-banner" id="bsu-readonly-banner" style="display:none">${icon(
		"lock",
		14
	)} ${__("This batch has already been fully pushed to Transaction - showing read-only.")}</div>
    <div class="bsu-stat-row" id="bsu-review-stat-row"></div>
    <div class="bsu-card">
      <div class="bsu-toolbar">
        <span class="bsu-selected-count" id="bsu-selected-count">0 selected</span>
        <button class="bsu-btn" id="bsu-bulk-edit" disabled>${icon("edit", 14)} Bulk Edit</button>
        <select class="bsu-select" id="bsu-review-bank-filter" style="min-width:160px">
          <option value="">${__("All Banks")}</option>
        </select>
        <span style="flex:1"></span>
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--ink-700)">
          <input type="checkbox" id="bsu-only-unmapped" checked> ${__("Only Unmapped")}
        </label>
        <button class="bsu-btn" id="bsu-review-refresh">${icon("refresh", 14)} Refresh</button>
      </div>
      <div class="bsu-card-body" style="padding-top:14px">
        <div class="bsu-tbl-scroll">
          <table class="bsu-tbl" id="bsu-tbl" style="width:100%">
            <thead><tr>
              <th><input type="checkbox" id="bsu-check-all"></th>
              <th>Bank</th><th>Date</th><th>Particulars</th>
              <th>Debit</th><th>Credit</th><th>ISIN</th>
              <th>New MIS / Sub-Cat</th><th>Status</th><th>Matched Via</th><th>Conf.</th><th></th>
            </tr></thead>
            <tbody id="bsu-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
    <div class="bsu-nav-row">
      <button class="bsu-btn" id="bsu-tab3-back">${icon("arrowLeft", 14)} ${__("Back")}</button>
      <button class="bsu-btn bsu-btn-primary" id="bsu-tab3-next">${__("Next")} ${icon(
		"arrowRight",
		14
	)}</button>
    </div>
  </div>

  <!-- Tab 4: Quantity (optional - nothing in the source file or the
       matching pipeline ever supplies this, so it's always entered by
       hand here, one at a time, in bulk, or via a downloaded/re-uploaded
       template) -->
  <div class="bsu-panel" id="bsu-panel-4">
    <div class="bsu-stat-row" id="bsu-quantity-stat-row"></div>
    <div class="bsu-card">
      <div class="bsu-toolbar">
        <span class="bsu-selected-count" id="bsu-qty-selected-count">0 selected</span>
        <button class="bsu-btn" id="bsu-qty-bulk-edit" disabled>${icon(
			"edit",
			14
		)} Bulk Edit Quantity</button>
        <select class="bsu-select" id="bsu-qty-bank-filter" style="min-width:160px">
          <option value="">${__("All Banks")}</option>
        </select>
        <span style="flex:1"></span>
        <button class="bsu-btn" id="bsu-qty-download-template">${icon(
			"download",
			14
		)} Download Template</button>
        <button class="bsu-btn" id="bsu-qty-upload-template">${icon(
			"upload",
			14
		)} Upload Filled Template</button>
        <button class="bsu-btn" id="bsu-qty-refresh">${icon("refresh", 14)} Refresh</button>
      </div>
      <div class="bsu-card-body" style="padding-top:14px">
        <div class="bsu-tbl-scroll">
          <table class="bsu-tbl" id="bsu-qty-tbl" style="width:100%">
            <thead><tr>
              <th><input type="checkbox" id="bsu-qty-check-all" autocomplete="off"></th>
              <th>Bank</th><th>Date</th><th>Particulars</th>
              <th>Debit</th><th>Credit</th><th>ISIN</th><th>Quantity</th>
            </tr></thead>
            <tbody id="bsu-qty-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
    <div class="bsu-nav-row">
      <button class="bsu-btn" id="bsu-tab4-back">${icon("arrowLeft", 14)} ${__("Back")}</button>
      <span style="flex:1"></span>
      <button class="bsu-btn" id="bsu-tab4-skip">${__("Skip")}</button>
      <button class="bsu-btn bsu-btn-primary" id="bsu-tab4-next">${__("Next")} ${icon(
		"arrowRight",
		14
	)}</button>
    </div>
  </div>

  <!-- Tab 5: Push to Transactions -->
  <div class="bsu-panel" id="bsu-panel-5">
    <div class="bsu-stat-row" id="bsu-push-stat-row"></div>
    <div class="bsu-card" id="bsu-legs-card">
      <div class="bsu-card-header collapsible" id="bsu-legs-toggle" role="button" tabindex="0" aria-expanded="true" title="${__(
			"Show / hide"
		)}">
        <div class="bsu-card-header-left">
          <div class="bsu-card-header-icon">${icon("eye", 15)}</div>
          <div><h3>${__("Transactions that will be created")}</h3><p>${__(
		"Check these before pushing - nothing is saved until you press Push."
	)}</p></div>
        </div>
        <div class="bsu-chevron">${icon("chevron", 16)}</div>
      </div>
      <div class="bsu-card-body" id="bsu-legs-preview"></div>
    </div>
    <div class="bsu-card">
      <div class="bsu-card-header">
        <div class="bsu-card-header-icon">${icon("upload", 15)}</div>
        <div><h3>Push to Transactions</h3><p>${__(
			"Creates the Transactions shown above for every pending row in this batch: 2 per investment (security + bank account), 1 per expense. Rows on hold are left pending until fixed."
		)}</p></div>
      </div>
      <div class="bsu-card-body">
        <button class="bsu-btn bsu-btn-primary" id="bsu-push-batch">${icon(
			"upload",
			14
		)} Push This Batch to Transactions</button>
        <div class="bsu-progress bsu-progress-inline" id="bsu-push-progress" style="display:none">
          <div class="bsu-progress-top">
            <div class="bsu-progress-spin"></div>
            <div id="bsu-push-progress-label">Pushing to Transaction...</div>
            <div class="bsu-progress-count" id="bsu-push-progress-count"></div>
          </div>
          <div class="bsu-progress-bar-track"><div class="bsu-progress-bar-fill" id="bsu-push-progress-bar"></div></div>
        </div>
      </div>
    </div>
    <div class="bsu-card" id="bsu-push-dup-card" style="display:none">
      <div class="bsu-card-header">
        <div class="bsu-card-header-icon">${icon("alert", 15)}</div>
        <div><h3>${__("Duplicate Rows Found")}</h3><p>${__(
		"These rows have the same Bank + Date + Debit + Credit as a Cashflow row already pushed earlier, so they were skipped."
	)}</p></div>
      </div>
      <div class="bsu-card-body">
        <div class="bsu-tbl-scroll">
          <table class="bsu-tbl" id="bsu-push-dup-tbl" style="width:100%">
            <thead><tr><th>ID</th><th>Bank</th><th>Date</th><th>Particulars</th><th>Debit</th><th>Credit</th><th>Status</th></tr></thead>
            <tbody id="bsu-push-dup-tbody"></tbody>
          </table>
        </div>
        <button class="bsu-btn" id="bsu-push-dup-review-btn" style="margin-top:12px">${icon(
			"arrowRight",
			14
		)} ${__("Review in Duplicate Review")}</button>
      </div>
    </div>
    <div class="bsu-nav-row">
      <button class="bsu-btn" id="bsu-tab5-back">${icon("arrowLeft", 14)} ${__("Back")}</button>
      <button class="bsu-btn bsu-btn-primary" id="bsu-tab5-done">${icon("check", 14)} ${__(
		"Done"
	)}</button>
    </div>
  </div>
</div>
`);

	let uploadType = "bank_statement";
	let selectedFile = null;
	let currentImportName = null;
	let rowsByName = {};
	let selected = new Set();
	let _dt = null;
	let maxTabReached = 1;
	// Set when resuming a past import from Import History whose rows are all
	// already pushed to Transaction - nothing left to fix or push, so Tab 3 is
	// shown as a read-only record instead of an editable worklist.
	let viewOnlyBatch = false;

	function fmt(v) {
		v = v || 0;
		return v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
	}
	function statCard(cls, iconName, label, value) {
		return `<div class="bsu-stat ${cls}">
		<div class="bsu-stat-icon">${icon(iconName, 17)}</div>
		<div><div class="bsu-stat-lbl">${label}</div><div class="bsu-stat-val">${value}</div></div>
	</div>`;
	}

	/* ── Tab navigation ── */
	function goToTab(n) {
		$(wrapper).find(".bsu-panel").removeClass("active");
		$(wrapper).find(`#bsu-panel-${n}`).addClass("active");
		if (n > maxTabReached) maxTabReached = n;
		$(wrapper)
			.find(".bsu-tab")
			.each(function () {
				const t = parseInt($(this).data("tab"), 10);
				$(this).removeClass("active done");
				if (t === n) $(this).addClass("active");
				else if (t < maxTabReached) $(this).addClass("done");
			});
		window.scrollTo({ top: 0, behavior: "smooth" });
	}
	$(wrapper).on("click", ".bsu-tab.done", function () {
		const t = parseInt($(this).data("tab"), 10);
		goToTab(t);
		if (t === 3) loadReviewRows();
		if (t === 4) loadQuantityRows();
		if (t === 5) loadPushStats();
	});

	/* ── Tab 1: upload ── */
	$(wrapper)
		.find(".bsu-type-btn")
		.on("click", function () {
			uploadType = $(this).data("type");
			$(wrapper).find(".bsu-type-btn").removeClass("active");
			$(this).addClass("active");
			if (uploadType === "bulk") {
				$(wrapper).find("#bsu-bank-row").hide();
				$(wrapper).find("#bsu-bulk-row").css("display", "flex");
				$(wrapper)
					.find("#bsu-dz-sub")
					.text(
						"Already-classified file with Bank + Asset Nature/Category/New MIS/... per row - read straight through, no matching."
					);
				$(wrapper)
					.find("#bsu-dz-chips")
					.html(
						'<span class="bsu-dz-chip">XLSX</span><span class="bsu-dz-chip">XLS</span><span class="bsu-dz-chip">CSV</span>'
					);
				$(wrapper).find("#bsu-file-input").attr("accept", ".xlsx,.xls,.csv");
			} else {
				$(wrapper).find("#bsu-bank-row").show();
				$(wrapper).find("#bsu-bulk-row").hide();
				$(wrapper)
					.find("#bsu-dz-sub")
					.text(
						"Each row is auto-mapped by extracting the ISIN and matching it against historical Transactions, plus keyword rules as a fallback."
					);
				$(wrapper)
					.find("#bsu-dz-chips")
					.html(
						'<span class="bsu-dz-chip">XLSX</span><span class="bsu-dz-chip">XLS</span><span class="bsu-dz-chip">CSV</span><span class="bsu-dz-chip">PDF</span>'
					);
				$(wrapper).find("#bsu-file-input").attr("accept", ".xlsx,.xls,.csv,.pdf");
			}
		});

	$(wrapper)
		.find("#bsu-bulk-template")
		.on("click", () => {
			window.open(
				"/api/method/endowments.endowments.cashflow_utils.bank_statement_matching.download_bulk_template"
			);
		});

	const dz = document.getElementById("bsu-dropzone");
	$(wrapper)
		.find("#bsu-dropzone")
		.on("click", (e) => {
			if (e.target.id !== "bsu-file-input")
				document.getElementById("bsu-file-input").click();
		});
	$(wrapper)
		.find("#bsu-file-input")
		.on("change", function () {
			if (this.files.length) pickFile(this.files[0]);
		});
	dz.addEventListener("dragover", (e) => {
		e.preventDefault();
		$(dz).addClass("dragover");
	});
	dz.addEventListener("dragleave", () => $(dz).removeClass("dragover"));
	dz.addEventListener("drop", (e) => {
		e.preventDefault();
		$(dz).removeClass("dragover");
		if (e.dataTransfer.files.length) pickFile(e.dataTransfer.files[0]);
	});

	function pickFile(file) {
		selectedFile = file;
		$(wrapper).find("#bsu-file-picked").html(`
		<span class="bsu-file-picked-chip">
			<span class="bsu-file-picked-tick">${icon("check", 11)}</span>
			${frappe.utils.escape_html(file.name)} (${(file.size / 1024).toFixed(0)} KB)
		</span>
	`);
		$(wrapper).find("#bsu-tab1-next").prop("disabled", false);
	}

	$(wrapper)
		.find("#bsu-tab1-next")
		.on("click", async () => {
			if (!selectedFile) return;
			frappe.dom.freeze(__("Uploading..."));
			const fd = new FormData();
			fd.append("file", selectedFile, selectedFile.name);
			fd.append("is_private", "1");
			try {
				const resp = await fetch("/api/method/upload_file", {
					method: "POST",
					headers: { "X-Frappe-CSRF-Token": frappe.csrf_token },
					body: fd,
				});
				const result = await resp.json();
				const fileUrl = result.message?.file_url;
				frappe.dom.unfreeze();
				if (!fileUrl) {
					frappe.msgprint(__("Upload failed."));
					return;
				}
				startImport(fileUrl, selectedFile.name);
			} catch (e) {
				frappe.dom.unfreeze();
				frappe.msgprint(__("Upload failed: {0}", [e.message]));
			}
		});

	/* ── Tab 2: insert into Cashflow ── */
	function startImport(file_url, file_name) {
		viewOnlyBatch = false;
		goToTab(2);
		$(wrapper).find("#bsu-insert-progress").show();
		$(wrapper).find("#bsu-insert-stat-row").hide();
		$(wrapper).find("#bsu-tab2-next").prop("disabled", true);

		const method =
			uploadType === "bulk"
				? "endowments.endowments.cashflow_utils.bank_statement_matching.start_bulk_excel_import"
				: "endowments.endowments.cashflow_utils.bank_statement_matching.start_bank_statement_import";
		const args =
			uploadType === "bulk"
				? { file_url, title: file_name }
				: { file_url, title: file_name };

		frappe.call({
			method,
			args,
			callback: (r) => {
				if (!r.message) return;
				currentImportName = r.message.import_name;
				pollInsertStatus();
			},
			// e.g. account numbers not set on any Cashflow Bank: nothing was
			// imported, so return to the upload step to fix and retry.
			error: () => {
				$(wrapper).find("#bsu-insert-progress").hide();
				goToTab(1);
			},
		});
	}

	function pollInsertStatus() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_status",
			args: { import_name: currentImportName },
			callback: (r) => {
				const s = r.message;
				if (!s) return;
				if (s.status === "Processing") {
					const expected = s.expected_rows || 0;
					const processed = s.processed_rows || 0;
					const pct = expected
						? Math.min(100, Math.round((processed / expected) * 100))
						: 0;
					$(wrapper)
						.find("#bsu-insert-progress-count")
						.text(expected ? __("{0} of {1} rows", [processed, expected]) : "");
					$(wrapper).find("#bsu-insert-progress-bar").css("width", `${pct}%`);
					setTimeout(pollInsertStatus, 2000);
					return;
				}
				$(wrapper).find("#bsu-insert-progress-bar").css("width", "100%");
				$(wrapper).find("#bsu-insert-progress").hide();
				$(wrapper)
					.find("#bsu-insert-stat-row")
					.show()
					.html(
						[
							clickableStatCard(
								"all",
								"neutral",
								"folder",
								"Total Rows",
								s.total_rows
							),
							clickableStatCard(
								"mapped",
								"neutral",
								"check",
								"Mapped",
								s.mapped_count
							),
							clickableStatCard(
								"unmapped",
								"blue",
								"alert",
								"Unmapped",
								s.unmapped_count
							),
							statCard("neutral", "bank", "Total Amount", fmt(s.total_amount)),
						].join("")
					);
				$(wrapper).find("#bsu-tab2-next").prop("disabled", false);
				loadInsertRows("all");
			},
		});
	}

	function clickableStatCard(key, cls, iconName, label, value) {
		return `<div class="bsu-stat clickable ${cls}" data-key="${key}">
		<div class="bsu-stat-icon">${icon(iconName, 17)}</div>
		<div><div class="bsu-stat-lbl">${label}</div><div class="bsu-stat-val">${value}</div></div>
	</div>`;
	}

	const INSERT_TBL_TITLES = {
		all: __("All rows"),
		mapped: __("Mapped rows"),
		unmapped: __("Unmapped rows"),
	};
	let _dtInsert = null;

	function loadInsertRows(key) {
		$(wrapper).find("#bsu-insert-stat-row .bsu-stat.clickable").removeClass("active");
		$(wrapper).find(`#bsu-insert-stat-row .bsu-stat[data-key="${key}"]`).addClass("active");
		$(wrapper)
			.find("#bsu-insert-tbl-title")
			.text(INSERT_TBL_TITLES[key] || INSERT_TBL_TITLES.all);

		const args = { import_name: currentImportName, page_length: 2000 };
		if (key === "mapped") args.mapping_status = "Mapped";
		else if (key === "unmapped") args.mapping_status = "Unmapped";

		frappe.dom.freeze(__("Loading..."));
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_rows",
			args,
			callback: (r) => {
				frappe.dom.unfreeze();
				if (!r.message) return;
				renderInsertRows(r.message.rows || []);
			},
			error: () => frappe.dom.unfreeze(),
		});
	}

	let insertRowsByName = {};
	let insertSelected = new Set();

	async function renderInsertRows(rows) {
		insertRowsByName = {};
		rows.forEach((r) => {
			insertRowsByName[r.name] = r;
		});
		insertSelected.clear();
		updateInsertToolbar();
		populateInsertBankFilter(rows);

		$(wrapper).find("#bsu-insert-tbl-card").show();
		// Destroy BEFORE writing the new tbody HTML - DataTables' .destroy()
		// restores whatever HTML existed at the table's very first init, not
		// whatever was most recently set, so destroying after setting new rows
		// silently discards them the moment it re-initializes (see the same
		// fix/note on renderQuantityRows).
		await loadDataTablesCDN();
		if (_dtInsert) {
			_dtInsert.destroy();
			_dtInsert = null;
		}

		const tbody = $(wrapper).find("#bsu-insert-tbody");
		tbody.html(
			rows
				.map(
					(row) => `
		<tr>
			<td><input type="checkbox" class="bsu-insert-row-check" data-name="${
				row.name
			}" autocomplete="off"></td>
			<td>${row.bank || ""}</td>
			<td>${row.date || ""}</td>
			<td class="bsu-txn-cell">${frappe.utils.escape_html(row.particulars || "(no particulars)")}</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${row.isin || "—"}</td>
			<td>${row.new_mis || "—"}${row.sub_cat ? ` / ${frappe.utils.escape_html(row.sub_cat)}` : ""}</td>
			<td>${statusBadge(row.mapping_status)}</td>
			<td>${matchedBadge(row.matched_via)}</td>
			<td>${confBadge(row.confidence)}</td>
			<td><div class="bsu-row-actions">
				<button class="bsu-insert-edit-btn" data-name="${row.name}" title="${__(
						"Edit classification"
					)}">${icon("edit", 14)}</button>
				<button class="bsu-view-btn" data-name="${row.name}" title="${__("View")}">${icon(
						"eye",
						14
					)}</button>
			</div></td>
		</tr>
	`
				)
				.join("")
		);

		if ($.fn && $.fn.DataTable) {
			_dtInsert = $(wrapper)
				.find("#bsu-insert-tbl")
				.DataTable({
					pageLength: 25,
					lengthMenu: [
						[10, 25, 50, -1],
						[10, 25, 50, "All"],
					],
					autoWidth: false,
					order: [],
					columnDefs: [{ orderable: false, targets: [0, 3, 7, 11] }],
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
								background: "#4f46e5",
								color: "#fff",
								"border-color": "#4f46e5",
							});
					},
				});
		}
		$(wrapper).find("#bsu-insert-check-all").prop("checked", false);
	}

	function populateInsertBankFilter(rows) {
		const banks = Array.from(new Set(rows.map((r) => r.bank).filter(Boolean))).sort();
		const $sel = $(wrapper).find("#bsu-insert-bank-filter");
		const current = $sel.val();
		$sel.html(
			`<option value="">${__("All Banks")}</option>` +
				banks
					.map(
						(b) =>
							`<option value="${frappe.utils.escape_html(
								b
							)}">${frappe.utils.escape_html(b)}</option>`
					)
					.join("")
		);
		if (banks.includes(current)) $sel.val(current);
	}

	$(wrapper)
		.find("#bsu-insert-bank-filter")
		.on("change", function () {
			if (_dtInsert)
				_dtInsert
					.column(1)
					.search(
						this.value ? `^${$.fn.dataTable.util.escapeRegex(this.value)}$` : "",
						true,
						false
					)
					.draw();
		});

	$(wrapper).on("change", ".bsu-insert-row-check", function () {
		const name = $(this).data("name");
		if (this.checked) insertSelected.add(name);
		else insertSelected.delete(name);
		updateInsertToolbar();
	});
	$(wrapper)
		.find("#bsu-insert-check-all")
		.on("change", function () {
			const checked = this.checked;
			// Only (de)select rows the current filter/search/page actually shows -
			// :visible on a DataTables cell only reflects the active page, so this
			// reads the filtered row set straight from the table API instead.
			const visibleNames = _dtInsert
				? _dtInsert
						.rows({ search: "applied" })
						.nodes()
						.to$()
						.find(".bsu-insert-row-check")
						.map(function () {
							return $(this).data("name");
						})
						.get()
				: Object.keys(insertRowsByName);
			$(wrapper)
				.find(".bsu-insert-row-check")
				.each(function () {
					if (visibleNames.includes($(this).data("name")))
						$(this).prop("checked", checked).trigger("change");
				});
		});

	function updateInsertToolbar() {
		const n = insertSelected.size;
		$(wrapper)
			.find("#bsu-insert-selected-count")
			.text(`${n} ${__("selected")}`);
		$(wrapper)
			.find("#bsu-insert-bulk-edit")
			.prop("disabled", n === 0);
	}

	$(wrapper)
		.find("#bsu-insert-bulk-edit")
		.on("click", async function () {
			const names = Array.from(insertSelected);
			if (!names.length) return;
			const fieldsHtml = await buildClassificationFields({}, true);
			openPanel({
				title: __("Bulk Edit ({0} selected)", [names.length]),
				fieldsHtml,
				onSave: (values, close, fail) => {
					const nonEmpty = Object.fromEntries(
						Object.entries(values).filter(([, v]) => v)
					);
					if (!Object.keys(nonEmpty).length) {
						frappe.msgprint(__("Set at least one field before applying."));
						fail();
						return;
					}
					frappe.call({
						method: "endowments.endowments.cashflow_utils.bank_statement_matching.bulk_update_import_rows",
						args: { names: JSON.stringify(names), values: JSON.stringify(nonEmpty) },
						callback: () => {
							frappe.show_alert({ message: __("Saved"), indicator: "green" });
							close();
							loadInsertRows("all");
						},
						error: fail,
					});
				},
			});
		});

	$(wrapper).on("click", ".bsu-view-btn", function (e) {
		e.stopPropagation();
		showInsertRowDetailDialog(insertRowsByName[$(this).data("name")]);
	});

	$(wrapper).on("click", ".bsu-insert-edit-btn", async function (e) {
		e.stopPropagation();
		const row = insertRowsByName[$(this).data("name")];
		if (!row) return;
		const fieldsHtml = await buildClassificationFields(row, false);
		openPanel({
			title: __("Edit {0}", [row.name]),
			fieldsHtml,
			onSave: (values, close, fail) => {
				frappe.call({
					method: "endowments.endowments.cashflow_utils.bank_statement_matching.update_import_row",
					args: { name: row.name, values: JSON.stringify(values) },
					callback: () => {
						frappe.show_alert({ message: __("Saved"), indicator: "green" });
						close();
						const activeKey =
							$(wrapper)
								.find("#bsu-insert-stat-row .bsu-stat.clickable.active")
								.data("key") || "all";
						loadInsertRows(activeKey);
					},
					error: fail,
				});
			},
		});
	});

	function showInsertRowDetailDialog(row) {
		if (!row) return;
		const field = (label, value) => `
		<div class="bsu-detail-field">
			<div class="bsu-detail-lbl">${label}</div>
			<div class="bsu-detail-val">${value != null && value !== "" ? value : "—"}</div>
		</div>`;

		const html = `
		<div class="bsu-detail-grid">
			${field(__("ID"), row.name)}
			${field(__("Bank"), row.bank)}
			${field(__("Date"), row.date)}
			${field(__("Debit"), fmt(row.debit_amt))}
			${field(__("Credit"), fmt(row.credit_amt))}
			${field(__("ISIN"), row.isin)}
			${field(__("Fund Name"), row.fund_name)}
			${field(__("Asset Nature"), row.asset_nature)}
			${field(__("Category"), row.category)}
			${field(__("New MIS"), row.new_mis)}
			${field(__("Type"), row.type)}
			${field(__("Sub-Cat"), row.sub_cat)}
			${field(__("Transaction Category"), row.transaction_category)}
			${field(__("Status"), statusBadge(row.mapping_status))}
			${field(__("Matched Via"), matchedBadge(row.matched_via))}
			${field(__("Confidence"), confBadge(row.confidence))}
			${field(__("Pushed to Transaction"), row.pushed_to_transaction ? __("Yes") : __("No"))}
			${field(__("Reference No."), row.reference_no)}
		</div>
		<div class="bsu-detail-field" style="margin-top:4px">
			<div class="bsu-detail-lbl">${__("Particulars / Narrative (full text)")}</div>
			<div class="bsu-detail-val" style="white-space:normal;word-break:break-word;font-family:monospace;font-size:12px;background:var(--canvas);border:1px solid var(--line);border-radius:6px;padding:10px">${frappe.utils.escape_html(
				row.particulars || "(none)"
			)}</div>
		</div>
	`;

		const d = new frappe.ui.Dialog({
			title: __("Cashflow {0}", [row.name]),
			size: "large",
			fields: [{ fieldname: "bsu_insert_detail_area", fieldtype: "HTML" }],
			primary_action_label: __("Open Full Form"),
			primary_action: () => {
				d.hide();
				frappe.set_route("Form", "Cashflow", row.name);
			},
		});
		d.fields_dict.bsu_insert_detail_area.$wrapper.html(html);
		d.show();
	}

	$(wrapper).on("click", "#bsu-insert-stat-row .bsu-stat.clickable", function () {
		loadInsertRows($(this).data("key"));
	});

	$(wrapper)
		.find("#bsu-tab2-back")
		.on("click", () => goToTab(1));
	$(wrapper)
		.find("#bsu-tab2-next")
		.on("click", () => {
			goToTab(3);
			loadReviewRows();
		});

	/* ── Tab 3: review & fix unmapped ── */
	function loadDataTablesCDN() {
		return new Promise((resolve) => {
			if ($.fn && $.fn.DataTable) {
				resolve();
				return;
			}
			if (!document.getElementById("bsu-dt-css")) {
				$('<link id="bsu-dt-css" rel="stylesheet">')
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

	// Tab 3 can auto-load (on arriving from Tab 2) and be triggered again right
	// after by the user (toggling "Only Unmapped", clicking Refresh) before the
	// first call's response - and its async DataTables (re)initialization -
	// has actually finished. Without a guard, the two responses can land and
	// render out of order, leaving the table showing an earlier/smaller result
	// set while the stat tiles (updated synchronously, in request order) show
	// the correct, later one. Each call captures its own token; a response is
	// only rendered if it's still the most recently started request.
	let reviewLoadToken = 0;

	function loadReviewRows() {
		const myToken = ++reviewLoadToken;
		frappe.dom.freeze(__("Loading..."));
		const onlyUnmapped = $(wrapper).find("#bsu-only-unmapped").prop("checked") ? 1 : 0;
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_rows",
			args: {
				import_name: currentImportName,
				only_unmapped: onlyUnmapped,
				page_length: 2000,
			},
			callback: (r) => {
				frappe.dom.unfreeze();
				if (!r.message || myToken !== reviewLoadToken) return;
				renderReviewStats(r.message.rows);
				renderRows(r.message.rows);
			},
			error: () => frappe.dom.unfreeze(),
		});
	}
	$(wrapper).find("#bsu-only-unmapped").on("change", loadReviewRows);
	$(wrapper).find("#bsu-review-refresh").on("click", loadReviewRows);

	function renderReviewStats(rows) {
		const mapped = rows.filter((r) => r.mapping_status === "Mapped").length;
		$(wrapper)
			.find("#bsu-review-stat-row")
			.html(
				[
					statCard("neutral", "folder", "Shown", rows.length),
					statCard("neutral", "check", "Mapped", mapped),
					statCard("blue", "alert", "Unmapped", rows.length - mapped),
					statCard(
						"blue",
						"bank",
						"Amount Shown",
						fmt(rows.reduce((s, r) => s + (r.debit_amt || 0) + (r.credit_amt || 0), 0))
					),
				].join("")
			);
	}

	function statusBadge(status) {
		return status === "Mapped"
			? `<span class="bsu-badge bsu-badge-green">Mapped</span>`
			: `<span class="bsu-badge bsu-badge-amber">Unmapped</span>`;
	}
	/* What each Matched Via value means - shown in a small popup when the
   badge is clicked. Wording follows how bank_statement_matching.py sets
   each value. */
	const MATCHED_VIA_HELP = {
		"Pre-classified": {
			title: __("Pre-classified"),
			body: __(
				"This row came from a Bulk Pre-Classified Excel. The file already had New MIS, Sub Category, Type and Transaction Category filled in, so those values were used exactly as given - nothing was auto-matched. If the file had an ISIN, Fund Name and Ticker were looked up from Transaction history."
			),
			conf: __("No confidence score, because nothing was guessed."),
		},
		"ISIN Match": {
			title: __("ISIN Match"),
			body: __(
				"An ISIN code found in the particulars matched an existing Transaction, and its classification (New MIS, Sub Category, Type, Fund Name) was copied from it."
			),
			conf: __("Confidence: High."),
		},
		"Fund Name Match": {
			title: __("Fund Name Match"),
			body: __(
				"No ISIN code was found, but a fund or account name already used in Transaction history appears in the particulars, so that Transaction's classification was copied."
			),
			conf: __("Confidence: High."),
		},
		"Keyword Rule": {
			title: __("Keyword Rule"),
			body: __(
				"No ISIN or known fund name matched, so a keyword from Classification Rules was found in the particulars and that rule's classification was applied. Worth a quick check."
			),
			conf: __("Confidence: Medium."),
		},
		Manual: {
			title: __("Manual"),
			body: __(
				"Someone edited this row by hand in the Review step, so the classification is what they entered."
			),
			conf: __("No confidence score - set by a person."),
		},
	};

	function matchedBadge(via) {
		if (!via) return "—";
		const safe = frappe.utils.escape_html(via);
		if (!MATCHED_VIA_HELP[via]) return `<span class="bsu-badge bsu-badge-grey">${safe}</span>`;
		return `<button type="button" class="bsu-badge bsu-badge-grey bsu-via-btn" data-via="${safe}" title="${__(
			"What does this mean?"
		)}" aria-haspopup="dialog">${safe}<span class="bsu-via-q" aria-hidden="true">?</span></button>`;
	}

	// One shared popup, positioned next to the clicked badge.
	function closeViaPopup() {
		$(".bsu-via-pop").remove();
		$(document).off(".bsuvia");
		$(window).off(".bsuvia");
	}
	// Document-level: the row details panel is attached to <body>, outside wrapper.
	$(document)
		.off("click.bsuviabtn")
		.on("click.bsuviabtn", ".bsu-via-btn", function (e) {
			e.preventDefault();
			e.stopPropagation();
			const wasOpenHere = $(".bsu-via-pop").data("for") === this;
			closeViaPopup();
			if (wasOpenHere) return;
			const help = MATCHED_VIA_HELP[$(this).attr("data-via")];
			if (!help) return;
			const $pop =
				$(`<div class="bsu-via-pop" role="dialog" aria-label="${frappe.utils.escape_html(
					help.title
				)}">
		<div class="bsu-via-pop-title">${frappe.utils.escape_html(help.title)}</div>
		<div class="bsu-via-pop-body">${frappe.utils.escape_html(help.body)}</div>
		<div class="bsu-via-pop-conf">${frappe.utils.escape_html(help.conf)}</div>
	</div>`)
					.data("for", this)
					.appendTo("body");
			const r = this.getBoundingClientRect();
			const w = $pop.outerWidth(),
				h = $pop.outerHeight();
			const left = Math.max(
				8,
				Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8)
			);
			const below = r.bottom + 8 + h < window.innerHeight;
			$pop.css({ left, top: below ? r.bottom + 8 : r.top - h - 8 }).toggleClass(
				"above",
				!below
			);
			$(document)
				.on("click.bsuvia", (ev) => {
					if (!$(ev.target).closest(".bsu-via-pop").length) closeViaPopup();
				})
				.on("keydown.bsuvia", (ev) => {
					if (ev.key === "Escape") closeViaPopup();
				});
			$(window).on("scroll.bsuvia resize.bsuvia", closeViaPopup);
			document.addEventListener("scroll", closeViaPopup, { capture: true, once: true });
		});
	$(wrapper).on("remove", closeViaPopup);
	frappe.router.on("change", closeViaPopup);
	function confBadge(conf) {
		if (!conf) return "—";
		const cls =
			conf === "High"
				? "bsu-badge-green"
				: conf === "Medium"
				? "bsu-badge-amber"
				: "bsu-badge-grey";
		return `<span class="bsu-badge ${cls}">${conf}</span>`;
	}

	async function renderRows(rows) {
		rowsByName = {};
		rows.forEach((r) => {
			rowsByName[r.name] = r;
		});
		selected.clear();
		updateToolbar();
		populateReviewBankFilter(rows);

		$(wrapper).find("#bsu-readonly-banner").toggle(viewOnlyBatch);
		$(wrapper).find("#bsu-bulk-edit").toggle(!viewOnlyBatch);
		$(wrapper)
			.find("#bsu-check-all")
			.prop("disabled", viewOnlyBatch)
			.css("visibility", viewOnlyBatch ? "hidden" : "visible");

		// Destroy BEFORE writing the new tbody HTML, not after - see the fix
		// note on renderQuantityRows for why the reverse order silently
		// discards whatever was just set the moment DataTables re-initializes.
		await loadDataTablesCDN();
		if (_dt) {
			_dt.destroy();
			_dt = null;
		}

		const tbody = $(wrapper).find("#bsu-tbody");
		tbody.html(
			rows
				.map(
					(row) => `
		<tr data-name="${row.name}">
			<td>${
				viewOnlyBatch
					? ""
					: `<input type="checkbox" class="bsu-row-check" data-name="${row.name}" ${
							row.pushed_to_transaction ? "disabled" : ""
					  }>`
			}</td>
			<td>${row.bank || ""}</td>
			<td>${row.date || ""}</td>
			<td class="bsu-txn-cell">${frappe.utils.escape_html(row.particulars || "(no particulars)")}</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${row.isin || "—"}</td>
			<td>${row.new_mis || "—"}${row.sub_cat ? ` / ${frappe.utils.escape_html(row.sub_cat)}` : ""}</td>
			<td>${statusBadge(row.mapping_status)}</td>
			<td>${matchedBadge(row.matched_via)}</td>
			<td>${confBadge(row.confidence)}</td>
			<td>${
				viewOnlyBatch
					? `<span title="${__(
							"Read-only"
					  )}" style="color:var(--ink-500);display:inline-flex">${icon(
							"lock",
							13
					  )}</span>`
					: `<button class="bsu-edit-btn" data-name="${row.name}" title="${__(
							"Edit"
					  )}">${icon("edit", 14)}</button>`
			}</td>
		</tr>
	`
				)
				.join("")
		);

		if ($.fn && $.fn.DataTable) {
			_dt = $(wrapper)
				.find("#bsu-tbl")
				.DataTable({
					pageLength: 25,
					lengthMenu: [
						[10, 25, 50, -1],
						[10, 25, 50, "All"],
					],
					autoWidth: false,
					order: [],
					columnDefs: [{ orderable: false, targets: [0, 3, 7, 11] }],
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
								background: "#4f46e5",
								color: "#fff",
								"border-color": "#4f46e5",
							});
					},
				});
		}
		$(wrapper).find("#bsu-check-all").prop("checked", false);
	}

	function populateReviewBankFilter(rows) {
		const banks = Array.from(new Set(rows.map((r) => r.bank).filter(Boolean))).sort();
		const $sel = $(wrapper).find("#bsu-review-bank-filter");
		const current = $sel.val();
		$sel.html(
			`<option value="">${__("All Banks")}</option>` +
				banks
					.map(
						(b) =>
							`<option value="${frappe.utils.escape_html(
								b
							)}">${frappe.utils.escape_html(b)}</option>`
					)
					.join("")
		);
		if (banks.includes(current)) $sel.val(current);
	}

	$(wrapper)
		.find("#bsu-review-bank-filter")
		.on("change", function () {
			if (_dt)
				_dt.column(1)
					.search(
						this.value ? `^${$.fn.dataTable.util.escapeRegex(this.value)}$` : "",
						true,
						false
					)
					.draw();
		});

	$(wrapper).on("change", ".bsu-row-check", function () {
		const name = $(this).data("name");
		if (this.checked) selected.add(name);
		else selected.delete(name);
		updateToolbar();
	});
	$(wrapper)
		.find("#bsu-check-all")
		.on("change", function () {
			const checked = this.checked;
			// Only (de)select rows the current filter/search/page actually shows -
			// see the matching note on Tab 2's check-all handler.
			const visibleNames = _dt
				? _dt
						.rows({ search: "applied" })
						.nodes()
						.to$()
						.find(".bsu-row-check")
						.map(function () {
							return $(this).data("name");
						})
						.get()
				: Object.keys(rowsByName);
			$(wrapper)
				.find(".bsu-row-check:not(:disabled)")
				.each(function () {
					if (visibleNames.includes($(this).data("name")))
						$(this).prop("checked", checked).trigger("change");
				});
		});
	function updateToolbar() {
		const n = selected.size;
		$(wrapper)
			.find("#bsu-selected-count")
			.text(`${n} ${__("selected")}`);
		$(wrapper)
			.find("#bsu-bulk-edit")
			.prop("disabled", n === 0 || viewOnlyBatch);
	}

	/* ── Edit panel (single + bulk) - classification dropdowns sourced from
   distinct values already used on Cashflow, same pattern as Needs Review. ── */
	// Asset Nature/Category only exist on Cashflow (the Bulk sheet's own
	// columns - Transaction has no equivalent), so those two still suggest
	// from whatever's already in Cashflow. Fund Name/Type/New MIS/Sub-Cat/
	// Transaction Category instead suggest from Transaction - the real
	// taxonomy master this wizard's ISIN-match engine itself reads from (see
	// lookup_transaction_by_isin) - not from Cashflow, per the user's explicit
	// ask that these options come from Transaction specifically.
	const EDIT_SELECT_FIELDS = ["asset_nature", "category", "entity"];
	const EDIT_TRANSACTION_SUGGESTION_FIELDS = [
		"fund_name",
		"type",
		"new_mis",
		"sub_cat",
		"transaction_category",
	];

	// Populated each time buildClassificationFields() runs, read by the New
	// MIS auto-fill handler below.
	let bsuNewMisSubCatMap = {};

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

	function getTransactionFieldSuggestions() {
		return new Promise((resolve) => {
			frappe.call({
				method: "endowments.endowments.cashflow_utils.api.get_cashflow_field_suggestions",
				callback: (r) => resolve(r.message || {}),
				error: () => resolve({}),
			});
		});
	}

	async function buildClassificationFields(current, blank) {
		current = current || {};
		const optionLists = {};
		await Promise.all(
			EDIT_SELECT_FIELDS.map(async (f) => {
				optionLists[f] = await getFilterValues(f);
			})
		);
		Object.assign(optionLists, await getTransactionFieldSuggestions());
		bsuNewMisSubCatMap = optionLists.new_mis_sub_cat_map || {};

		// A plain <select> only lets you pick an existing value - this uses a
		// text input + <datalist> instead, so existing values still show up as
		// suggestions while typing, but anything not on the list can still be
		// typed and saved freely (classification fields are plain Data on
		// Cashflow, not Link fields, so there's nothing stopping a new value).
		const datalistOptions = (fieldname) => {
			const opts = new Set(optionLists[fieldname] || []);
			const cur = current[fieldname];
			if (cur) opts.add(cur);
			return Array.from(opts)
				.map((v) => `<option value="${frappe.utils.escape_html(v)}">`)
				.join("");
		};
		const field = (fieldname, label) => `
		<div class="bsu-field">
			<label>${label}</label>
			<input type="text" data-field="${fieldname}" list="bsu-datalist-${fieldname}"
				value="${blank ? "" : frappe.utils.escape_html(current[fieldname] || "")}"
				placeholder="${blank ? __("(leave unchanged)") : ""}">
			<datalist id="bsu-datalist-${fieldname}">${datalistOptions(fieldname)}</datalist>
		</div>`;

		// ISIN moved to the very top per the user's explicit ask - typing one
		// here looks it up against Transaction history live (see the
		// data-field="isin" change handler below) and auto-fills Fund Name/
		// Type/New MIS/Sub-Cat/Transaction Category from the match, same as
		// the import-time matching engine already does. The rest of the order
		// below matches Transaction's own field_order (entity -> type ->
		// new_mis -> sub_cat -> fund_name -> ... -> transaction_category) for
		// every field the two doctypes share - Particulars/Asset Nature/
		// Category have no Transaction equivalent, so they're kept where they
		// always were.
		return `
		<div class="bsu-field"><label>${__("ISIN")}</label><input type="text" data-field="isin" value="${
			blank ? "" : frappe.utils.escape_html(current.isin || "")
		}" placeholder="${blank ? __("(leave unchanged)") : ""}"></div>
		<div class="bsu-field"><label>${__("Particulars")}</label><textarea data-field="particulars">${
			blank ? "" : frappe.utils.escape_html(current.particulars || "")
		}</textarea></div>
		${field("entity", __("Entity"))}
		${field("type", __("Type"))}
		${field("new_mis", __("New MIS"))}
		${field("sub_cat", __("Sub-Cat"))}
		${field("fund_name", __("Fund Name"))}
		${field("asset_nature", __("Asset Nature"))}
		${field("category", __("Category"))}
		${field("transaction_category", __("Transaction Category"))}
	`;
	}

	// New MIS -> Sub-Cat auto-fill: the moment New MIS is set/changed, fill
	// Sub-Cat with the most-used Sub-Cat value for that New MIS in Transaction
	// history (bsuNewMisSubCatMap[new_mis][0]) - overwrites whatever was
	// there, since the point is a sensible default the reviewer can still
	// change, not a locked value.
	$(document).on("change", '.bsu-panel-body input[data-field="new_mis"]', function () {
		const subs = bsuNewMisSubCatMap[$(this).val()];
		if (subs && subs.length) {
			$(this).closest(".bsu-panel-body").find('input[data-field="sub_cat"]').val(subs[0]);
		}
	});

	// ISIN -> live lookup against Transaction history, same match the
	// import-time engine runs (lookup_transaction_by_isin) - fills Fund Name/
	// Type/New MIS/Sub-Cat/Transaction Category from whatever it finds, again
	// overwriting rather than only filling blanks, since typing a different
	// ISIN means the rest of the row's classification should follow it.
	$(document).on("change", '.bsu-panel-body input[data-field="isin"]', function () {
		const isin = $(this).val().trim();
		if (!isin) return;
		const $body = $(this).closest(".bsu-panel-body");
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_transaction_match_for_isin",
			args: { isin },
			callback: (r) => {
				const match = r.message;
				if (!match) return;
				["fund_name", "type", "new_mis", "sub_cat", "transaction_category"].forEach(
					(f) => {
						if (match[f]) $body.find(`input[data-field="${f}"]`).val(match[f]);
					}
				);
			},
		});
	});

	function openPanel({ title, fieldsHtml, onSave }) {
		const overlay = $(`
		<div class="bsu-panel-overlay">
			<div class="bsu-side-panel">
				<div class="bsu-panel-header">
					<div class="bsu-panel-header-icon">${icon("edit", 16)}</div>
					<h3>${title}</h3>
					<button class="bsu-panel-close">${icon("x", 16)}</button>
				</div>
				<div class="bsu-panel-body">${fieldsHtml}</div>
				<div class="bsu-panel-footer">
					<button class="bsu-btn" id="bsu-panel-cancel">${__("Cancel")}</button>
					<button class="bsu-btn bsu-btn-primary" id="bsu-panel-save">${icon("check", 13)} ${__(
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
		overlay.find(".bsu-panel-close, #bsu-panel-cancel").on("click", close);
		overlay.find("#bsu-panel-save").on("click", function () {
			const $btn = $(this).prop("disabled", true);
			const values = {};
			overlay.find("[data-field]").each(function () {
				values[$(this).data("field")] = $(this).val();
			});
			onSave(values, close, () => $btn.prop("disabled", false));
		});
	}

	$(wrapper).on("click", ".bsu-edit-btn", async function () {
		const row = rowsByName[$(this).data("name")];
		if (!row) return;
		const fieldsHtml = await buildClassificationFields(row, false);
		openPanel({
			title: __("Edit {0}", [row.name]),
			fieldsHtml,
			onSave: (values, close, fail) => {
				frappe.call({
					method: "endowments.endowments.cashflow_utils.bank_statement_matching.update_import_row",
					args: { name: row.name, values: JSON.stringify(values) },
					callback: () => {
						frappe.show_alert({ message: __("Saved"), indicator: "green" });
						close();
						loadReviewRows();
					},
					error: fail,
				});
			},
		});
	});

	$(wrapper)
		.find("#bsu-bulk-edit")
		.on("click", async function () {
			const names = Array.from(selected);
			if (!names.length) return;
			const fieldsHtml = await buildClassificationFields({}, true);
			openPanel({
				title: __("Bulk Edit ({0} selected)", [names.length]),
				fieldsHtml,
				onSave: (values, close, fail) => {
					const nonEmpty = Object.fromEntries(
						Object.entries(values).filter(([, v]) => v)
					);
					if (!Object.keys(nonEmpty).length) {
						frappe.msgprint(__("Set at least one field before applying."));
						fail();
						return;
					}
					frappe.call({
						method: "endowments.endowments.cashflow_utils.bank_statement_matching.bulk_update_import_rows",
						args: { names: JSON.stringify(names), values: JSON.stringify(nonEmpty) },
						callback: () => {
							frappe.show_alert({ message: __("Saved"), indicator: "green" });
							close();
							loadReviewRows();
						},
						error: fail,
					});
				},
			});
		});

	$(wrapper)
		.find("#bsu-tab3-back")
		.on("click", () => goToTab(2));
	$(wrapper)
		.find("#bsu-tab3-next")
		.on("click", () => {
			goToTab(4);
			loadQuantityRows();
		});

	/* ── Tab 4: Quantity (optional manual entry, before Push) ── */
	let qtyRowsByName = {};
	let qtySelected = new Set();
	let _dtQty = null;
	let _dtPushDup = null;

	// Same race guard Tab 3's loadReviewRows() already relies on - this tab can
	// get a reload triggered from more than one place in quick succession
	// (arriving from Tab 3's Next button, then immediately a bulk edit/upload
	// finishing), and whichever request's response lands LAST wins the render
	// regardless of which was actually issued last; without this, an earlier,
	// slower in-flight fetch (still carrying pre-update data) can resolve
	// AFTER a later one and silently overwrite the correct just-saved state
	// with stale data - every "it saved to the database but the table shows
	// nothing changed" case traced back to exactly this.
	let qtyLoadToken = 0;

	function loadQuantityRows() {
		const myToken = ++qtyLoadToken;
		frappe.dom.freeze(__("Loading..."));
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_rows",
			args: { import_name: currentImportName, page_length: 2000 },
			callback: (r) => {
				frappe.dom.unfreeze();
				if (!r.message || myToken !== qtyLoadToken) return;
				renderQuantityRows((r.message || {}).rows || []);
			},
			error: () => frappe.dom.unfreeze(),
		});
	}

	function renderQuantityStats(rows) {
		const filled = rows.filter((row) => row.quantity != null && row.quantity !== 0).length;
		$(wrapper)
			.find("#bsu-quantity-stat-row")
			.html(
				[
					statCard("neutral", "folder", "Total In Batch", rows.length),
					statCard("neutral", "check", "Quantity Filled", filled),
					statCard("blue", "alert", "Quantity Missing", rows.length - filled),
				].join("")
			);
	}

	async function renderQuantityRows(rows) {
		qtyRowsByName = {};
		rows.forEach((r) => {
			qtyRowsByName[r.name] = r;
		});
		qtySelected.clear();
		updateQtyToolbar();
		renderQuantityStats(rows);
		populateQtyBankFilter(rows);

		// DataTables' own .destroy() restores the table to whatever HTML
		// existed the very first time .DataTable() was called on this element
		// - NOT to whatever we most recently wrote. Destroying AFTER setting
		// the new tbody HTML (the previous order here) silently reverted every
		// update straight back to that original first-ever (blank) snapshot
		// the instant the table re-initialized - this is why the stat tiles
		// (computed separately, below, never touch DataTables) always showed
		// correct fresh counts while the table itself never changed no matter
		// what the data actually said. Destroying BEFORE writing the new HTML
		// avoids that: there's nothing left for it to revert.
		await loadDataTablesCDN();
		if (_dtQty) {
			_dtQty.destroy();
			_dtQty = null;
		}

		const tbody = $(wrapper).find("#bsu-qty-tbody");
		tbody.html(
			rows
				.map(
					(row) => `
		<tr data-name="${row.name}">
			<td><input type="checkbox" class="bsu-qty-row-check" data-name="${
				row.name
			}" autocomplete="off"></td>
			<td>${row.bank || ""}</td>
			<td>${row.date || ""}</td>
			<td class="bsu-txn-cell">${frappe.utils.escape_html(row.particulars || "(no particulars)")}</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${row.isin || "—"}</td>
			<td><input type="number" step="any" class="bsu-qty-input" data-name="${row.name}" value="${
						row.quantity ? row.quantity : ""
					}" placeholder="${__("(none)")}" autocomplete="off"></td>
		</tr>
	`
				)
				.join("")
		);
		// Belt-and-suspenders against the browser's own form-data restoration
		// (distinct from autofill, and not fully stopped by autocomplete="off"
		// in every browser) - it can silently overwrite an <input>'s rendered
		// `value` attribute with whatever was last typed into that same DOM
		// position in an earlier render, which is exactly backwards from what
		// we want (fresh server data should always win). Setting .value via JS
		// right after insertion is the one write nothing else can undo.
		tbody.find(".bsu-qty-input").each(function () {
			const row = qtyRowsByName[$(this).data("name")];
			this.value = row && row.quantity ? row.quantity : "";
		});

		if ($.fn && $.fn.DataTable) {
			_dtQty = $(wrapper)
				.find("#bsu-qty-tbl")
				.DataTable({
					pageLength: 25,
					lengthMenu: [
						[10, 25, 50, -1],
						[10, 25, 50, "All"],
					],
					autoWidth: false,
					order: [],
					columnDefs: [{ orderable: false, targets: [0, 3, 7] }],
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
								background: "#4f46e5",
								color: "#fff",
								"border-color": "#4f46e5",
							});
					},
				});
		}
		$(wrapper).find("#bsu-qty-check-all").prop("checked", false);
		// Belt-and-suspenders against browser-side form-state restoration on
		// reload re-checking these (no stable name/id per checkbox to key off
		// of, but some browsers restore by DOM position instead) - every row
		// starts this render genuinely unselected, so force it explicitly
		// rather than trusting the freshly-inserted markup's lack of a
		// `checked` attribute to be respected.
		$(wrapper).find(".bsu-qty-row-check").prop("checked", false);
	}

	function populateQtyBankFilter(rows) {
		const banks = Array.from(new Set(rows.map((r) => r.bank).filter(Boolean))).sort();
		const $sel = $(wrapper).find("#bsu-qty-bank-filter");
		const current = $sel.val();
		$sel.html(
			`<option value="">${__("All Banks")}</option>` +
				banks
					.map(
						(b) =>
							`<option value="${frappe.utils.escape_html(
								b
							)}">${frappe.utils.escape_html(b)}</option>`
					)
					.join("")
		);
		if (banks.includes(current)) $sel.val(current);
	}

	$(wrapper)
		.find("#bsu-qty-bank-filter")
		.on("change", function () {
			if (_dtQty)
				_dtQty
					.column(1)
					.search(
						this.value ? `^${$.fn.dataTable.util.escapeRegex(this.value)}$` : "",
						true,
						false
					)
					.draw();
		});

	$(wrapper).on("change", ".bsu-qty-row-check", function () {
		const name = $(this).data("name");
		if (this.checked) qtySelected.add(name);
		else qtySelected.delete(name);
		updateQtyToolbar();
	});
	$(wrapper)
		.find("#bsu-qty-check-all")
		.on("change", function () {
			const checked = this.checked;
			// Only (de)select rows the current filter/search/page actually shows -
			// see the matching note on Tab 2/3's check-all handlers.
			const visibleNames = _dtQty
				? _dtQty
						.rows({ search: "applied" })
						.nodes()
						.to$()
						.find(".bsu-qty-row-check")
						.map(function () {
							return $(this).data("name");
						})
						.get()
				: Object.keys(qtyRowsByName);
			$(wrapper)
				.find(".bsu-qty-row-check")
				.each(function () {
					if (visibleNames.includes($(this).data("name")))
						$(this).prop("checked", checked).trigger("change");
				});
		});
	function updateQtyToolbar() {
		const n = qtySelected.size;
		$(wrapper)
			.find("#bsu-qty-selected-count")
			.text(`${n} ${__("selected")}`);
		$(wrapper)
			.find("#bsu-qty-bulk-edit")
			.prop("disabled", n === 0);
	}

	// Manual single-row entry - commits on blur/Enter, no separate Save button
	// (there's only the one field, a slide-over panel would be overkill here).
	$(wrapper).on("change", ".bsu-qty-input", function () {
		const $input = $(this);
		const name = $input.data("name");
		const value = $input.val();
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.update_import_row_quantity",
			args: { name, quantity: value },
			callback: () => {
				frappe.show_alert({ message: __("Saved"), indicator: "green" });
				loadQuantityRows();
			},
		});
	});

	$(wrapper)
		.find("#bsu-qty-bulk-edit")
		.on("click", () => {
			const names = Array.from(qtySelected);
			if (!names.length) return;
			const d = new frappe.ui.Dialog({
				title: __("Bulk Edit ({0} selected)", [names.length]),
				fields: [
					{
						fieldname: "quantity",
						fieldtype: "Float",
						label: __("Quantity"),
						description: __(
							"Unit Cost is worked out in Transactions as Total Cost ÷ Quantity."
						),
					},
				],
				primary_action_label: __("Apply"),
				primary_action: (values) => {
					if (
						values.quantity === null ||
						values.quantity === undefined ||
						values.quantity === ""
					) {
						frappe.msgprint(__("Set Quantity before applying."));
						return;
					}
					d.disable_primary_action();
					new Promise((resolve) =>
						frappe.call({
							method: "endowments.endowments.cashflow_utils.bank_statement_matching.bulk_update_import_rows_quantity",
							args: { names: JSON.stringify(names), quantity: values.quantity },
							callback: resolve,
						})
					)
						.then(() => {
							frappe.show_alert({
								message: __("{0} row(s) updated", [names.length]),
								indicator: "green",
							});
							d.hide();
							loadQuantityRows();
						})
						.catch(() => d.enable_primary_action());
				},
			});
			d.show();
		});

	$(wrapper).find("#bsu-qty-refresh").on("click", loadQuantityRows);

	// Template download is built purely client-side from the rows already
	// loaded above - no backend "generate template" endpoint needed.
	$(wrapper)
		.find("#bsu-qty-download-template")
		.on("click", () => {
			const rows = Object.values(qtyRowsByName);
			if (!rows.length) {
				frappe.msgprint(__("Nothing to export."));
				return;
			}
			const header = [
				"ID",
				"Bank",
				"Date",
				"Particulars",
				"ISIN",
				"Debit",
				"Credit",
				"Quantity",
			];
			const csvRows = rows.map((r) => [
				r.name,
				r.bank || "",
				r.date || "",
				r.particulars || "",
				r.isin || "",
				r.debit_amt || 0,
				r.credit_amt || 0,
				r.quantity != null ? r.quantity : "",
			]);
			const csv = [header, ...csvRows]
				.map((row) =>
					row
						.map((v) => {
							const s = v == null ? "" : String(v);
							return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
						})
						.join(",")
				)
				.join("\r\n");
			const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `${currentImportName}-quantity-template.csv`;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
		});

	$(wrapper)
		.find("#bsu-qty-upload-template")
		.on("click", () => {
			new frappe.ui.FileUploader({
				folder: "Home",
				on_success: (file_doc) => {
					frappe.dom.freeze(__("Applying quantities..."));
					frappe.call({
						method: "endowments.endowments.cashflow_utils.bank_statement_matching.bulk_set_quantity_from_file",
						args: { import_name: currentImportName, file_url: file_doc.file_url },
						callback: (r) => {
							frappe.dom.unfreeze();
							const res = r.message || {};
							frappe.show_alert({
								message: __("{0} updated, {1} skipped", [
									res.updated || 0,
									res.skipped || 0,
								]),
								indicator: res.skipped ? "orange" : "green",
							});
							loadQuantityRows();
						},
						error: () => frappe.dom.unfreeze(),
					});
				},
			});
		});

	$(wrapper)
		.find("#bsu-tab4-back")
		.on("click", () => goToTab(3));
	$(wrapper)
		.find("#bsu-tab4-skip, #bsu-tab4-next")
		.on("click", () => {
			goToTab(5);
			loadPushStats();
		});

	/* ── Tab 5: push to Transactions ── */
	// Guards against opening a second "Push to Transactions" dialog (and
	// enqueueing a second, overlapping push job for rows the first push may
	// still be processing) while one is already running - the button's
	// disabled state alone wasn't enough, since loadPushStats() re-enables it
	// based purely on "is there anything pending", which stays true for the
	// whole duration of an in-flight push too.
	let pushInProgress = false;

	function loadPushStats() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_transaction_progress",
			args: { import_name: currentImportName },
			callback: (r) => {
				const p = r.message || {};
				$(wrapper)
					.find("#bsu-push-stat-row")
					.html(
						[
							statCard("neutral", "folder", "Total In Batch", p.total || 0),
							statCard("blue", "alert", "Pending Push", p.pending || 0),
							statCard("neutral", "check", "Already Pushed", p.pushed || 0),
						].join("")
					);
				$(wrapper)
					.find("#bsu-push-batch")
					.prop("disabled", pushInProgress || !(p.pending > 0));
			},
		});
		loadPushDuplicateRows();
		if (window.cashflowLegs && currentImportName) {
			cashflowLegs.load($(wrapper).find("#bsu-legs-preview"), {
				import_name: currentImportName,
			});
		}
	}

	// Shows exactly which pending rows were flagged as duplicates of an
	// already-pushed Cashflow row (same Bank+Date+Debit+Credit), with a link
	// into Duplicate Review (the page that already owns confirm/clear/delete
	// for Cashflow-level duplicates), instead of leaving the reviewer with
	// just a count and no way to see which rows those were.
	async function loadPushDuplicateRows() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_duplicate_rows",
			args: { import_name: currentImportName },
			callback: async (r) => {
				const rows = r.message || [];
				if (!rows.length) {
					$(wrapper).find("#bsu-push-dup-card").hide();
					return;
				}
				// Destroy before writing new HTML, not after - see the big comment
				// on renderQuantityRows for why the order matters (DataTables'
				// own .destroy() otherwise reverts to whatever HTML existed at
				// the very first .DataTable() call on this element).
				await loadDataTablesCDN();
				if (_dtPushDup) {
					_dtPushDup.destroy();
					_dtPushDup = null;
				}

				$(wrapper)
					.find("#bsu-push-dup-tbody")
					.html(
						rows
							.map(
								(row) => `
				<tr>
					<td>${frappe.utils.escape_html(row.name)}</td>
					<td>${frappe.utils.escape_html(row.bank || "")}</td>
					<td>${frappe.datetime.str_to_user(row.date) || ""}</td>
					<td>${frappe.utils.escape_html(row.particulars || "")}</td>
					<td>${format_currency(row.debit_amt || 0)}</td>
					<td>${format_currency(row.credit_amt || 0)}</td>
					<td>${frappe.utils.escape_html(row.duplicate_status || "")}</td>
				</tr>
			`
							)
							.join("")
					);
				$(wrapper).find("#bsu-push-dup-card").show();

				if ($.fn && $.fn.DataTable) {
					_dtPushDup = $(wrapper)
						.find("#bsu-push-dup-tbl")
						.DataTable({
							pageLength: 25,
							lengthMenu: [
								[10, 25, 50, -1],
								[10, 25, 50, "All"],
							],
							autoWidth: false,
							order: [],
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
										background: "#4f46e5",
										color: "#fff",
										"border-color": "#4f46e5",
									});
							},
						});
				}
			},
		});
	}

	$(wrapper)
		.find("#bsu-push-dup-review-btn")
		.on("click", () => {
			frappe.set_route("cashflow-duplicate-review");
		});

	$(wrapper)
		.find("#bsu-push-batch")
		.on("click", () => {
			if (pushInProgress) return;
			showPushChoiceDialog();
		});

	/* ── Push choice - "Mapped only" vs "All eligible" (eligible = ISIN/New
   MIS/Type set, same rule push_import_batch_to_transaction itself applies),
   so a reviewer doesn't accidentally push rows they haven't actually fixed
   yet, but can still choose to push everything eligible when that's what
   they want. ── */
	function showPushChoiceDialog() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_push_options",
			args: { import_name: currentImportName },
			callback: (r) => {
				const o = r.message || {};
				if (!o.all_eligible_pending) {
					frappe.msgprint(__("Nothing to push - no eligible rows pending."));
					return;
				}
				const MAPPED_LABEL = __("Mapped rows only ({0})", [o.mapped_pending]);
				const ALL_LABEL = __("All eligible rows, including Unmapped ({0})", [
					o.all_eligible_pending,
				]);
				const dupCountFor = (scope) =>
					scope === MAPPED_LABEL
						? o.duplicate_candidates_mapped
						: o.duplicate_candidates_all;

				const fields = [
					{
						fieldname: "push_scope",
						fieldtype: "Select",
						label: __("What should be pushed?"),
						reqd: 1,
						options: [MAPPED_LABEL, ALL_LABEL],
						default: MAPPED_LABEL,
						description: o.unmapped_eligible_pending
							? __(
									"{0} of the eligible rows are still marked Unmapped (ISIN/New MIS/Type is set, but no one has reviewed them yet).",
									[o.unmapped_eligible_pending]
							  )
							: __("Every eligible row in this batch is already Mapped."),
					},
					{
						fieldname: "push_detail",
						fieldtype: "HTML",
						options: `<div class="bsu-push-detail">${__(
							"Working out the Transactions..."
						)}</div>`,
					},
				];
				if (o.duplicate_candidates_all) {
					fields.push({
						fieldname: "dup_warning",
						fieldtype: "HTML",
						options: `<div style="background:var(--amber-tint,#fef8ed);border:1px solid var(--amber-line,#fbe8c6);border-radius:6px;padding:10px 12px;margin-bottom:10px;font-size:12.5px;color:var(--amber,#b45309)">
						${icon("alert", 13)} <span id="bsu-push-dup-count">${dupCountFor(MAPPED_LABEL)}</span>
						${__(
							" of the rows you're about to push have the same Bank + Date + Debit + Credit as a transaction already pushed earlier - likely the same cash movement entering the Transaction master twice under a different Cashflow row."
						)}
					</div>`,
					});
					fields.push({
						fieldname: "exclude_duplicates",
						fieldtype: "Check",
						label: __("Skip likely duplicates (recommended)"),
						default: 1,
					});
				}

				const d = new frappe.ui.Dialog({
					title: __("Push to Transactions"),
					fields,
					primary_action_label: __("Push"),
					primary_action: (values) => {
						const mappedOnly = values.push_scope === MAPPED_LABEL ? 1 : 0;
						const excludeDuplicates = values.exclude_duplicates ? 1 : 0;
						d.hide();
						runBatchPush(mappedOnly, excludeDuplicates);
					},
				});
				if (o.duplicate_candidates_all) {
					d.fields_dict.push_scope.$input.on("change", function () {
						d.fields_dict.dup_warning.$wrapper
							.find("#bsu-push-dup-count")
							.text(dupCountFor($(this).val()));
					});
				}
				// What each choice will create - same numbers as the preview card,
				// from the same leg builder the push uses.
				const summaries = {};
				const renderDetail = () => {
					const sm = summaries[d.get_value("push_scope") === MAPPED_LABEL ? 1 : 0];
					const $box = d.fields_dict.push_detail.$wrapper.find(".bsu-push-detail");
					if (!sm) return;
					const n = (v) => (Number(v) || 0).toLocaleString("en-IN");
					$box.html(`
					<div class="bsu-push-detail-main">${__("{0} Cashflow rows will create {1} Transactions", [
						`<b>${n(sm.rows - sm.with_issue)}</b>`,
						`<b>${n(sm.transactions)}</b>`,
					])}</div>
					<div class="bsu-push-detail-grid">
						<span>${__("Investments")}</span><b>${n(sm.two_legs)} × 2 = ${n(sm.two_legs * 2)}</b>
						<span>${__("Expenses")}</span><b>${n(sm.one_leg)} × 1 = ${n(sm.one_leg)}</b>
						<span>${__("On hold (not pushed)")}</span><b>${n(sm.with_issue)}</b>
					</div>
					${
						o.duplicate_candidates_all
							? `<div class="bsu-push-detail-note">${__(
									"Before skipping likely duplicates, if that option is ticked."
							  )}</div>`
							: ""
					}`);
				};
				const previewMethod =
					"endowments.endowments.cashflow_utils.transaction_sync.preview_transaction_legs";
				Promise.all(
					[1, 0].map((m) =>
						frappe
							.xcall(
								previewMethod,
								{ import_name: currentImportName, mapped_only: m, page_length: 1 },
								"GET"
							)
							.then((res) => {
								summaries[m] = res.summary;
							})
					)
				)
					.then(renderDetail)
					.catch(() =>
						d.fields_dict.push_detail.$wrapper
							.find(".bsu-push-detail")
							.text(__("Could not work out the Transactions."))
					);
				d.fields_dict.push_scope.$input.on("change", renderDetail);
				d.show();
			},
		});
	}

	/* Clear result after a push: what was created, and why each remaining row
   wasn't pushed, with what to do about it. */
	function showPushResult() {
		frappe
			.xcall(
				"endowments.endowments.cashflow_utils.transaction_sync.get_import_push_result",
				{ import_name: currentImportName },
				"GET"
			)
			.then((r) => {
				const n = (v) => (Number(v) || 0).toLocaleString("en-IN");
				const p = r.pending || {};
				const reasons = [
					[
						p.unmapped,
						__('Unmapped - not included because you chose "Mapped rows only"'),
						__('Review them in step 3, or push again with "All eligible rows"'),
					],
					[p.ready, __("Ready but not pushed"), __("Push again")],
					[
						p.not_classified,
						__("Not classified yet (no ISIN, New MIS or Type)"),
						__("Classify them in step 3 (Review & fix unmapped)"),
					],
					[
						p.missing_bank_account,
						__("Bank account not set on the Cashflow Bank"),
						__("Add Account Name and Entity on that Cashflow Bank"),
					],
					[
						p.check_classification,
						__("Classification doesn't match the money in/out"),
						__("Fix the classification in step 3"),
					],
				].filter(([count]) => count);
				const rows = reasons
					.map(
						([count, why, todo]) => `
			<tr><td class="bsu-res-n">${n(
				count
			)}</td><td><b>${why}</b><div class="bsu-res-todo">${todo}</div></td></tr>`
					)
					.join("");
				frappe.msgprint({
					title: r.pending_rows
						? __("Push finished - {0} row(s) still pending", [n(r.pending_rows)])
						: __("Push complete"),
					indicator: r.pending_rows ? "blue" : "green",
					message: `
				<div class="bsu-res-done">${__(
					"This batch now has {0} Cashflow rows pushed as {1} Transactions.",
					[`<b>${n(r.pushed_rows)}</b>`, `<b>${n(r.transactions)}</b>`]
				)}</div>
				${
					rows
						? `<div class="bsu-res-sub">${__(
								"Still pending, and why:"
						  )}</div><table class="bsu-res-tbl">${rows}</table>`
						: `<div class="bsu-res-sub">${__(
								"Every row in this batch has been pushed."
						  )}</div>`
				}`,
				});
			})
			.catch(() => frappe.msgprint(__("Push finished. Refresh to see the latest counts.")));
	}

	function runBatchPush(mappedOnly, excludeDuplicates) {
		const $prog = $(wrapper).find("#bsu-push-progress").show();
		$prog.get(0).scrollIntoView({ behavior: "smooth", block: "nearest" });
		$(wrapper).find("#bsu-push-batch").prop("disabled", true);
		pushInProgress = true;
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.push_import_batch_to_transaction",
			args: {
				import_name: currentImportName,
				mapped_only: mappedOnly,
				exclude_duplicates: excludeDuplicates || 0,
			},
			callback: (r) => {
				if (!r.message || !r.message.queued) {
					pushInProgress = false;
					$(wrapper).find("#bsu-push-progress").hide();
					const res = r.message || {};
					let msg;
					if (res.reason === "all_duplicates") {
						msg = __(
							'Nothing pushed - all {0} row(s) in that scope look like duplicates of transactions already pushed earlier (same Bank + Date + Debit + Credit), and "Skip likely duplicates" was checked. Uncheck it and push again if you want to push them anyway.',
							[res.duplicate_count || 0]
						);
					} else {
						msg = __(
							"Nothing to push - no eligible rows pending for that option (ISIN/New MIS/Type must be set, and not already pushed)."
						);
					}
					frappe.msgprint(msg);
					loadPushStats();
					return;
				}
				pollPushProgress(r.message.total || 0, null, 0);
			},
		});
	}

	// `lastPending`/`stallCount` detect the background job having already
	// finished (or never actually having anything left to do under the chosen
	// scope) while `pending` stays stuck above zero - e.g. the remaining rows
	// are all Unmapped and were deliberately excluded by a "Mapped only" push,
	// so no job will ever bring them to zero. Without this, the spinner would
	// poll forever claiming a push is still running when nothing actually is.
	function pollPushProgress(startingTotal, lastPending, stallCount) {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_transaction_progress",
			args: { import_name: currentImportName },
			callback: (r) => {
				const p = r.message || {};
				const pending = p.pending || 0;
				const stalled = pending === lastPending;
				const nextStallCount = stalled ? stallCount + 1 : 0;
				const doneSoFar = Math.max(0, startingTotal - pending);
				const pct = startingTotal
					? Math.min(100, Math.round((doneSoFar / startingTotal) * 100))
					: 0;
				$(wrapper).find("#bsu-push-progress-label").text(__("Pushing to Transaction..."));
				$(wrapper)
					.find("#bsu-push-progress-count")
					.text(startingTotal ? __("{0} of {1} rows", [doneSoFar, startingTotal]) : "");
				$(wrapper).find("#bsu-push-progress-bar").css("width", `${pct}%`);
				if (pending > 0 && nextStallCount < 4) {
					setTimeout(
						() => pollPushProgress(startingTotal, pending, nextStallCount),
						4000
					);
					return;
				}
				pushInProgress = false;
				$(wrapper).find("#bsu-push-progress").hide();
				if (pending === 0) $(wrapper).find("#bsu-push-progress-bar").css("width", "100%");
				showPushResult();
				loadPushStats();
			},
		});
	}

	// "Transactions that will be created" box: open by default; the browser
	// remembers if the user collapsed it (a per-viewer convenience only).
	const LEGS_COLLAPSED_KEY = "bsu-legs-collapsed";
	function setLegsCollapsed(collapsed) {
		$(wrapper).find("#bsu-legs-card").toggleClass("collapsed", collapsed);
		$(wrapper)
			.find("#bsu-legs-toggle")
			.attr("aria-expanded", collapsed ? "false" : "true");
		try {
			localStorage.setItem(LEGS_COLLAPSED_KEY, collapsed ? "1" : "0");
		} catch (e) {
			/* storage unavailable */
		}
	}
	try {
		if (localStorage.getItem(LEGS_COLLAPSED_KEY) === "1") setLegsCollapsed(true);
	} catch (e) {
		/* storage unavailable */
	}
	$(wrapper)
		.find("#bsu-legs-toggle")
		.on("click", () =>
			setLegsCollapsed(!$(wrapper).find("#bsu-legs-card").hasClass("collapsed"))
		)
		.on("keydown", (e) => {
			if (e.key === "Enter" || e.key === " ") {
				e.preventDefault();
				$(e.currentTarget).trigger("click");
			}
		});

	$(wrapper)
		.find("#bsu-tab5-back")
		.on("click", () => {
			goToTab(4);
			loadQuantityRows();
		});
	$(wrapper)
		.find("#bsu-tab5-done")
		.on("click", () =>
			frappe.set_route("List", "Cashflow", { import_reference: currentImportName })
		);

	/* ── Import History popup ── */
	function statusBadgeBsu(status) {
		const map = {
			Pushed: "bsu-badge-green",
			Reviewing: "bsu-badge-amber",
			Processing: "bsu-badge-amber",
			Draft: "bsu-badge-grey",
			Cancelled: "bsu-badge-grey",
		};
		return `<span class="bsu-badge ${map[status] || "bsu-badge-grey"}">${status}</span>`;
	}
	function commentWhen(dt) {
		try {
			return frappe.datetime.comment_when(dt);
		} catch (e) {
			return dt;
		}
	}
	function showColumnGuideDialog() {
		const d = new frappe.ui.Dialog({
			title: __("Column Guide"),
			size: "extra-large",
			fields: [{ fieldname: "bsu_guide_area", fieldtype: "HTML" }],
		});
		d.$wrapper.addClass("bsu-guide-modal");
		d.fields_dict.bsu_guide_area.$wrapper.html(`
		<div class="bsu-tbl-scroll" style="margin-bottom:4px">
			<table class="bsu-tbl" id="bsu-guide-breakdown" style="width:100%">
				<thead><tr><th>${__("Transaction Field")}</th><th>${__("Bulk Cash Sheet")}</th><th>${__(
			"Bank Transaction Sheet"
		)}</th></tr></thead>
				<tbody>
					<tr><td>Date</td><td>DATE column</td><td>Value Date column</td></tr>
					<tr><td>ISIN</td><td>ISIN column</td><td>not in file - extracted from Narrative text</td></tr>
					<tr><td>Fund Name</td><td>not a direct column</td><td>not in file - pulled from matched Transaction history</td></tr>
					<tr><td>Type</td><td>Type column</td><td>not in file - auto-matched via ISIN lookup</td></tr>
					<tr><td>New MIS</td><td>New MIS column</td><td>not in file - auto-matched via ISIN lookup</td></tr>
					<tr><td>Sub-Cat</td><td>Sub-Cat column</td><td>not in file - auto-matched via ISIN lookup</td></tr>
					<tr><td>Transaction Category</td><td>Transaction Category column</td><td>not in file - auto-matched via ISIN lookup / keyword rule</td></tr>
					<tr><td>Ticker, Security/Entity/Income/Gain Tax Rate</td><td>not in sheet - pulled from matched Transaction history</td><td>same - pulled from matched Transaction history</td></tr>
					<tr><td>Quantity</td><td>not in file - entered manually (Quantity step)</td><td>not in file - entered manually (Quantity step)</td></tr>
					<tr><td><b>Unit Cost</b></td><td colspan="2">not entered - worked out in Transactions as <b>Total Cost ÷ Quantity</b></td></tr>
					<tr><td><b>Value at Cost</b></td><td>= sheet's own Amount with sign column</td><td>computed from Debit+Credit - no such column in file</td></tr>
					<tr><td><b>Total Cost</b></td><td>= sheet's own Amount column</td><td>computed from Debit+Credit - no such column in file</td></tr>
					<tr><td>Amount</td><td>computed, matches sheet's own Amount column</td><td>= abs() of the file's own Transaction Amount column</td></tr>
				</tbody>
			</table>
		</div>
	`);
		d.show();
	}

	let _dtHistory = null;

	function showHistoryDialog() {
		const d = new frappe.ui.Dialog({
			title: __("Import History"),
			size: "extra-large",
			fields: [{ fieldname: "bsu_history_area", fieldtype: "HTML" }],
		});
		d.$wrapper.addClass("bsu-history-modal");
		d.fields_dict.bsu_history_area.$wrapper.html(`
		<div class="bsu-tbl-scroll">
			<table class="bsu-tbl" id="bsu-history-tbl" style="width:100%">
				<thead><tr><th>Import</th><th>Type</th><th>Status</th><th>When</th><th>Total</th><th>Mapped</th><th>Unmapped</th><th>Pushed</th><th>Amount</th><th></th></tr></thead>
				<tbody id="bsu-history-tbody"><tr><td colspan="10" style="text-align:center;padding:24px;color:var(--ink-500)">${__(
					"Loading..."
				)}</td></tr></tbody>
			</table>
		</div>
	`);
		d.show();
		frappe.call({
			method: "endowments.endowments.cashflow_utils.bank_statement_matching.get_import_batch_history",
			args: { limit: 500 },
			callback: async (r) => {
				const rows = r.message || [];
				const tbody = d.fields_dict.bsu_history_area.$wrapper.find("#bsu-history-tbody");
				if (!rows.length) {
					tbody.html(
						`<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--ink-500)">${__(
							"No imports yet"
						)}</td></tr>`
					);
					return;
				}
				tbody.html(
					rows
						.map((row) => {
							// Draft/Processing batches have no rows inserted into Cashflow
							// yet (or are still being inserted) - there's nothing to
							// review/push for those, so the View action is skipped.
							const canView =
								row.total_rows > 0 &&
								!["Draft", "Processing"].includes(row.status);
							const fullyPushed =
								row.total_rows > 0 && row.pushed_count >= row.total_rows;
							return `
				<tr>
					<td><a href="/app/bank-statement-import/${row.name}">${row.name}</a></td>
					<td>${row.upload_type || ""}</td>
					<td>${statusBadgeBsu(row.status)}</td>
					<td>${commentWhen(row.creation)}</td>
					<td>${row.total_rows || 0}</td>
					<td>${row.mapped_count || 0}</td>
					<td>${row.unmapped_count || 0}</td>
					<td>${row.pushed_count || 0}</td>
					<td>${fmt(row.total_amount)}</td>
					<td>${
						canView
							? `<button class="bsu-btn bsu-history-view-btn" data-name="${
									row.name
							  }" data-readonly="${fullyPushed ? 1 : 0}">
							${icon(fullyPushed ? "eye" : "edit", 13)} ${fullyPushed ? __("View") : __("Edit & Push")}
						</button>`
							: ""
					}</td>
				</tr>
			`;
						})
						.join("")
				);
				d.fields_dict.bsu_history_area.$wrapper
					.find(".bsu-history-view-btn")
					.on("click", function () {
						const name = $(this).data("name");
						const readOnly = !!$(this).data("readonly");
						d.hide();
						resumeImportBatch(name, readOnly);
					});

				await loadDataTablesCDN();
				if (_dtHistory) {
					_dtHistory.destroy();
					_dtHistory = null;
				}
				if ($.fn && $.fn.DataTable) {
					_dtHistory = d.fields_dict.bsu_history_area.$wrapper
						.find("#bsu-history-tbl")
						.DataTable({
							pageLength: 25,
							lengthMenu: [
								[10, 25, 50, 100, -1],
								[10, 25, 50, 100, "All"],
							],
							autoWidth: false,
							order: [],
							columnDefs: [{ orderable: false, targets: [9] }],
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
										background: "#4f46e5",
										color: "#fff",
										"border-color": "#4f46e5",
									});
							},
						});
				}
			},
		});
	}

	/* ── Resume a past import from History - jumps straight to Tab 3 (the
   upload/insert steps are already done for a historical batch). A fully
   pushed batch has nothing left to fix or push, so it's shown read-only;
   otherwise it opens exactly like a freshly inserted batch, editable and
   with Tab 4 (Push) still reachable. ── */
	function resumeImportBatch(importName, readOnly) {
		currentImportName = importName;
		viewOnlyBatch = readOnly;
		maxTabReached = 5;
		// Resuming a batch is "come look at the whole thing", not "find what's
		// still broken" - default to showing every row (the checkbox otherwise
		// defaults checked, which would show 0 rows for a fully-pushed/fully-
		// mapped batch and look like the view is broken).
		$(wrapper).find("#bsu-only-unmapped").prop("checked", false);

		// Jumping straight to Tab 3 never touches Tab 2 at all - its "Parsing
		// and inserting into Cashflow..." spinner is only ever meant to show
		// transiently during a LIVE upload, but since nothing hides it for a
		// resumed batch, clicking Back from Tab 3 landed on that same spinner
		// frozen forever, looking like an import had gotten stuck. Populate
		// Tab 2 with this batch's actual rows too, so Back shows real data
		// instead.
		$(wrapper).find("#bsu-insert-progress").hide();
		$(wrapper).find("#bsu-tab2-next").prop("disabled", false);
		loadInsertRows("all");

		goToTab(3);
		loadReviewRows();
	}
};
