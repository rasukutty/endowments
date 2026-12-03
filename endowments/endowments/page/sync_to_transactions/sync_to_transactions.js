frappe.pages["sync-to-transactions"].on_page_load = function (wrapper) {
	if (!document.getElementById("stt-poppins-font")) {
		$('<link id="stt-poppins-font" rel="stylesheet">')
			.attr(
				"href",
				"https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
			)
			.appendTo("head");
	}

	const ICONS = {
		eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"/><circle cx="12" cy="12" r="3"/>',
		refresh:
			'<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
		check: '<path d="M20 6 9 17l-5-5"/>',
		alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
		filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
		chevron: '<polyline points="6 9 12 15 18 9"/>',
	};
	function icon(name, size) {
		size = size || 18;
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
			ICONS[name] || ""
		}</svg>`;
	}

	$('<style id="stt-layout-override">')
		.text(
			`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="sync-to-transactions"] .page-content, [data-page-route="sync-to-transactions"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`
		)
		.appendTo("head");

	$('<style id="stt-styles">')
		.text(
			`
  :root {
    --ink: #1e293b; --ink-700: #475569; --ink-500: #7b8ba1;
    --line: #eceff3; --line-soft: #f4f6f9;
    --surface: #ffffff; --canvas: #fafbfc; --canvas-alt: #f6f8fa;
    --primary: #4f46e5; --primary-dk: #4338ca; --primary-tint: #eef2ff; --primary-line: #e0e7ff;
    --amber: #b45309; --amber-tint: #fef8ed; --amber-line: #fbe8c6;
    --green: #15803d; --green-tint: #f1faf4; --green-line: #d3eedd;
    --r-sm: 6px; --r: 10px; --r-lg: 12px;
    --sh-sm: 0 1px 2px rgba(30,41,59,.04);
    --sh: 0 6px 20px rgba(30,41,59,.07);
    --gap: 18px;
  }
  body, body *, .frappe-app .page-head, .frappe-app .page-head * {
    font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }
  .stt-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .stt-page-header { padding-bottom: 18px; margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; }
  .stt-page-header-icon { width: 42px; height: 42px; border-radius: 50%; background: var(--primary-tint); display: flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }
  .stt-page-title { font-size: 20px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.3px; }
  .stt-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  .stt-stat-row { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-bottom: var(--gap); max-width: 560px; }
  .stt-stat { display: flex; align-items: center; gap: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 14px 16px; box-shadow: var(--sh-sm); }
  .stt-stat-icon { width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .stt-stat.amber .stt-stat-icon { background: var(--amber-tint); color: var(--amber); }
  .stt-stat.green .stt-stat-icon { background: var(--green-tint); color: var(--green); }
  .stt-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 3px; }
  .stt-stat-val { font-size: 19px; font-weight: 700; color: var(--ink); }

  .stt-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  .stt-card.filters { overflow: visible; }
  .stt-card-header { padding: 13px 18px; border-bottom: 1px solid var(--line); display: flex; align-items: center; gap: 10px; cursor: pointer; justify-content: space-between; }
  .stt-card-header-left { display: flex; align-items: center; gap: 10px; }
  .stt-card-header-icon { color: var(--ink-500); display: flex; align-items: center; }
  .stt-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .stt-chevron { color: var(--ink-500); transition: transform .15s; }
  .stt-card.collapsed .stt-chevron { transform: rotate(-90deg); }
  .stt-card.collapsed .stt-card-body { display: none; }
  .stt-card-body { padding: 18px; }
  .stt-filter-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; align-items: end; }

  .stt-btn { padding: 7px 16px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; }
  .stt-btn:hover:not(:disabled) { background: var(--canvas-alt); }
  .stt-btn:disabled { opacity: .4; cursor: not-allowed; }
  .stt-btn-primary { background: var(--primary); border-color: var(--primary); color: #fff; }
  .stt-btn-primary:hover:not(:disabled) { background: var(--primary-dk); }

  .stt-toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 12px 18px; background: var(--surface); border-bottom: 1px solid var(--line); }
  .stt-selected-count { font-size: 12px; font-weight: 600; color: var(--ink-700); margin-right: 6px; }

  .stt-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.stt-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; min-width: 900px; }
  table.stt-tbl thead th { background: var(--canvas-alt); color: var(--ink-700); padding: 10px 12px; text-align: left; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; white-space: nowrap; border-bottom: 1px solid var(--line); }
  table.stt-tbl td { padding: 10px 12px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); vertical-align: top; }
  table.stt-tbl tbody tr:hover td { background: var(--canvas-alt) !important; }
  .stt-txn-cell { min-width: 260px; max-width: 380px; white-space: normal; word-break: break-word; }
  .stt-missing { color: var(--amber, #b45309); font-weight: 600; }

  input[type="checkbox"].stt-row-check, #stt-check-all { accent-color: var(--primary); width: 15px; height: 15px; cursor: pointer; }

  .stt-card .dataTables_wrapper { font-family: inherit; }
  .stt-card .dataTables_length, .stt-card .dataTables_filter { padding: 8px 2px; font-size: 12px; color: var(--ink-500); }
  .stt-card .dataTables_filter input, .stt-card .dataTables_length select {
    border: 1px solid var(--line); border-radius: var(--r-sm); padding: 5px 10px; font-size: 12px; outline: none; background: var(--canvas);
  }
  .stt-card .dataTables_info, .stt-card .dataTables_paginate { padding: 10px 2px 10px 20px; font-size: 11.5px; color: var(--ink-500); }
  .stt-card .paginate_button {
    display: inline-flex !important; align-items: center; justify-content: center; min-width: 26px; height: 26px;
    border-radius: var(--r-sm); border: 1px solid var(--line) !important; background: var(--surface) !important;
    font-size: 11.5px; color: var(--ink-700) !important; margin: 0 2px; padding: 0 7px !important; cursor: pointer; box-shadow: none !important;
  }
  .stt-card .paginate_button.current, .stt-card .paginate_button.current:hover {
    background: var(--primary) !important; color: #fff !important; border-color: var(--primary) !important;
  }

  .stt-progress { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 18px 22px; margin-bottom: var(--gap); box-shadow: var(--sh-sm); }
  .stt-progress-top { display: flex; align-items: center; gap: 12px; }
  .stt-progress-spin { width: 18px; height: 18px; border: 2.5px solid var(--line); border-top-color: var(--primary); border-radius: 50%; animation: stt-spin .7s linear infinite; }
  @keyframes stt-spin { to { transform: rotate(360deg); } }
`
		)
		.appendTo("head");

	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "Sync to Transactions",
		single_column: true,
	});
	// Cashflow navigation - the same Actions menu on every Cashflow page
	// (bank-statement-upload, cashflow-needs-review, cashflow-duplicate-review,
	// sync-to-transactions, cashflow-summary, new-mis-map). Keep the lists
	// identical across those files; the current page is skipped.
	(() => {
		const here = "sync-to-transactions";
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
<div class="stt-wrap">
  <div class="stt-page-header">
    <div class="stt-page-header-icon">${icon("upload", 19)}</div>
    <div>
      <h1 class="stt-page-title">Sync to Transactions</h1>
      <p class="stt-page-sub">Backfill the Transaction master from Cashflow rows that haven't been pushed there yet - any source: upload, bulk Excel, or manual entry.</p>
    </div>
  </div>

  <div class="stt-stat-row" id="stt-stat-row"></div>

  <div class="stt-progress" id="stt-progress" style="display:none">
    <div class="stt-progress-top">
      <div class="stt-progress-spin"></div>
      <div id="stt-progress-label">Pushing to Transaction... this can take a few minutes for large batches.</div>
    </div>
  </div>

  <div class="stt-card filters" id="stt-filters-card">
    <div class="stt-card-header" id="stt-filters-toggle">
      <div class="stt-card-header-left">
        <div class="stt-card-header-icon">${icon("filter", 14)}</div>
        <div><h3>Filters</h3></div>
      </div>
      <div class="stt-chevron">${icon("chevron", 16)}</div>
    </div>
    <div class="stt-card-body">
      <div class="stt-filter-grid" id="stt-filters"></div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:14px;padding-top:14px;border-top:1px solid var(--line)">
        <button class="stt-btn" id="stt-filters-reset">${icon("refresh", 13)} Reset</button>
        <button class="stt-btn stt-btn-primary" id="stt-filters-apply">${icon(
			"check",
			13
		)} Apply Filters</button>
      </div>
    </div>
  </div>

  <div class="stt-card">
    <div class="stt-toolbar">
      <span class="stt-selected-count" id="stt-selected-count">0 selected</span>
      <button class="stt-btn stt-btn-primary" id="stt-push-selected" disabled>${icon(
			"upload",
			14
		)} Push Selected</button>
      <span style="flex:1"></span>
      <button class="stt-btn" id="stt-preview" title="${__(
			"See the Transactions the push will create"
		)}">${icon("eye", 14)} ${__("Preview Transactions")}</button>
      <button class="stt-btn" id="stt-refresh">${icon("refresh", 14)} Refresh</button>
      <button class="stt-btn stt-btn-primary" id="stt-push-all">${icon(
			"upload",
			14
		)} Push All Pending</button>
    </div>
    <div class="stt-card-body" style="padding-top:14px">
      <div class="stt-tbl-scroll">
        <table class="stt-tbl" id="stt-tbl" style="width:100%">
          <thead><tr>
            <th><input type="checkbox" id="stt-check-all"></th>
            <th>ID</th><th>Bank</th><th>Date</th><th>Particulars</th>
            <th>Debit</th><th>Credit</th><th>ISIN</th><th>New MIS / Sub-Cat</th><th>Transaction Category</th>
          </tr></thead>
          <tbody id="stt-tbody"></tbody>
        </table>
      </div>
    </div>
  </div>
</div>
`);

	const filters = {};
	const filterControls = {};
	let rowsByName = {};
	let selected = new Set();
	let _dt = null;

	const filterFields = [
		["bank", "Link", "Cashflow Bank", "Bank"],
		[
			"source",
			"Select",
			"\nBank Statement Import\nDirect APT Cashflow Import\nManual Entry",
			"Source",
		],
	];
	filterFields.forEach(([fieldname, fieldtype, options, label]) => {
		const div = $(`<div></div>`).appendTo($(wrapper).find("#stt-filters"));
		const ctrl = frappe.ui.form.make_control({
			df: { fieldname, fieldtype, options, label },
			parent: div,
			render_input: true,
			only_input: false,
		});
		filterControls[fieldname] = ctrl;
	});

	$(wrapper)
		.find("#stt-filters-toggle")
		.on("click", () => $(wrapper).find("#stt-filters-card").toggleClass("collapsed"));
	$(wrapper)
		.find("#stt-filters-apply")
		.on("click", () => {
			Object.keys(filterControls).forEach((f) => {
				const v = filterControls[f].get_value();
				if (v) filters[f] = v;
				else delete filters[f];
			});
			loadStats();
			loadRows();
		});
	$(wrapper)
		.find("#stt-filters-reset")
		.on("click", () => {
			Object.keys(filterControls).forEach((f) => filterControls[f].set_value(""));
			Object.keys(filters).forEach((k) => delete filters[k]);
			loadStats();
			loadRows();
		});

	function fmt(v) {
		v = v || 0;
		return v.toLocaleString("en-IN", { maximumFractionDigits: 0 });
	}
	function statCard(cls, iconName, label, value) {
		return `<div class="stt-stat ${cls}">
		<div class="stt-stat-icon">${icon(iconName, 17)}</div>
		<div><div class="stt-stat-lbl">${label}</div><div class="stt-stat-val">${value}</div></div>
	</div>`;
	}

	function loadDataTablesCDN() {
		return new Promise((resolve) => {
			if ($.fn && $.fn.DataTable) {
				resolve();
				return;
			}
			if (!document.getElementById("stt-dt-css")) {
				$('<link id="stt-dt-css" rel="stylesheet">')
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

	function loadStats() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.transaction_sync.sync_counts",
			args: { filters: JSON.stringify(filters) },
			callback: (r) => {
				const c = r.message || {};
				$(wrapper)
					.find("#stt-stat-row")
					.html(
						[
							statCard("amber", "alert", "Pending Sync", c.pending || 0),
							statCard("green", "check", "Already Synced", c.synced || 0),
						].join("")
					);
			},
		});
	}

	function loadRows() {
		frappe.dom.freeze(__("Loading..."));
		frappe.call({
			method: "endowments.endowments.cashflow_utils.transaction_sync.get_unsynced_cashflow_rows",
			args: { filters: JSON.stringify(filters), start: 0, page_length: 2000 },
			callback: (r) => {
				frappe.dom.unfreeze();
				renderRows((r.message || {}).rows || []);
			},
			error: () => frappe.dom.unfreeze(),
		});
	}

	async function renderRows(rows) {
		rowsByName = {};
		rows.forEach((r) => {
			rowsByName[r.name] = r;
		});
		selected.clear();
		updateToolbar();

		$(wrapper)
			.find("#stt-tbody")
			.html(
				rows
					.map(
						(row) => `
		<tr data-name="${row.name}">
			<td><input type="checkbox" class="stt-row-check" data-name="${row.name}"></td>
			<td><a href="/app/cashflow/${row.name}">${row.name}</a></td>
			<td>${row.bank || ""}</td>
			<td>${row.date || ""}</td>
			<td class="stt-txn-cell">${frappe.utils.escape_html(row.particulars || "")}</td>
			<td>${fmt(row.debit_amt)}</td>
			<td>${fmt(row.credit_amt)}</td>
			<td>${row.isin || "—"}</td>
			<td>${row.new_mis || "—"}${row.sub_cat ? ` / ${frappe.utils.escape_html(row.sub_cat)}` : ""}</td>
			<td>${
				row.transaction_category
					? frappe.utils.escape_html(row.transaction_category)
					: '<span class="stt-missing">' + __("Missing") + "</span>"
			}</td>
		</tr>
	`
					)
					.join("")
			);

		await loadDataTablesCDN();
		if (_dt) {
			_dt.destroy();
			_dt = null;
		}
		if ($.fn && $.fn.DataTable) {
			_dt = $(wrapper)
				.find("#stt-tbl")
				.DataTable({
					pageLength: 10,
					lengthMenu: [
						[10, 25, 50, -1],
						[10, 25, 50, "All"],
					],
					autoWidth: false,
					order: [],
					columnDefs: [{ orderable: false, targets: [0, 4] }],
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
		$(wrapper).find("#stt-check-all").prop("checked", false);
	}

	$(wrapper).on("change", ".stt-row-check", function () {
		const name = $(this).data("name");
		if (this.checked) selected.add(name);
		else selected.delete(name);
		updateToolbar();
	});
	$(wrapper)
		.find("#stt-check-all")
		.on("change", function () {
			const checked = this.checked;
			$(wrapper)
				.find(".stt-row-check")
				.each(function () {
					$(this).prop("checked", checked).trigger("change");
				});
		});
	function updateToolbar() {
		const n = selected.size;
		$(wrapper)
			.find("#stt-selected-count")
			.text(`${n} ${__("selected")}`);
		$(wrapper)
			.find("#stt-push-selected")
			.prop("disabled", n === 0);
	}

	$(wrapper)
		.find("#stt-refresh")
		.on("click", () => {
			loadStats();
			loadRows();
		});

	// Preview the Transactions (2 per investment, 1 per expense) before pushing:
	// the selected rows, or every row currently listed when none are selected.
	$(wrapper)
		.find("#stt-preview")
		.on("click", () => {
			const names = selected.size ? [...selected] : Object.keys(rowsByName);
			if (!names.length) {
				frappe.msgprint(__("No pending rows to preview."));
				return;
			}
			const d = new frappe.ui.Dialog({
				title: selected.size
					? __("Transactions for {0} selected row(s)", [names.length])
					: __("Transactions for the {0} listed row(s)", [names.length]),
				size: "extra-large",
				fields: [{ fieldname: "legs", fieldtype: "HTML" }],
			});
			d.show();
			cashflowLegs.load(d.fields_dict.legs.$wrapper, { names });
		});

	$(wrapper)
		.find("#stt-push-selected")
		.on("click", () => {
			const names = Array.from(selected);
			if (!names.length) return;
			frappe.confirm(
				__("Push {0} selected row(s) to the Transaction master?", [names.length]),
				() => {
					frappe.dom.freeze(__("Pushing..."));
					frappe.call({
						method: "endowments.endowments.cashflow_utils.transaction_sync.push_cashflow_rows_to_transaction",
						args: { names: JSON.stringify(names) },
						callback: (r) => {
							frappe.dom.unfreeze();
							const res = r.message || {};
							const parts = [
								__("{0} row(s) pushed as {1} Transactions", [
									res.created || 0,
									res.transactions_created || 0,
								]),
							];
							if (res.incomplete)
								parts.push(
									__("{0} need attention (not pushed)", [res.incomplete])
								);
							if (res.failed) parts.push(__("{0} failed", [res.failed]));
							frappe.show_alert(
								{
									message: parts.join(" · "),
									indicator: res.failed || res.incomplete ? "orange" : "green",
								},
								8
							);
							loadStats();
							loadRows();
						},
						error: () => frappe.dom.unfreeze(),
					});
				}
			);
		});

	$(wrapper)
		.find("#stt-push-all")
		.on("click", () => {
			frappe.confirm(
				__(
					"Push ALL pending Cashflow rows (matching current filters) to the Transaction master? This may take a while for large batches."
				),
				() => {
					$(wrapper)
						.find("#stt-progress")
						.show()[0]
						.scrollIntoView({ behavior: "smooth", block: "start" });
					frappe.call({
						method: "endowments.endowments.cashflow_utils.transaction_sync.push_all_unsynced",
						args: { filters: JSON.stringify(filters) },
						callback: (r) => {
							const res = r.message || {};
							if (!res.queued) {
								$(wrapper).find("#stt-progress").hide();
								frappe.msgprint(
									__(
										"Nothing to push - no pending rows match the current filters."
									)
								);
								return;
							}
							pollSyncProgress(res.total);
						},
					});
				}
			);
		});

	function pollSyncProgress(startingTotal) {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.transaction_sync.sync_counts",
			args: { filters: JSON.stringify(filters) },
			callback: (r) => {
				const c = r.message || {};
				$(wrapper)
					.find("#stt-progress-label")
					.text(__("Pushing to Transaction... {0} still pending", [c.pending || 0]));
				if ((c.pending || 0) > 0) {
					setTimeout(() => pollSyncProgress(startingTotal), 4000);
				} else {
					$(wrapper).find("#stt-progress").hide();
					frappe.msgprint({
						title: __("Sync Complete"),
						indicator: "green",
						message: __("All matching rows have been pushed to Transaction."),
					});
					loadStats();
					loadRows();
				}
			},
		});
	}

	loadStats();
	loadRows();
};
