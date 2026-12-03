frappe.pages["new-mis-map"].on_page_load = function (wrapper) {
	if (!document.getElementById("nmm-poppins-font")) {
		$('<link id="nmm-poppins-font" rel="stylesheet">')
			.attr(
				"href",
				"https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
			)
			.appendTo("head");
	}

	const ICONS = {
		grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
		search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
	};
	function icon(name, size) {
		size = size || 18;
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
			ICONS[name] || ""
		}</svg>`;
	}

	$('<style id="nmm-layout-override">')
		.text(
			`
  .page-content-wrapper, .page-content-wrapper > .container, .page-content-wrapper > .container-fluid,
  .frappe-app .page-content,
  [data-page-route="new-mis-map"] .page-content, [data-page-route="new-mis-map"] .container {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`
		)
		.appendTo("head");

	$('<style id="nmm-styles">')
		.text(
			`
  :root {
    --ink: #1e293b; --ink-700: #475569; --ink-500: #7b8ba1;
    --line: #eceff3; --line-soft: #f4f6f9;
    --surface: #ffffff; --canvas: #fafbfc; --canvas-alt: #f6f8fa;
    --primary: #4f46e5; --primary-tint: #eef2ff; --primary-line: #e0e7ff;
    --r-sm: 6px; --r: 10px; --r-lg: 12px;
    --sh-sm: 0 1px 2px rgba(30,41,59,.04);
  }
  body, body *, .frappe-app .page-head, .frappe-app .page-head * {
    font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    -webkit-font-smoothing: antialiased;
  }
  .nmm-wrap { width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700); }
  .nmm-page-header { padding-bottom: 18px; margin-bottom: 18px; display: flex; align-items: center; gap: 14px; }
  .nmm-page-header-icon { width: 42px; height: 42px; border-radius: 50%; background: var(--primary-tint); display: flex; align-items: center; justify-content: center; color: var(--primary); flex-shrink: 0; }
  .nmm-page-title { font-size: 20px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.3px; }
  .nmm-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }

  .nmm-search-row { margin-bottom: 16px; position: relative; max-width: 360px; }
  .nmm-search-row svg { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--ink-500); }
  .nmm-search-row input {
    width: 100%; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--r); padding: 9px 14px 9px 36px;
    font-size: 13px; color: var(--ink); background: var(--surface); outline: none; font-family: inherit;
  }
  .nmm-search-row input:focus { border-color: var(--primary); box-shadow: 0 0 0 2px var(--primary-tint); }

  .nmm-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); overflow: hidden; }
  table.nmm-tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.nmm-tbl thead th { background: var(--canvas-alt); color: var(--ink-700); padding: 11px 16px; text-align: left; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: .5px; border-bottom: 1px solid var(--line); }
  table.nmm-tbl td { padding: 14px 16px; border-bottom: 1px solid var(--line-soft); vertical-align: top; }
  table.nmm-tbl tr:last-child td { border-bottom: none; }
  .nmm-mis-cell { font-weight: 600; color: var(--ink); white-space: nowrap; width: 220px; }
  .nmm-badges { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .nmm-badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 400; background: var(--canvas-alt); color: var(--ink-700); border: 1px solid var(--line); white-space: nowrap; }
  .nmm-empty { color: var(--ink-500); font-size: 12px; font-style: italic; }
  .nmm-count { font-weight: 400; color: var(--ink-500); font-size: 11px; margin-left: 4px; }

  .nmm-add-btn { display: inline-flex; align-items: center; gap: 5px; padding: 7px 14px; border-radius: var(--r); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--primary); background: var(--primary); color: #fff; height: 32px; }
  .nmm-add-btn:hover { background: #4338ca; }
  .nmm-add-sub-chip {
    display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: 50%;
    border: 1px dashed var(--line); background: var(--surface); color: var(--ink-500); cursor: pointer; flex-shrink: 0;
  }
  .nmm-add-sub-chip:hover { border-color: var(--primary); color: var(--primary); background: var(--primary-tint); }
  .nmm-toolbar-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
`
		)
		.appendTo("head");

	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "New MIS Map",
		single_column: true,
	});
	// Cashflow navigation - the same Actions menu on every Cashflow page
	// (bank-statement-upload, cashflow-needs-review, cashflow-duplicate-review,
	// sync-to-transactions, cashflow-summary, new-mis-map). Keep the lists
	// identical across those files; the current page is skipped.
	(() => {
		const here = "new-mis-map";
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
	$('<li class="dropdown-divider"></li>').appendTo(page.actions);
	page.add_action_item(__("New MIS List"), () => frappe.set_route("List", "new mis"));
	page.add_action_item(__("Sub Category List"), () => frappe.set_route("List", "sub category"));

	$(wrapper).css({ "max-width": "100%", padding: "0" });
	$(wrapper)
		.parents(".page-content, .container, .container-fluid")
		.css({ "max-width": "100%", width: "100%", "padding-left": "0", "padding-right": "0" });

	page.main.html(`
<div class="nmm-wrap">
  <div class="nmm-page-header">
    <div class="nmm-page-header-icon">${icon("grid", 19)}</div>
    <div>
      <h1 class="nmm-page-title">New MIS Map</h1>
      <p class="nmm-page-sub">Every New MIS category and its Sub Categories at a glance - add either right from here.</p>
    </div>
  </div>

  <div class="nmm-toolbar-row">
    <div class="nmm-search-row" style="margin-bottom:0">
      ${icon("search", 15)}
      <input type="text" id="nmm-search" placeholder="${__("Search New MIS or Sub Category...")}">
    </div>
    <button class="nmm-add-btn" id="nmm-add-mis">${icon("plus", 14)} ${__("Add New MIS")}</button>
  </div>

  <div class="nmm-card">
    <table class="nmm-tbl">
      <thead><tr><th>New MIS</th><th>Sub Categories</th></tr></thead>
      <tbody id="nmm-tbody"><tr><td colspan="2" style="text-align:center;padding:24px;color:var(--ink-500)">${__(
			"Loading..."
		)}</td></tr></tbody>
    </table>
  </div>
</div>
`);

	let mapData = [];

	function renderMap(filterText) {
		const q = (filterText || "").trim().toUpperCase();
		const rows = mapData.filter((row) => {
			if (!q) return true;
			if (row.new_mis.toUpperCase().includes(q)) return true;
			return row.sub_categories.some((s) => s.toUpperCase().includes(q));
		});

		if (!rows.length) {
			$(wrapper)
				.find("#nmm-tbody")
				.html(
					`<tr><td colspan="2" style="text-align:center;padding:24px;color:var(--ink-500)">${__(
						"No matches"
					)}</td></tr>`
				);
			return;
		}

		$(wrapper)
			.find("#nmm-tbody")
			.html(
				rows
					.map((row) => {
						const existing = row.sub_categories
							.map(
								(s) =>
									`<span class="nmm-badge">${frappe.utils.escape_html(s)}</span>`
							)
							.join("");
						const addChip = `<span class="nmm-add-sub-chip" data-new-mis="${frappe.utils.escape_html(
							row.new_mis
						)}" title="${__("Add Sub Category")}">${icon("plus", 13)}</span>`;
						return `<tr>
			<td class="nmm-mis-cell">${frappe.utils.escape_html(row.new_mis)}<span class="nmm-count">(${
							row.sub_categories.length
						})</span></td>
			<td><div class="nmm-badges">${existing}${addChip}</div></td>
		</tr>`;
					})
					.join("")
			);
	}

	function loadMap() {
		frappe.call({
			method: "endowments.endowments.cashflow_utils.mis_category_map.get_mis_category_map",
			callback: (r) => {
				mapData = r.message || [];
				renderMap($(wrapper).find("#nmm-search").val());
			},
		});
	}
	loadMap();

	$(wrapper)
		.find("#nmm-search")
		.on("input", function () {
			renderMap($(this).val());
		});

	$(wrapper)
		.find("#nmm-add-mis")
		.on("click", () => {
			const d = new frappe.ui.Dialog({
				title: __("Add New MIS"),
				fields: [
					{ fieldname: "name", fieldtype: "Data", label: __("New MIS Name"), reqd: 1 },
				],
				primary_action_label: __("Add"),
				primary_action: (values) => {
					d.disable_primary_action();
					frappe.call({
						method: "endowments.endowments.cashflow_utils.mis_category_map.add_new_mis",
						args: { name: values.name },
						callback: () => {
							frappe.show_alert({ message: __("Added"), indicator: "green" });
							d.hide();
							loadMap();
						},
						error: () => d.enable_primary_action(),
					});
				},
			});
			d.show();
		});

	$(wrapper).on("click", ".nmm-add-sub-chip", function () {
		const newMis = $(this).data("new-mis");
		const d = new frappe.ui.Dialog({
			title: __("Add Sub Category under {0}", [newMis]),
			fields: [
				{ fieldname: "label", fieldtype: "Data", label: __("Sub Category"), reqd: 1 },
			],
			primary_action_label: __("Add"),
			primary_action: (values) => {
				d.disable_primary_action();
				frappe.call({
					method: "endowments.endowments.cashflow_utils.mis_category_map.add_sub_category",
					args: { new_mis: newMis, label: values.label },
					callback: () => {
						frappe.show_alert({ message: __("Added"), indicator: "green" });
						d.hide();
						loadMap();
					},
					error: () => d.enable_primary_action(),
				});
			},
		});
		d.show();
	});
};
