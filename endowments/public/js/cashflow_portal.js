// Portal shell (Cashflow + Investments).
//
// Turns a module into a self-contained "portal": whenever the current Desk
// route belongs to one of the PORTALS below (its custom pages, or a
// list/form/report of one of its doctypes), Frappe's own left sidebar is
// hidden and replaced by that portal's dark sidebar (brand, sections, live
// badges, and a user menu at the bottom). Leaving those routes puts the
// normal Desk back. Both portals share one look - the design rules in
// design_css() apply to every portal page (body.cf-portal).
//
// Opening a portal's workspace (e.g. "Cashflow Management", "Investments")
// goes straight to that portal's landing page instead.
//
// Loaded on every Desk page via app_include_js in hooks.py, so everything
// here is guarded to do nothing until the router reports a portal route.
(function () {
	const ICONS = {
		landmark:
			'<path d="M3 21h18"/><path d="M5 21V10"/><path d="M19 21V10"/><path d="M9 21V10"/><path d="M15 21V10"/><path d="m2 10 10-6 10 6"/>',
		search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
		pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10Z"/>',
		chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
		users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
		cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
		home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z"/>',
		logo: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
		upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
		alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
		copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
		refresh:
			'<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
		grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
		table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
		db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
		bank: '<path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/>',
		filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
		tag: '<path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.41 0l8.59-8.59a1 1 0 0 0 0-1.41Z"/><circle cx="7" cy="7" r="1.5"/>',
		menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
		chevron: '<polyline points="18 15 12 9 6 15"/>',
		folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
		invest: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/><path d="M16 8h4v4"/>',
		trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
		report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8"/><path d="M8 17h5"/>',
		scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
		settings:
			'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
	};
	const icon = (name, size = 16) =>
		`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${
			ICONS[name] || ""
		}</svg>`;

	// Each portal: brand, landing page, the workspace that redirects into it,
	// the Desktop Icon that opens it, sidebar sections, and any extra
	// doctypes that keep the portal open when clicked through to.
	// Keep Cashflow's sections in step with the Actions menu on each Cashflow page.
	const PORTALS = [
		{
			key: "investments",
			brand: "Investments",
			logo: "invest",
			landing: "investment-analysis",
			workspace: "Investments",
			desktop_icon: "Investments",
			nav_label: "Investments navigation",
			sections: [
				{
					label: "Overview",
					items: [
						{
							label: "Investment Analysis",
							page: "investment-analysis",
							icon: "invest",
						},
					],
				},
				{
					label: "Reports & Review",
					items: [
						{
							label: "Investment Reports",
							doctype: "Investment Report",
							icon: "report",
						},
						{
							label: "Document Extractions",
							doctype: "Document Extraction",
							icon: "scan",
							badge: "to_verify",
						},
					],
				},
				{
					label: "Source & Settings",
					items: [
						// Leaves the portal: the documents live in the Fund Documents workspace.
						{ label: "Fund Documents", workspace: "Fund Documents", icon: "folder" },
						{
							label: "AI Settings",
							doctype: "Investment AI Settings",
							icon: "settings",
						},
					],
				},
				{
					label: "Other apps",
					items: [
						{ label: "Endowment", portal_page: "endowment-home", icon: "landmark" },
					],
				},
			],
			extra_doctypes: [],
			badges: {
				to_verify: {
					method: "endowments.endowments.investment_report_utils.api.extraction_counts",
					value: (c) => (c && c.to_verify) || 0,
					refresh_on: ["investment-analysis"],
				},
			},
		},
		{
			// The whole Endowment app: dashboards, reports and data input
			// (the live "Endowment" workspace), in the same shell as Cashflow.
			key: "endowment",
			brand: "Endowment",
			logo: "landmark",
			landing: "endowment-home",
			workspace: "Endowment",
			desktop_icon: "Endowment",
			nav_label: "Endowment navigation",
			sections: [
				{
					label: "Overview",
					items: [{ label: "Home", page: "endowment-home", icon: "home" }],
				},
				{
					label: "Dashboards",
					items: [
						{
							label: "Endowment Dashboard",
							page: "endowment-dashboard",
							icon: "chart",
						},
						// Shown only where the page is installed (on main / live).
						{ label: "Fund Analysis", page: "fund-analysis", icon: "search" },
						{ label: "AIF Dashboard", page: "aif_dashboard", icon: "trend" },
						{ label: "MF Dashboard", page: "mf-dashboard", icon: "pie" },
						{
							label: "Transaction Report",
							report: "Transaction report",
							icon: "report",
						},
						{
							label: "Document Management",
							page: "fund-document-dashboard",
							icon: "folder",
						},
						{
							label: "Engagement Dashboard",
							page: "pipeline-dashboard",
							icon: "chat",
						},
						{ label: "Cashflow Overview", page: "cashflow-home", icon: "cash" },
						{ label: "Cashflow Summary", page: "cashflow-summary", icon: "chart" },
					],
				},
				{
					label: "Data input",
					items: [
						{ label: "Document Upload", page: "fund-document-upload", icon: "upload" },
						{ label: "Engagements", doctype: "Pipeline", icon: "users" },
						{
							label: "Bank Statement Upload",
							page: "bank-statement-upload",
							icon: "upload",
						},
						{
							label: "Cashflow Review",
							page: "cashflow-needs-review",
							icon: "alert",
							badge: "needs_review",
						},
						{
							label: "Cashflow Duplicates",
							page: "cashflow-duplicate-review",
							icon: "copy",
						},
						{
							label: "Sync to Transactions",
							page: "sync-to-transactions",
							icon: "refresh",
						},
						{ label: "Pivot Report", page: "pivot-report", icon: "grid" },
					],
				},
				{
					label: "Data & masters",
					items: [
						{
							label: "AIF Fund Level Summary",
							doctype: "AIF fund level summary",
							icon: "db",
						},
						{
							label: "AIF Equity Public Market",
							doctype: "AIF equity public market",
							icon: "db",
						},
						{
							label: "MF Fund Level Summary",
							doctype: "MF Fund Level Summary",
							icon: "db",
						},
						{ label: "Mutual Fund Prices", doctype: "mutual fund prices", icon: "db" },
						{ label: "AIF Value", doctype: "AIF value", icon: "db" },
						{
							label: "Other Investment Value",
							doctype: "other investment value",
							icon: "db",
						},
						{ label: "Cashflow", doctype: "Cashflow", icon: "table" },
						{ label: "Transactions", doctype: "Transactions", icon: "db" },
						{ label: "Cashflow Bank", doctype: "Cashflow Bank", icon: "bank" },
						{
							label: "Classification Rules",
							doctype: "Cashflow Classification Rule",
							icon: "filter",
						},
						{ label: "Fund Name", doctype: "fund name", icon: "tag" },
						{ label: "New MIS Map", page: "new-mis-map", icon: "grid" },
					],
				},
				{
					label: "Other apps",
					items: [
						// Opens its own portal (own sidebar).
						{
							label: "Investments",
							portal_page: "investment-analysis",
							icon: "invest",
						},
					],
				},
			],
			// Cashflow used to be its own portal; its old workspace and desk
			// icon now open here.
			also_workspaces: { "Cashflow Management": "cashflow-home" },
			also_desktop_icons: { Cashflow: "cashflow-home" },
			extra_doctypes: [
				"Pipeline Details",
				"Fund Document",
				"fund master data",
				"ISIN Ticker",
				"Transaction",
				// Cashflow child/helper doctypes people reach by clicking through.
				"Cashflow Duplicate Group",
				"Cashflow Bank Statement Transaction",
				"Bank Statement Import",
				"new mis",
				"sub category",
			],
			badges: {
				needs_review: {
					method: "endowments.endowments.cashflow_utils.api.needs_review_counts",
					value: (c) => (c && c.pending) || 0,
					// The review page changes the count - always re-fetch there.
					refresh_on: ["cashflow-needs-review"],
				},
			},
		},
	];

	PORTALS.forEach((p) => {
		const items = p.sections.flatMap((sec) => sec.items);
		p.pages = new Set(items.filter((i) => i.page).map((i) => i.page));
		p.reports = new Set(items.filter((i) => i.report).map((i) => i.report));
		p.doctypes = new Set([
			...items.filter((i) => i.doctype).map((i) => i.doctype),
			...p.extra_doctypes,
		]);
	});

	function portal_for_route(route) {
		if (!route || !route.length) return null;
		return (
			PORTALS.find(
				(p) =>
					p.pages.has(route[0]) ||
					(route[0] === "query-report" && p.reports.has(route[1])) ||
					(["List", "Form", "Report", "Tree"].includes(route[0]) &&
						p.doctypes.has(route[1]))
			) || null
		);
	}

	function can_see(item) {
		const page = item.page || item.portal_page;
		if (page) return !!(frappe.boot.page_info && frappe.boot.page_info[page]);
		if (item.workspace || item.report) return true; // the report checks access itself
		return frappe.model.can_read(item.doctype);
	}

	// ── Page design system ────────────────────────────────────────────────
	// The Cashflow pages were each written with their own prefix
	// (bsu-, cfr-, cfd-, stt-, cfs-, nmm-, and iar- for Investment Analysis) but share one structure: a wrap,
	// a page header, cards with headers, stat tiles, toolbars, buttons and
	// tables. These rules restyle that shared structure in one place, so
	// the pages read as one product without editing six files. Scoped to
	// body.cf-portal, so nothing outside the portal changes.
	const PREFIXES = ["bsu", "cfr", "cfd", "stt", "cfs", "nmm", "iar"];
	const S = (suffix, extra = "") =>
		PREFIXES.map((p) => `body.cf-portal .${p}-${suffix}${extra}`).join(", ");
	const T = (extra) => PREFIXES.map((p) => `body.cf-portal table.${p}-tbl${extra}`).join(", ");

	function design_css() {
		return `
  /* Tokens - redefining each page's own :root variables on body wins for
     everything inside the page. */
  body.cf-portal {
    --ink: #162132; --ink-700: #3D4859; --ink-500: #6B7689; --accent-dk: #0b2e55;
    --line: #D9DEE6; --line-soft: #E8ECF1;
    --surface: #ffffff; --canvas: #F2F4F7; --canvas-alt: #F7F8FA;
    --primary: #335FFF; --primary-dk: #2448DB; --primary-tint: #E5EBFF; --primary-line: #C7D3FF;
    --amber: #b45309; --amber-tint: #fff7ea; --amber-line: #fbe3bd;
    --green: #15803d; --green-tint: #effaf3; --green-line: #cdebd8;
    --red: #b91c1c; --red-tint: #fdf0f0; --red-line: #f5d0d0;
    --slate: #475569; --slate-tint: #E8ECF1; --slate-line: #D9DEE6;
    --r-sm: 7px; --r: 10px; --r-lg: 12px;
    --sh-sm: 0 1px 2px rgba(15, 27, 45, .04);
    --sh: 0 8px 24px rgba(15, 27, 45, .08);
    --gap: 20px;

    --bg-color: #F2F4F7; --fg-color: #ffffff; --card-bg: #ffffff; --navbar-bg: #ffffff;
    --surface-white: #ffffff; --surface-gray-1: #F7F8FA; --control-bg: #ffffff;
    --border-color: #D9DEE6; --subtle-fg: #F7F8FA; --subtle-accent: #E8ECF1;
    --text-color: #3D4859; --heading-color: #162132; --btn-primary: #335FFF;
    background: #F2F4F7 !important;
  }
  body.cf-portal .main-section, body.cf-portal .page-container, body.cf-portal .page-body,
  body.cf-portal .layout-main-section-wrapper { background: #F2F4F7 !important; }

  /* Typography */
  body.cf-portal, body.cf-portal *:not(code):not(pre):not(kbd) { font-family: var(--cfp-font) !important; }
  body.cf-portal { letter-spacing: normal !important; }
  ${S("type-btn", ".active")}, ${S(
			"type-btn",
			".selected"
		)} { border-color: var(--primary) !important; background: var(--primary-tint) !important; }

  /* Frappe page bar: Timetabling's blue top bar with a thin amber line under it */
  body.cf-portal { --cfp-top: #2F57EB; --cfp-top-hover: #2850E0; --cfp-top-line: rgba(255, 255, 255, .35); }
  [data-theme="dark"] body.cf-portal { --cfp-top: #0B1230; --cfp-top-hover: #141D43; --cfp-top-line: rgba(255, 255, 255, .2); }
  body.cf-portal .page-head { background: var(--cfp-top) !important; color: #fff !important;
    border-bottom: 3px solid var(--cfp-brand-2, #F5AB00) !important; }
  body.cf-portal .page-head .title-text, body.cf-portal .page-head .page-title,
  body.cf-portal .page-head .title-area, body.cf-portal .page-head .title-area a,
  body.cf-portal .page-head .title-area svg, body.cf-portal .page-head .breadcrumb-container,
  body.cf-portal .page-head .breadcrumb-container a, body.cf-portal .page-head .breadcrumb-container svg {
    color: #fff !important; stroke: currentColor; }
  body.cf-portal .page-head .title-text { font-size: 15px !important; font-weight: 700 !important; }
  body.cf-portal .page-head .btn { height: 32px; border-radius: 8px !important; font-size: 13px !important; font-weight: 500 !important; box-shadow: none !important; }
  /* On the blue bar: outline buttons in white, the primary action as a white button */
  body.cf-portal .page-head .btn-default, body.cf-portal .page-head .btn-secondary,
  body.cf-portal .page-head .actions-btn-group > .btn {
    background: rgba(255, 255, 255, .1) !important; color: #fff !important; border: 1px solid var(--cfp-top-line) !important;
  }
  body.cf-portal .page-head .btn-default svg, body.cf-portal .page-head .btn-secondary svg,
  body.cf-portal .page-head .actions-btn-group > .btn svg { color: #fff !important; stroke: currentColor; }
  body.cf-portal .page-head .btn-default:hover, body.cf-portal .page-head .btn-secondary:hover,
  body.cf-portal .page-head .actions-btn-group > .btn:hover { background: rgba(255, 255, 255, .2) !important; }
  body.cf-portal .page-head .btn-primary { background: #fff !important; color: var(--cfp-top) !important; border: 1px solid #fff !important; }
  body.cf-portal .page-head .btn-primary:hover { background: #E6EBFF !important; }
  /* status pill ("Not Saved" ...): readable on blue; Frappe leaves an empty one in place on pages */
  body.cf-portal .page-head .indicator-pill:not(:empty) { background: rgba(255, 255, 255, .9) !important; }
  body.cf-portal .page-head .indicator-pill:empty { display: none !important; }

  /* Page frame + header: a white title card with a tinted icon badge */
  ${S("wrap")} { background: transparent !important; padding: 24px 28px 64px !important; }
  ${S(
		"page-header"
  )} { display: flex !important; align-items: center !important; gap: 16px !important;
    background: #fff !important; border: 1px solid var(--line) !important; border-radius: 12px !important;
    padding: 20px 24px !important; margin: 0 0 20px !important; box-shadow: var(--sh-sm) !important; }
  ${S(
		"page-header-icon"
  )} { display: flex !important; width: 46px !important; height: 46px !important; border-radius: 12px !important;
    background: var(--primary-tint) !important; color: var(--primary) !important; border: 0 !important; flex-shrink: 0; }
  ${S("page-header-icon", " svg")} { width: 22px; height: 22px; }
  ${S(
		"page-title"
  )} { font-size: 22px !important; font-weight: 700 !important; letter-spacing: -.35px !important;
    color: var(--ink) !important; line-height: 1.25 !important; margin: 0 0 3px !important; }
  /* Timetabling's second brand colour: a short amber underline under the title */
  ${S(
		"page-title",
		"::after"
  )} { content: ''; display: block; width: 44px; height: 4px; margin-top: 8px;
    border-radius: 99px; background: var(--cfp-brand-2, #F5AB00); }
  ${S(
		"page-sub"
  )} { font-size: 13px !important; color: var(--ink-500) !important; line-height: 1.5; margin: 0 !important; }

  /* Cards */
  ${S(
		"card"
  )} { background: #fff !important; border: 1px solid var(--line) !important; border-radius: 12px !important;
    box-shadow: var(--sh-sm) !important; margin-bottom: 20px !important; }
  ${S(
		"card-header"
  )} { background: #fff !important; padding: 15px 22px !important; border-bottom: 1px solid var(--line) !important; }
  ${S(
		"card-header",
		" h3"
  )} { font-size: 15px !important; font-weight: 600 !important; text-transform: none !important;
    letter-spacing: -.1px !important; color: var(--ink) !important; }
  ${S(
		"card-header-icon"
  )} { width: 30px; height: 30px; border-radius: 8px; justify-content: center;
    background: var(--canvas) !important; color: var(--ink-700) !important; }
  ${S(
		"card-header",
		" .cfs-hint"
  )} { font-size: 12.5px !important; margin-top: 2px !important; color: var(--ink-500) !important; }
  ${S("card-body")} { padding: 22px !important; }

  /* Stat tiles: icon badge + label + figure */
  ${S("stat-row")} { gap: 16px !important; margin-bottom: 20px !important; }
  ${S("stat")} { display: flex !important; align-items: center !important; gap: 14px !important;
    background: #fff !important; border: 1px solid var(--line) !important; border-left: 1px solid var(--line) !important;
    border-radius: 12px !important; padding: 18px 20px !important; box-shadow: var(--sh-sm) !important;
    transition: border-color .15s, box-shadow .15s, transform .15s !important; }
  ${S("stat", ":hover")} { box-shadow: var(--sh) !important; }
  ${S(
		"stat",
		".active"
  )} { border-color: var(--primary) !important; box-shadow: 0 0 0 1px var(--primary), var(--sh-sm) !important; }
  ${S(
		"stat-icon"
  )} { width: 46px !important; height: 46px !important; border-radius: 12px !important; flex-shrink: 0; }
  ${S("stat-icon", " svg")} { width: 21px; height: 21px; }
  ${S(
		"stat-lbl"
  )} { font-size: 12px !important; font-weight: 500 !important; letter-spacing: 0 !important; text-transform: none !important;
    color: var(--ink-500) !important; margin-bottom: 4px !important; }
  ${S(
		"stat-val"
  )} { font-size: 26px !important; font-weight: 700 !important; letter-spacing: -.5px !important;
    line-height: 1.15 !important; color: var(--ink) !important; }
  /* Summary tiles have no icon: use a coloured top rule instead */
  body.cf-portal .cfs-stat { display: block !important; border-top: 3px solid var(--line) !important; }
  body.cf-portal .cfs-stat.red { border-top-color: var(--red) !important; }
  body.cf-portal .cfs-stat.green { border-top-color: var(--green) !important; }
  body.cf-portal .cfs-stat.blue { border-top-color: var(--primary) !important; }
  body.cf-portal .cfs-stat.grey { border-top-color: var(--ink-500) !important; }
  ${PREFIXES.map((p) => `body.cf-portal .${p}-stat.green .${p}-stat-val`).join(
		", "
  )} { color: var(--green) !important; }
  ${PREFIXES.map((p) => `body.cf-portal .${p}-stat.red .${p}-stat-val`).join(
		", "
  )} { color: var(--red) !important; }

  /* ── Compact density: less vertical space above the data ── */
  ${S("wrap")} { padding: 18px 24px 48px !important; }
  ${S(
		"page-header"
  )} { padding: 12px 18px !important; margin-bottom: 14px !important; gap: 12px !important; border-radius: 10px !important; }
  ${S(
		"page-header-icon"
  )} { width: 36px !important; height: 36px !important; border-radius: 9px !important; }
  ${S("page-header-icon", " svg")} { width: 18px; height: 18px; }
  ${S("page-title")} { font-size: 18px !important; margin: 0 0 1px !important; }
  ${S("page-sub")} { font-size: 12.5px !important; line-height: 1.4 !important; }
  ${S("stat-row")} { gap: 12px !important; margin-bottom: 14px !important; }
  ${S(
		"stat"
  )} { padding: 12px 16px !important; gap: 12px !important; border-radius: 10px !important; }
  ${S(
		"stat-icon"
  )} { width: 36px !important; height: 36px !important; border-radius: 9px !important; }
  ${S("stat-icon", " svg")} { width: 17px; height: 17px; }
  ${S("stat-lbl")} { font-size: 11.5px !important; margin-bottom: 1px !important; }
  ${S("stat-val")} { font-size: 21px !important; }
  body.cf-portal .cfs-stat { padding-top: 10px !important; }
  ${S("card")} { margin-bottom: 14px !important; border-radius: 10px !important; }
  ${S("card-header")} { padding: 10px 18px !important; }
  ${S("card-header", " h3")} { font-size: 14px !important; }
  ${S(
		"card-header-icon"
  )} { width: 26px !important; height: 26px !important; border-radius: 7px !important; }
  ${S("card-body")} { padding: 14px 18px !important; }
  ${S("toolbar")} { padding: 10px 18px !important; }
  /* Filters: fields and the Reset / Apply buttons on one row */
  ${PREFIXES.map((p) => `body.cf-portal .${p}-card-body:has(> .${p}-filter-grid)`).join(", ")} {
    display: flex !important; align-items: flex-end !important; gap: 12px !important; flex-wrap: wrap; }
  ${S("filter-grid")} { flex: 1 1 560px; gap: 10px 12px !important; }
  ${S(
		"filter-actions"
  )} { margin: 0 !important; padding: 0 !important; border: 0 !important; flex: 0 0 auto; padding-bottom: 1px !important; }
  ${S("filter-grid", " .frappe-control")}, ${S(
			"filter-grid",
			" .form-group"
		)} { margin-bottom: 0 !important; }
  ${S("filter-grid", " .control-label")} { margin-bottom: 4px !important; }
  ${S("filter-grid", " .help-box")} { display: none !important; }

  /* Toolbars + buttons */
  ${S(
		"toolbar"
  )} { background: #fff !important; padding: 14px 22px !important; border-bottom: 1px solid var(--line-soft) !important; }
  ${S("btn")}, ${S("toolbar-btn")}, ${S("export-btn")}, ${S("add-btn")} {
    height: 34px !important; padding: 0 14px !important; border-radius: 8px !important; font-size: 13px !important; font-weight: 500 !important;
    background: #fff !important; color: var(--ink-700) !important; border: 1px solid var(--line) !important; box-shadow: none !important;
    transition: background .12s, border-color .12s !important; }
  ${S("btn", ":hover")}, ${S("toolbar-btn", ":hover")}, ${S("export-btn", ":hover")}, ${S(
			"add-btn",
			":hover"
		)} {
    background: var(--canvas-alt) !important; border-color: #d1d5db !important; color: var(--ink) !important; }
  ${S("btn-primary")}, ${S(
			"btn",
			".primary"
		)} { background: var(--primary) !important; border-color: var(--primary) !important; color: #fff !important; }
  ${S(
		"btn-primary",
		":hover"
  )} { background: var(--primary-dk) !important; border-color: var(--primary-dk) !important; color: #fff !important; }
  ${S("btn", ":disabled")}, ${S("toolbar-btn", ":disabled")}, ${S(
			"btn-primary",
			":disabled"
		)} { opacity: .45 !important; cursor: not-allowed !important; }
  body.cf-portal .btn-primary { background: var(--primary) !important; border-color: var(--primary) !important; color: #fff !important; }
  body.cf-portal .btn-primary:hover { background: var(--primary-dk) !important; }
  ${S(
		"selected-count"
  )} { font-size: 13px !important; color: var(--ink-500) !important; font-weight: 500 !important; }

  /* Tables */
  /* DataTables scrollX keeps a hidden copy of the header inside the body for
     column sizing; don't let the table padding turn it into a blank band. */
  body.cf-portal .dataTables_wrapper .dataTables_scrollBody table thead th, body.cf-portal .dataTables_wrapper .dataTables_scrollBody table thead td,
  body.cf-portal .dataTables_wrapper .dataTables_scrollBody table tfoot th, body.cf-portal .dataTables_wrapper .dataTables_scrollBody table tfoot td {
    padding-top: 0 !important; padding-bottom: 0 !important; border-top: 0 !important; border-bottom: 0 !important; height: 0 !important; }
  /* Column types, tagged by tune_tables() from each table's header text */
  body.cf-portal th.cfp-num, body.cf-portal td.cfp-num { text-align: right !important; white-space: nowrap !important;
    font-variant-numeric: tabular-nums; }
  body.cf-portal td.cfp-num { font-weight: 500; color: var(--ink) !important; }
  body.cf-portal th.cfp-nowrap, body.cf-portal td.cfp-nowrap { white-space: nowrap !important; }
  body.cf-portal td.cfp-text { min-width: 260px; max-width: 440px; overflow-wrap: anywhere; line-height: 1.45; color: var(--ink) !important; }
  body.cf-portal td.cfp-wide { min-width: 170px; line-height: 1.45; }
  body.cf-portal th.cfp-check, body.cf-portal td.cfp-check { width: 40px; }
  body.cf-portal .cfp-clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; cursor: help; }
  body.cf-portal table.dataTable thead th.sorting, body.cf-portal table.dataTable thead th.sorting_asc,
  body.cf-portal table.dataTable thead th.sorting_desc { padding-right: 26px !important; }
  body.cf-portal td.cfp-nowrap div, body.cf-portal td.cfp-nowrap small { white-space: nowrap; }
  ${S("tbl-scroll")} { border: 1px solid var(--line) !important; border-radius: 10px !important; }
  ${T(
		" thead th"
  )} { background: var(--canvas-alt) !important; color: var(--ink-500) !important; font-size: 11px !important;
    font-weight: 600 !important; letter-spacing: .06em !important; text-transform: uppercase !important;
    padding: 11px 12px !important; border-bottom: 1px solid var(--line) !important; }
  ${T(
		" td"
  )} { padding: 11px 12px !important; font-size: 13px !important; color: var(--ink-700) !important;
    border-bottom: 1px solid var(--line-soft) !important; vertical-align: top; }
  ${T(" tbody tr:last-child td")} { border-bottom: 0 !important; }
  ${T(" tbody tr:hover td")} { background: #f9fafb !important; }
  ${T(' tr[class$="-parent-row"] td')} { background: var(--canvas-alt) !important; }
  body.cf-portal table.dataTable { border: 1px solid var(--line) !important; border-radius: 10px !important; overflow: hidden; }
  body.cf-portal .dataTables_length, body.cf-portal .dataTables_filter, body.cf-portal .dataTables_info { font-size: 12.5px !important; color: var(--ink-500) !important; }
  body.cf-portal .dataTables_wrapper .paginate_button { border-radius: 7px !important; }
  body.cf-portal .dataTables_wrapper .paginate_button.current, body.cf-portal .dataTables_wrapper .paginate_button.current:hover {
    background: var(--primary) !important; border-color: var(--primary) !important; color: #fff !important; }

  /* Form controls: white, bordered, one height everywhere */
  body.cf-portal .form-control, body.cf-portal select.form-control,
  body.cf-portal .dataTables_filter input, body.cf-portal .dataTables_length select,
  ${S("yearselect-btn")}, ${S("field", " input")}, ${S("field", " select")} {
    background: #fff !important; border: 1px solid var(--line) !important; border-radius: 8px !important;
    min-height: 34px; font-size: 13px !important; color: var(--ink) !important; box-shadow: none !important; }
  body.cf-portal .form-control:hover, ${S(
		"yearselect-btn",
		":hover"
  )} { border-color: #d1d5db !important; }
  body.cf-portal .form-control:focus, body.cf-portal input:focus, body.cf-portal select:focus, body.cf-portal textarea:focus {
    border-color: var(--primary) !important; box-shadow: 0 0 0 3px var(--primary-tint) !important; outline: none !important; }
  body.cf-portal .control-label, ${S(
		"yearselect",
		" label"
  )} { font-size: 12px !important; font-weight: 500 !important;
    color: var(--ink-700) !important; margin-bottom: 6px !important; }
  body.cf-portal .frappe-control .help-box:empty { display: none !important; }
  body.cf-portal input[type="checkbox"]:checked { background-color: var(--primary) !important; border-color: var(--primary) !important; }
  ${S(
		"drill-hint"
  )} { background: var(--canvas-alt) !important; border: 1px dashed var(--line) !important; color: var(--ink-500) !important; }

  /* Upload wizard bits on Bank Statement Upload */
  ${S(
		"dropzone"
  )} { background: var(--canvas) !important; border: 1.5px dashed #d1d5db !important; border-radius: 12px !important; }
  ${S(
		"dropzone",
		":hover"
  )} { border-color: var(--primary) !important; background: var(--primary-tint) !important; }

  /* Endowment dashboards bring their own blue palette as CSS variables
     (declared on :root or their wrap). Inside a portal, swap the accent to
     the portal teal and the page background to the portal grey; their
     green / red / amber status colours are left alone. */
  body.cf-portal, body.cf-portal .aif-wrap, body.cf-portal .mf-wrap, body.cf-portal .mis-wrap {
    --brand: #335FFF !important; --brand-2: #2448DB !important; --brand-soft: #E5EBFF !important;
    --bg-0: #F2F4F7 !important;
    --pl-bg: #F2F4F7 !important; --pl-blue: #0b2e55 !important; --pl-accent: #335FFF !important;
    --blue: #335FFF !important; --blue-md: #335FFF !important; --blue-dk: #2448DB !important;
    --blue-lt: #E5EBFF !important; --blue-bd: #C7D3FF !important;
  }

  body.cf-portal .fa { --brand: #335FFF !important; --brand2: #2448DB !important; --brandSoft: #E5EBFF !important; --bg0: #F2F4F7 !important; }
  body.cf-portal table.pl-table tbody tr.pl-data-row.row-selected { background: #E5EBFF !important; }
  body.cf-portal .pl-group-action { background: #E5EBFF !important; border-color: #C7D3FF !important; }

  /* Frappe list / form views of the Cashflow doctypes */
  body.cf-portal .frappe-list, body.cf-portal .layout-main-section.frappe-card, body.cf-portal .form-page .form-section {
    background: #fff !important; border-color: var(--line) !important; }
  body.cf-portal .list-row-head { background: var(--canvas-alt) !important; }
  body.cf-portal .list-row-container:hover .list-row, body.cf-portal .list-row:hover { background: #f9fafb !important; }
  body.cf-portal .list-row-container { border-bottom-color: var(--line-soft) !important; }
`;
	}

	function inject_styles() {
		if (document.getElementById("cfp-styles")) return;
		if (!document.getElementById("cfp-fonts")) {
			$('<link id="cfp-fonts" rel="stylesheet">')
				.attr(
					"href",
					"https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Merriweather:wght@300;400;700;900&display=swap"
				)
				.appendTo("head");
		}
		$('<style id="cfp-styles">')
			.text(
				`
  /* Same palette and type as the Timetabling app: white sidebar, blue
     accent, amber as the second brand colour, Merriweather. */
  :root {
    --cfp-bg: #FFFFFF; --cfp-line: #D9DEE6; --cfp-ink: #162132; --cfp-ink-2: #162132;
    --cfp-muted: #566175; --cfp-hover: #F7F8FA; --cfp-active-bg: #E5EBFF; --cfp-active-ink: #335FFF;
    --cfp-accent: #E5EBFF; --cfp-accent-ink: #2448DB; --cfp-brand-2: #F5AB00; --cfp-on-brand-2: #2A1A00;
    --cfp-menu-bg: #FFFFFF; --cfp-width: 248px;
    --cfp-font: 'Merriweather', Georgia, 'Times New Roman', serif;
  }
  [data-theme="dark"] {
    --cfp-bg: #151F2B; --cfp-line: #2B3848; --cfp-ink: #E3E9F0; --cfp-ink-2: #E3E9F0;
    --cfp-muted: #A3AFC0; --cfp-hover: #1A2633; --cfp-active-bg: #1E2A57; --cfp-active-ink: #93A9FF;
    --cfp-accent: #1E2A57; --cfp-accent-ink: #93A9FF; --cfp-menu-bg: #151F2B;
  }

  body.cf-portal .body-sidebar-container { display: none !important; }

${design_css()}

  #cfp-sidebar {
    display: none; flex: 0 0 var(--cfp-width); width: var(--cfp-width);
    position: sticky; top: 0; height: 100vh; z-index: 1021;
    background: var(--cfp-bg); border-right: 1px solid var(--cfp-line);
    flex-direction: column; font-family: var(--cfp-font);
    letter-spacing: 0;
  }
  body.cf-portal #cfp-sidebar { display: flex; }

  /* The brand row continues the blue top bar (same height, same amber
     line), like Timetabling's full-width header; the back link sits just
     below it so the two bands line up on every page. */
  #cfp-sidebar > .cfp-brand { order: 0; } #cfp-sidebar > .cfp-back { order: 1; }
  #cfp-sidebar > .cfp-nav { order: 2; } #cfp-sidebar > .cfp-footer { order: 3; }
  .cfp-back { display: flex; align-items: center; gap: 6px; padding: 12px 22px 0; font-size: 12px; font-weight: 500;
    color: var(--cfp-muted) !important; text-decoration: none !important; }
  .cfp-back:hover { color: var(--cfp-ink) !important; }
  .cfp-back svg { transform: rotate(-90deg); }
  .cfp-brand { display: flex; align-items: center; gap: 12px; box-sizing: border-box; height: 48px; flex: 0 0 48px;
    padding: 0 18px; text-decoration: none !important; background: var(--cfp-top, #2F57EB);
    border-bottom: 3px solid var(--cfp-brand-2, #F5AB00); }
  .cfp-logo { width: 30px; height: 30px; border-radius: 8px; background: var(--cfp-brand-2); color: var(--cfp-on-brand-2);
    display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cfp-brand-name { font-size: 17px; font-weight: 700; letter-spacing: -.2px; color: #fff; }

  .cfp-nav { flex: 1 1 auto; overflow-y: auto; padding: 4px 12px 16px; }
  .cfp-section-label { font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase;
    color: var(--cfp-muted); padding: 18px 10px 8px; }
  .cfp-item { display: flex; align-items: center; gap: 11px; padding: 8px 10px; margin: 1px 0; border-radius: 8px;
    color: var(--cfp-ink-2) !important; font-size: 13.5px; font-weight: 400; text-decoration: none !important;
    cursor: pointer; transition: background .12s; }
  .cfp-item:hover { background: var(--cfp-hover); }
  .cfp-item svg { flex-shrink: 0; opacity: .8; }
  .cfp-item.active { background: var(--cfp-active-bg); color: var(--cfp-active-ink) !important; font-weight: 700;
    box-shadow: inset 4px 0 0 var(--cfp-brand-2); }
  .cfp-item.active svg { color: var(--cfp-active-ink); opacity: 1; }
  .cfp-label { flex: 1 1 auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cfp-badge { background: var(--cfp-brand-2); color: var(--cfp-on-brand-2); font-size: 11px; font-weight: 600;
    line-height: 1; padding: 3px 7px; border-radius: 999px; min-width: 20px; text-align: center; }
  .cfp-badge:empty { display: none; }

  .cfp-footer { position: relative; border-top: 1px solid var(--cfp-line); padding: 12px; }
  .cfp-user { display: flex; align-items: center; gap: 10px; width: 100%; padding: 7px 8px; border: 0;
    background: transparent; border-radius: 7px; cursor: pointer; color: var(--cfp-ink-2); font-size: 13px; text-align: left; }
  .cfp-user:hover { background: var(--cfp-hover); }
  .cfp-avatar { width: 26px; height: 26px; border-radius: 50%; background: var(--cfp-accent); color: var(--cfp-accent-ink);
    display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 600; flex-shrink: 0; }
  .cfp-user .cfp-label { font-weight: 500; }
  .cfp-user > svg { color: var(--cfp-muted); }
  .cfp-menu { display: none; position: absolute; left: 12px; right: 12px; bottom: calc(100% - 4px);
    background: var(--cfp-menu-bg); border: 1px solid var(--cfp-line); border-radius: 8px; padding: 5px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, .14); }
  .cfp-menu.open { display: block; }
  .cfp-menu a { display: block; padding: 7px 10px; border-radius: 5px; font-size: 13px; color: var(--cfp-ink-2) !important;
    text-decoration: none !important; cursor: pointer; }
  .cfp-menu a:hover { background: var(--cfp-hover); }
  .cfp-menu hr { margin: 4px 0; border-color: var(--cfp-line); }

  /* Loading state. The Cashflow pages call frappe.dom.freeze("Loading...")
     around every data fetch; Frappe's version fades the WHOLE window to
     white, sidebar included, so each page switch flashed. Inside the
     portal, keep the sidebar visible and usable, cover only the page area
     (still blocking clicks there, so actions can't be double-submitted),
     show a thin progress bar, and only show the message pill if the wait
     passes ~300ms - quick loads show nothing but the bar. */
  body.cf-portal #freeze {
    position: fixed !important; inset: 0 0 0 var(--cfp-width) !important; width: auto !important; height: auto !important;
    background: transparent !important; opacity: 1 !important; transition: none !important; cursor: progress; z-index: 1030 !important;
  }
  body.cf-portal #freeze::before {
    content: ''; position: absolute; top: 0; left: 0; height: 3px; width: 40%;
    background: linear-gradient(90deg, rgba(245, 171, 0, 0), #F5AB00, rgba(245, 171, 0, 0));
    animation: cfp-bar 1s ease-in-out infinite;
  }
  @keyframes cfp-bar { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
  body.cf-portal #freeze .freeze-message-container {
    position: absolute !important; top: 64px; left: 0 !important; right: 0 !important; transform: none !important;
    width: auto !important; height: auto !important; text-align: center; margin: 0 !important;
    display: block !important; opacity: 0; animation: cfp-fade-in .2s ease .3s forwards;
    background: transparent !important; box-shadow: none !important; border: 0 !important; padding: 0 !important;
    min-width: 0 !important; max-width: none !important;
  }
  @keyframes cfp-fade-in { to { opacity: 1; } }
  body.cf-portal #freeze .freeze-message {
    display: inline-flex !important; align-items: center; gap: 10px; margin: 0 !important; padding: 9px 16px 9px 12px !important;
    background: #fff !important; border: 1px solid #D9DEE6; border-radius: 99px; box-shadow: 0 8px 24px rgba(15, 27, 45, .12);
  }
  body.cf-portal #freeze .freeze-message::before {
    content: ''; width: 15px; height: 15px; border-radius: 50%; border: 2px solid #cdeee9; border-top-color: #335FFF;
    animation: cfp-spin .7s linear infinite; flex-shrink: 0;
  }
  @keyframes cfp-spin { to { transform: rotate(360deg); } }
  body.cf-portal #freeze .freeze-message .lead { margin: 0 !important; font-size: 13px !important; font-weight: 500 !important;
    color: #162132 !important; line-height: 1.2 !important; }

  #cfp-toggle { display: none; }
  @media (max-width: 991px) {
    body.cf-portal #freeze { inset: 0 !important; }
    #cfp-sidebar { position: fixed; left: 0; top: 0; transform: translateX(-100%); transition: transform .2s;
      box-shadow: 0 0 30px rgba(0,0,0,.18); }
    body.cf-portal.cfp-open #cfp-sidebar { transform: none; }
    body.cf-portal #cfp-toggle { display: flex; position: fixed; left: 12px; bottom: 16px; z-index: 1022;
      width: 42px; height: 42px; border-radius: 50%; border: 0; background: var(--cfp-accent); color: var(--cfp-accent-ink);
      align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,.2); }
  }
`
			)
			.appendTo("head");
	}

	let $sidebar = null;
	let current = null; // the portal whose sidebar is currently built

	function item_key(item) {
		if (item.page) return item.page;
		if (item.portal_page) return `pp:${item.portal_page}`;
		if (item.report) return `rp:${item.report}`;
		if (item.workspace) return `ws:${item.workspace}`;
		return `dt:${item.doctype}`;
	}
	// Desk URL prefix of the running Frappe: "/desk" on v16, "/app" on older
	// versions (live). Hardcoded "/desk/..." gave "Page desk not found" there.
	// make_url([]) is NOT the prefix: on v15 it returns the user's default
	// workspace (e.g. "/app/build"), which sent every link into Build. Build a
	// real path and strip the last segment: "/app/x" -> "/app", "/desk/x" -> "/desk".
	function desk_base() {
		const url =
			(frappe.router && frappe.router.make_url && frappe.router.make_url(["x"])) || "/app/x";
		return url.slice(0, url.lastIndexOf("/")) || "/app";
	}
	function item_href(item) {
		const base = desk_base();
		if (item.page) return `${base}/${item.page}`;
		if (item.portal_page) return `${base}/${item.portal_page}`;
		if (item.report) return `${base}/query-report/${encodeURIComponent(item.report)}`;
		if (item.workspace) return `${base}/${frappe.router.slug(item.workspace)}`;
		return `${base}/${frappe.router.slug(item.doctype)}`;
	}

	// Frappe re-applies a list's last filters (saved per user) every time it
	// opens. Menu links should open the whole list, so clear those first;
	// links that are meant to filter (Related transactions cards etc.) still do.
	function open_list_clean(doctype) {
		frappe.set_route("List", doctype);
		// Once that list is showing, drop whatever filters it restored. Clearing
		// through the filter area also saves the empty filters for next time.
		let tries = 0;
		const clear_when_ready = () => {
			const lv = window.cur_list;
			if (lv && lv.doctype === doctype && lv.filter_area) {
				if ((lv.filter_area.get() || []).length) lv.filter_area.clear();
				return;
			}
			if (tries++ < 30) setTimeout(clear_when_ready, 150);
		};
		setTimeout(clear_when_ready, 150);
	}
	window.cfOpenListClean = open_list_clean;

	function build_sidebar(portal) {
		if ($sidebar && current === portal) return;
		inject_styles();
		// Switching portal: drop the other portal's sidebar and rebuild.
		if ($sidebar) {
			$sidebar.remove();
			$("#cfp-toggle").remove();
			$(document).off("click.cfpmenu");
		}
		current = portal;
		last_badge_fetch = 0;

		const nav = portal.sections
			.map((section) => {
				const items = section.items.filter(can_see);
				if (!items.length) return "";
				return (
					`<div class="cfp-section-label">${__(section.label)}</div>` +
					items
						.map(
							(item) => `
				<a class="cfp-item" href="${item_href(item)}" data-key="${frappe.utils.escape_html(
								item_key(item)
							)}">
					${icon(item.icon)}<span class="cfp-label">${__(item.label)}</span>
					${item.badge ? `<span class="cfp-badge" data-badge="${item.badge}"></span>` : ""}
				</a>`
						)
						.join("")
				);
			})
			.join("");

		const full_name = frappe.session.user_fullname || frappe.session.user;
		const initial = (full_name || "?").trim().charAt(0).toUpperCase();

		$sidebar = $(`
			<aside id="cfp-sidebar" data-portal="${portal.key}" aria-label="${__(portal.nav_label)}">
				${
					portal.key !== "endowment" && can_see({ portal_page: "endowment-home" })
						? `<a class="cfp-back" href="${desk_base()}/endowment-home" data-key="pp:endowment-home">${icon(
								"chevron",
								12
						  )}<span>${__("Endowment")}</span></a>`
						: ""
				}
				<a class="cfp-brand" href="${desk_base()}/${portal.landing}">
					<span class="cfp-logo">${icon(portal.logo, 18)}</span>
					<span class="cfp-brand-name">${__(portal.brand)}</span>
				</a>
				<nav class="cfp-nav">${nav}</nav>
				<div class="cfp-footer">
					<div class="cfp-menu" role="menu">
						<a data-action="settings">${__("My Settings")}</a>
						<a data-action="desk">${__("Switch to Desk")}</a>
						<hr>
						<a data-action="logout">${__("Log out")}</a>
					</div>
					<button class="cfp-user" type="button">
						<span class="cfp-avatar">${frappe.utils.escape_html(initial)}</span>
						<span class="cfp-label">${frappe.utils.escape_html(full_name)}</span>
						${icon("chevron", 14)}
					</button>
				</div>
			</aside>
			<button id="cfp-toggle" type="button" aria-label="${__("Menu")}">${icon("menu", 18)}</button>
		`).prependTo("body");
		$sidebar = $sidebar.filter("#cfp-sidebar");

		// Route through Frappe's router so pages switch without a full reload.
		$sidebar.on("click", ".cfp-item, .cfp-brand, .cfp-back", function (e) {
			if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return; // allow open-in-new-tab
			e.preventDefault();
			const key = String($(this).data("key") || "");
			if (!key) frappe.set_route(portal.landing);
			else if (key.startsWith("dt:")) open_list_clean(key.slice(3));
			else if (key.startsWith("ws:")) frappe.set_route("Workspaces", key.slice(3));
			else if (key.startsWith("rp:")) frappe.set_route("query-report", key.slice(3));
			else if (key.startsWith("pp:")) frappe.set_route(key.slice(3));
			else frappe.set_route(key);
			$("body").removeClass("cfp-open");
		});

		const $menu = $sidebar.find(".cfp-menu");
		$sidebar.find(".cfp-user").on("click", (e) => {
			e.stopPropagation();
			$menu.toggleClass("open");
		});
		$(document).on("click.cfpmenu", () => $menu.removeClass("open"));
		$menu.on("click", "a", function () {
			const action = $(this).data("action");
			$menu.removeClass("open");
			if (action === "settings") frappe.set_route("Form", "User", frappe.session.user);
			// Desk home (v16: desktop icons, older: home workspace). A bare
			// 'Workspaces' route renders an empty page on v16.
			else if (action === "desk") window.location.assign(desk_base());
			else if (action === "logout") frappe.app.logout();
		});

		$("#cfp-toggle").on("click", (e) => {
			e.stopPropagation();
			$("body").toggleClass("cfp-open");
		});
	}

	function set_active(route) {
		if (!$sidebar || !current) return;
		const key = current.pages.has(route[0])
			? route[0]
			: route[0] === "query-report"
			? `rp:${route[1]}`
			: `dt:${route[1]}`;
		$sidebar
			.find(".cfp-item")
			.removeClass("active")
			.filter((_, el) => $(el).data("key") === key)
			.addClass("active");
	}

	let last_badge_fetch = 0;
	function refresh_badges(route) {
		if (!$sidebar || !current) return;
		const portal = current;
		const force = Object.values(portal.badges).some((b) =>
			(b.refresh_on || []).includes(route[0])
		);
		if (!force && Date.now() - last_badge_fetch < 30000) return;
		last_badge_fetch = Date.now();
		Object.entries(portal.badges).forEach(([name, badge]) => {
			const $badge = $sidebar.find(`[data-badge="${name}"]`);
			if (!$badge.length) return;
			frappe
				.xcall(badge.method)
				.then((c) => {
					if (current !== portal) return;
					const n = badge.value(c);
					$badge.text(n ? (n > 999 ? "999+" : n) : "");
				})
				.catch(() => {});
		});
	}

	// ── Table column formatting ──────────────────────────────────────────
	// The Cashflow pages build their tables (mostly DataTables) in many
	// places. Rather than edit each one, tag columns by their header text:
	// amounts right-aligned, short fields kept on one line, narration given
	// a sensible width. Re-runs whenever rows are redrawn.
	const COL_RULES = [
		[
			"num",
			/^(debit|credit|total|amount|net|qty|quantity|unit cost|value|transactions|count|balance)\b/i,
		],
		[
			"wide",
			/^(new mis|sub.?cat|category|transaction categ|classification|asset nature|fund)/i,
		],
		["text", /^(particulars|transaction|narration|description|reason|remarks)\b/i],
		[
			"nowrap",
			/^(id|bank|date|period|isin|status|matched via|conf|confidence|source|type|entity|map method|mapping|review|duplicate|ref)/i,
		],
	];
	function column_kind(th) {
		if (th.querySelector('input[type="checkbox"]')) return "check";
		const label = (th.textContent || "").trim();
		if (!label) return "";
		const hit = COL_RULES.find(([, re]) => re.test(label));
		return hit ? hit[0] : "";
	}
	function tune_tables() {
		if (!document.body.classList.contains("cf-portal")) return;
		document.querySelectorAll(".page-container table").forEach((table) => {
			if (table.closest(".frappe-list, .form-grid, .grid-body")) return;
			const ths = table.querySelectorAll("thead tr:last-child th");
			if (!ths.length) return;
			const kinds = Array.from(ths, column_kind);
			// Unlabelled-by-name columns (e.g. month columns in a pivot) whose
			// cells are all amounts are treated as amount columns too.
			const rows = Array.from(table.querySelectorAll("tbody tr")).filter(
				(tr) => tr.children.length === kinds.length
			);
			kinds.forEach((k, i) => {
				if (k || !rows.length) return;
				const vals = rows.map((tr) => tr.children[i].textContent.trim()).filter(Boolean);
				if (vals.length && vals.every((v) => /^[-+]?[\d,]+(\.\d+)?$/.test(v))) {
					kinds[i] = "num";
					ths[i].classList.add("cfp-num");
				}
			});
			kinds.forEach((k, i) => k && ths[i].classList.add(`cfp-${k}`));
			table.querySelectorAll("tbody tr").forEach((tr) => {
				const cells = tr.children;
				if (cells.length !== kinds.length) return; // "no data" / colspan rows
				for (let i = 0; i < cells.length; i++) {
					if (!kinds[i]) continue;
					const td = cells[i];
					td.classList.add(`cfp-${kinds[i]}`);
					// Long plain-text narration: show two lines, full text on hover.
					if (
						kinds[i] === "text" &&
						!td.children.length &&
						td.textContent.trim().length > 70
					) {
						const span = document.createElement("span");
						span.className = "cfp-clamp";
						span.title = td.textContent.trim();
						span.textContent = td.textContent.trim();
						td.replaceChildren(span);
					}
				}
			});
		});
	}
	let tune_timer = null;
	const table_observer = new MutationObserver(() => {
		clearTimeout(tune_timer);
		tune_timer = setTimeout(tune_tables, 80);
	});

	function on_route_change() {
		const route = frappe.get_route() || [];

		// A portal's workspace opens the portal instead. replaceState keeps
		// the Back button from bouncing between the two.
		const ws = route[0] === "Workspaces" && route[route.length - 1];
		const ws_portal =
			ws && PORTALS.find((p) => p.workspace === ws || (p.also_workspaces || {})[ws]);
		if (ws_portal) {
			const target =
				ws_portal.workspace === ws ? ws_portal.landing : ws_portal.also_workspaces[ws];
			window.history.replaceState(null, "", `${desk_base()}/${target}`);
			frappe.router.route();
			return;
		}

		const portal = portal_for_route(route);
		$("body").toggleClass("cf-portal", !!portal).removeClass("cfp-open");
		PORTALS.forEach((p) => $("body").toggleClass(`cfp-portal-${p.key}`, portal === p));
		if (!portal) return;

		build_sidebar(portal);
		set_active(route);
		refresh_badges(route);
		tune_tables();
	}

	$(document).ready(() => {
		if (!frappe.router || !frappe.boot || frappe.session.user === "Guest") return;
		frappe.router.on("change", on_route_change);
		table_observer.observe(document.body, { childList: true, subtree: true });
		// Each portal's Desktop Icon (desktop_icon/*.json) is an External
		// link, which Frappe opens in a new browser tab - open the portal in
		// the same tab instead (Ctrl/Cmd-click still opens a new one).
		const icon_routes = {};
		PORTALS.forEach((p) => {
			icon_routes[p.desktop_icon] = p.landing;
			Object.assign(icon_routes, p.also_desktop_icons || {});
		});
		Object.entries(icon_routes).forEach(([icon_id, route]) => {
			$(document).on("click", `.desktop-icon[data-id="${icon_id}"]`, (e) => {
				if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
				if ($(e.currentTarget).closest('[data-mode="edit"], .edit-mode').length) return;
				e.preventDefault();
				frappe.set_route(route);
			});
		});
		// Covers a hard refresh straight onto a portal URL, in case the first
		// "change" fired before this listener was attached.
		setTimeout(on_route_change, 0);
	});
})();
