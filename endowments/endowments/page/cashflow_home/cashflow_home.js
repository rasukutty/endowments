// Cashflow Home - the landing page of the Cashflow portal.
// Headline totals, the four work queues, a monthly inflow/outflow trend,
// a per-bank breakdown, quick links to every Cashflow menu and the latest
// imports - all from one call (cashflow_utils/home.py). Colours come from
// the portal theme tokens in public/js/cashflow_portal.js.

frappe.pages['cashflow-home'].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __('Home'), single_column: true });
	page.set_secondary_action(__('Refresh'), () => load(), 'refresh');
	wrapper.cfh = new CashflowHome(wrapper, page);
	function load() { wrapper.cfh.load(); }
};

frappe.pages['cashflow-home'].on_page_show = function (wrapper) {
	// Counts change as people work through the queues - refresh on every visit.
	if (wrapper.cfh && wrapper.cfh.loaded) wrapper.cfh.load();
};

class CashflowHome {
	constructor(wrapper, page) {
		this.wrapper = wrapper;
		this.page = page;
		this.loaded = false;
		this.inject_styles();
		$(wrapper).find('.layout-main-section').addClass('cfh-host');
		this.$root = $('<div class="cfh-wrap"></div>').appendTo(page.main);
		this.render_skeleton();
		this.bind();
		this.load();
	}

	// ── helpers ─────────────────────────────────────────────────────────────
	static ICONS = {
		upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
		alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
		copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
		refresh: '<path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/>',
		chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
		grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
		table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
		db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/>',
		bank: '<path d="M3 21h18"/><path d="M3 10h18"/><path d="M5 6l7-3 7 3"/><path d="M4 10v11"/><path d="M20 10v11"/><path d="M8 14v3"/><path d="M12 14v3"/><path d="M16 14v3"/>',
		filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3Z"/>',
		tag: '<path d="M12 2H2v10l9.29 9.29a1 1 0 0 0 1.41 0l8.59-8.59a1 1 0 0 0 0-1.41Z"/><circle cx="7" cy="7" r="1.5"/>',
		link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
		up: '<line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>',
		down: '<line x1="7" y1="7" x2="17" y2="17"/><polyline points="17 7 17 17 7 17"/>',
		wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>',
		list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
		check: '<path d="M20 6 9 17l-5-5"/>',
		arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
	};
	icon(name, size = 18) {
		return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CashflowHome.ICONS[name] || ''}</svg>`;
	}
	esc(v) { return frappe.utils.escape_html(v == null ? '' : String(v)); }

	// Indian-style compact money: ₹ 33.12 Cr / ₹ 4.50 L / ₹ 12,345
	money(v, { sign = false } = {}) {
		const n = Number(v) || 0;
		const a = Math.abs(n);
		let s;
		if (a >= 1e7) s = (a / 1e7).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + ' Cr';
		else if (a >= 1e5) s = (a / 1e5).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + ' L';
		else s = a.toLocaleString('en-IN', { maximumFractionDigits: 0 });
		const pre = n < 0 ? '−' : (sign && n > 0 ? '+' : '');
		return `${pre}₹ ${s}`;
	}
	full_money(v) {
		const n = Number(v) || 0;
		return (n < 0 ? '−' : '') + '₹ ' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
	}
	num(v) { return (Number(v) || 0).toLocaleString('en-IN'); }

	greeting() {
		const h = new Date().getHours();
		const part = h < 12 ? __('Good morning') : h < 17 ? __('Good afternoon') : __('Good evening');
		const name = (frappe.session.user_fullname || '').split(' ')[0] || __('there');
		return `${part}, ${this.esc(name)}`;
	}

	// ── layout ──────────────────────────────────────────────────────────────
	render_skeleton() {
		const today = frappe.datetime.str_to_user(frappe.datetime.get_today());
		this.$root.html(`
			<section class="cfh-hero">
				<div>
					<div class="cfh-eyebrow">${__('Cashflow')} · ${this.esc(today)}</div>
					<h1 class="cfh-hello">${this.greeting()}</h1>
					<p class="cfh-lede">${__("Here's where your cashflow pipeline stands today.")}</p>
				</div>
				<div class="cfh-hero-actions">
					<button class="cfh-btn" data-route="cashflow-summary">${this.icon('chart', 16)}${__('View summary')}</button>
					<button class="cfh-btn cfh-btn-primary" data-route="bank-statement-upload">${this.icon('upload', 16)}${__('Upload statement')}</button>
				</div>
			</section>

			<section class="cfh-kpis" id="cfh-kpis">${[1, 2, 3, 4].map(() => '<div class="cfh-kpi cfh-skel"></div>').join('')}</section>

			<section class="cfh-card">
				<header class="cfh-card-head">
					<div><h2>${__('Work queue')}</h2><p>${__('Move each statement through these steps - the numbers are what is waiting right now.')}</p></div>
				</header>
				<div class="cfh-flow" id="cfh-flow">${[1, 2, 3, 4].map(() => '<div class="cfh-step cfh-skel"></div>').join('')}</div>
			</section>

			<div class="cfh-split">
				<section class="cfh-card">
					<header class="cfh-card-head">
						<div><h2>${__('Monthly cash movement')}</h2><p id="cfh-chart-sub">${__('Inflow vs outflow, last 6 months')}</p></div>
						<button class="cfh-link-btn" id="cfh-chart-toggle" type="button">${this.icon('table', 15)}<span>${__('Table')}</span></button>
					</header>
					<div class="cfh-card-body"><div id="cfh-chart" class="cfh-chart"><div class="cfh-skel" style="height:240px"></div></div></div>
				</section>
				<section class="cfh-card">
					<header class="cfh-card-head">
						<div><h2>${__('By bank')}</h2><p>${__('Net movement per account')}</p></div>
						<button class="cfh-link-btn" data-list="Cashflow Bank" type="button">${__('All banks')}${this.icon('arrow', 14)}</button>
					</header>
					<div class="cfh-card-body" id="cfh-banks"><div class="cfh-skel" style="height:200px"></div></div>
				</section>
			</div>

			<section class="cfh-card">
				<header class="cfh-card-head">
					<div><h2>${__('Quick actions')}</h2><p>${__('Jump to any part of Cashflow')}</p></div>
				</header>
				<div class="cfh-card-body"><div class="cfh-actions" id="cfh-actions"></div></div>
			</section>

			<section class="cfh-card">
				<header class="cfh-card-head">
					<div><h2>${__('Recent imports')}</h2><p>${__('Latest bank statement uploads')}</p></div>
					<button class="cfh-link-btn" data-list="Bank Statement Import" type="button">${__('View all')}${this.icon('arrow', 14)}</button>
				</header>
				<div id="cfh-imports"><div class="cfh-card-body"><div class="cfh-skel" style="height:120px"></div></div></div>
			</section>
		`);
		this.render_actions({});
	}

	bind() {
		this.$root.on('click', '[data-route]', (e) => {
			e.preventDefault();
			frappe.set_route($(e.currentTarget).data('route'));
		});
		this.$root.on('click', '[data-list]', (e) => {
			e.preventDefault();
			const $t = $(e.currentTarget);
			const filters = $t.data('filters');
			// A plain menu link opens the whole list (not last time's filters).
			if (!filters && window.cfOpenListClean) window.cfOpenListClean($t.data('list'));
			else frappe.set_route('List', $t.data('list'), filters || {});
		});
		this.$root.on('click', '[data-form]', (e) => {
			e.preventDefault();
			const [dt, name] = String($(e.currentTarget).data('form')).split('::');
			frappe.set_route('Form', dt, name);
		});
		this.$root.on('click', '#cfh-chart-toggle', () => {
			this.show_table = !this.show_table;
			this.$root.find('#cfh-chart-toggle span').text(this.show_table ? __('Chart') : __('Table'));
			this.render_chart(this.data ? this.data.monthly : []);
		});
	}

	load() {
		frappe.xcall('endowments.endowments.cashflow_utils.home.cashflow_home_data', {}, 'GET')
			.then((d) => {
				this.data = d;
				this.loaded = true;
				this.render_kpis(d.totals);
				this.render_flow(d.queues);
				this.render_chart(d.monthly);
				this.render_banks(d.banks);
				this.render_actions(d.queues);
				this.render_imports(d.imports);
			})
			.catch(() => {
				this.$root.find('#cfh-kpis').html(`<div class="cfh-empty">${__('Could not load Cashflow figures. Try Refresh.')}</div>`);
			});
	}

	render_kpis(t) {
		const last = t.last_date ? frappe.datetime.str_to_user(t.last_date) : '—';
		const card = (cls, ico, label, value, title, foot) => `
			<div class="cfh-kpi ${cls}">
				<div class="cfh-kpi-top"><span class="cfh-kpi-ico">${this.icon(ico, 18)}</span><span class="cfh-kpi-lbl">${label}</span></div>
				<div class="cfh-kpi-val" title="${this.esc(title)}">${value}</div>
				<div class="cfh-kpi-foot">${foot}</div>
			</div>`;
		this.$root.find('#cfh-kpis').html([
			card('is-net', 'wallet', __('Net cashflow'), this.money(t.net, { sign: true }), this.full_money(t.net), __('Inflow minus outflow')),
			card('is-in', 'down', __('Total inflow'), this.money(t.credit), this.full_money(t.credit), __('Credits received')),
			card('is-out', 'up', __('Total outflow'), this.money(Math.abs(t.debit)), this.full_money(Math.abs(t.debit)), __('Debits paid')),
			card('is-count', 'list', __('Transactions'), this.num(t.transactions), this.num(t.transactions), `${__('Latest')}: ${this.esc(last)}`),
		].join(''));
	}

	render_flow(q) {
		const steps = [
			{ n: 1, key: 'needs_review', title: __('Needs review'), desc: __('Rows flagged for a human check'), route: 'cashflow-needs-review', tone: 'amber', icon: 'alert' },
			{ n: 2, key: 'potential_duplicates', title: __('Possible duplicates'), desc: __('Confirm or clear lookalike rows'), route: 'cashflow-duplicate-review', tone: 'red', icon: 'copy' },
			{ n: 3, key: 'unmapped', title: __('Unmapped rows'), desc: __('No ISIN or rule matched yet'), list: 'Cashflow', filters: { mapping_status: 'Unmapped' }, tone: 'violet', icon: 'link' },
			{ n: 4, key: 'pending_sync', title: __('Ready to sync'), desc: __('Push to the Transaction master'), route: 'sync-to-transactions', tone: 'teal', icon: 'refresh' },
		];
		this.$root.find('#cfh-flow').html(steps.map((s) => {
			const count = q[s.key] || 0;
			const done = count === 0;
			const target = s.route
				? `data-route="${s.route}"`
				: `data-list="${this.esc(s.list)}" data-filters='${this.esc(JSON.stringify(s.filters))}'`;
			return `
				<button class="cfh-step tone-${s.tone} ${done ? 'is-done' : ''}" ${target} type="button">
					<div class="cfh-step-top">
						<span class="cfh-step-ico">${this.icon(done ? 'check' : s.icon, 18)}</span>
						<span class="cfh-step-n">${__('Step')} ${s.n}</span>
					</div>
					<div class="cfh-step-count">${this.num(count)}</div>
					<div class="cfh-step-title">${s.title}</div>
					<div class="cfh-step-desc">${done ? __('All clear') : s.desc}</div>
					<div class="cfh-step-cta">${done ? __('Open') : __('Start now')} ${this.icon('arrow', 14)}</div>
				</button>`;
		}).join(''));
	}

	render_chart(rows) {
		const $c = this.$root.find('#cfh-chart');
		if (!rows || !rows.length || rows.every((r) => !r.credit && !r.debit)) {
			$c.html(`<div class="cfh-empty">${__('No cashflow in the last 6 months yet.')}</div>`);
			return;
		}
		if (this.show_table) {
			$c.html(`<table class="cfh-table"><thead><tr><th>${__('Month')}</th><th class="r">${__('Inflow')}</th><th class="r">${__('Outflow')}</th><th class="r">${__('Net')}</th></tr></thead><tbody>${
				rows.map((r) => `<tr><td>${this.esc(r.label)}</td><td class="r">${this.full_money(r.credit)}</td><td class="r">${this.full_money(r.debit)}</td><td class="r">${this.full_money(r.credit - r.debit)}</td></tr>`).join('')
			}</tbody></table>`);
			return;
		}
		// Grouped bars: inflow (teal) / outflow (orange), one shared y-axis.
		const W = 640, H = 250, L = 64, R = 12, T = 12, B = 30;
		const pw = W - L - R, ph = H - T - B;
		const max = Math.max(...rows.map((r) => Math.max(r.credit, r.debit)), 1);
		const step = this.nice_step(max / 4);
		const top = Math.ceil(max / step) * step;
		const y = (v) => T + ph - (v / top) * ph;
		const gw = pw / rows.length;
		const bw = Math.min(26, gw * 0.28);
		const bar = (x, v, cls) => {
			if (v <= 0) return '';
			const h = Math.max(2, (v / top) * ph), yy = T + ph - h, r = Math.min(4, bw / 2, h);
			return `<path class="${cls}" d="M${x},${T + ph} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${T + ph} Z"/>`;
		};
		let grid = '';
		for (let v = 0; v <= top + 1e-6; v += step) {
			grid += `<line class="cfh-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/>`
				+ `<text class="cfh-axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${this.esc(this.axis_label(v))}</text>`;
		}
		let bars = '', hits = '', labels = '';
		rows.forEach((r, i) => {
			const cx = L + gw * i + gw / 2;
			bars += bar(cx - bw - 1, r.credit, 'cfh-bar-in') + bar(cx + 1, r.debit, 'cfh-bar-out');
			labels += `<text class="cfh-axis" x="${cx}" y="${H - 8}" text-anchor="middle">${this.esc(r.label)}</text>`;
			hits += `<rect class="cfh-hit" data-i="${i}" x="${L + gw * i}" y="${T}" width="${gw}" height="${ph}"/>`;
		});
		$c.html(`
			<div class="cfh-legend"><span><i class="sw-in"></i>${__('Inflow (credit)')}</span><span><i class="sw-out"></i>${__('Outflow (debit)')}</span></div>
			<div class="cfh-plot">
				<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${__('Monthly inflow and outflow')}">${grid}${bars}${labels}${hits}</svg>
				<div class="cfh-tip" hidden></div>
			</div>`);
		const $tip = $c.find('.cfh-tip');
		$c.find('.cfh-hit').on('mouseenter mousemove', (e) => {
			const r = rows[$(e.currentTarget).data('i')];
			const box = $c.find('.cfh-plot')[0].getBoundingClientRect();
			$c.find('.cfh-hit').removeClass('on');
			$(e.currentTarget).addClass('on');
			$tip.html(`<b>${this.esc(r.label)}</b>
				<div><i class="sw-in"></i>${__('Inflow')}<span>${this.full_money(r.credit)}</span></div>
				<div><i class="sw-out"></i>${__('Outflow')}<span>${this.full_money(r.debit)}</span></div>
				<div class="net">${__('Net')}<span>${this.full_money(r.credit - r.debit)}</span></div>`)
				.prop('hidden', false);
			const x = e.clientX - box.left, w = $tip.outerWidth();
			$tip.css({ left: Math.min(Math.max(x - w / 2, 0), box.width - w), top: 6 });
		}).on('mouseleave', () => { $tip.prop('hidden', true); $c.find('.cfh-hit').removeClass('on'); });
	}

	axis_label(v) {
		if (!v) return '0';
		if (v >= 1e7) return `${(+(v / 1e7).toFixed(1)).toLocaleString("en-IN")} Cr`;
		if (v >= 1e5) return `${(+(v / 1e5).toFixed(1)).toLocaleString("en-IN")} L`;
		return v.toLocaleString('en-IN');
	}

	nice_step(raw) {
		const p = Math.pow(10, Math.floor(Math.log10(raw)));
		const f = raw / p;
		return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
	}

	render_banks(banks) {
		const $b = this.$root.find('#cfh-banks');
		if (!banks || !banks.length) { $b.html(`<div class="cfh-empty">${__('No bank activity yet.')}</div>`); return; }
		const total = banks.reduce((s, b) => s + b.cnt, 0) || 1;
		$b.html(banks.map((b) => `
			<div class="cfh-bank" data-list="Cashflow" data-filters='${this.esc(JSON.stringify({ bank: b.bank }))}' role="button" tabindex="0">
				<div class="cfh-bank-row">
					<span class="cfh-bank-ico">${this.icon('bank', 16)}</span>
					<span class="cfh-bank-name">${this.esc(b.bank)}</span>
					<span class="cfh-bank-net ${b.net < 0 ? 'neg' : 'pos'}">${this.money(b.net, { sign: true })}</span>
				</div>
				<div class="cfh-bank-meta"><span>${this.num(b.cnt)} ${__('transactions')}</span><span>${Math.round((b.cnt / total) * 100)}%</span></div>
				<div class="cfh-meter"><span style="width:${(b.cnt / total) * 100}%"></span></div>
			</div>`).join(''));
	}

	render_actions(q) {
		const can_page = (p) => !!(frappe.boot.page_info && frappe.boot.page_info[p]);
		const items = [
			{ group: __('Workflow'), label: __('Bank Statement Upload'), desc: __('Import a statement and auto-map rows'), route: 'bank-statement-upload', icon: 'upload', tone: 'teal' },
			{ group: __('Workflow'), label: __('Needs Review'), desc: __('Approve, reject or fix flagged rows'), route: 'cashflow-needs-review', icon: 'alert', tone: 'amber', count: q.needs_review },
			{ group: __('Workflow'), label: __('Duplicate Review'), desc: __('Confirm or clear possible duplicates'), route: 'cashflow-duplicate-review', icon: 'copy', tone: 'red', count: q.potential_duplicates },
			{ group: __('Workflow'), label: __('Sync to Transactions'), desc: __('Push rows to the Transaction master'), route: 'sync-to-transactions', icon: 'refresh', tone: 'teal', count: q.pending_sync },
			{ group: __('Workflow'), label: __('Cashflow Summary'), desc: __('Totals by bank, asset and month'), route: 'cashflow-summary', icon: 'chart', tone: 'navy' },
			{ group: __('Workflow'), label: __('New MIS Map'), desc: __('Categories and sub-categories'), route: 'new-mis-map', icon: 'grid', tone: 'navy' },
			{ group: __('Data & masters'), label: __('Cashflow'), desc: __('Every Cashflow row'), list: 'Cashflow', icon: 'table', tone: 'slate' },
			{ group: __('Data & masters'), label: __('Transactions'), desc: __('The Transaction master'), list: 'Transactions', icon: 'db', tone: 'slate' },
			{ group: __('Data & masters'), label: __('Cashflow Bank'), desc: __('Bank accounts and codes'), list: 'Cashflow Bank', icon: 'bank', tone: 'slate' },
			{ group: __('Data & masters'), label: __('Classification Rules'), desc: __('Keyword rules for auto-mapping'), list: 'Cashflow Classification Rule', icon: 'filter', tone: 'slate' },
			{ group: __('Data & masters'), label: __('Fund Name'), desc: __('Fund master list'), list: 'fund name', icon: 'tag', tone: 'slate' },
		].filter((i) => (i.route ? can_page(i.route) : frappe.model.can_read(i.list)));

		this.$root.find('#cfh-actions').html(items.map((i) => {
			const target = i.route ? `data-route="${i.route}"` : `data-list="${this.esc(i.list)}"`;
			const badge = i.count ? `<span class="cfh-action-badge">${this.num(i.count)}</span>` : '';
			return `
				<button class="cfh-action tone-${i.tone}" ${target} type="button">
					<span class="cfh-action-ico">${this.icon(i.icon, 18)}</span>
					<span class="cfh-action-text"><span class="cfh-action-label">${i.label}</span><span class="cfh-action-desc">${i.desc}</span></span>
					${badge}
				</button>`;
		}).join(''));
	}

	render_imports(rows) {
		const $i = this.$root.find('#cfh-imports');
		if (!rows || !rows.length) {
			$i.html(`<div class="cfh-card-body"><div class="cfh-empty">${__('No imports yet.')} <a data-route="bank-statement-upload">${__('Upload your first statement')}</a></div></div>`);
			return;
		}
		const pill = (s) => {
			const tone = { Pushed: 'good', Reviewing: 'warn', Processing: 'info', Draft: 'muted', Cancelled: 'bad' }[s] || 'muted';
			return `<span class="cfh-pill ${tone}">${this.esc(s || '—')}</span>`;
		};
		$i.html(`<div class="cfh-table-wrap"><table class="cfh-table">
			<thead><tr><th>${__('File')}</th><th>${__('Bank')}</th><th>${__('Status')}</th><th class="r">${__('Rows')}</th><th class="r">${__('Mapped')}</th><th class="r">${__('Unmapped')}</th><th>${__('Imported')}</th></tr></thead>
			<tbody>${rows.map((r) => `
				<tr data-form="${this.esc('Bank Statement Import::' + r.name)}">
					<td><div class="cfh-file"><span class="cfh-file-name">${this.esc(r.title || r.name)}</span><span class="cfh-file-sub">${this.esc(r.upload_type || '')} · ${this.esc(r.name)}</span></div></td>
					<td class="nw">${this.esc(r.default_bank || '—')}</td>
					<td>${pill(r.status)}</td>
					<td class="r">${this.num(r.total_rows)}</td>
					<td class="r">${this.num(r.mapped_count)}</td>
					<td class="r ${r.unmapped_count ? 'warn-txt' : ''}">${this.num(r.unmapped_count)}</td>
					<td class="nw">${this.esc(r.import_date ? frappe.datetime.prettyDate(r.import_date) : '—')}</td>
				</tr>`).join('')}</tbody></table></div>`);
	}

	// ── styles ──────────────────────────────────────────────────────────────
	inject_styles() {
		if (document.getElementById('cfh-styles')) return;
		$('<style id="cfh-styles">').text(`
  .cfh-host { background: transparent !important; box-shadow: none !important; border: 0 !important; }
  .cfh-wrap { padding: 28px 32px 64px; max-width: 1440px; margin: 0 auto; color: var(--ink-700, #3c4a5d);
    --cfh-in: #2a7fcf; --cfh-out: #eb6834; }
  .cfh-wrap button { font: inherit; }

  .cfh-hero { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap;
    padding: 28px 32px; border-radius: 16px; margin-bottom: 20px; color: #fff;
    background: radial-gradient(120% 140% at 100% 0%, rgba(74, 144, 217, .28) 0%, rgba(74, 144, 217, 0) 55%),
      linear-gradient(135deg, #0b2e55 0%, #164274 100%); box-shadow: inset 0 -4px 0 #2b8a7e, 0 10px 30px rgba(11, 46, 85, .18); }
  .cfh-eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: #ffb547; margin-bottom: 8px; }
  .cfh-hello { font-size: 28px; font-weight: 700; letter-spacing: -.5px; margin: 0 0 6px; color: #fff; }
  .cfh-lede { margin: 0; color: rgba(255, 255, 255, .72); font-size: 14px; }
  .cfh-hero-actions { display: flex; gap: 10px; flex-wrap: wrap; }
  .cfh-hero .cfh-btn { background: rgba(255, 255, 255, .1); border-color: rgba(255, 255, 255, .22); color: #fff; }
  .cfh-hero .cfh-btn:hover { background: rgba(255, 255, 255, .18); }
  .cfh-hero .cfh-btn-primary { background: #f39200; border-color: #f39200; color: #062342; }
  .cfh-hero .cfh-btn-primary:hover { background: #ffa826; border-color: #ffa826; }
  .cfh-btn { display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 16px; border-radius: 10px;
    border: 1px solid var(--line, #e4e8ee); background: #fff; color: var(--ink, #0f1b2d); font-size: 13.5px; font-weight: 600; cursor: pointer;
    transition: background .15s, border-color .15s; }

  .cfh-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin-bottom: 20px; }
  .cfh-kpi { background: #fff; border: 1px solid var(--line, #e4e8ee); border-radius: 14px; padding: 18px 20px; min-height: 124px;
    box-shadow: 0 1px 2px rgba(15, 27, 45, .04); }
  .cfh-kpi-top { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .cfh-kpi-ico { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center; }
  .cfh-kpi.is-net .cfh-kpi-ico { background: #e8f1fb; color: #1d6fb8; }
  .cfh-kpi.is-in .cfh-kpi-ico { background: #e7f7f5; color: #2a7fcf; }
  .cfh-kpi.is-out .cfh-kpi-ico { background: #fdf0ea; color: #c2410c; }
  .cfh-kpi.is-count .cfh-kpi-ico { background: #eef2f7; color: #334155; }
  .cfh-kpi-lbl { font-size: 13px; font-weight: 500; color: var(--ink-500, #6b7a90); }
  .cfh-kpi-val { font-size: 26px; font-weight: 700; letter-spacing: -.6px; color: var(--ink, #0f1b2d); line-height: 1.15;
    font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cfh-kpi-foot { font-size: 12px; color: var(--ink-500, #6b7a90); margin-top: 6px; }

  .cfh-card { background: #fff; border: 1px solid var(--line, #e4e8ee); border-radius: 14px; margin-bottom: 20px;
    box-shadow: 0 1px 2px rgba(15, 27, 45, .04); overflow: hidden; }
  .cfh-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 18px 22px 0; }
  .cfh-card-head h2 { font-size: 16px; font-weight: 650; letter-spacing: -.2px; color: var(--ink, #0f1b2d); margin: 0 0 3px; }
  .cfh-card-head p { font-size: 13px; color: var(--ink-500, #6b7a90); margin: 0; }
  .cfh-card-body { padding: 18px 22px 22px; }
  .cfh-link-btn { display: inline-flex; align-items: center; gap: 6px; border: 0; background: transparent; color: var(--primary, #1d6fb8);
    font-size: 13px; font-weight: 600; cursor: pointer; padding: 6px 8px; border-radius: 8px; white-space: nowrap; }
  .cfh-link-btn:hover { background: var(--primary-tint, #e8f1fb); }

  .cfh-flow { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; padding: 18px 22px 22px; }
  .cfh-step { position: relative; text-align: left; border: 1px solid var(--line, #e4e8ee); background: #fff; border-radius: 12px;
    padding: 16px 18px; cursor: pointer; min-height: 168px; transition: border-color .15s, box-shadow .15s, transform .15s; }
  .cfh-step:hover { border-color: var(--tone); box-shadow: 0 6px 18px rgba(15, 27, 45, .08); transform: translateY(-1px); }
  .cfh-step:not(:last-child)::after { content: ''; position: absolute; top: 33px; right: -15px; width: 16px; height: 1.5px; background: var(--line, #e4e8ee); }
  .cfh-step-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
  .cfh-step-ico { width: 34px; height: 34px; border-radius: 10px; display: flex; align-items: center; justify-content: center;
    background: var(--tint); color: var(--tone); }
  .cfh-step-n { font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--ink-500, #6b7a90); }
  .cfh-step-count { font-size: 30px; font-weight: 700; letter-spacing: -.6px; color: var(--ink, #0f1b2d); line-height: 1.1; font-variant-numeric: tabular-nums; }
  .cfh-step-title { font-size: 14px; font-weight: 600; color: var(--ink, #0f1b2d); margin-top: 4px; }
  .cfh-step-desc { font-size: 12.5px; color: var(--ink-500, #6b7a90); margin-top: 2px; }
  .cfh-step-cta { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 600; color: var(--tone); margin-top: 12px; }
  .cfh-step.is-done { --tone: #15803d !important; --tint: #e9f7ee !important; }
  .cfh-step.is-done .cfh-step-count { color: #15803d; }
  .tone-amber { --tone: #b45309; --tint: #fef4e2; }
  .tone-red { --tone: #c2410c; --tint: #fdeee6; }
  .tone-violet { --tone: #6d28d9; --tint: #f1ebfd; }
  .tone-teal { --tone: #1d6fb8; --tint: #e8f1fb; }
  .tone-navy { --tone: #164274; --tint: #e8eef6; }
  .tone-slate { --tone: #475569; --tint: #eef1f5; }

  .cfh-split { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 20px; }
  .cfh-split > .cfh-card { margin-bottom: 20px; }
  .cfh-legend { display: flex; gap: 18px; font-size: 12.5px; color: var(--ink-700, #3c4a5d); margin-bottom: 10px; }
  .cfh-legend span { display: inline-flex; align-items: center; gap: 7px; }
  .cfh-wrap i.sw-in, .cfh-wrap i.sw-out { display: inline-block; width: 10px; height: 10px; border-radius: 3px; }
  .cfh-wrap i.sw-in { background: var(--cfh-in); } .cfh-wrap i.sw-out { background: var(--cfh-out); }
  .cfh-plot { position: relative; }
  .cfh-plot svg { width: 100%; height: 250px; display: block; overflow: visible; }
  .cfh-grid { stroke: #eef1f5; stroke-width: 1; }
  .cfh-axis { fill: #8a96a8; font-size: 11px; font-family: Inter, sans-serif; }
  .cfh-bar-in { fill: var(--cfh-in); } .cfh-bar-out { fill: var(--cfh-out); }
  .cfh-hit { fill: transparent; cursor: default; }
  .cfh-hit.on { fill: rgba(15, 27, 45, .04); }
  .cfh-tip { position: absolute; pointer-events: none; background: #0b2e55; color: #fff; border-radius: 10px; padding: 10px 12px;
    font-size: 12px; min-width: 190px; box-shadow: 0 10px 24px rgba(11, 46, 85, .25); z-index: 2; }
  .cfh-tip b { display: block; margin-bottom: 6px; font-size: 12.5px; }
  .cfh-tip div { display: flex; align-items: center; gap: 7px; margin-top: 3px; }
  .cfh-tip div span { margin-left: auto; font-variant-numeric: tabular-nums; font-weight: 600; }
  .cfh-tip div.net { border-top: 1px solid rgba(255, 255, 255, .15); padding-top: 5px; margin-top: 6px; }

  .cfh-bank { padding: 12px 0; border-bottom: 1px solid #eef1f5; cursor: pointer; }
  .cfh-bank:first-child { padding-top: 0; } .cfh-bank:last-child { border-bottom: 0; padding-bottom: 0; }
  .cfh-bank:hover .cfh-bank-name { color: var(--primary, #1d6fb8); }
  .cfh-bank-row { display: flex; align-items: center; gap: 10px; }
  .cfh-bank-ico { width: 30px; height: 30px; border-radius: 9px; background: #eef1f5; color: #334155; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cfh-bank-name { font-size: 13.5px; font-weight: 600; color: var(--ink, #0f1b2d); flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cfh-bank-net { font-size: 13.5px; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cfh-bank-net.pos { color: #15803d; } .cfh-bank-net.neg { color: #b91c1c; }
  .cfh-bank-meta { display: flex; justify-content: space-between; font-size: 12px; color: var(--ink-500, #6b7a90); margin: 8px 0 6px 40px; }
  .cfh-meter { height: 6px; border-radius: 99px; background: #eef1f5; margin-left: 40px; overflow: hidden; }
  .cfh-meter span { display: block; height: 100%; border-radius: 99px; background: var(--primary, #1d6fb8); }

  .cfh-actions { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
  .cfh-action { display: flex; align-items: center; gap: 12px; text-align: left; padding: 14px; border-radius: 12px;
    border: 1px solid var(--line, #e4e8ee); background: #fff; cursor: pointer; transition: border-color .15s, background .15s, box-shadow .15s; }
  .cfh-action:hover { border-color: var(--tone); background: var(--tint); box-shadow: 0 4px 14px rgba(15, 27, 45, .06); }
  .cfh-action-ico { width: 40px; height: 40px; border-radius: 11px; background: var(--tint); color: var(--tone); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cfh-action:hover .cfh-action-ico { background: #fff; }
  .cfh-action-text { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .cfh-action-label { font-size: 13.5px; font-weight: 600; color: var(--ink, #0f1b2d); }
  .cfh-action-desc { font-size: 12px; color: var(--ink-500, #6b7a90); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cfh-action-badge { background: var(--tone); color: #fff; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 99px; flex-shrink: 0; }

  .cfh-table-wrap { overflow-x: auto; padding: 14px 0 6px; }
  .cfh-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .cfh-table th { text-align: left; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: #8a96a8;
    padding: 10px 22px; background: #f8fafc; border-top: 1px solid #eef1f5; border-bottom: 1px solid #eef1f5; white-space: nowrap; }
  .cfh-table td { padding: 13px 22px; border-bottom: 1px solid #f1f4f8; color: var(--ink-700, #3c4a5d); vertical-align: middle; }
  .cfh-table tbody tr:last-child td { border-bottom: 0; }
  .cfh-table tbody tr[data-form] { cursor: pointer; }
  .cfh-table tbody tr:hover td { background: #f8fafc; }
  .cfh-table .r { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cfh-table .nw { white-space: nowrap; }
  .cfh-chart .cfh-table th, .cfh-chart .cfh-table td { padding-left: 12px; padding-right: 12px; }
  .cfh-file { display: flex; flex-direction: column; min-width: 220px; }
  .cfh-file-name { font-weight: 600; color: var(--ink, #0f1b2d); }
  .cfh-file-sub { font-size: 12px; color: var(--ink-500, #6b7a90); margin-top: 2px; }
  .warn-txt { color: #b45309 !important; font-weight: 600; }
  .cfh-pill { display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: 99px; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
  .cfh-pill::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; margin-right: 6px; }
  .cfh-pill.good { background: #e9f7ee; color: #15803d; } .cfh-pill.warn { background: #fef4e2; color: #b45309; }
  .cfh-pill.info { background: #e8f1fb; color: #1d6fb8; } .cfh-pill.bad { background: #fdecec; color: #b91c1c; }
  .cfh-pill.muted { background: #eef1f5; color: #475569; }

  .cfh-empty { padding: 28px; text-align: center; color: var(--ink-500, #6b7a90); font-size: 13.5px; }
  .cfh-empty a { color: var(--primary, #1d6fb8); cursor: pointer; font-weight: 600; }
  .cfh-skel { background: linear-gradient(90deg, #eef1f5 0%, #f6f8fa 50%, #eef1f5 100%); background-size: 200% 100%;
    animation: cfh-shimmer 1.2s infinite linear; border-radius: 12px; border: 0 !important; min-height: 100px; }
  @keyframes cfh-shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }

  @media (max-width: 1200px) { .cfh-flow { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cfh-step::after { display: none; } }
  @media (max-width: 1100px) { .cfh-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } .cfh-split { grid-template-columns: 1fr; } }
  @media (max-width: 640px) {
    .cfh-wrap { padding: 16px 16px 48px; } .cfh-hero { padding: 22px; } .cfh-hello { font-size: 22px; }
    .cfh-kpis, .cfh-flow { grid-template-columns: 1fr; } .cfh-actions { grid-template-columns: 1fr; }
  }
`).appendTo('head');
	}
}
