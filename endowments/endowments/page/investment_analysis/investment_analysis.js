frappe.pages["investment-analysis"].on_page_load = function (wrapper) {
	/* Investment Analysis Report - built from the Fund Documents in the Document
   Management System. Same look as the Cashflow Summary page.

   1. Setup     - pick period / fund status / funds -> Find Documents
   2. Documents - Gemini (via OpenRouter) reads each PDF once; a person reviews
                  and marks the figures Verified
   3. Report    - figures calculated by the system + AI commentary, edited,
                  approved and downloaded as PDF for the committee meeting. */

	const API = "endowments.endowments.investment_report_utils.api.";

	if (!document.getElementById("cfs-inter-font")) {
		$('<link id="cfs-inter-font" rel="stylesheet">')
			.attr(
				"href",
				"https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
			)
			.appendTo("head");
	}

	const ICONS = {
		chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
		search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
		file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
		folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
		sparkle: '<path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.5l-1.9-5.9L4 10.7l6.1-1.9z"/>',
		dollar: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
		swap: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
		trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
		pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
		list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
		flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
		alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
		info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
		refresh:
			'<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		x: '<path d="M18 6 6 18"/><path d="M6 6l12 12"/>',
		minus: '<path d="M5 12h14"/>',
		check: '<polyline points="20 6 9 17 4 12"/>',
		edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
		back: '<polyline points="15 18 9 12 15 6"/>',
		download:
			'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
		externalLink:
			'<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
	};
	function icon(name, size) {
		size = size || 18;
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${
			ICONS[name] || ""
		}</svg>`;
	}
	// Same base path the desk is using (/desk in v16, /app in older setups).
	const pageUrl = () =>
		`/${window.location.pathname.split("/")[1] || "app"}/investment-analysis`;
	const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));

	$('<style id="iar-layout-override">')
		.text(
			`
  [data-page-route="investment-analysis"] .page-content, [data-page-route="investment-analysis"] .container,
  [data-page-route="investment-analysis"] .page-content-wrapper {
    max-width: 100% !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important;
  }
`
		)
		.appendTo("head");

	$('<style id="iar-styles">')
		.text(
			`
  /* Fallback tokens only - inside the Cashflow portal (body.cf-portal, see
     public/js/cashflow_portal.js) the portal's own tokens win, so this page
     gets the same teal/navy theme as the Cashflow pages. */
  :root {
    --ink: #162132; --ink-700: #3D4859; --ink-500: #6B7689; --accent-dk: #0b2e55;
    --line: #D9DEE6; --line-soft: #E8ECF1; --surface: #ffffff; --canvas: #F2F4F7; --canvas-alt: #F7F8FA;
    --primary: #335FFF; --primary-dk: #2448DB; --primary-tint: #E5EBFF; --primary-line: #C7D3FF;
    --amber: #b45309; --amber-tint: #fff7ea; --amber-line: #fbe3bd;
    --green: #15803d; --green-tint: #effaf3; --green-line: #cdebd8;
    --red: #b91c1c; --red-tint: #fdf0f0; --red-line: #f5d0d0;
    --slate: #475569; --r-sm: 7px; --r: 10px; --r-lg: 12px;
    --sh-sm: 0 1px 2px rgba(15,27,45,.04); --sh: 0 8px 24px rgba(15,27,45,.08); --gap: 20px;
  }
  .iar-wrap {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    -webkit-font-smoothing: antialiased;
    width: 100%; box-sizing: border-box; padding: 24px 32px 60px; background: var(--canvas); min-height: calc(100vh - 60px); color: var(--ink-700);
  }
  .iar-wrap * { font-family: inherit; }
  .iar-page-header { padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: var(--gap); display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
  .iar-page-header-icon { width: 38px; height: 38px; border-radius: var(--r); background: var(--surface); border: 1px solid var(--line); display: flex; align-items: center; justify-content: center; color: var(--ink-700); flex-shrink: 0; }
  .iar-page-title { font-size: 19px; font-weight: 700; color: var(--ink); margin: 0 0 2px; letter-spacing: -.2px; }
  .iar-page-sub { font-size: 12.5px; color: var(--ink-500); margin: 0; }
  .iar-header-actions { margin-left: auto; display: flex; gap: 8px; flex-wrap: wrap; }

  /* Hero banner - same as Cashflow Home */
  .iar-hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap;
    padding: 28px 32px; border-radius: 16px; margin-bottom: 20px; color: #fff;
    background: radial-gradient(120% 140% at 100% 0%, rgba(74, 144, 217, .28) 0%, rgba(74, 144, 217, 0) 55%),
      linear-gradient(135deg, #335FFF 0%, #2448DB 100%); box-shadow: 0 10px 30px rgba(51, 95, 255, .25); }
  .iar-eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #F5AB00; margin-bottom: 8px; }
  .iar-hello { font-size: 28px; font-weight: 700; letter-spacing: -.5px; margin: 0 0 6px; color: #fff; }
  .iar-lede { margin: 0; color: rgba(255, 255, 255, .72); font-size: 14px; max-width: 720px; }
  .iar-hero-actions { display: flex; gap: 10px; flex-wrap: wrap; }
  .iar-hero-btn { display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 16px; border-radius: 10px; cursor: pointer;
    font-size: 13.5px; font-weight: 600; background: rgba(255, 255, 255, .1); border: 1px solid rgba(255, 255, 255, .22); color: #fff; transition: background .15s; }
  .iar-hero-btn:hover { background: rgba(255, 255, 255, .18); }
  .iar-hero-btn.primary { background: #F5AB00; border-color: #F5AB00; color: #062342; }
  .iar-hero-btn.primary:hover { background: #FFC23D; border-color: #FFC23D; }

  /* Inside the portal: summary tiles use a coloured top rule like Cashflow Summary */
  body.cf-portal .iar-stat { display: block !important; border-top: 3px solid var(--line) !important; padding-top: 10px !important; }
  body.cf-portal .iar-stat.blue { border-top-color: var(--primary) !important; }
  body.cf-portal .iar-stat.green { border-top-color: var(--green) !important; }
  body.cf-portal .iar-stat.red { border-top-color: var(--red) !important; }
  body.cf-portal .iar-stat.amber { border-top-color: var(--amber) !important; }
  body.cf-portal .iar-stat.grey { border-top-color: var(--ink-500) !important; }
  body.cf-portal .iar-stat.amber .iar-stat-val { color: var(--amber) !important; }
  body.cf-portal .iar-card-header .iar-hint { font-size: 12.5px; margin-top: 2px; }
  body.cf-portal .iar-ms-btn { min-height: 34px; border-radius: 8px; }
  .iar-step-num { background: var(--primary-tint) !important; color: var(--primary) !important; border-color: var(--primary-line) !important; }

  .iar-steps { display: flex; gap: 8px; margin-bottom: var(--gap); flex-wrap: wrap; }
  .iar-step { flex: 1 1 200px; display: flex; align-items: center; gap: 10px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 10px 14px; font-size: 12px; color: var(--ink-500); }
  .iar-step b { color: var(--ink); font-size: 12.5px; display: block; }
  .iar-step-num { width: 24px; height: 24px; border-radius: 50%; background: var(--canvas-alt); border: 1px solid var(--line); color: var(--ink); font-weight: 700; font-size: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }

  .iar-card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); box-shadow: var(--sh-sm); margin-bottom: var(--gap); overflow: hidden; }
  .iar-card.filters { overflow: visible; }
  .iar-card-header { padding: 12px 18px; border-bottom: 1px solid var(--line-soft); background: var(--canvas-alt); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .iar-card-header-icon { color: var(--ink-500); display: flex; align-items: center; flex-shrink: 0; }
  .iar-card-header-text { flex: 1; min-width: 140px; }
  .iar-card-header h3 { font-size: 12.5px; font-weight: 600; color: var(--ink); margin: 0; text-transform: uppercase; letter-spacing: .4px; }
  .iar-hint { font-size: 11.5px; color: var(--ink-500); font-weight: 500; margin-top: 2px; }
  .iar-card-body { padding: 18px; }
  .iar-card-actions { display: flex; gap: 8px; flex-wrap: wrap; }

  .iar-filter-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; align-items: start; }
  .iar-field { display: flex; flex-direction: column; position: relative; }
  .iar-field label { font-size: 12px; color: var(--ink-700); margin-bottom: 4px; font-weight: 500; }
  .iar-input { height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: var(--r-sm); background: var(--surface); font-size: 13px; color: var(--ink-700); }
  .iar-input:focus { outline: none; border-color: var(--ink-500); }
  #iar-meeting-field .frappe-control, #iar-meeting-field .form-group { margin-bottom: 0 !important; }
  #iar-meeting-field .control-label { font-size: 12px; color: var(--ink-700); margin-bottom: 4px; padding: 0; font-weight: 500; }
  #iar-meeting-field input { height: 30px; border: 1px solid var(--line); background: var(--surface); border-radius: var(--r-sm); font-size: 13px; }
  .iar-filter-actions { margin-top: 16px; padding-top: 14px; border-top: 1px dashed var(--line); display: flex; gap: 10px; flex-wrap: wrap; }

  .iar-ms-btn { height: 30px; padding: 0 10px; border: 1px solid var(--line); border-radius: var(--r-sm); background: var(--surface); text-align: left; font-size: 13px; color: var(--ink-700); cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .iar-ms-btn:hover { border-color: var(--ink-500); }
  .iar-ms-panel { display: none; position: absolute; top: 100%; left: 0; margin-top: 6px; z-index: 500; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-sm); box-shadow: var(--sh); width: 300px; max-height: 300px; overflow-y: auto; padding: 10px; }
  .iar-ms-actions { display: flex; gap: 6px; margin-bottom: 8px; padding-bottom: 8px; border-bottom: 1px solid var(--line-soft); }
  .iar-ms-action { flex: 1; border: 1px solid var(--line); background: var(--canvas); border-radius: 4px; font-size: 11.5px; padding: 5px 6px; cursor: pointer; color: var(--ink-700); }
  .iar-ms-item { display: flex; align-items: center; gap: 8px; padding: 6px 4px; font-size: 13px; color: var(--ink-700); cursor: pointer; border-radius: 4px; margin: 0; font-weight: 400; }
  .iar-ms-item:hover { background: var(--canvas); }

  .iar-btn { padding: 7px 14px; border-radius: var(--r-sm); font-size: 12.5px; font-weight: 600; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--ink-700); height: 32px; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .iar-btn:hover { background: var(--canvas-alt); border-color: var(--ink-500); }
  .iar-btn:disabled { opacity: .45; cursor: not-allowed; }
  .iar-btn-primary { background: var(--primary); color: #fff; border-color: var(--primary); }
  .iar-btn-primary:hover { background: var(--primary-dk); color: #fff; }
  .iar-btn-sm { height: 26px; padding: 0 10px; font-size: 11.5px; }
  .iar-link { color: var(--ink); text-decoration: underline; cursor: pointer; }

  .iar-stat-row { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
  .iar-stat-row.four { grid-template-columns: repeat(4, 1fr); }
  .iar-stat { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; border-left: 3px solid var(--line); box-shadow: var(--sh-sm); }
  .iar-stat.blue { border-left-color: var(--ink); } .iar-stat.green { border-left-color: var(--green); }
  .iar-stat.red { border-left-color: var(--red); } .iar-stat.amber { border-left-color: var(--amber); } .iar-stat.grey { border-left-color: var(--slate); }
  .iar-stat.green .iar-stat-val { color: var(--green); } .iar-stat.red .iar-stat-val { color: var(--red); } .iar-stat.amber .iar-stat-val { color: var(--amber); }
  .iar-stat-lbl { font-size: 10.5px; font-weight: 600; color: var(--ink-500); text-transform: uppercase; letter-spacing: .5px; margin-bottom: 6px; }
  .iar-stat-val { font-size: 22px; font-weight: 700; color: var(--ink); letter-spacing: -.3px; }
  .iar-stat-foot { font-size: 11px; color: var(--ink-500); margin-top: 3px; }

  .iar-tbl-scroll { overflow-x: auto; border: 1px solid var(--line); border-radius: var(--r); }
  table.iar-tbl { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  table.iar-tbl thead th { background: var(--accent-dk); color: #fff; padding: 10px 14px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; white-space: nowrap; }
  table.iar-tbl td { padding: 9px 14px; border-bottom: 1px solid var(--line-soft); color: var(--ink-700); vertical-align: top; }
  table.iar-tbl td.num, table.iar-tbl th.num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  table.iar-tbl tbody tr:hover td { background: var(--canvas-alt); }
  table.iar-tbl tr.iar-clickable { cursor: pointer; }
  .iar-subhead { font-size: 13px; font-weight: 700; color: var(--ink); margin: 16px 0 8px; text-transform: uppercase; letter-spacing: .4px; }
  table.iar-tbl tr.iar-tx-group td { background: var(--canvas-alt); color: var(--ink); border-top: 1px solid var(--line); }
  table.iar-tbl tr.iar-tx-total td { font-weight: 600; color: var(--ink); border-bottom: 2px solid var(--line); }
  table.iar-tbl tfoot td { background: var(--canvas-alt); font-weight: 600; color: var(--ink); border-top: 1px solid var(--line); padding: 10px 14px; }

  .iar-badge { display: inline-block; padding: 1px 8px; border-radius: 99px; font-size: 11px; font-weight: 600; line-height: 18px; border: 1px solid var(--line); background: var(--canvas-alt); color: var(--ink-500); white-space: nowrap; }
  .iar-badge.green { background: var(--green-tint); border-color: var(--green-line); color: var(--green); }
  .iar-badge.amber { background: var(--amber-tint); border-color: var(--amber-line); color: var(--amber); }
  .iar-badge.red { background: var(--red-tint); border-color: var(--red-line); color: var(--red); }
  .iar-badge.blue { background: var(--primary-tint); border-color: var(--primary-line); color: var(--primary); }

  .iar-hint-bar { font-size: 11.5px; color: var(--ink-500); margin-bottom: 12px; display: flex; align-items: center; gap: 6px; background: var(--canvas-alt); border: 1px solid var(--line); border-radius: var(--r-sm); padding: 7px 12px; }
  .iar-empty { text-align: center; color: var(--ink-500); padding: 28px 12px; font-size: 13px; }
  .iar-prose { font-size: 13.5px; line-height: 1.65; color: var(--ink-700); margin: 0 0 12px; white-space: pre-wrap; }
  .iar-two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .iar-panel { border: 1px solid var(--line); border-radius: var(--r); padding: 12px 16px; background: var(--canvas); }
  .iar-panel h4 { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .4px; margin: 0 0 8px; color: var(--ink); display: flex; align-items: center; gap: 6px; }
  .iar-panel.green h4 { color: var(--green); } .iar-panel.amber h4 { color: var(--amber); }
  .iar-panel ul, .iar-panel ol { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; }

  .iar-alloc-row { display: grid; grid-template-columns: 200px 1fr 70px 90px; gap: 12px; align-items: center; font-size: 12.5px; padding: 5px 0; }
  .iar-alloc-bar { background: var(--line-soft); height: 10px; border-radius: 99px; overflow: hidden; }
  .iar-alloc-bar > div { background: var(--primary); height: 100%; border-radius: 99px; }

  .iar-fund { border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; margin-bottom: 12px; }
  .iar-fund-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px; }
  .iar-fund-head b { color: var(--ink); font-size: 13.5px; }
  .iar-fund-meta { font-size: 11.5px; color: var(--ink-500); }
  .iar-warn { font-size: 11.5px; color: var(--amber); display: flex; gap: 6px; align-items: flex-start; margin-top: 4px; }
  .iar-sources { font-size: 11.5px; color: var(--ink-500); margin-top: 8px; display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }

  .iar-progress { background: var(--surface); border: 1px solid var(--amber-line); border-radius: var(--r); padding: 14px 16px; margin-bottom: var(--gap); }
  .iar-progress-bar { background: var(--line-soft); height: 8px; border-radius: 99px; overflow: hidden; margin-top: 8px; }
  .iar-progress-bar > div { background: var(--primary); height: 100%; transition: width .3s; }
  .iar-progress-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  .iar-progress-head b { color: var(--ink); font-size: 14px; }
  .iar-progress-meta { margin-left: auto; font-size: 12px; color: var(--ink-500); font-variant-numeric: tabular-nums; }
  .iar-tl { margin-top: 14px; }
  .iar-tl-step { display: flex; gap: 12px; position: relative; padding-bottom: 14px; }
  .iar-tl-step:not(:last-child)::before { content: ''; position: absolute; left: 11px; top: 24px; bottom: 0; width: 2px; background: var(--line); }
  .iar-tl-step.done:not(:last-child)::before { background: var(--green-line); }
  .iar-tl-ico { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    border: 2px solid var(--line); background: var(--surface); color: var(--ink-500); position: relative; z-index: 1; }
  .iar-tl-step.done .iar-tl-ico, .iar-doc-row.done .iar-tl-ico { background: var(--green); border-color: var(--green); color: #fff; }
  .iar-tl-step.failed .iar-tl-ico, .iar-doc-row.failed .iar-tl-ico { background: var(--red); border-color: var(--red); color: #fff; }
  .iar-tl-step.skipped .iar-tl-ico, .iar-doc-row.cached .iar-tl-ico { background: var(--canvas-alt); color: var(--ink-500); }
  .iar-tl-step.running .iar-tl-ico, .iar-doc-row.running .iar-tl-ico { border-color: var(--primary-line); border-top-color: var(--primary); animation: iar-spin .8s linear infinite; }
  @keyframes iar-spin { to { transform: rotate(360deg); } }
  .iar-tl-step.queued .iar-tl-ico, .iar-doc-row.queued .iar-tl-ico { border-style: dashed; }
  .iar-tl-body { flex: 1; min-width: 0; padding-top: 2px; }
  .iar-tl-title { font-size: 13.5px; font-weight: 600; color: var(--ink); display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; }
  .iar-tl-step.queued .iar-tl-title { color: var(--ink-500); font-weight: 500; }
  .iar-tl-time { font-size: 11.5px; color: var(--ink-500); font-weight: 500; font-variant-numeric: tabular-nums; }
  .iar-tl-detail { font-size: 12.5px; color: var(--ink-500); margin-top: 2px; overflow-wrap: anywhere; }
  .iar-tl-step.failed .iar-tl-detail { color: var(--red); }
  .iar-doc-list { margin-top: 8px; border: 1px solid var(--line); border-radius: var(--r); max-height: 320px; overflow-y: auto; }
  .iar-doc-row { display: grid; grid-template-columns: 24px minmax(140px, 1.2fr) 70px minmax(120px, 1.5fr) minmax(140px, 1.6fr) 60px 70px;
    gap: 10px; align-items: center; padding: 7px 12px; border-bottom: 1px solid var(--line-soft); font-size: 12.5px; }
  .iar-doc-row:last-child { border-bottom: 0; }
  .iar-doc-row .iar-tl-ico { width: 20px; height: 20px; }
  .iar-doc-row.running { background: var(--primary-tint); }
  .iar-doc-row .ell { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .iar-doc-row.failed .iar-doc-detail { color: var(--red); }
  .iar-doc-row .num { text-align: right; font-variant-numeric: tabular-nums; color: var(--ink-500); }
  @media (max-width: 900px) { .iar-doc-row { grid-template-columns: 24px 1fr 60px; } .iar-doc-row > :nth-child(n+4) { display: none; } }

  /* Meeting pack */
  .iar-agenda { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; position: sticky; top: 0; z-index: 5;
    background: var(--canvas); padding: 8px 0; }
  .iar-agenda a { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 99px; font-size: 12px; font-weight: 500;
    background: var(--surface); border: 1px solid var(--line); color: var(--ink-700) !important; cursor: pointer; text-decoration: none !important; }
  .iar-agenda a:hover { border-color: var(--primary); color: var(--primary) !important; }
  .iar-agenda a b { width: 18px; height: 18px; border-radius: 50%; background: var(--primary-tint); color: var(--primary); font-size: 10.5px;
    display: inline-flex; align-items: center; justify-content: center; }
  .iar-sec-num { width: 26px; height: 26px; border-radius: 50%; background: var(--primary); color: #fff; font-weight: 700; font-size: 13px;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .iar-pack-sec { scroll-margin-top: 60px; }
  .iar-grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
  .iar-chart { border: 1px solid var(--line); border-radius: var(--r); padding: 12px 14px; background: var(--surface); margin-bottom: 12px; }
  .iar-chart-title { font-size: 13px; font-weight: 600; color: var(--ink); }
  .iar-chart-sub { font-size: 11.5px; color: var(--ink-500); margin: 2px 0 8px; }
  .iar-chart svg { width: 100%; max-width: 680px; height: auto; display: block; }
  .iar-chart.wide svg { max-width: 900px; }
  .iar-charts { display: flex; flex-wrap: wrap; gap: 0 16px; }
  .iar-charts > .iar-chart { flex: 1 1 560px; min-width: 0; }
  .iar-chart svg g:hover path, .iar-chart svg g:hover rect[fill]:not([fill="transparent"]) { opacity: .85; }
  .iar-lead { font-size: 14px; color: var(--ink); }
  .iar-chip { display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px; border-radius: 99px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
  .iar-chip.good { background: #e7f7ea; color: #006c10; } .iar-chip.warning { background: #fff4dc; color: #8a5a00; }
  .iar-chip.critical { background: #fdecec; color: #b42323; } .iar-chip.nodata { background: var(--canvas-alt); color: var(--ink-500); }
  .iar-score-sum { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .iar-watch { border: 1px solid var(--line); border-left: 4px solid #fbb315; border-radius: var(--r); padding: 10px 14px; margin-bottom: 8px; }
  .iar-watch.critical { border-left-color: #dc3c3d; }
  .iar-watch .iar-fund-head b { color: var(--ink); }
  .iar-decision { border-left: 3px solid var(--primary); background: var(--primary-tint); padding: 8px 12px; border-radius: 0 6px 6px 0; margin-bottom: 6px; font-size: 13px; color: var(--ink); }
  .iar-mini-h { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .4px; color: var(--ink); margin: 0 0 8px; }
  .iar-appx { border: 1px solid var(--line); border-radius: var(--r); margin-bottom: 8px; }
  .iar-appx summary { cursor: pointer; padding: 10px 14px; font-size: 13px; font-weight: 600; color: var(--ink); }
  .iar-appx[open] summary { border-bottom: 1px solid var(--line-soft); }
  .iar-appx-body { padding: 12px 14px; }
  @media (max-width: 1100px) { .iar-grid2 { grid-template-columns: 1fr; } }
  .modal-content { background: #fff !important; }
  .iar-preview-wrap { position: relative; height: 78vh; background: #525659; border-radius: 8px; overflow: hidden; }
  .iar-preview-frame { width: 100%; height: 100%; border: 0; display: block; }
  .iar-preview-loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 14px; }
  .iar-json-hint { font-size: 12px; color: #64748b; margin-bottom: 8px; }

  @media (max-width: 1100px) { .iar-stat-row, .iar-stat-row.four { grid-template-columns: repeat(2, 1fr); } .iar-two { grid-template-columns: 1fr; } }
  @media (max-width: 600px) { .iar-wrap { padding: 14px 16px 40px; } .iar-stat-row, .iar-stat-row.four { grid-template-columns: 1fr; } .iar-alloc-row { grid-template-columns: 1fr 60px; } .iar-alloc-row .iar-alloc-bar, .iar-alloc-row .iar-alloc-amt { display: none; } }
`
		)
		.appendTo("head");

	const page = frappe.ui.make_app_page({
		parent: wrapper,
		title: "Investment Analysis",
		single_column: true,
	});
	page.add_action_item(__("Fund Document Dashboard"), () =>
		frappe.set_route("fund-document-dashboard")
	);
	page.add_action_item(__("Investment Reports"), () =>
		frappe.set_route("List", "Investment Report")
	);
	page.add_action_item(__("Document Extractions"), () =>
		frappe.set_route("List", "Document Extraction")
	);
	page.add_action_item(__("Investment AI Settings"), () =>
		frappe.set_route("Form", "Investment AI Settings")
	);
	$(wrapper).css({ "max-width": "100%", padding: "0" });

	page.main.html(`
<div class="iar-wrap">
  <div id="iar-home">
    <section class="iar-hero">
      <div>
        <div class="iar-eyebrow">${__("Investments")} · ${esc(
		frappe.datetime.str_to_user(frappe.datetime.get_today())
	)}</div>
        <h1 class="iar-hello">${__("Investment Analysis Report")}</h1>
        <p class="iar-lede">${__(
			"Committee report built from the Fund Documents in the Document Management System - figures read by AI, calculated by the system, approved by you."
		)}</p>
      </div>
      <div class="iar-hero-actions">
        <button class="iar-hero-btn" id="iar-hero-reports">${icon("list", 16)} ${__(
		"Saved reports"
	)}</button>
        <button class="iar-hero-btn primary" id="iar-hero-new">${icon("sparkle", 16)} ${__(
		"New report"
	)}</button>
      </div>
    </section>

    <div class="iar-steps">
      <div class="iar-step"><span class="iar-step-num">1</span><div><b>${__(
			"Choose period"
		)}</b>${__("Financial year, quarter and funds")}</div></div>
      <div class="iar-step"><span class="iar-step-num">2</span><div><b>${__(
			"Read & verify documents"
		)}</b>${__("AI extracts figures, you check them")}</div></div>
      <div class="iar-step"><span class="iar-step-num">3</span><div><b>${__(
			"Generate report"
		)}</b>${__("Figures + AI commentary")}</div></div>
      <div class="iar-step"><span class="iar-step-num">4</span><div><b>${__(
			"Approve & download"
		)}</b>${__("PDF for the meeting")}</div></div>
    </div>

    <div class="iar-card filters" id="iar-setup-card">
      <div class="iar-card-header">
        <div class="iar-card-header-icon">${icon("search", 15)}</div>
        <div class="iar-card-header-text"><h3>${__("Report Setup")}</h3></div>
      </div>
      <div class="iar-card-body">
        <div class="iar-filter-grid">
          <div class="iar-field"><label>${__(
				"Financial Year"
			)}</label><select class="iar-input" id="iar-fy"></select></div>
          <div class="iar-field"><label>${__("Quarter")}</label>
            <select class="iar-input" id="iar-quarter"><option value="">${__(
				"Full year"
			)}</option><option>Q1</option><option>Q2</option><option>Q3</option><option>Q4</option></select></div>
          <div class="iar-field"><label>${__("Fund Status")}</label>
            <select class="iar-input" id="iar-status"><option>Existing</option><option>Pipeline</option><option>All</option></select></div>
          <div class="iar-field" id="iar-funds-field">
            <label>${__("Funds")}</label>
            <button type="button" class="iar-ms-btn" id="iar-funds-btn">${__(
				"All funds"
			)} ▾</button>
            <div class="iar-ms-panel" id="iar-funds-panel">
              <div class="iar-ms-actions">
                <button type="button" class="iar-ms-action" data-ms="all">${__(
					"Select All"
				)}</button>
                <button type="button" class="iar-ms-action" data-ms="clear">${__("Clear")}</button>
              </div>
              <div id="iar-funds-list"></div>
            </div>
          </div>
          <div class="iar-field" id="iar-meeting-field"></div>
          <div class="iar-field"><label>${__(
				"Report Title (optional)"
			)}</label><input class="iar-input" id="iar-title" placeholder="${__(
		"Investment Review - FY Q"
	)}"></div>
        </div>
        <div class="iar-filter-actions">
          <button class="iar-btn" id="iar-find">${icon("search", 14)} ${__(
		"Find Documents"
	)}</button>
          <button class="iar-btn iar-btn-primary" id="iar-generate">${icon("sparkle", 14)} ${__(
		"Generate Report"
	)}</button>
        </div>
      </div>
    </div>

    <div class="iar-card">
      <div class="iar-card-header">
        <div class="iar-card-header-icon">${icon("folder", 15)}</div>
        <div class="iar-card-header-text"><h3>${__(
			"Source Documents"
		)}</h3><div class="iar-hint">${__(
		"Fund Documents for the selected period - each is read by AI once and can be checked before it is used"
	)}</div></div>
        <div class="iar-card-actions">
          <button class="iar-btn iar-btn-sm" id="iar-extract-sel">${icon("sparkle", 13)} ${__(
		"Read Selected"
	)}</button>
          <button class="iar-btn iar-btn-sm" id="iar-extract-pending">${icon("sparkle", 13)} ${__(
		"Read All Pending"
	)}</button>
        </div>
      </div>
      <div class="iar-card-body">
        <div class="iar-stat-row four" id="iar-doc-stats" style="margin-bottom:16px"></div>
        <div id="iar-docs"><div class="iar-empty">${__(
			"Choose a period and click Find Documents."
		)}</div></div>
      </div>
    </div>

    <div class="iar-card" id="iar-reports-card">
      <div class="iar-card-header">
        <div class="iar-card-header-icon">${icon("list", 15)}</div>
        <div class="iar-card-header-text"><h3>${__(
			"Saved Reports"
		)}</h3><div class="iar-hint">${__("Click a report to open it")}</div></div>
        <button class="iar-btn iar-btn-sm" id="iar-reload-reports">${icon("refresh", 13)} ${__(
		"Refresh"
	)}</button>
      </div>
      <div class="iar-card-body" id="iar-reports"></div>
    </div>
  </div>

  <div id="iar-report" style="display:none"></div>
</div>
`);

	const $w = $(wrapper);
	const state = { docs: [], selectedFunds: [], report: null, pollTimer: null };

	/* ── Formatting ── */
	function cr(v) {
		if (v == null) return "-";
		return (v / 1e7).toLocaleString("en-IN", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2,
		});
	}
	function money(v, cur) {
		if (v == null) return "-";
		if (!cur || cur === "INR") return cr(v);
		return `${cur} ${Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
	}
	function num(v, suffix, digits) {
		if (v == null || v === "") return "-";
		const n = Number(v);
		if (isNaN(n)) return esc(v);
		return (
			n.toLocaleString("en-IN", {
				minimumFractionDigits: digits == null ? 2 : digits,
				maximumFractionDigits: digits == null ? 2 : digits,
			}) + (suffix || "")
		);
	}
	function statusBadge(status) {
		const cls =
			{
				Verified: "green",
				Extracted: "blue",
				Ready: "blue",
				Approved: "green",
				Failed: "red",
				Processing: "amber",
				Generating: "amber",
				Pending: "",
				Draft: "",
			}[status] || "";
		return `<span class="iar-badge ${cls}">${esc(__(status || "Pending"))}</span>`;
	}
	function filterArgs() {
		return {
			financial_year: $w.find("#iar-fy").val(),
			quarter: $w.find("#iar-quarter").val(),
			fund_status: $w.find("#iar-status").val(),
			funds: JSON.stringify(state.selectedFunds),
		};
	}

	/* ── Setup filters ── */
	const meetingCtrl = frappe.ui.form.make_control({
		df: { fieldname: "meeting_date", fieldtype: "Date", label: __("Meeting Date") },
		parent: $w.find("#iar-meeting-field"),
		render_input: true,
	});

	function loadFilterOptions() {
		const fy = $w.find("#iar-fy").val();
		frappe
			.call({ method: API + "get_filter_options", args: { financial_year: fy || null } })
			.then((r) => {
				const o = r.message || {};
				if (!fy) {
					$w.find("#iar-fy").html(
						(o.financial_years || []).map((y) => `<option>${esc(y)}</option>`).join("")
					);
				}
				state.selectedFunds = state.selectedFunds.filter((f) =>
					(o.funds || []).includes(f)
				);
				$w.find("#iar-funds-list").html(
					(o.funds || [])
						.map(
							(f) => `
			<label class="iar-ms-item"><input type="checkbox" class="iar-fund-cb" value="${esc(f)}" ${
								state.selectedFunds.includes(f) ? "checked" : ""
							}> ${esc(f)}</label>`
						)
						.join("") || `<div class="iar-empty">${__("No funds")}</div>`
				);
				refreshFundsBtn();
				if (!fy && (o.financial_years || []).length) loadFilterOptions();
			});
	}
	function refreshFundsBtn() {
		const n = state.selectedFunds.length;
		$w.find("#iar-funds-btn").text(
			`${
				n === 0
					? __("All funds")
					: n === 1
					? state.selectedFunds[0]
					: __("{0} selected", [n])
			} ▾`
		);
	}
	$w.on("change", "#iar-fy", () => {
		state.selectedFunds = [];
		loadFilterOptions();
	});
	$w.on("click", "#iar-funds-btn", (e) => {
		e.stopPropagation();
		$w.find("#iar-funds-panel").toggle();
	});
	$(document)
		.off("click.iarms")
		.on("click.iarms", (e) => {
			if (!$(e.target).closest("#iar-funds-field").length)
				$w.find("#iar-funds-panel").hide();
		});
	$w.on("change", ".iar-fund-cb", () => {
		state.selectedFunds = $w
			.find(".iar-fund-cb:checked")
			.map(function () {
				return $(this).val();
			})
			.get();
		refreshFundsBtn();
	});
	$w.on("click", "[data-ms]", function () {
		$w.find(".iar-fund-cb").prop("checked", $(this).data("ms") === "all");
		state.selectedFunds = $w
			.find(".iar-fund-cb:checked")
			.map(function () {
				return $(this).val();
			})
			.get();
		refreshFundsBtn();
	});

	/* ── Source documents ── */
	function loadDocuments() {
		const args = filterArgs();
		if (!args.financial_year) {
			frappe.msgprint(__("Choose a Financial Year first."));
			return;
		}
		frappe
			.call({
				method: API + "get_documents",
				args,
				freeze: true,
				freeze_message: __("Finding documents..."),
			})
			.then((r) => {
				state.docs = r.message || [];
				renderDocuments();
			});
	}

	function renderDocuments() {
		const docs = state.docs;
		const count = (s) => docs.filter((d) => (d.extraction_status || "Pending") === s).length;
		const done = count("Extracted") + count("Verified");
		$w.find("#iar-doc-stats").html(`
		<div class="iar-stat blue"><div class="iar-stat-lbl">${__(
			"Documents"
		)}</div><div class="iar-stat-val">${docs.length}</div><div class="iar-stat-foot">${
			new Set(docs.map((d) => d.fund_name)).size
		} ${__("funds")}</div></div>
		<div class="iar-stat grey"><div class="iar-stat-lbl">${__(
			"Read by AI"
		)}</div><div class="iar-stat-val">${done}</div><div class="iar-stat-foot">${
			count("Pending") + count("Processing")
		} ${__("pending")}</div></div>
		<div class="iar-stat green"><div class="iar-stat-lbl">${__(
			"Verified"
		)}</div><div class="iar-stat-val">${count(
			"Verified"
		)}</div><div class="iar-stat-foot">${__("checked by a person")}</div></div>
		<div class="iar-stat ${count("Failed") ? "red" : "grey"}"><div class="iar-stat-lbl">${__(
			"Failed"
		)}</div><div class="iar-stat-val">${count("Failed")}</div><div class="iar-stat-foot">${__(
			"could not be read"
		)}</div></div>
	`);
		if (!docs.length) {
			$w.find("#iar-docs").html(
				`<div class="iar-empty">${__(
					"No Fund Documents found for this period. Check the financial year / quarter tags on the Fund Documents."
				)}</div>`
			);
			return;
		}
		const rows = docs
			.map(
				(d) => `
		<tr data-name="${esc(d.name)}">
			<td><input type="checkbox" class="iar-doc-cb" value="${esc(d.name)}"></td>
			<td><b style="color:var(--ink)">${esc(d.fund_name || "-")}</b><div class="iar-fund-meta">${esc(
					d.asset_head || ""
				)}${d.sub_head ? " / " + esc(d.sub_head) : ""}</div></td>
			<td><span class="iar-badge">${esc(d.category || "-")}</span></td>
			<td>${esc(d.quarter || "")} ${esc(d.month || "")} ${esc(d.calendar_year || "")}</td>
			<td>${esc(d.current_fund_status || "")}</td>
			<td style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(
				d.original_filename
			)}">
				${
					d.file
						? `<a href="${esc(d.file)}" target="_blank" rel="noopener">${esc(
								d.original_filename || d.file
						  )}</a>`
						: "-"
				}</td>
			<td>${statusBadge(d.extraction_status)}${
					d.extraction_error
						? `<div class="iar-warn" title="${esc(d.extraction_error)}">${icon(
								"alert",
								12
						  )} ${esc(d.extraction_error.slice(0, 60))}</div>`
						: ""
				}</td>
			<td style="white-space:nowrap">
				${
					["Extracted", "Verified"].includes(d.extraction_status)
						? `<button class="iar-btn iar-btn-sm iar-review" data-name="${esc(
								d.name
						  )}">${icon("edit", 12)} ${__("Review")}</button>`
						: `<button class="iar-btn iar-btn-sm iar-extract-one" data-name="${esc(
								d.name
						  )}" ${d.extraction_status === "Processing" ? "disabled" : ""}>${icon(
								"sparkle",
								12
						  )} ${__("Read")}</button>`
				}
				<a class="iar-btn iar-btn-sm" href="${frappe.utils.get_form_link(
					"Fund Document",
					d.name
				)}" target="_blank" rel="noopener" title="${__("Open Fund Document")}">${icon(
					"externalLink",
					12
				)}</a>
			</td>
		</tr>`
			)
			.join("");
		$w.find("#iar-docs").html(`
		<div class="iar-hint-bar">${icon("info", 14)} ${__(
			"Statements (CAS / SOA) give investment and transaction figures; Portfolio Updates, Investor Reports and Newsletters give performance and commentary; Pitch Decks and DD packs feed the pipeline section."
		)}</div>
		<div class="iar-tbl-scroll"><table class="iar-tbl">
			<thead><tr><th style="width:30px"><input type="checkbox" id="iar-doc-all"></th><th>${__(
				"Fund"
			)}</th><th>${__("Category")}</th><th>${__("Period")}</th><th>${__(
			"Status"
		)}</th><th>${__("File")}</th><th>${__("AI Reading")}</th><th></th></tr></thead>
			<tbody>${rows}</tbody>
		</table></div>`);
	}

	$w.on("change", "#iar-doc-all", function () {
		$w.find(".iar-doc-cb").prop("checked", this.checked);
	});

	function extract(names, force) {
		if (!names.length) {
			frappe.show_alert({ message: __("Nothing to read."), indicator: "orange" });
			return;
		}
		frappe
			.call({
				method: API + "extract_documents",
				args: { names: JSON.stringify(names), force: force ? 1 : 0 },
			})
			.then(() => {
				frappe.show_alert({
					message: __("Reading {0} document(s) in the background...", [names.length]),
					indicator: "blue",
				});
				state.docs.forEach((d) => {
					if (names.includes(d.name) && d.extraction_status !== "Verified")
						d.extraction_status = "Processing";
				});
				renderDocuments();
				startDocPolling();
			});
	}
	$w.on("click", ".iar-extract-one", function () {
		extract([$(this).data("name")], true);
	});
	$w.on("click", "#iar-extract-sel", () => {
		extract(
			$w
				.find(".iar-doc-cb:checked")
				.map(function () {
					return $(this).val();
				})
				.get(),
			true
		);
	});
	$w.on("click", "#iar-extract-pending", () => {
		extract(
			state.docs
				.filter(
					(d) => !["Extracted", "Verified", "Processing"].includes(d.extraction_status)
				)
				.map((d) => d.name),
			false
		);
	});

	// Realtime updates (with polling as a fallback when socket.io isn't running).
	frappe.realtime.off("investment_extraction_progress");
	frappe.realtime.on("investment_extraction_progress", (data) => {
		const d = state.docs.find((x) => x.name === data.fund_document);
		if (d) {
			d.extraction_status = data.status;
			renderDocuments();
		}
	});
	let docPoll = null;
	function startDocPolling() {
		clearInterval(docPoll);
		docPoll = setInterval(() => {
			if (!$w.find("#iar-home").is(":visible")) return;
			frappe.call({ method: API + "get_documents", args: filterArgs() }).then((r) => {
				state.docs = r.message || [];
				renderDocuments();
				if (!state.docs.some((d) => d.extraction_status === "Processing"))
					clearInterval(docPoll);
			});
		}, 6000);
	}

	/* ── Review one extraction ── */
	$w.on("click", ".iar-review", function () {
		openReview($(this).data("name"));
	});

	function openReview(name) {
		frappe
			.call({ method: API + "get_extraction", args: { fund_document: name } })
			.then((r) => {
				const x = r.message;
				if (!x) return;
				const d = new frappe.ui.Dialog({
					title: __("Review figures - {0} ({1})", [
						x.fund_name || name,
						x.category || "",
					]),
					size: "extra-large",
					fields: [
						{ fieldtype: "HTML", fieldname: "info" },
						{
							fieldtype: "Code",
							fieldname: "json",
							options: "JSON",
							default: x.extracted_json || "{}",
						},
					],
					primary_action_label: __("Save & Mark Verified"),
					primary_action: (v) => save(v.json, 1),
					secondary_action_label: __("Save Only"),
					secondary_action: () => save(d.get_value("json"), 0),
				});
				function save(json, verify) {
					frappe
						.call({
							method: API + "save_extraction",
							args: { fund_document: name, extracted_json: json, verify },
						})
						.then((res) => {
							const doc = state.docs.find((z) => z.name === name);
							if (doc) doc.extraction_status = res.message;
							renderDocuments();
							d.hide();
							frappe.show_alert({
								message: verify ? __("Marked as Verified") : __("Saved"),
								indicator: "green",
							});
						});
				}
				d.fields_dict.info.$wrapper.html(`
			<div class="iar-json-hint">
				${statusBadge(x.status)} &nbsp;
				${
					x.file
						? `<a href="${esc(x.file)}" target="_blank" rel="noopener">${icon(
								"externalLink",
								12
						  )} ${__("Open the PDF side by side")}</a> &nbsp;|&nbsp;`
						: ""
				}
				${__("Model")}: ${esc(x.model || "-")} &nbsp;|&nbsp; ${__("Cost")}: $${num(x.cost_usd, "", 4)}
				${x.verified_by ? `&nbsp;|&nbsp; ${__("Verified by")} ${esc(x.verified_by)}` : ""}
				<br>${__(
					"Check position (commitment, drawn_down, nav...) and transactions against the PDF. Amounts are absolute numbers (not lakhs/crores). Unknown values should be null."
				)}
			</div>`);
				d.show();
			});
	}

	/* ── Reports ── */
	function loadReports() {
		frappe.call({ method: API + "list_reports" }).then((r) => {
			const rows = r.message || [];
			if (!rows.length) {
				$w.find("#iar-reports").html(
					`<div class="iar-empty">${__("No reports yet.")}</div>`
				);
				return;
			}
			$w.find("#iar-reports").html(`<div class="iar-tbl-scroll"><table class="iar-tbl">
			<thead><tr><th>${__("Report")}</th><th>${__("Period")}</th><th>${__("Funds")}</th><th>${__(
				"Meeting"
			)}</th><th class="num">${__("Documents")}</th><th>${__("Status")}</th><th>${__(
				"Updated"
			)}</th><th></th></tr></thead>
			<tbody>${rows
				.map(
					(x) => `
				<tr class="iar-clickable iar-open-report" data-name="${esc(x.name)}">
					<td><b style="color:var(--ink)">${esc(x.report_title)}</b><div class="iar-fund-meta">${esc(
						x.name
					)}</div></td>
					<td>${esc(x.financial_year)} ${esc(x.quarter || "")}</td><td>${esc(x.fund_status)}</td>
					<td>${x.meeting_date ? frappe.datetime.str_to_user(x.meeting_date) : "-"}</td>
					<td class="num">${x.documents_used || 0}</td><td>${statusBadge(x.status)}</td>
					<td>${frappe.datetime.comment_when(x.modified)}</td>
					<td style="white-space:nowrap;text-align:right">
						${
							["Ready", "Approved"].includes(x.status)
								? `<button class="iar-btn iar-btn-sm iar-preview" data-name="${esc(
										x.name
								  )}" data-title="${esc(x.report_title)}">${icon("file", 12)} ${__(
										"Preview"
								  )}</button>`
								: ""
						}
						<button class="iar-btn iar-btn-sm">${__("Open")}</button>
					</td>
				</tr>`
				)
				.join("")}</tbody></table></div>`);
		});
	}
	$w.on("click", ".iar-open-report", function () {
		openReport($(this).data("name"));
	});
	$w.on("click", "#iar-reload-reports", loadReports);
	$w.on("click", "#iar-find", loadDocuments);
	const scrollTo = (sel) => {
		const el = $w.find(sel)[0];
		if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
	};
	$w.on("click", "#iar-hero-reports", () => scrollTo("#iar-reports-card"));
	$w.on("click", "#iar-hero-new", () => {
		scrollTo("#iar-setup-card");
		$w.find("#iar-fy").trigger("focus");
	});

	$w.on("click", "#iar-generate", () => {
		const args = filterArgs();
		if (!args.financial_year) {
			frappe.msgprint(__("Choose a Financial Year first."));
			return;
		}
		const pending = state.docs.filter(
			(d) => !["Extracted", "Verified"].includes(d.extraction_status)
		).length;
		const msg = pending
			? __(
					"{0} document(s) have not been read yet - they will be read by AI first (this can take a few minutes). Continue?",
					[pending]
			  )
			: __("Generate the report for {0} {1}?", [
					args.financial_year,
					args.quarter || __("(full year)"),
			  ]);
		frappe.confirm(msg, () => {
			frappe
				.call({
					method: API + "create_report",
					args: Object.assign(args, {
						meeting_date: meetingCtrl.get_value() || null,
						report_title: $w.find("#iar-title").val() || null,
					}),
					freeze: true,
				})
				.then((r) => openReport(r.message));
		});
	});

	function openReport(name) {
		frappe.call({ method: API + "get_report", args: { name } }).then((r) => {
			state.report = r.message;
			$w.find("#iar-home").hide();
			$w.find("#iar-report").show();
			renderReport();
			window.history.replaceState(
				null,
				"",
				`${pageUrl()}?report=${encodeURIComponent(name)}`
			);
			clearInterval(state.pollTimer);
			if (state.report.status === "Generating") {
				state.pollTimer = setInterval(() => {
					frappe.call({ method: API + "get_report", args: { name } }).then((res) => {
						if (!state.report || state.report.name !== name) return;
						const statusChanged = res.message.status !== state.report.status;
						state.report = res.message;
						if (statusChanged) renderReport();
						else updateProgress();
						if (res.message.status !== "Generating") {
							clearInterval(state.pollTimer);
							loadReports();
						}
					});
				}, 4000);
			}
		});
	}
	frappe.realtime.off("investment_report_progress");
	frappe.realtime.on("investment_report_progress", (data) => {
		if (!state.report || state.report.name !== data.report) return;
		if (data.log) state.report.progress_log = data.log;
		if (data.done || data.failed) {
			openReport(data.report);
			return;
		}
		updateProgress();
	});

	/* ── Live progress timeline ── */
	const STEP_ICON = { done: "check", failed: "x", skipped: "minus", cached: "check" };
	function fmtDur(sec) {
		sec = Math.max(0, Math.round(sec || 0));
		return sec < 60
			? `${sec}s`
			: `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;
	}
	const nowSec = () => Date.now() / 1000;
	function logPct(log) {
		if (!log) return 3;
		const w = { find: 5, read: 65, calculate: 10, write: 18, done: 2 };
		let total = 0;
		(log.steps || []).forEach((st) => {
			if (st.status === "done" || st.status === "skipped") total += w[st.key];
			else if (st.status === "running" && st.key === "read") {
				const docs = (log.documents || []).filter((d) => d.status !== "cached");
				const fin = docs.filter((d) => ["done", "failed"].includes(d.status)).length;
				total += w.read * (docs.length ? fin / docs.length : 1);
			} else if (st.status === "running") total += w[st.key] * 0.3;
		});
		return Math.max(3, Math.min(100, Math.round(total)));
	}
	// Running steps carry data-since (epoch seconds) - a 1s ticker updates them.
	function timeCell(item) {
		if (item.status === "running" && item.started)
			return `<span class="iar-tl-time" data-since="${item.started}">${fmtDur(
				nowSec() - item.started
			)}</span>`;
		if (item.started && item.ended && item.status !== "skipped")
			return `<span class="iar-tl-time">${fmtDur(item.ended - item.started)}</span>`;
		return '<span class="iar-tl-time"></span>';
	}
	function docRows(log) {
		const docs = log.documents || [];
		if (!docs.length) return "";
		return `<div class="iar-doc-list">${docs
			.map(
				(d) => `
		<div class="iar-doc-row ${d.status}">
			<span class="iar-tl-ico">${STEP_ICON[d.status] ? icon(STEP_ICON[d.status], 11) : ""}</span>
			<span class="ell" title="${esc(d.fund)}"><b style="color:var(--ink)">${esc(d.fund)}</b></span>
			<span><span class="iar-badge">${esc(d.category || "-")}</span></span>
			<span class="ell" title="${esc(d.file)}">${esc(d.file)}</span>
			<span class="ell iar-doc-detail" title="${esc(d.detail)}">${esc(
					d.status === "queued" ? __("Waiting...") : d.detail
				)}</span>
			<span class="num">${timeCell(d)}</span>
			<span class="num">${d.cost != null ? "$" + Number(d.cost).toFixed(4) : ""}</span>
		</div>`
			)
			.join("")}</div>`;
	}
	function progressHtml(rep, finishedView) {
		const log = rep.progress_log;
		if (!log) {
			return `<div class="iar-fund-meta">${esc(
				rep.progress || __("Queued - waiting for a background worker...")
			)}</div>`;
		}
		const steps = (log.steps || [])
			.map((st) => {
				const showDocs = st.key === "read" && (log.documents || []).length;
				return `<div class="iar-tl-step ${st.status}">
			<span class="iar-tl-ico">${STEP_ICON[st.status] ? icon(STEP_ICON[st.status], 12) : ""}</span>
			<div class="iar-tl-body">
				<div class="iar-tl-title">${esc(__(st.label))} ${timeCell(st)}</div>
				${st.detail ? `<div class="iar-tl-detail">${esc(st.detail)}</div>` : ""}
				${showDocs && (!finishedView || st.status !== "skipped") ? docRows(log) : ""}
			</div>
		</div>`;
			})
			.join("");
		const cost = (log.documents || []).reduce((sum, d) => sum + (Number(d.cost) || 0), 0);
		const elapsed = finishedView
			? ""
			: `${__("Elapsed")} <span data-since="${log.started}">${fmtDur(
					nowSec() - log.started
			  )}</span>`;
		return `
		${
			finishedView
				? ""
				: `<div class="iar-progress-bar"><div id="iar-progress-fill" style="width:${logPct(
						log
				  )}%"></div></div>`
		}
		<div class="iar-progress-meta" style="margin:6px 0 0">${elapsed}${
			cost ? ` · ${__("Reading cost")} $${cost.toFixed(4)}` : ""
		}</div>
		<div class="iar-tl">${steps}</div>`;
	}
	function updateProgress() {
		const rep = state.report;
		if (!rep || rep.status !== "Generating") return;
		$w.find("#iar-progress-live").html(progressHtml(rep, false));
		$w.find("#iar-progress-pct").text(`${logPct(rep.progress_log)}%`);
	}
	setInterval(() => {
		$w.find("[data-since]").each(function () {
			$(this).text(fmtDur(nowSec() - Number($(this).data("since"))));
		});
	}, 1000);

	function backHome() {
		clearInterval(state.pollTimer);
		state.report = null;
		$w.find("#iar-report").hide().empty();
		$w.find("#iar-home").show();
		window.history.replaceState(null, "", pageUrl());
		loadReports();
	}

	function card(id, iconName, title, hint, body, actions) {
		return `<div class="iar-card" id="${id}">
		<div class="iar-card-header">
			<div class="iar-card-header-icon">${icon(iconName, 15)}</div>
			<div class="iar-card-header-text"><h3>${title}</h3>${
			hint ? `<div class="iar-hint">${hint}</div>` : ""
		}</div>
			${actions || ""}
		</div>
		<div class="iar-card-body">${body}</div>
	</div>`;
	}

	function renderReport() {
		const rep = state.report;
		const s = rep.snapshot;
		const n = rep.narrative || {};
		const approved = rep.status === "Approved";
		const ready = ["Ready", "Approved"].includes(rep.status) && s;

		let html = `
	<div class="iar-page-header">
		<button class="iar-btn iar-btn-sm" id="iar-back">${icon("back", 13)} ${__("Back")}</button>
		<div class="iar-page-header-icon">${icon("chart", 19)}</div>
		<div>
			<h1 class="iar-page-title">${esc(rep.report_title)} ${statusBadge(rep.status)}</h1>
			<p class="iar-page-sub">${esc(rep.name)} · ${esc(rep.financial_year)} ${esc(
			rep.quarter || __("full year")
		)} · ${esc(rep.fund_status)} ${__("funds")}
				${rep.meeting_date ? ` · ${__("Meeting")} ${frappe.datetime.str_to_user(rep.meeting_date)}` : ""}
				${approved ? ` · ${__("Approved by")} ${esc(rep.approved_by)}` : ""}</p>
		</div>
		<div class="iar-header-actions">
			${
				ready
					? `<button class="iar-btn iar-preview" data-name="${esc(
							rep.name
					  )}" data-title="${esc(rep.report_title)}">${icon("file", 14)} ${__(
							"Preview PDF"
					  )}</button>
			           <button class="iar-btn" id="iar-pdf">${icon("download", 14)} ${__(
							"Download PDF"
					  )}</button>
			           <button class="iar-btn" id="iar-csv">${icon("download", 14)} ${__(
							"Export CSV"
					  )}</button>`
					: ""
			}
			${
				ready && !approved
					? `<button class="iar-btn" id="iar-edit">${icon("edit", 14)} ${__(
							"Edit Commentary"
					  )}</button>
			           <button class="iar-btn" id="iar-regen">${icon("refresh", 14)} ${__(
							"Regenerate"
					  )}</button>
			           <button class="iar-btn iar-btn-primary" id="iar-approve">${icon("check", 14)} ${__(
							"Approve"
					  )}</button>`
					: ""
			}
			${
				rep.status === "Failed"
					? `<button class="iar-btn iar-btn-primary" id="iar-retry">${icon(
							"refresh",
							14
					  )} ${__("Retry")}</button>`
					: ""
			}
		</div>
	</div>`;

		if (rep.status === "Generating") {
			html += `<div class="iar-progress">
			<div class="iar-progress-head"><b>${__("Generating report...")}</b>
				<span class="iar-badge blue" id="iar-progress-pct">${logPct(rep.progress_log)}%</span>
				<span class="iar-progress-meta">${__(
					"You can leave this page - it keeps running in the background."
				)}</span>
				<button class="iar-btn iar-btn-sm" id="iar-restart" title="${__(
					"Use this if the run stopped, e.g. after the server was restarted. Documents already read are reused."
				)}">${icon("refresh", 12)} ${__("Restart")}</button></div>
			<div id="iar-progress-live">${progressHtml(rep, false)}</div>
		</div>`;
		}
		if (rep.status === "Failed") {
			html += `<div class="iar-progress" style="border-color:var(--red-line)"><b style="color:var(--red)">${__(
				"Generation failed"
			)}</b>
			<div class="iar-fund-meta">${esc(rep.error)}</div>
			${rep.progress_log ? progressHtml(rep, true) : ""}</div>`;
		}
		if (!ready) {
			$w.find("#iar-report").html(html);
			return;
		}

		if (!approved) {
			html += `<div class="iar-hint-bar" style="border-color:var(--amber-line);background:var(--amber-tint);color:var(--amber)">${icon(
				"alert",
				14
			)}
			${__(
				"Draft - figures were read from documents by AI. Check the Data Quality section, then Approve to lock the report and save the PDF."
			)}</div>`;
		}

		/* ── Meeting pack: agenda + numbered sections (same order as the PDF) ── */
		const ch = rep.charts || {};
		const ti = (s.totals || {}).INR;
		const sc = s.score_counts || {};
		const SCORE_ICON = { good: "check", warning: "alert", critical: "x", nodata: "minus" };
		const chip = (score) =>
			`<span class="iar-chip ${score.status}">${icon(
				SCORE_ICON[score.status] || "info",
				11
			)} ${esc(__(score.label))}</span>`;
		const list = (items) =>
			(items || []).length
				? `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
				: `<div class="iar-fund-meta">-</div>`;
		const chartBox = (svg, title, sub, wide) =>
			svg
				? `<div class="iar-chart${
						wide ? " wide" : ""
				  }"><div class="iar-chart-title">${title}</div>${
						sub ? `<div class="iar-chart-sub">${sub}</div>` : ""
				  }${svg}</div>`
				: "";
		const prose = (t) => (t ? `<p class="iar-prose iar-lead">${esc(t)}</p>` : "");
		const section = (no, id, iconName, title, hint, body) => `
		<div class="iar-card iar-pack-sec" id="${id}">
			<div class="iar-card-header">
				<span class="iar-sec-num">${no}</span>
				<div class="iar-card-header-text"><h3>${title}</h3>${
			hint ? `<div class="iar-hint">${hint}</div>` : ""
		}</div>
				<div class="iar-card-header-icon">${icon(iconName, 15)}</div>
			</div>
			<div class="iar-card-body">${body}</div>
		</div>`;

		const AGENDA = [
			["iar-s1", __("At a glance")],
			["iar-s2", __("Scorecard")],
			["iar-s3", __("Deployment")],
			["iar-s4", __("Performance")],
			["iar-s5", __("Transactions")],
			["iar-s6", __("Watchlist")],
			["iar-s7", __("Pipeline")],
			["iar-s8", __("Decisions")],
			["iar-appendix", __("Appendix")],
		];
		html += `<nav class="iar-agenda">${AGENDA.map(
			([id, label], i) =>
				`<a data-jump="${id}">${i < 8 ? `<b>${i + 1}</b>` : ""}${label}</a>`
		).join("")}</nav>`;

		// 1 - Portfolio at a glance
		let s1 = "";
		if (ti) {
			s1 += `<div class="iar-stat-row" style="margin-bottom:16px">
			<div class="iar-stat blue"><div class="iar-stat-lbl">${__(
				"Commitment"
			)} (Rs Cr)</div><div class="iar-stat-val">${cr(
				ti.commitment
			)}</div><div class="iar-stat-foot">${ti.fund_count} ${__("funds")}</div></div>
			<div class="iar-stat grey"><div class="iar-stat-lbl">${__(
				"Paid in"
			)}</div><div class="iar-stat-val">${cr(
				ti.drawn_down
			)}</div><div class="iar-stat-foot">${num(ti.drawn_pct, "%", 1)} ${__(
				"of commitment"
			)}</div></div>
			<div class="iar-stat blue"><div class="iar-stat-lbl">${__(
				"Current NAV"
			)}</div><div class="iar-stat-val">${cr(ti.nav)}</div><div class="iar-stat-foot">${__(
				"Distributions"
			)} ${cr(ti.distributions)}</div></div>
			<div class="iar-stat ${ti.gain < 0 ? "red" : "green"}"><div class="iar-stat-lbl">TVPI (${__(
				"calc."
			)})</div><div class="iar-stat-val">${num(
				ti.tvpi,
				"x"
			)}</div><div class="iar-stat-foot">DPI ${num(ti.dpi, "x")} · ${__("Gain")} ${cr(
				ti.gain
			)}</div></div>
			<div class="iar-stat amber"><div class="iar-stat-lbl">${__(
				"Undrawn (future calls)"
			)}</div><div class="iar-stat-val">${cr(
				ti.undrawn_commitment
			)}</div><div class="iar-stat-foot">${__("Liquidity to keep ready")}</div></div>
		</div>`;
		} else {
			s1 += `<div class="iar-hint-bar">${icon("info", 14)} ${__(
				"No investment figures found - the period has no statements (CAS / SOA) with position data."
			)}</div>`;
		}
		s1 += `${prose(n.executive_summary)}
	<div class="iar-grid2" style="margin-bottom:14px">
		<div class="iar-panel green"><h4>${icon("trend", 13)} ${__("Highlights")}</h4>${list(
			n.key_highlights
		)}</div>
		<div class="iar-panel amber"><h4>${icon("alert", 13)} ${__("Concerns")}</h4>${list(
			n.key_concerns
		)}</div>
	</div>
	<div class="iar-charts">
		${chartBox(
			ch.value_created,
			__("Value created"),
			__("What we paid in vs what it is worth now (distributions received + current NAV)")
		)}
		${chartBox(ch.allocation, __("Allocation by asset head"), __("Share of current NAV (INR)"))}
	</div>`;
		html += section(
			1,
			"iar-s1",
			"dollar",
			__("Portfolio at a glance"),
			__("INR in Rs crore · TVPI / DPI calculated from our statements"),
			s1
		);

		// 2 - Fund scorecard
		const scoreRows = (s.funds || [])
			.map(
				(f) => `
		<tr><td><b style="color:var(--ink)">${esc(f.fund_name)}</b><div class="iar-fund-meta">${esc(
					f.asset_head || ""
				)}</div></td>
			<td>${chip(f.score)}</td>
			<td class="num">${num(f.metrics.drawn_pct, "%", 0)}</td>
			<td class="num">${money(f.position.nav, f.currency)}</td>
			<td class="num">${num(f.metrics.tvpi, "x")}</td>
			<td class="num">${num(f.performance.irr_pct, "%", 1)}</td>
			<td style="white-space:normal;min-width:220px">${esc(
				(f.score.reasons || []).join("; ")
			)}</td></tr>`
			)
			.join("");
		html += section(
			2,
			"iar-s2",
			"flag",
			__("Fund scorecard"),
			__("Simple, explainable rules - each status shows why"),
			`
		<div class="iar-score-sum">
			<span class="iar-chip good">${icon("check", 11)} ${__("On track")} <b>${sc.good || 0}</b></span>
			<span class="iar-chip warning">${icon("alert", 11)} ${__("Watch")} <b>${sc.warning || 0}</b></span>
			<span class="iar-chip critical">${icon("x", 11)} ${__("Action needed")} <b>${
				sc.critical || 0
			}</b></span>
			${
				sc.nodata
					? `<span class="iar-chip nodata">${icon("minus", 11)} ${__("No data")} <b>${
							sc.nodata
					  }</b></span>`
					: ""
			}
		</div>
		${
			scoreRows
				? `<div class="iar-tbl-scroll"><table class="iar-tbl"><thead><tr><th>${__(
						"Fund"
				  )}</th><th>${__("Status")}</th><th class="num">${__(
						"Drawn %"
				  )}</th><th class="num">NAV</th><th class="num">TVPI</th><th class="num">IRR (${__(
						"rep."
				  )})</th><th>${__(
						"Why"
				  )}</th></tr></thead><tbody>${scoreRows}</tbody></table></div>`
				: `<div class="iar-empty">${__("No funds")}</div>`
		}`
		);

		// 3 - Capital deployment
		html += section(
			3,
			"iar-s3",
			"pie",
			__("Capital deployment"),
			__("How much of each commitment has been called"),
			`
		${prose(n.portfolio_commentary)}
		${
			chartBox(
				ch.deployment,
				__("Share of commitment drawn, per fund"),
				__("The rest of each commitment can still be called - plan liquidity for it")
			) ||
			`<div class="iar-empty">${__(
				"No commitment / drawdown figures in this period."
			)}</div>`
		}`
		);

		// 4 - Performance
		const perfCharts =
			chartBox(
				ch.tvpi,
				__("TVPI by fund (calculated)"),
				__(
					"(NAV + distributions) / paid in. Left of the 1.0x line = currently worth less than we paid in"
				)
			) +
			(ch.benchmark
				? chartBox(
						ch.benchmark,
						__("Return vs benchmark (reported)"),
						__("Fund period return minus its benchmark, percentage points")
				  )
				: chartBox(
						ch.irr,
						__("Reported IRR by fund"),
						__(
							"As stated in the fund managers' documents - no benchmark figures were available"
						)
				  ));
		html += section(
			4,
			"iar-s4",
			"trend",
			__("Performance"),
			__("Calculated multiples from our statements · reported returns from fund documents"),
			`
		${prose(n.performance_commentary)}
		${
			perfCharts
				? `<div class="iar-charts">${perfCharts}</div>`
				: `<div class="iar-empty">${__("No performance figures in this period.")}</div>`
		}`
		);

		// 5 - Transactions & capital activity
		const cft = (s.cashflow_totals || {}).INR;
		const cfs = s.fund_cashflows || [];
		const txDate = (d) => (d ? frappe.datetime.str_to_user(d) : "-");
		const netCell = (v, cur) =>
			`<b style="color:${
				v < 0 ? "var(--iar-red, #b42323)" : "var(--iar-green, #006c10)"
			}">${money(v, cur)}</b>`;
		const isBooks = (t) => t.source_kind === "Books";
		const srcLink = (t) =>
			t.source
				? `<a href="${frappe.utils.get_form_link(
						isBooks(t) ? "Transaction" : "Fund Document",
						String(t.source)
				  )}" target="_blank" rel="noopener" title="${
						isBooks(t)
							? __("Open the Transaction entry")
							: __("Open the source document")
				  }">${icon("externalLink", 12)}</a>`
				: "";
		const srcBadge = (t) =>
			`<span class="iar-badge ${isBooks(t) ? "green" : ""}">${
				isBooks(t) ? __("Books") : __("Statement")
			}</span>`;
		const ts = s.transaction_sources || {};
		const recon = s.reconciliation || [];
		const crOrDash = (v) => (v == null ? "-" : cr(v));
		const reconRows = recon
			.map(
				(r) => `
		<tr><td><b style="color:var(--ink)">${esc(r.fund_name)}</b></td><td>${chip(r)}</td>
			<td class="num">${r.books_count}</td><td class="num">${crOrDash(r.books_net)}</td>
			<td class="num">${r.statement_count}</td><td class="num">${crOrDash(r.statement_net)}</td>
			<td class="num">${r.difference == null ? "-" : netCell(r.difference, "INR")}</td></tr>`
			)
			.join("");
		const cfRows = cfs
			.map(
				(c) => `
		<tr><td><b style="color:var(--ink)">${esc(c.fund_name)}</b>${
					c.currency !== "INR"
						? ` <span class="iar-badge">${esc(c.currency)}</span>`
						: ""
				}
				<div class="iar-fund-meta">${txDate(c.first_date)} - ${txDate(c.last_date)}</div></td>
			<td class="num">${c.count}</td><td class="num">${money(
					c.calls,
					c.currency
				)}</td><td class="num">${money(c.distributions, c.currency)}</td>
			<td class="num">${money(c.redemptions, c.currency)}</td><td class="num">${money(
					c.fees,
					c.currency
				)}</td><td class="num">${money(c.other, c.currency)}</td><td class="num">${netCell(
					c.net,
					c.currency
				)}</td></tr>`
			)
			.join("");
		const cfFoot =
			cft && cfs.length > 1
				? `<tfoot><tr><td>${__("Total (INR)")}</td><td class="num">${
						cft.count
				  }</td><td class="num">${cr(cft.calls)}</td><td class="num">${cr(
						cft.distributions
				  )}</td><td class="num">${cr(cft.redemptions)}</td><td class="num">${cr(
						cft.fees
				  )}</td><td class="num">${cr(cft.other)}</td><td class="num">${cr(
						cft.net
				  )}</td></tr></tfoot>`
				: "";
		const largest = (s.transactions || [])
			.filter((t) => t.type !== "Other")
			.sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
			.slice(0, 10)
			.map(
				(t) => `
		<tr><td>${txDate(t.date)}</td><td>${esc(t.fund_name)}</td><td><span class="iar-badge">${esc(
					t.type
				)}</span></td>
			<td style="white-space:normal">${esc(t.description)} ${srcBadge(t)}</td><td class="num">${money(
					t.amount,
					t.currency
				)}</td><td>${srcLink(t)}</td></tr>`
			)
			.join("");
		const txHead = `<thead><tr><th>${__("Date")}</th><th>${__("Fund")}</th><th>${__(
			"Type"
		)}</th><th>${__("Description")}</th><th class="num">${__(
			"Amount"
		)}</th><th></th></tr></thead>`;
		html += section(
			5,
			"iar-s5",
			"swap",
			__("Transactions & capital activity"),
			__("From our books (Transaction) and fund statements · INR in Rs crore"),
			(s.transactions || []).length
				? `
		${prose(n.transactions_commentary)}
		${
			cft
				? `<div class="iar-stat-row" style="margin-bottom:14px">
			<div class="iar-stat blue"><div class="iar-stat-lbl">${__(
				"Capital called"
			)} (Rs Cr)</div><div class="iar-stat-val">${cr(
						cft.calls
				  )}</div><div class="iar-stat-foot">${__("Paid into funds")}</div></div>
			<div class="iar-stat green"><div class="iar-stat-lbl">${__(
				"Distributions"
			)}</div><div class="iar-stat-val">${cr(
						cft.distributions
				  )}</div><div class="iar-stat-foot">${__("Income paid to us")}</div></div>
			<div class="iar-stat green"><div class="iar-stat-lbl">${__(
				"Redemptions"
			)}</div><div class="iar-stat-val">${cr(
						cft.redemptions
				  )}</div><div class="iar-stat-foot">${__("Capital returned")}</div></div>
			<div class="iar-stat grey"><div class="iar-stat-lbl">${__(
				"Fees & taxes"
			)}</div><div class="iar-stat-val">${cr(cft.fees)}</div><div class="iar-stat-foot">${__(
						"Charged by funds"
				  )}</div></div>
			<div class="iar-stat ${cft.net < 0 ? "amber" : "green"}"><div class="iar-stat-lbl">${__(
						"Net cash flow"
				  )}</div><div class="iar-stat-val">${cr(
						cft.net
				  )}</div><div class="iar-stat-foot">${
						cft.net < 0 ? __("Net cash paid out") : __("Net cash back to us")
				  } · ${cft.count} ${__("entries")}</div></div>
		</div>`
				: ""
		}
		${chartBox(
			ch.activity,
			__("Capital calls vs distributions by month"),
			__("Rs crore - hover a month for exact amounts"),
			true
		)}
		<h4 class="iar-subhead">${__("Cash flows by fund")}</h4>
		<div class="iar-tbl-scroll"><table class="iar-tbl"><thead><tr><th>${__(
			"Fund"
		)}</th><th class="num">${__("Entries")}</th><th class="num">${__(
						"Called"
				  )}</th><th class="num">${__("Distributions")}</th><th class="num">${__(
						"Redemptions"
				  )}</th><th class="num">${__("Fees")}</th><th class="num">${__(
						"Other / non-cash"
				  )}</th><th class="num">${__(
						"Net cash flow"
				  )}</th></tr></thead><tbody>${cfRows}</tbody>${cfFoot}</table></div>
		<div class="iar-fund-meta" style="margin:4px 0 14px">${__(
			"Sources: {0} entries from our books (Transaction), {1} from fund statements. Books are used where they have entries for the fund; otherwise the statement.",
			[ts.books || 0, ts.statements || 0]
		)}
			${__(
				"Net cash flow = distributions + redemptions - calls - fees & taxes (positive = cash back to us). Other / non-cash = valuation or notional entries (e.g. unrealised appreciation) - listed, not counted as cash."
			)}</div>
		${
			reconRows
				? `<h4 class="iar-subhead">${__("Our books vs fund statements")}</h4>
		<div class="iar-tbl-scroll"><table class="iar-tbl"><thead><tr><th>${__("Fund")}</th><th>${__(
						"Status"
				  )}</th><th class="num">${__("Books entries")}</th><th class="num">${__(
						"Books net"
				  )}</th><th class="num">${__("Statement entries")}</th><th class="num">${__(
						"Statement net"
				  )}</th><th class="num">${__(
						"Difference"
				  )}</th></tr></thead><tbody>${reconRows}</tbody></table></div>
		<div class="iar-fund-meta" style="margin:4px 0 14px">${__(
			"Net cash flow per fund in the Transaction register vs the fund manager statements, Rs crore."
		)}</div>`
				: ""
		}
		<h4 class="iar-subhead">${__("Largest cash transactions in the period")}</h4>
		<div class="iar-tbl-scroll"><table class="iar-tbl">${txHead}<tbody>${largest}</tbody></table></div>
		<div class="iar-fund-meta" style="margin-top:4px">${__(
			"Full register by fund: Appendix C."
		)}</div>`
				: `<div class="iar-empty">${__(
						"No transactions found in our books or the fund statements for this period."
				  )}</div>`
		);

		// 6 - Watchlist
		const watch = (s.funds || [])
			.filter((f) => ["critical", "warning"].includes(f.score.status))
			.sort(
				(a, b) =>
					(a.score.status === "critical" ? -1 : 1) -
					(b.score.status === "critical" ? -1 : 1)
			);
		html += section(
			6,
			"iar-s6",
			"alert",
			__("Watchlist & risks"),
			__("Funds flagged by the scorecard, with risks from their documents"),
			watch.length
				? watch
						.map(
							(f) => `<div class="iar-watch ${f.score.status}">
				<div class="iar-fund-head">${chip(f.score)}<b>${esc(
								f.fund_name
							)}</b><span class="iar-fund-meta">${esc(
								f.asset_head || ""
							)}</span></div>
				<div class="iar-fund-meta"><b>${__("Issue")}:</b> ${esc((f.score.reasons || []).join("; "))}</div>
				${
					(f.risks || []).length
						? `<div class="iar-fund-meta"><b>${__("Risks in documents")}:</b> ${f.risks
								.slice(0, 3)
								.map(esc)
								.join("; ")}</div>`
						: ""
				}
			</div>`
						)
						.join("")
				: `<div class="iar-empty">${icon("check", 14)} ${__(
						"No fund is on the watchlist this period."
				  )}</div>`
		);

		// 7 - Pipeline
		const pipe = (s.pipeline || [])
			.map(
				(p) => `<tr><td><b style="color:var(--ink)">${esc(p.fund_name)}</b></td><td>${esc(
					p.fund_terms.strategy || "-"
				)}</td>
		<td class="num">${
			p.fund_terms.target_size ? cr(p.fund_terms.target_size) : "-"
		}</td><td class="num">${num(p.fund_terms.management_fee_pct, "%")}</td>
		<td class="num">${num(p.fund_terms.carry_pct, "%", 1)}</td><td class="num">${num(
					p.fund_terms.hurdle_pct,
					"%",
					1
				)}</td>
		<td style="white-space:normal">${
			(p.risks || []).slice(0, 3).map(esc).join("<br>") || "-"
		}</td></tr>`
			)
			.join("");
		html += section(
			7,
			"iar-s7",
			"search",
			__("Pipeline"),
			__("Funds under evaluation (pitch decks / due diligence)"),
			pipe
				? `${prose(
						n.pipeline_commentary
				  )}<div class="iar-tbl-scroll"><table class="iar-tbl"><thead><tr><th>${__(
						"Fund"
				  )}</th><th>${__("Strategy")}</th><th class="num">${__(
						"Target (Rs Cr)"
				  )}</th><th class="num">${__("Mgmt Fee")}</th><th class="num">${__(
						"Carry"
				  )}</th><th class="num">${__("Hurdle")}</th><th>${__(
						"Key Risks"
				  )}</th></tr></thead><tbody>${pipe}</tbody></table></div>`
				: `<div class="iar-empty">${__("No funds under evaluation in this period.")}</div>`
		);

		// 8 - Decisions & discussion
		html += section(
			8,
			"iar-s8",
			"check",
			__("Decisions & discussion"),
			__("What the committee needs to decide, and what to ask"),
			`
		<div class="iar-grid2">
			<div><h4 class="iar-mini-h">${__("Decisions required")}</h4>
				${
					(n.decisions_required || []).length
						? n.decisions_required
								.map((d) => `<div class="iar-decision">${esc(d)}</div>`)
								.join("")
						: `<div class="iar-fund-meta">${__(
								"No decisions requested this period."
						  )}</div>`
				}</div>
			<div><h4 class="iar-mini-h">${__("Questions for discussion")}</h4>
				${
					(n.discussion_points || []).length
						? `<ol class="iar-prose" style="white-space:normal;padding-left:20px;margin:0">${n.discussion_points
								.map((x) => `<li>${esc(x)}</li>`)
								.join("")}</ol>`
						: '<div class="iar-fund-meta">-</div>'
				}</div>
		</div>`
		);

		/* ── Appendix (collapsed): full tables, fund notes, data quality ── */
		const fundRows = (s.funds || [])
			.map(
				(f) => `
		<tr><td><b style="color:var(--ink)">${esc(f.fund_name)}</b>${
					f.currency && f.currency !== "INR"
						? ` <span class="iar-badge">${esc(f.currency)}</span>`
						: ""
				}</td>
			<td>${f.as_of_date ? frappe.datetime.str_to_user(f.as_of_date) : "-"}</td>
			<td class="num">${money(f.position.commitment, f.currency)}</td><td class="num">${money(
					f.position.drawn_down,
					f.currency
				)}</td>
			<td class="num">${money(f.position.undrawn_commitment, f.currency)}</td><td class="num">${money(
					f.position.distributions,
					f.currency
				)}</td>
			<td class="num">${money(f.position.nav, f.currency)}</td><td class="num">${num(
					f.metrics.tvpi,
					"x"
				)}</td><td class="num">${num(f.metrics.dpi, "x")}</td></tr>`
			)
			.join("");
		const foot = ti
			? `<tfoot><tr><td>${__("Total (INR)")}</td><td></td><td class="num">${cr(
					ti.commitment
			  )}</td><td class="num">${cr(ti.drawn_down)}</td><td class="num">${cr(
					ti.undrawn_commitment
			  )}</td><td class="num">${cr(ti.distributions)}</td><td class="num">${cr(
					ti.nav
			  )}</td><td class="num">${num(ti.tvpi, "x")}</td><td class="num">${num(
					ti.dpi,
					"x"
			  )}</td></tr></tfoot>`
			: "";
		const perfRows = (s.funds || [])
			.map((f) => {
				const p = f.performance || {};
				return `<tr><td>${esc(f.fund_name)}</td><td class="num">${num(
					p.irr_pct,
					"%",
					1
				)}</td><td class="num">${num(p.tvpi, "x")}</td><td class="num">${num(
					p.dpi,
					"x"
				)}</td><td class="num">${num(p.moic, "x")}</td>
			<td class="num">${num(p.period_return_pct, "%", 1)}</td><td>${esc(
					p.benchmark_name || "-"
				)}</td><td class="num">${num(
					p.benchmark_return_pct,
					"%",
					1
				)}</td><td class="num">${num(f.metrics.excess_return, " pts", 1)}</td></tr>`;
			})
			.join("");
		const txRows = cfs
			.map(
				(c) => `
		<tr class="iar-tx-group"><td colspan="5"><b>${esc(c.fund_name)}</b>${
					c.currency !== "INR" ? ` (${esc(c.currency)})` : ""
				} <span class="iar-fund-meta">· ${c.count} ${__("entries")}</span></td></tr>
		${(s.transactions || [])
			.filter((t) => t.fund_name === c.fund_name && (t.currency || "INR") === c.currency)
			.map(
				(t) => `
		<tr><td>${txDate(t.date)}</td><td><span class="iar-badge">${esc(t.type)}</span></td>
			<td style="white-space:normal">${esc(t.description)} ${srcBadge(t)}</td><td class="num">${money(
					t.amount,
					t.currency
				)}</td><td>${srcLink(t)}</td></tr>`
			)
			.join("")}
		<tr class="iar-tx-total"><td colspan="3">${__("Net cash flow")} · ${__("called")} ${money(
					c.calls,
					c.currency
				)} · ${__("received")} ${money(
					c.distributions + c.redemptions,
					c.currency
				)} · ${__("fees")} ${money(c.fees, c.currency)}</td><td class="num">${netCell(
					c.net,
					c.currency
				)}</td><td></td></tr>`
			)
			.join("");
		const notes = {};
		(n.fund_notes || []).forEach((x) => {
			notes[x.fund_name] = x.note;
		});
		const fundCards = (s.funds || [])
			.map(
				(f) => `
		<div class="iar-fund">
			<div class="iar-fund-head">${chip(f.score)}<b>${esc(
					f.fund_name
				)}</b><span class="iar-fund-meta">${esc(f.asset_head || "")}</span></div>
			${
				notes[f.fund_name]
					? `<div class="iar-prose" style="margin-bottom:6px">${esc(
							notes[f.fund_name]
					  )}</div>`
					: ""
			}
			${["new_investments", "exits", "write_downs"]
				.map((k) =>
					(f.portfolio[k] || []).length
						? `<div class="iar-fund-meta" style="margin-top:4px"><b>${
								{
									new_investments: __("New investments"),
									exits: __("Exits"),
									write_downs: __("Write-downs"),
								}[k]
						  }:</b> ${f.portfolio[k].map(esc).join("; ")}</div>`
						: ""
				)
				.join("")}
			${(f.warnings || [])
				.map((w) => `<div class="iar-warn">${icon("alert", 12)} ${esc(w)}</div>`)
				.join("")}
			<div class="iar-sources">${__("Sources")}: ${(f.documents || [])
					.map(
						(d) =>
							`<a class="iar-badge ${d.verified ? "green" : ""}" href="${esc(
								d.file || "#"
							)}" target="_blank" rel="noopener" title="${esc(d.filename)}">${esc(
								d.category || __("Uncategorised")
							)} ${esc(d.quarter || "")}${d.verified ? " ✓" : ""}</a>`
					)
					.join("")}</div>
		</div>`
			)
			.join("");
		const cov = s.coverage || {};
		const appx = (title, body) =>
			`<details class="iar-appx"><summary>${title}</summary><div class="iar-appx-body">${body}</div></details>`;
		html += `<div class="iar-card" id="iar-appendix">
		<div class="iar-card-header"><div class="iar-card-header-icon">${icon("list", 15)}</div>
			<div class="iar-card-header-text"><h3>${__("Appendix")}</h3><div class="iar-hint">${__(
			"Full figures behind the charts - click to expand"
		)}</div></div></div>
		<div class="iar-card-body">
			${appx(
				__("A · Investment position by fund"),
				fundRows
					? `<div class="iar-tbl-scroll"><table class="iar-tbl"><thead><tr><th>${__(
							"Fund"
					  )}</th><th>${__("As of")}</th><th class="num">${__(
							"Commitment"
					  )}</th><th class="num">${__("Drawn")}</th><th class="num">${__(
							"Undrawn"
					  )}</th><th class="num">${__(
							"Distributions"
					  )}</th><th class="num">NAV</th><th class="num">TVPI</th><th class="num">DPI</th></tr></thead><tbody>${fundRows}</tbody>${foot}</table></div>`
					: "-"
			)}
			${appx(
				__("B · Performance (reported by fund managers)"),
				perfRows
					? `<div class="iar-tbl-scroll"><table class="iar-tbl"><thead><tr><th>${__(
							"Fund"
					  )}</th><th class="num">IRR</th><th class="num">TVPI</th><th class="num">DPI</th><th class="num">MOIC</th><th class="num">${__(
							"Period Return"
					  )}</th><th>${__("Benchmark")}</th><th class="num">${__(
							"Benchmark"
					  )}</th><th class="num">${__(
							"vs Benchmark"
					  )}</th></tr></thead><tbody>${perfRows}</tbody></table></div>`
					: "-"
			)}
			${appx(
				__("C · Transaction register ({0})", [(s.transactions || []).length]),
				txRows
					? `<div class="iar-tbl-scroll" style="max-height:520px;overflow:auto"><table class="iar-tbl"><thead><tr><th>${__(
							"Date"
					  )}</th><th>${__("Type")}</th><th>${__(
							"Description"
					  )}</th><th class="num">${__(
							"Amount"
					  )}</th><th></th></tr></thead><tbody>${txRows}</tbody></table></div>`
					: `<div class="iar-fund-meta">${__("No transactions.")}</div>`
			)}
			${appx(__("D · Fund notes & sources"), fundCards || "-")}
			${appx(
				__("E · Data quality ({0} warnings)", [(s.warnings || []).length]),
				`
				<div class="iar-stat-row four" style="margin-bottom:12px">
					<div class="iar-stat grey"><div class="iar-stat-lbl">${__(
						"Documents"
					)}</div><div class="iar-stat-val">${cov.documents || 0}</div></div>
					<div class="iar-stat grey"><div class="iar-stat-lbl">${__(
						"Funds"
					)}</div><div class="iar-stat-val">${cov.funds || 0}</div></div>
					<div class="iar-stat green"><div class="iar-stat-lbl">${__(
						"Verified"
					)}</div><div class="iar-stat-val">${cov.verified || 0}</div></div>
					<div class="iar-stat ${
						(s.warnings || []).length ? "amber" : "green"
					}"><div class="iar-stat-lbl">${__(
					"Warnings"
				)}</div><div class="iar-stat-val">${(s.warnings || []).length}</div></div>
				</div>
				${
					(s.warnings || [])
						.map((w) => `<div class="iar-warn">${icon("alert", 12)} ${esc(w)}</div>`)
						.join("") || `<div class="iar-fund-meta">${__("No warnings.")}</div>`
				}`
			)}
			${rep.progress_log ? appx(__("F · How this report was generated"), progressHtml(rep, true)) : ""}
		</div>
	</div>`;

		$w.find("#iar-report").html(html);
	}

	/* ── Preview a prepared report's PDF without downloading ── */
	function previewReport(name, title) {
		const url = `/api/method/${API}preview_pdf?name=${encodeURIComponent(name)}`;
		const d = new frappe.ui.Dialog({
			title: __("Preview - {0}", [title || name]),
			size: "extra-large",
			fields: [{ fieldtype: "HTML", fieldname: "viewer" }],
			primary_action_label: __("Download PDF"),
			primary_action: () =>
				window.open(
					`/api/method/${API}download_pdf?name=${encodeURIComponent(name)}`,
					"_blank"
				),
			secondary_action_label: __("Open in new tab"),
			secondary_action: () => window.open(url, "_blank", "noopener"),
		});
		d.fields_dict.viewer.$wrapper.html(`
		<div class="iar-preview-wrap">
			<div class="iar-preview-loading">${__("Preparing preview...")}</div>
			<iframe class="iar-preview-frame" src="${url}" title="${esc(title || name)}"></iframe>
		</div>`);
		d.$wrapper.find(".iar-preview-frame").on("load", function () {
			$(this).siblings(".iar-preview-loading").remove();
		});
		d.$wrapper.find(".modal-dialog").css({ "max-width": "min(1200px, 96vw)" });
		d.show();
	}
	$w.on("click", ".iar-preview", function (e) {
		e.stopPropagation(); // don't also open the report row
		previewReport($(this).data("name"), $(this).data("title"));
	});

	/* ── Report actions ── */
	$w.on("click", "[data-jump]", function () {
		const el = $w.find("#" + $(this).data("jump"))[0];
		if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
	});
	$w.on("click", "#iar-back", backHome);
	$w.on("click", "#iar-pdf", () => {
		window.open(
			`/api/method/${API}download_pdf?name=${encodeURIComponent(state.report.name)}`,
			"_blank"
		);
	});
	$w.on("click", "#iar-restart", () => {
		frappe.confirm(
			__(
				"Restart this run? Documents already read are reused - only the remaining ones are read again."
			),
			() => {
				frappe
					.call({ method: API + "regenerate_report", args: { name: state.report.name } })
					.then(() => openReport(state.report.name));
			}
		);
	});
	$w.on("click", "#iar-retry", () => {
		frappe
			.call({ method: API + "regenerate_report", args: { name: state.report.name } })
			.then(() => openReport(state.report.name));
	});
	$w.on("click", "#iar-regen", () => {
		const d = new frappe.ui.Dialog({
			title: __("Regenerate"),
			fields: [
				{
					fieldtype: "Select",
					fieldname: "mode",
					label: __("What to regenerate"),
					reqd: 1,
					default: "narrative",
					options: [
						{ value: "narrative", label: __("Commentary only (keep figures)") },
						{
							value: "full",
							label: __("Figures + commentary (use latest verified documents)"),
						},
					],
				},
			],
			primary_action_label: __("Regenerate"),
			primary_action: (v) => {
				d.hide();
				frappe
					.call({
						method: API + "regenerate_report",
						args: {
							name: state.report.name,
							narrative_only: v.mode === "narrative" ? 1 : 0,
						},
					})
					.then(() => openReport(state.report.name));
			},
		});
		d.show();
	});
	$w.on("click", "#iar-approve", () => {
		frappe.confirm(
			__("Approve this report? It will be locked and the PDF saved to the report record."),
			() => {
				frappe
					.call({
						method: API + "approve_report",
						args: { name: state.report.name },
						freeze: true,
						freeze_message: __("Approving and saving PDF..."),
					})
					.then(() => {
						frappe.show_alert({ message: __("Report approved"), indicator: "green" });
						openReport(state.report.name);
					});
			}
		);
	});

	$w.on("click", "#iar-edit", () => {
		const n = state.report.narrative || {};
		const lines = (arr) => (arr || []).join("\n");
		const fields = [
			{
				fieldtype: "Small Text",
				fieldname: "executive_summary",
				label: __("Executive Summary"),
				default: n.executive_summary,
			},
			{
				fieldtype: "Small Text",
				fieldname: "key_highlights",
				label: __("Key Highlights (one per line)"),
				default: lines(n.key_highlights),
			},
			{
				fieldtype: "Small Text",
				fieldname: "key_concerns",
				label: __("Key Concerns (one per line)"),
				default: lines(n.key_concerns),
			},
			{
				fieldtype: "Small Text",
				fieldname: "portfolio_commentary",
				label: __("Investments Commentary"),
				default: n.portfolio_commentary,
			},
			{
				fieldtype: "Small Text",
				fieldname: "transactions_commentary",
				label: __("Transactions Commentary"),
				default: n.transactions_commentary,
			},
			{
				fieldtype: "Small Text",
				fieldname: "performance_commentary",
				label: __("Performance Commentary"),
				default: n.performance_commentary,
			},
			{
				fieldtype: "Small Text",
				fieldname: "pipeline_commentary",
				label: __("Pipeline Commentary"),
				default: n.pipeline_commentary,
			},
			{
				fieldtype: "Small Text",
				fieldname: "discussion_points",
				label: __("Points for Discussion (one per line)"),
				default: lines(n.discussion_points),
			},
			{
				fieldtype: "Small Text",
				fieldname: "decisions_required",
				label: __("Decisions Required (one per line)"),
				default: lines(n.decisions_required),
			},
			{ fieldtype: "Section Break", label: __("Fund Notes") },
		];
		const funds = (state.report.snapshot.funds || []).map((f) => f.fund_name);
		const noteMap = {};
		(n.fund_notes || []).forEach((x) => {
			noteMap[x.fund_name] = x.note;
		});
		funds.forEach((f, i) =>
			fields.push({
				fieldtype: "Small Text",
				fieldname: `fund_note_${i}`,
				label: f,
				default: noteMap[f] || "",
			})
		);

		const d = new frappe.ui.Dialog({
			title: __("Edit Commentary"),
			size: "extra-large",
			fields,
			primary_action_label: __("Save"),
			primary_action: (v) => {
				const split = (t) =>
					(t || "")
						.split("\n")
						.map((x) => x.trim())
						.filter(Boolean);
				const out = {
					executive_summary: v.executive_summary || "",
					key_highlights: split(v.key_highlights),
					key_concerns: split(v.key_concerns),
					portfolio_commentary: v.portfolio_commentary || "",
					transactions_commentary: v.transactions_commentary || "",
					performance_commentary: v.performance_commentary || "",
					pipeline_commentary: v.pipeline_commentary || "",
					discussion_points: split(v.discussion_points),
					decisions_required: split(v.decisions_required),
					fund_notes: funds
						.map((f, i) => ({ fund_name: f, note: v[`fund_note_${i}`] || "" }))
						.filter((x) => x.note),
				};
				frappe
					.call({
						method: API + "update_narrative",
						args: { name: state.report.name, narrative_json: JSON.stringify(out) },
					})
					.then(() => {
						d.hide();
						state.report.narrative = out;
						renderReport();
						frappe.show_alert({ message: __("Commentary saved"), indicator: "green" });
					});
			},
		});
		d.show();
	});

	/* CSV export of the figures (positions + transactions). */
	$w.on("click", "#iar-csv", () => {
		const s = state.report.snapshot;
		const cell = (v) => {
			const t = v == null ? "" : String(v);
			return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
		};
		const rows = [
			[
				"Section",
				"Fund",
				"Currency",
				"As of / Date",
				"Commitment / Type",
				"Drawn / Description",
				"Undrawn",
				"Distributions",
				"NAV / Amount",
				"TVPI (calc)",
				"DPI (calc)",
			],
		];
		(s.funds || []).forEach((f) =>
			rows.push([
				"Position",
				f.fund_name,
				f.currency || "INR",
				f.as_of_date,
				f.position.commitment,
				f.position.drawn_down,
				f.position.undrawn_commitment,
				f.position.distributions,
				f.position.nav,
				f.metrics.tvpi,
				f.metrics.dpi,
			])
		);
		(s.transactions || []).forEach((t) =>
			rows.push([
				"Transaction",
				t.fund_name,
				t.currency,
				t.date,
				t.type,
				t.description,
				"",
				"",
				t.amount,
				"",
				"",
			])
		);
		const blob = new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], {
			type: "text/csv;charset=utf-8;",
		});
		const a = document.createElement("a");
		a.href = URL.createObjectURL(blob);
		a.download = `${state.report.name}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
	});

	/* ── Init ── */
	loadFilterOptions();
	loadReports();
	const qReport = new URLSearchParams(window.location.search).get("report");
	if (qReport) openReport(qReport);
};
