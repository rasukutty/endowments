// Endowment Home - landing page of the Endowment portal (the live
// "Endowment" workspace, in the Cashflow look): portfolio overview figures,
// then cards for every dashboard, report and data-input screen.
// Figures: mis_dashboard_data.get_mis_summary (the Endowment Dashboard's own
// source, same default period). Colours: portal theme (cashflow_portal.js).

frappe.pages['endowment-home'].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __('Home'), single_column: true });
	wrapper.eh = new EndowmentHome(wrapper, page);
	page.set_secondary_action(__('Refresh'), () => wrapper.eh.load(true), 'refresh');
};

frappe.pages['endowment-home'].on_page_show = function (wrapper) {
	if (wrapper.eh && wrapper.eh.loaded) wrapper.eh.load();
};

// Same default period as the Endowment Dashboard (its From date default).
const EH_START = '2025-03-31';

class EndowmentHome {
	constructor(wrapper, page) {
		this.wrapper = wrapper;
		this.page = page;
		this.styles();
		$(wrapper).find('.layout-main-section').addClass('eh-host');
		this.$root = $('<div class="eh-wrap"></div>').appendTo(page.main);
		this.render();
		this.$root.on('click', '[data-go]', (e) => {
			e.preventDefault();
			const go = $(e.currentTarget).data('go');
			const [kind, target] = [go.slice(0, 2), go.slice(3)];
			if (kind === 'pg') frappe.set_route(target);
			else if (kind === 'rp') frappe.set_route('query-report', target);
			else if (kind === 'dt') (window.cfOpenListClean || ((d) => frappe.set_route('List', d)))(target);
			else if (kind === 'nw') frappe.new_doc(target);
		});
		this.load();
	}

	static ICONS = {
		check: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="m9 12 2 2 4-4"/>',
		copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
		refresh: '<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
		db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
		bank: '<path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/>',
		rule: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
		chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
		search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
		trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
		pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10Z"/>',
		report: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
		folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2Z"/>',
		chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
		upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
		users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
		cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
		invest: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-6"/><path d="M16 8h4v4"/>',
		wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
		scale: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="m5 7-3 6a3 3 0 0 0 6 0Z"/><path d="m19 7-3 6a3 3 0 0 0 6 0Z"/>',
		pct: '<line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
	};
	icon(name, size = 18) {
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EndowmentHome.ICONS[name] || ''}</svg>`;
	}
	esc(v) { return frappe.utils.escape_html(v == null ? '' : String(v)); }

	// Same sections, cards and order as live's "Endowment" workspace block.
	// A card whose page / doctype isn't installed or allowed is hidden.
	sections() {
		const can_page = (p) => !!(frappe.boot.page_info && frappe.boot.page_info[p]);
		const ok = (c) => {
			const t = c.go.slice(3);
			if (c.go.startsWith('pg:')) return can_page(t);
			if (c.go.startsWith('dt:') || c.go.startsWith('nw:')) return frappe.model.can_read(t);
			return true;
		};
		const S = [
			{ title: __('Dashboards'), hint: __('Analyse the portfolio'), style: 'tiles', items: [
				{ label: __('Endowment Dashboard'), desc: __('MIS summary - AUM, returns and alpha vs benchmark'), go: 'pg:endowment-dashboard', icon: 'chart' },
				{ label: __('Fund Analysis'), desc: __('Single-fund performance - value, XIRR, returns vs Sensex, cash flows, ledger'), go: 'pg:fund-analysis', icon: 'search' },
				{ label: __('AIF Dashboard'), desc: __('Commitments, drawdowns, fund summary and equity holdings'), go: 'pg:aif_dashboard', icon: 'trend' },
				{ label: __('MF Dashboard'), desc: __('Mutual fund returns vs Sensex and benchmark'), go: 'pg:mf-dashboard', icon: 'pie' },
				{ label: __('Transaction Report'), desc: __('Position-level cash flows, XIRR, tax and post-tax returns'), go: 'rp:Transaction report', icon: 'report' },
				{ label: __('Document Management'), desc: __('Browse and search fund documents'), go: 'pg:fund-document-dashboard', icon: 'folder' },
				{ label: __('Engagement Dashboard'), desc: __('Fund pipeline, meetings and follow-ups'), go: 'pg:pipeline-dashboard', icon: 'chat' },
				{ label: __('Cashflow Summary'), desc: __('Inflows and outflows across banks and categories'), go: 'pg:cashflow-summary', icon: 'cash' },
			] },
			{ title: __('Data input'), hint: __('Record and reconcile'), style: 'tiles', items: [
				{ label: __('Document Upload'), desc: __('Upload new fund documents'), go: 'pg:fund-document-upload', icon: 'upload' },
				{ label: __('Engagements'), desc: __('Log meetings, updates and follow-ups'), go: 'nw:Pipeline', icon: 'users' },
				{ label: __('Pivot Report'), desc: __('Reconcile value with sign by date and transaction type'), go: 'pg:pivot-report', icon: 'grid' },
			] },
			{ title: __('Cashflow management'), hint: __('Bank statements, classification and review'), style: 'tiles', items: [
				{ label: __('Bank Statement Upload'), desc: __('Upload bank statements - parsed, matched by ISIN, and inserted into Cashflow'), go: 'pg:bank-statement-upload', icon: 'upload' },
				{ label: __('Needs Review'), desc: __('Review and classify unmatched or flagged cashflows'), go: 'pg:cashflow-needs-review', icon: 'check' },
				{ label: __('Duplicate Review'), desc: __('Resolve possible duplicate bank transactions'), go: 'pg:cashflow-duplicate-review', icon: 'copy' },
				{ label: __('Sync to Transactions'), desc: __('Push mapped Cashflow rows into the Transaction master'), go: 'pg:sync-to-transactions', icon: 'refresh' },
				{ label: __('Cashflow Summary'), desc: __('Inflows and outflows across banks and categories'), go: 'pg:cashflow-summary', icon: 'cash' },
				{ label: __('New MIS Map'), desc: __('Map the New MIS / Sub-Cat classification hierarchy'), go: 'pg:new-mis-map', icon: 'grid' },
			] },
			{ title: __('Cashflow data'), hint: __('Cashflow records and setup'), style: 'list', items: [
				{ label: __('Cashflow'), go: 'dt:Cashflow', icon: 'cash' },
				{ label: __('Transactions'), go: 'dt:Transactions', icon: 'db' },
				{ label: __('Cashflow Bank'), go: 'dt:Cashflow Bank', icon: 'bank' },
				{ label: __('Classification Rule'), go: 'dt:Cashflow Classification Rule', icon: 'rule' },
				{ label: __('Fund Name'), go: 'dt:fund name', icon: 'db' },
			] },
			{ title: __('Data & masters'), hint: __('Maintain and import source data'), style: 'list', items: [
				{ label: __('AIF Fund Level Summary'), go: 'dt:AIF fund level summary', icon: 'db' },
				{ label: __('AIF Equity Public Market'), go: 'dt:AIF equity public market', icon: 'db' },
				{ label: __('MF Fund Level Summary'), go: 'dt:MF Fund Level Summary', icon: 'db' },
				{ label: __('Mutual Fund Prices'), go: 'dt:mutual fund prices', icon: 'db' },
				{ label: __('AIF Value'), go: 'dt:AIF value', icon: 'db' },
				{ label: __('Other Investment Value'), go: 'dt:other investment value', icon: 'db' },
			] },
		];
		S.forEach((sec) => { sec.items = sec.items.filter(ok); });
		return S.filter((sec) => sec.items.length);
	}

	render() {
		const name = (frappe.session.user_fullname || '').split(' ')[0] || __('there');
		const h = new Date().getHours();
		const hello = h < 12 ? __('Good morning') : h < 17 ? __('Good afternoon') : __('Good evening');
		const tile = (i) => `
			<button class="eh-card" data-go="${this.esc(i.go)}" type="button">
				<span class="eh-card-ico">${this.icon(i.icon)}</span>
				<span class="eh-card-text"><span class="eh-card-label">${this.esc(i.label)}</span><span class="eh-card-desc">${this.esc(i.desc)}</span></span>
			</button>`;
		const row = (i) => `
			<button class="eh-row" data-go="${this.esc(i.go)}" type="button">
				<span class="eh-row-ico">${this.icon(i.icon, 16)}</span><span class="eh-row-label">${this.esc(i.label)}</span>
				<span class="eh-row-go">›</span>
			</button>`;
		const sections = this.sections().map((sec) => `
			<div class="eh-section-head"><h2>${this.esc(sec.title)}</h2><span>${this.esc(sec.hint)}</span></div>
			<section class="${sec.style === 'list' ? 'eh-list' : 'eh-grid'}">${sec.items.map(sec.style === 'list' ? row : tile).join('')}</section>`).join('');
		this.$root.html(`
			<section class="eh-hero">
				<div>
					<div class="eh-eyebrow">${__('Endowment')} · ${this.esc(frappe.datetime.str_to_user(frappe.datetime.get_today()))}</div>
					<h1 class="eh-hello">${this.esc(hello)}, ${this.esc(name)}</h1>
					<p class="eh-lede">${__('Portfolio overview, dashboards and data input in one place.')}</p>
				</div>
				<div class="eh-hero-actions">
					<button class="eh-btn" data-go="pg:fund-document-upload">${this.icon('upload', 16)}${__('Upload document')}</button>
					<button class="eh-btn eh-btn-primary" data-go="pg:endowment-dashboard">${this.icon('chart', 16)}${__('Open dashboard')}</button>
				</div>
			</section>

			<div class="eh-section-head"><h2>${__('Portfolio overview')}</h2><span class="eh-period" id="eh-period"></span></div>
			<section class="eh-kpis" id="eh-kpis">${[1, 2, 3].map(() => '<div class="eh-kpi eh-skel"></div>').join('')}</section>
			${sections}
		`);
	}

	load(force) {
		const end = frappe.datetime.get_today();
		this.$root.find('#eh-period').text(`${frappe.datetime.str_to_user(EH_START)} → ${frappe.datetime.str_to_user(end)}`);
		frappe.xcall('endowments.endowments.report.transaction_report.mis_dashboard_data.get_mis_summary',
			{ start_date: EH_START, end_date: end, bypass_cache: force ? 1 : 0 })
			.then((r) => { this.loaded = true; this.render_kpis((r && r.headline) || {}); })
			.catch(() => this.$root.find('#eh-kpis').html(`<div class="eh-empty">${__('Could not load the portfolio figures.')} <a data-retry>${__('Retry')}</a></div>`)
				.find('[data-retry]').on('click', () => this.load(true)));
	}

	render_kpis(hd) {
		const num = (v, d = 2) => (v == null || isNaN(v) ? '—' : Number(v).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
		const alpha = Number(hd.alpha_bps) || 0;
		const kpi = (ico, label, value, unit, foot) => `
			<div class="eh-kpi" data-go="pg:endowment-dashboard" role="button" tabindex="0" title="${__('Open the Endowment Dashboard')}">
				<div class="eh-kpi-top"><span class="eh-kpi-ico">${this.icon(ico)}</span><span class="eh-kpi-lbl">${label}</span></div>
				<div class="eh-kpi-val">${value}<small>${unit}</small></div>
				<div class="eh-kpi-foot">${foot}</div>
			</div>`;
		this.$root.find('#eh-kpis').html([
			kpi('wallet', __('Total AUM'), `₹ ${num(hd.total_aum_cr)}`, ' Cr', __('Closing value as of {0}', [frappe.datetime.str_to_user(frappe.datetime.get_today())])),
			kpi('scale', __('Average investment'), `₹ ${num(hd.total_avg_aum_cr)}`, ' Cr', __('Time-weighted average capital for the period')),
			kpi('pct', __('Annualized return'), num(hd.annualized_pct), '%',
				`${__('vs benchmark')} ${num(hd.benchmark_pct)}% · <b class="${alpha >= 0 ? 'pos' : 'neg'}">${alpha >= 0 ? '+' : ''}${num(alpha, 0)} bps</b>`),
		].join(''));
	}

	styles() {
		if (document.getElementById('eh-styles')) return;
		$('<style id="eh-styles">').text(`
  .eh-host { background: transparent !important; box-shadow: none !important; border: 0 !important; }
  .eh-wrap { padding: 24px 28px 64px; max-width: 1440px; margin: 0 auto; color: var(--ink-700, #3c4a5d); }
  .eh-wrap button { font: inherit; }
  .eh-hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap;
    padding: 26px 30px; border-radius: 16px; margin-bottom: 22px; color: #fff;
    background: radial-gradient(120% 140% at 100% 0%, rgba(74, 144, 217, .28) 0%, rgba(74, 144, 217, 0) 55%),
      linear-gradient(135deg, #0b2e55 0%, #164274 100%); box-shadow: inset 0 -4px 0 #2b8a7e, 0 10px 30px rgba(11, 46, 85, .18); }
  .eh-eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #ffb547; margin-bottom: 8px; }
  .eh-hello { font-size: 26px; font-weight: 700; letter-spacing: -.5px; margin: 0 0 6px; color: #fff; }
  .eh-lede { margin: 0; color: rgba(255, 255, 255, .72); font-size: 14px; }
  .eh-hero-actions { display: flex; gap: 10px; flex-wrap: wrap; }
  .eh-btn { display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 16px; border-radius: 10px; cursor: pointer;
    font-size: 13.5px; font-weight: 600; background: rgba(255, 255, 255, .1); border: 1px solid rgba(255, 255, 255, .22); color: #fff; }
  .eh-btn:hover { background: rgba(255, 255, 255, .18); }
  .eh-btn-primary { background: #f39200; border-color: #f39200; color: #062342; } .eh-btn-primary:hover { background: #ffa826; }
  .eh-section-head { display: flex; align-items: baseline; gap: 12px; margin: 6px 0 12px; flex-wrap: wrap; }
  .eh-section-head h2 { font-size: 16px; font-weight: 650; color: var(--ink, #0f1b2d); margin: 0; }
  .eh-section-head span { font-size: 13px; color: var(--ink-500, #6b7a90); }
  .eh-period { margin-left: auto; font-variant-numeric: tabular-nums; }
  .eh-kpis { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin-bottom: 24px; }
  .eh-kpi { background: #fff; border: 1px solid var(--line, #e4e8ee); border-radius: 14px; padding: 18px 20px; min-height: 130px;
    box-shadow: 0 1px 2px rgba(15, 27, 45, .04); }
  .eh-kpi-top { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .eh-kpi-ico { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; background: #e8f1fb; color: #1d6fb8; }
  .eh-kpi-lbl { font-size: 13px; font-weight: 500; color: var(--ink-500, #6b7a90); }
  .eh-kpi-val { font-size: 28px; font-weight: 700; letter-spacing: -.6px; color: var(--ink, #0f1b2d); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .eh-kpi-val small { font-size: 14px; font-weight: 600; color: var(--ink-500, #6b7a90); margin-left: 2px; }
  .eh-kpi-foot { font-size: 12.5px; color: var(--ink-500, #6b7a90); margin-top: 6px; }
  .eh-kpi-foot b.pos { color: #15803d; } .eh-kpi-foot b.neg { color: #b91c1c; }
  .eh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; margin-bottom: 26px; }
  .eh-card { display: flex; align-items: flex-start; gap: 14px; text-align: left; padding: 16px; border-radius: 12px; cursor: pointer;
    border: 1px solid var(--line, #e4e8ee); background: #fff; transition: border-color .15s, box-shadow .15s, background .15s; }
  .eh-card:hover { border-color: #1d6fb8; background: #f5f9fd; box-shadow: 0 4px 14px rgba(15, 27, 45, .06); }
  .eh-card-ico { width: 40px; height: 40px; border-radius: 11px; background: #e8f1fb; color: #1d6fb8; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .eh-card-text { display: flex; flex-direction: column; min-width: 0; }
  .eh-card-label { font-size: 14px; font-weight: 600; color: var(--ink, #0f1b2d); }
  .eh-card-desc { font-size: 12.5px; color: var(--ink-500, #6b7a90); margin-top: 3px; line-height: 1.45; }
  .eh-kpi[data-go] { cursor: pointer; transition: border-color .15s, box-shadow .15s; }
  .eh-kpi[data-go]:hover { border-color: #1d6fb8; box-shadow: 0 4px 14px rgba(15, 27, 45, .06); }
  .eh-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; margin-bottom: 26px; }
  .eh-row { display: flex; align-items: center; gap: 10px; padding: 11px 14px; border-radius: 10px; cursor: pointer; text-align: left;
    border: 1px solid var(--line, #e4e8ee); background: #fff; transition: border-color .15s, background .15s; }
  .eh-row:hover { border-color: #1d6fb8; background: #f5f9fd; }
  .eh-row-ico { width: 28px; height: 28px; border-radius: 8px; background: #eef1f5; color: #334155; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .eh-row-label { flex: 1; font-size: 13.5px; font-weight: 600; color: var(--ink, #0f1b2d); }
  .eh-row-go { color: var(--ink-500, #6b7a90); font-size: 18px; line-height: 1; }
  .eh-empty { grid-column: 1 / -1; padding: 24px; text-align: center; color: var(--ink-500, #6b7a90); background: #fff; border: 1px solid var(--line, #e4e8ee); border-radius: 14px; }
  .eh-empty a { color: #1d6fb8; font-weight: 600; cursor: pointer; }
  .eh-skel { background: linear-gradient(90deg, #eef1f5 0%, #f6f8fa 50%, #eef1f5 100%); background-size: 200% 100%;
    animation: eh-shimmer 1.2s infinite linear; border: 0 !important; }
  @keyframes eh-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  @media (max-width: 900px) { .eh-kpis { grid-template-columns: 1fr; } .eh-wrap { padding: 16px 16px 48px; } }
`).appendTo('head');
	}
}
