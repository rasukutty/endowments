// Individual Fund Analysis & Performance
// Route: /app/fund-analysis  (optionally ?fund=…&start_date=…&end_date=…&entity=[…]…)
// Opened from the Endowment Dashboard drilldown by clicking a fund name, or
// directly, with the same six filters as the dashboard.

frappe.pages['fund-analysis'].on_page_load = function (wrapper) {
    const page = frappe.ui.make_app_page({ parent: wrapper, title: 'Fund Analysis', single_column: true });
    wrapper.fa = build(page, wrapper);
};

frappe.pages['fund-analysis'].on_page_show = function (wrapper) {
    // Re-entering the page (e.g. another drilldown click) applies new options.
    if (wrapper.fa) wrapper.fa.applyRouteOptions();
};

function build(page, wrapper) {
    const API = 'endowments.endowments.report.transaction_report.';
    const FA = API + 'fund_analysis_data.';

    // ================= STYLES =================
    if (!document.getElementById('fa-fonts')) {
        $('<link id="fa-fonts" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap">').appendTo('head');
    }
    $('#fa-style').remove();
    $('<style id="fa-style">').text(`
      .fa { --bg0:#f5f6f8; --bg1:#fff; --bg2:#fafbfc; --bg3:#f0f2f5; --fg0:#0f172a; --fg1:#334155; --fg2:#64748b; --fg3:#94a3b8;
            --line:#e5e7eb; --line2:#d1d5db; --brand:#2563eb; --brand2:#1d4ed8; --brandSoft:#eff6ff;
            --pos:#15803d; --posSoft:#f0fdf4; --neg:#b91c1c; --negSoft:#fef2f2; --warn:#b45309;
            --sans:'IBM Plex Sans',system-ui,sans-serif; --mono:'IBM Plex Mono',ui-monospace,monospace;
            --r:8px; --sh:0 1px 2px rgba(15,23,42,.05); font-family:var(--sans); color:var(--fg0); }
      [data-page-route="fund-analysis"] .layout-main-section { background:var(--bg0,#f5f6f8); }
      .fa * { box-sizing:border-box; }
      /* Frappe's page body can shrink-wrap its children; force full width so
         the detail column (1fr) actually fills the page. */
      .fa, .fa-wrap { width:100%; display:block; }
      .fa-wrap { display:grid; }
      .fa-wrap { display:grid; grid-template-columns:330px minmax(0,1fr); gap:18px; padding:16px 4px 40px; }
      .fa-card { background:var(--bg1); border:1px solid var(--line); border-radius:var(--r); box-shadow:var(--sh); }
      .fa-h { display:flex; align-items:center; gap:8px; font-size:13px; font-weight:600; color:var(--fg1); margin:0 0 10px; }
      .fa-h::before { content:""; width:3px; height:13px; background:var(--brand); border-radius:2px; }
      .fa-h .r { margin-left:auto; font-family:var(--mono); font-size:10.5px; font-weight:500; color:var(--fg2); }
      .mono { font-family:var(--mono); font-variant-numeric:tabular-nums; }
      .pos { color:var(--pos); } .neg { color:var(--neg); } .muted { color:var(--fg2); }

      /* screener */
      .fa-scr { position:sticky; top:70px; align-self:start; max-height:calc(100vh - 90px); display:flex; flex-direction:column; overflow:hidden; }
      .fa-scr-top { padding:14px 14px 10px; border-bottom:1px solid var(--line); }
      .fa-scr-tot { font-family:var(--mono); font-size:11px; color:var(--fg2); margin-bottom:8px; }
      .fa-scr-tot b { color:var(--fg0); font-size:15px; font-weight:600; }
      .fa-row2 { display:flex; gap:6px; }
      .fa-in, .fa-sel { width:100%; padding:7px 9px; border:1px solid var(--line); border-radius:6px; background:var(--bg2); font-size:12.5px; font-family:var(--sans); color:var(--fg0); }
      .fa-sel { width:auto; }
      .fa-in:focus, .fa-sel:focus { outline:none; border-color:var(--brand); }
      .fa-list { overflow:auto; flex:1; }
      .fa-item { display:block; padding:10px 14px; border-bottom:1px solid var(--line); cursor:pointer; position:relative; }
      .fa-item:hover { background:var(--bg3); }
      .fa-item.active { background:var(--brandSoft); box-shadow:inset 3px 0 0 var(--brand); }
      .fa-item-t { font-size:12.5px; font-weight:600; color:var(--fg0); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; padding-right:4px; }
      .fa-item-m { display:flex; justify-content:space-between; gap:8px; margin-top:4px; font-size:11px; color:var(--fg2); }
      .fa-wbar { height:3px; background:var(--bg3); border-radius:2px; margin-top:6px; overflow:hidden; }
      .fa-wbar i { display:block; height:100%; background:var(--brand); opacity:.55; }
      .fa-empty { padding:30px 16px; text-align:center; color:var(--fg2); font-size:12.5px; }

      /* detail */
      .fa-detail { display:flex; flex-direction:column; gap:16px; min-width:0; }
      .fa-head { padding:18px 20px; display:flex; gap:16px; align-items:flex-start; flex-wrap:wrap; }
      .fa-title { font-size:21px; font-weight:700; margin:0 0 8px; color:var(--fg0); }
      .fa-chips { display:flex; flex-wrap:wrap; gap:6px; }
      .fa-chip { font-size:11px; font-weight:500; padding:3px 9px; border-radius:999px; background:var(--bg3); color:var(--fg1); border:1px solid var(--line); }
      .fa-chip.b { background:var(--brandSoft); color:var(--brand2); border-color:#bfdbfe; }
      .fa-chip.m { font-family:var(--mono); }
      .fa-head-r { margin-left:auto; display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
      .fa-btn { padding:7px 12px; font-size:12px; font-weight:600; border:1px solid var(--line); border-radius:6px; background:var(--bg1); color:var(--fg1); cursor:pointer; font-family:var(--sans); }
      .fa-btn:hover { border-color:var(--brand); color:var(--brand2); }
      .fa-tog { display:inline-flex; align-items:center; gap:6px; font-size:11.5px; font-weight:600; color:var(--fg1); cursor:pointer; border:1px solid var(--line); border-radius:6px; padding:6px 10px; background:var(--bg1); }

      .fa-kpis { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:10px; }
      .fa-kpi { padding:14px 14px 12px; }
      .fa-kpi .l { font-family:var(--mono); font-size:9.5px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--fg2); }
      .fa-kpi .v { font-family:var(--mono); font-size:20px; font-weight:500; margin-top:8px; line-height:1.1; font-variant-numeric:tabular-nums; }
      .fa-kpi .v small { font-size:11px; color:var(--fg2); margin-left:3px; }
      .fa-kpi .s { font-size:11px; color:var(--fg2); margin-top:5px; min-height:14px; }
      .fa-kpi.hero { border-left:3px solid var(--brand); }

      .fa-grid2 { display:grid; grid-template-columns:minmax(0,1.6fr) minmax(0,1fr); gap:16px; }
      .fa-panel { padding:16px 18px; min-width:0; }
      .fa-chart { min-height:240px; }
      .fa-nochart { height:220px; display:flex; align-items:center; justify-content:center; color:var(--fg3); font-size:12.5px; border:1px dashed var(--line); border-radius:6px; }

      .fa-bars { display:flex; flex-direction:column; gap:12px; margin-top:6px; }
      .fa-bar-l { display:flex; justify-content:space-between; font-size:12px; color:var(--fg1); margin-bottom:5px; }
      .fa-bar-t { height:10px; background:var(--bg3); border-radius:5px; position:relative; overflow:hidden; }
      .fa-bar-t i { position:absolute; top:0; bottom:0; border-radius:5px; }
      .fa-bar-t .zero { position:absolute; top:-2px; bottom:-2px; width:1px; background:var(--fg3); }

      table.fa-t { width:100%; border-collapse:separate; border-spacing:0; font-size:12.5px; }
      .fa-t th { position:sticky; top:0; background:var(--bg2); text-align:left; font-family:var(--mono); font-size:10px; font-weight:600; letter-spacing:.06em; text-transform:uppercase; color:var(--fg2); padding:8px 10px; border-bottom:1px solid var(--line2); }
      .fa-t td { padding:8px 10px; border-bottom:1px solid var(--line); }
      .fa-t td.n, .fa-t th.n { text-align:right; }
      .fa-t tbody tr:hover td { background:var(--bg3); }
      .fa-scroll { max-height:420px; overflow:auto; border:1px solid var(--line); border-radius:6px; }
      .fa-types { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; }
      .fa-type { font-size:11.5px; padding:4px 10px; border-radius:999px; border:1px solid var(--line); background:var(--bg1); cursor:pointer; color:var(--fg1); }
      .fa-type.on { background:var(--brand); border-color:var(--brand); color:#fff; }
      .fa-loading { padding:60px; text-align:center; color:var(--fg2); font-family:var(--mono); font-size:12px; letter-spacing:.06em; text-transform:uppercase; }
      .fa-placeholder { padding:70px 20px; text-align:center; color:var(--fg2); }
      .fa-placeholder b { display:block; font-size:16px; color:var(--fg0); margin-bottom:6px; }
      #fa-detail { transition:opacity .15s; }

      @media (max-width:1400px) { .fa-kpis { grid-template-columns:repeat(3,minmax(0,1fr)); } }
      @media (max-width:1100px) { .fa-wrap { grid-template-columns:1fr; } .fa-scr { position:static; max-height:420px; } .fa-grid2 { grid-template-columns:1fr; } }
    `).appendTo('head');

    // ================= FILTERS (same as the Endowment Dashboard) =================
    const start_date = page.add_field({ label: 'Start Date', fieldtype: 'Date', default: '2025-03-31' });
    const end_date = page.add_field({ label: 'End Date', fieldtype: 'Date', default: frappe.datetime.get_today() });
    const F = {};
    function distinct(fieldname) {
        return function (txt) {
            const cur = {};
            if (F.category) cur.new_mis1 = F.category.get_value();
            if (F.entity) cur.entity = F.entity.get_value();
            if (F.type) cur.type = F.type.get_value();
            if (F.new_mis) cur.new_mis = F.new_mis.get_value();
            if (F.sub_cat) cur.sub_cat = F.sub_cat.get_value();
            if (F.fund_name) cur.fund_name = F.fund_name.get_value();
            return frappe.call({
                method: API + 'transaction_report.get_distinct_transaction_values',
                args: { fieldname, txt, page_length: 20, filters: JSON.stringify(cur) },
            }).then((r) => r.message || []);
        };
    }
    [['category', 'Asset groups', 'new_mis1'], ['new_mis', 'Asset class', 'new_mis'],
     ['sub_cat', 'Sub asset class', 'sub_cat'], ['type', 'Fund Type', 'type'],
     ['entity', 'Entity', 'entity'], ['fund_name', 'Fund Name', 'fund_name']].forEach(([fn, label, src]) => {
        F[fn] = page.add_field({ fieldname: fn, label, fieldtype: 'MultiSelectList', get_data: distinct(src) });
    });
    const apply = page.add_field({ fieldtype: 'Button', label: 'Apply' });
    apply.$input.addClass('btn-primary').on('click', () => loadUniverse(selected));

    // ================= LAYOUT =================
    const $root = $(`
      <div class="fa">
        <div class="fa-wrap">
          <div class="fa-card fa-scr">
            <div class="fa-scr-top">
              <div class="fa-scr-tot" id="fa-tot">Portfolio in scope</div>
              <div class="fa-row2">
                <input class="fa-in" id="fa-search" placeholder="Search funds…" autocomplete="off">
                <select class="fa-sel" id="fa-sort">
                  <option value="value">Value</option><option value="xirr">XIRR</option>
                  <option value="ret">Return</option><option value="name">Name</option>
                </select>
              </div>
            </div>
            <div class="fa-list" id="fa-list"><div class="fa-loading">Loading funds…</div></div>
          </div>
          <div class="fa-detail" id="fa-detail">
            <div class="fa-card fa-placeholder"><b>Select a fund</b>Pick a fund from the list, or open one from the Endowment Dashboard drilldown.</div>
          </div>
        </div>
      </div>`).appendTo(page.body);

    // ================= HELPERS =================
    let showCr = true;
    let universe = { funds: [], total_value: 0 };
    let selected = null;
    let detail = null;
    let ledgerType = 'All';
    let inited = false;
    const charts = [];

    const esc = (s) => frappe.utils.escape_html(String(s == null ? '' : s));
    const num = (v) => Number(v) || 0;
    const money = (v) => {
        const n = num(v);
        return showCr
            ? `₹ ${(n / 1e7).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}<small>Cr</small>`
            : `₹ ${Math.round(n).toLocaleString('en-IN')}`;
    };
    const moneyTxt = (v) => {
        const n = num(v);
        return showCr ? `₹ ${(n / 1e7).toLocaleString('en-IN', { maximumFractionDigits: 2 })} Cr`
                      : `₹ ${Math.round(n).toLocaleString('en-IN')}`;
    };
    const pct = (v) => (v === null || v === undefined || v === '') ? '—' : `${num(v).toFixed(2)}<small>%</small>`;
    const sgn = (v) => num(v) > 0 ? 'pos' : (num(v) < 0 ? 'neg' : '');
    const dmy = (iso) => { if (!iso) return '—'; const p = String(iso).slice(0, 10).split('-'); return p.length === 3 ? `${p[2]}-${p[1]}-${p[0]}` : iso; };
    const period = (days) => {
        if (days == null) return '—';
        const y = Math.floor(days / 365), m = Math.floor((days % 365) / 30.4);
        return y ? `${y}y ${m}m` : `${m}m`;
    };

    function filterArgs() {
        const a = { start_date: start_date.get_value(), end_date: end_date.get_value() };
        Object.keys(F).forEach((k) => { a[k] = JSON.stringify(F[k].get_value() || []); });
        return a;
    }

    // ================= ROUTE OPTIONS (from drilldown / URL) =================
    function asList(v) {
        if (Array.isArray(v)) return v;
        if (v == null || v === '') return [];
        try { const p = JSON.parse(v); return Array.isArray(p) ? p : [String(p)]; } catch (e) { return [String(v)]; }
    }
    function applyRouteOptions() {
        const o = frappe.route_options || {};
        frappe.route_options = null;
        const has = Object.keys(o).length > 0;
        if (o.start_date) start_date.set_value(o.start_date);
        if (o.end_date) end_date.set_value(o.end_date);
        Object.keys(F).forEach((k) => { if (o[k] !== undefined) F[k].set_value(asList(o[k])); });
        if (o.fund) selected = String(o.fund);
        // First visit loads once; later visits reload only when the drilldown
        // (or URL) passes new options. on_page_show also fires on first render,
        // so this guard prevents a double fetch.
        if (has || !inited) {
            inited = true;
            // Let set_value settle before reading filters back.
            setTimeout(() => loadUniverse(selected), 50);
        }
    }

    // ================= SCREENER =================
    function loadUniverse(focus) {
        $('#fa-list').html('<div class="fa-loading">Loading funds…</div>');
        frappe.call({
            method: FA + 'get_fund_universe', args: filterArgs(),
            callback: (r) => {
                universe = r.message || { funds: [], total_value: 0 };
                renderUniverse();
                const pick = focus && universe.funds.find((f) => f.fund_name === focus)
                    ? focus : (universe.funds[0] && universe.funds[0].fund_name);
                if (pick) selectFund(pick); else renderNoFund();
            },
            error: () => $('#fa-list').html('<div class="fa-empty">Could not load funds.</div>'),
        });
    }

    function renderUniverse() {
        $('#fa-tot').html(`Portfolio in scope · ${universe.fund_count || 0} funds<br><b>${moneyTxt(universe.total_value)}</b>`);
        const q = ($('#fa-search').val() || '').toLowerCase();
        const sort = $('#fa-sort').val();
        let list = universe.funds.filter((f) => !q || f.fund_name.toLowerCase().includes(q) ||
            (f.asset_class || '').toLowerCase().includes(q) || (f.isins || []).join(' ').toLowerCase().includes(q));
        const by = { value: (f) => -f.closing_value, xirr: (f) => -f.xirr_percent, ret: (f) => -f.pre_tax_return_pct, name: (f) => f.fund_name.toLowerCase() };
        list = list.slice().sort((a, b) => (by[sort](a) > by[sort](b) ? 1 : by[sort](a) < by[sort](b) ? -1 : 0));
        if (!list.length) { $('#fa-list').html('<div class="fa-empty">No funds match.</div>'); return; }
        const maxW = Math.max(...universe.funds.map((f) => f.weight_pct), 1);
        $('#fa-list').html(list.map((f) => `
            <div class="fa-item ${f.fund_name === selected ? 'active' : ''}" data-fund="${esc(f.fund_name)}">
              <div class="fa-item-t" title="${esc(f.fund_name)}">${esc(f.fund_name)}</div>
              <div class="fa-item-m">
                <span>${esc(f.asset_class || '')}${f.entities && f.entities.length ? ' · ' + esc(f.entities.join(', ')) : ''}</span>
                <span class="mono">${moneyTxt(f.closing_value)}</span>
              </div>
              <div class="fa-item-m">
                <span class="mono ${sgn(f.xirr_percent)}">XIRR ${num(f.xirr_percent).toFixed(2)}%</span>
                <span class="mono">${num(f.weight_pct).toFixed(2)}% wt</span>
              </div>
              <div class="fa-wbar"><i style="width:${Math.max(1, f.weight_pct / maxW * 100)}%"></i></div>
            </div>`).join(''));
    }

    // ================= DETAIL =================
    function renderNoFund() {
        $('#fa-detail').html('<div class="fa-card fa-placeholder"><b>No funds in scope</b>Adjust the filters or dates and Apply.</div>');
    }

    function selectFund(fund) {
        selected = fund;
        $('#fa-list .fa-item').removeClass('active').filter(function () { return $(this).attr('data-fund') === fund; }).addClass('active');
        $('#fa-detail').css('opacity', .55);
        frappe.call({
            method: FA + 'get_fund_analysis', args: Object.assign({ fund }, filterArgs()),
            callback: (r) => { detail = r.message; ledgerType = 'All'; renderDetail(); $('#fa-detail').css('opacity', 1); },
            error: () => $('#fa-detail').css('opacity', 1),
        });
    }

    function kpi(label, value, sub, cls, hero) {
        return `<div class="fa-card fa-kpi ${hero ? 'hero' : ''}"><div class="l">${esc(label)}</div>
                <div class="v ${cls || ''}">${value}</div><div class="s">${sub || ''}</div></div>`;
    }

    function renderDetail() {
        const d = detail; if (!d) return;
        const k = d.kpi, h = d.header;
        const alpha = k.alpha_bps;
        $('#fa-detail').html(`
          <div class="fa-card fa-head">
            <div style="min-width:0;flex:1">
              <h2 class="fa-title">${esc(d.fund)}</h2>
              <div class="fa-chips">
                ${h.asset_group ? `<span class="fa-chip b">${esc(h.asset_group)}</span>` : ''}
                ${h.asset_class ? `<span class="fa-chip b">${esc(h.asset_class)}</span>` : ''}
                ${h.sub_asset_class ? `<span class="fa-chip">${esc(h.sub_asset_class)}</span>` : ''}
                ${(h.entities || []).map((e) => `<span class="fa-chip">${esc(e)}</span>`).join('')}
                ${(h.isins || []).map((i) => `<span class="fa-chip m">${esc(i)}</span>`).join('')}
                <span class="fa-chip">Since ${esc(dmy(h.first_txn_date))}</span>
                <span class="fa-chip">Held ${esc(period(h.holding_days))}</span>
                <span class="fa-chip">${h.txn_count} transactions</span>
              </div>
            </div>
            <div class="fa-head-r">
              <label class="fa-tog"><input type="checkbox" id="fa-cr" ${showCr ? 'checked' : ''}> Show in Crores</label>
              <button class="fa-btn" id="fa-back">← Endowment Dashboard</button>
            </div>
          </div>

          <div class="fa-kpis">
            ${kpi('Current Value', money(k.closing_value), `${dmy(d.end_date)}`, '', true)}
            ${kpi('Avg Investment', money(k.avg_investment), 'Time-weighted capital', '', true)}
            ${kpi('Cost of Holding', money(k.total_investment), k.value_to_cost ? `Value ÷ Cost <b class="mono">${k.value_to_cost.toFixed(2)}x</b>` : '')}
            ${kpi('Portfolio Weight', pct(k.weight_pct), k.rank ? `Rank #${k.rank} of ${k.rank_of}` : '')}
            ${kpi('Units / Quantity', `<span class="mono">${num(k.quantity_with_sign).toLocaleString('en-IN', { maximumFractionDigits: 4 })}</span>`, (h.entities || []).length > 1 ? 'All entities' : '')}
            ${kpi('Tax Liability', money(k.tax_liability), 'Deferred / payable')}

            ${kpi('XIRR', pct(k.xirr_percent), (h.entities || []).length > 1 ? 'Weighted across entities' : 'Annualised', sgn(k.xirr_percent))}
            ${kpi('Pre-Tax Return', pct(k.pre_tax_return_pct), `<span class="${sgn(k.pre_tax_return)}">${moneyTxt(k.pre_tax_return)}</span> gain`, sgn(k.pre_tax_return_pct))}
            ${kpi('Post-Tax Return', pct(k.post_tax_return_pct), `<span class="${sgn(k.post_tax_return)}">${moneyTxt(k.post_tax_return)}</span> after tax`, sgn(k.post_tax_return_pct))}
            ${kpi('Sensex Return', pct(k.sensex_return_pct), 'Same cash flows into Sensex')}
            ${kpi('Alpha vs Sensex', alpha === null || alpha === undefined ? '—' : `${alpha > 0 ? '+' : ''}${alpha}<small>bps</small>`, 'Pre-tax minus Sensex', sgn(alpha))}
            ${kpi('Outperformance', money(k.sensex_outperformance), 'vs Sensex, in ₹', sgn(k.sensex_outperformance))}
          </div>

          <div class="fa-grid2">
            <div class="fa-card fa-panel">
              <div class="fa-h">${esc(d.valuation && d.valuation.kind ? d.valuation.kind + ' history' : 'Valuation history')}
                <span class="r">${esc((d.valuation && d.valuation.source) || '')}</span></div>
              <div id="fa-c-val" class="fa-chart"></div>
            </div>
            <div class="fa-card fa-panel">
              <div class="fa-h">Return comparison <span class="r">${esc(dmy(d.start_date))} → ${esc(dmy(d.end_date))}</span></div>
              <div class="fa-bars" id="fa-ret"></div>
            </div>
          </div>

          <div class="fa-grid2">
            <div class="fa-card fa-panel">
              <div class="fa-h">Cash flows <span class="r">Monthly outflow / inflow · cumulative net</span></div>
              <div id="fa-c-cf" class="fa-chart"></div>
            </div>
            <div class="fa-card fa-panel">
              <div class="fa-h">P&amp;L composition</div>
              <div class="fa-bars" id="fa-pl"></div>
            </div>
          </div>

          ${(d.entities || []).length ? `
          <div class="fa-card fa-panel">
            <div class="fa-h">By entity <span class="r">${d.entities.length} position(s)</span></div>
            <div class="fa-scroll" style="max-height:none"><table class="fa-t"><thead><tr>
              <th>Entity</th><th>ISIN</th><th class="n">Value</th><th class="n">Avg Investment</th>
              <th class="n">XIRR</th><th class="n">Pre-Tax</th><th class="n">Post-Tax</th><th class="n">Share</th></tr></thead>
              <tbody>${d.entities.map((e) => `<tr>
                <td><b>${esc(e.entity)}</b></td><td class="mono">${esc(e.isin)}</td>
                <td class="n mono">${moneyTxt(e.closing_value)}</td><td class="n mono">${moneyTxt(e.avg_investment)}</td>
                <td class="n mono ${sgn(e.xirr_percent)}">${num(e.xirr_percent).toFixed(2)}%</td>
                <td class="n mono ${sgn(e.pre_tax_return_pct)}">${num(e.pre_tax_return_pct).toFixed(2)}%</td>
                <td class="n mono ${sgn(e.post_tax_return_pct)}">${num(e.post_tax_return_pct).toFixed(2)}%</td>
                <td class="n mono">${k.closing_value ? (e.closing_value / k.closing_value * 100).toFixed(1) : '0.0'}%</td></tr>`).join('')}
              </tbody></table></div>
          </div>` : ''}

          <div class="fa-card fa-panel">
            <div class="fa-h">Transaction ledger <span class="r" id="fa-led-count"></span></div>
            <div style="display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap">
              <div class="fa-types" id="fa-types" style="flex:1"></div>
              <button class="fa-btn" id="fa-csv">Export CSV</button>
            </div>
            <div class="fa-scroll" id="fa-ledger"></div>
          </div>
        `);
        renderReturns(); renderPL(); renderLedger(); renderCharts();
        bindDetail();
    }

    function barRow(label, value, maxAbs, fmt, color) {
        const v = num(value), w = maxAbs ? Math.abs(v) / maxAbs * 50 : 0;
        const left = v >= 0 ? 50 : 50 - w;
        return `<div><div class="fa-bar-l"><span>${esc(label)}</span><span class="mono ${sgn(v)}">${fmt(v)}</span></div>
                <div class="fa-bar-t"><i style="left:${left}%;width:${w}%;background:${color || (v >= 0 ? 'var(--pos)' : 'var(--neg)')}"></i><span class="zero" style="left:50%"></span></div></div>`;
    }

    function renderReturns() {
        const k = detail.kpi;
        const items = [['XIRR', k.xirr_percent, 'var(--brand)'], ['Pre-tax return', k.pre_tax_return_pct],
                       ['Post-tax return', k.post_tax_return_pct], ['Sensex (same flows)', k.sensex_return_pct, 'var(--fg3)']];
        const max = Math.max(...items.map((i) => Math.abs(num(i[1]))), 1);
        $('#fa-ret').html(items.map((i) => barRow(i[0], i[1], max, (v) => `${v.toFixed(2)}%`, i[2])).join(''));
    }

    function renderPL() {
        const k = detail.kpi;
        const items = [['Unrealised', k.unrealised_profit], ['Realised', k.realised_profit],
                       ['Income (interest / dividend)', k.realised_income], ['Notional', k.notional_profit],
                       ['Tax liability', -num(k.tax_liability)]];
        const max = Math.max(...items.map((i) => Math.abs(num(i[1]))), 1);
        $('#fa-pl').html(items.map((i) => barRow(i[0], i[1], max, (v) => moneyTxt(v))).join(''));
    }

    function renderLedger() {
        const all = detail.ledger || [];
        const types = ['All', ...Array.from(new Set(all.map((t) => t.type).filter(Boolean)))];
        $('#fa-types').html(types.map((t) => `<span class="fa-type ${t === ledgerType ? 'on' : ''}" data-t="${esc(t)}">${esc(t)}</span>`).join(''));
        const rows = ledgerType === 'All' ? all : all.filter((t) => t.type === ledgerType);
        $('#fa-led-count').text(`${rows.length} rows`);
        if (!rows.length) { $('#fa-ledger').html('<div class="fa-empty">No transactions.</div>'); return; }
        $('#fa-ledger').html(`<table class="fa-t"><thead><tr><th>Date</th><th>Entity</th><th>Type</th>
            <th class="n">Quantity</th><th class="n">Signed Value</th></tr></thead><tbody>
            ${rows.slice().reverse().map((t) => `<tr><td class="mono">${esc(dmy(t.date))}</td><td>${esc(t.entity)}</td>
              <td>${esc(t.type)}</td><td class="n mono">${t.quantity ? num(t.quantity).toLocaleString('en-IN', { maximumFractionDigits: 4 }) : ''}</td>
              <td class="n mono ${sgn(t.value)}">${moneyTxt(t.value)}</td></tr>`).join('')}</tbody></table>`);
    }

    function renderCharts() {
        charts.length = 0;
        const val = (detail.valuation && detail.valuation.points) || [];
        if (val.length >= 2 && frappe.Chart) {
            try {
                charts.push(new frappe.Chart('#fa-c-val', {
                    type: 'line', height: 240, colors: ['#2563eb'],
                    data: { labels: val.map((p) => dmy(p.date)), datasets: [{ name: detail.valuation.kind, values: val.map((p) => p.value) }] },
                    lineOptions: { hideDots: val.length > 40 ? 1 : 0, regionFill: 1, spline: 1 },
                    axisOptions: { xIsSeries: 1, xAxisMode: 'tick' },
                    tooltipOptions: { formatTooltipY: (v) => num(v).toLocaleString('en-IN', { maximumFractionDigits: 4 }) },
                }));
            } catch (e) { $('#fa-c-val').html('<div class="fa-nochart">Chart unavailable</div>'); }
        } else {
            $('#fa-c-val').html('<div class="fa-nochart">No price / valuation history in this period</div>');
        }

        const cf = detail.cash_flows || [];
        if (cf.length && frappe.Chart) {
            const s = showCr ? 1e7 : 1;
            try {
                charts.push(new frappe.Chart('#fa-c-cf', {
                    type: 'axis-mixed', height: 240, colors: ['#b91c1c', '#15803d', '#2563eb'],
                    data: {
                        labels: cf.map((m) => m.month),
                        datasets: [
                            { name: 'Outflow', chartType: 'bar', values: cf.map((m) => +(m.outflow / s).toFixed(2)) },
                            { name: 'Inflow', chartType: 'bar', values: cf.map((m) => +(m.inflow / s).toFixed(2)) },
                            { name: 'Cumulative net', chartType: 'line', values: cf.map((m) => +(m.cumulative / s).toFixed(2)) },
                        ],
                    },
                    barOptions: { stacked: 1, spaceRatio: 0.4 },
                    axisOptions: { xIsSeries: 1, xAxisMode: 'tick' },
                    tooltipOptions: { formatTooltipY: (v) => showCr ? `₹ ${num(v).toFixed(2)} Cr` : `₹ ${Math.round(num(v)).toLocaleString('en-IN')}` },
                }));
            } catch (e) { $('#fa-c-cf').html('<div class="fa-nochart">Chart unavailable</div>'); }
        } else {
            $('#fa-c-cf').html('<div class="fa-nochart">No cash flows in this period</div>');
        }
    }

    function exportCSV() {
        const rows = (detail.ledger || []).filter((t) => ledgerType === 'All' || t.type === ledgerType);
        const q = (s) => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
        const csv = [['Date', 'Entity', 'ISIN', 'Type', 'Quantity', 'Signed Value'].map(q).join(',')]
            .concat(rows.map((t) => [t.date, t.entity, t.isin, t.type, t.quantity, t.value].map(q).join(','))).join('\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = `${detail.fund.replace(/[^\w\- ]+/g, '').trim() || 'fund'}_ledger.csv`;
        document.body.appendChild(a); a.click(); a.remove();
    }

    function bindDetail() {
        $('#fa-cr').on('change', function () { showCr = this.checked; renderUniverse(); renderDetail(); });
        $('#fa-back').on('click', () => frappe.set_route('endowment-dashboard'));
        $('#fa-csv').on('click', exportCSV);
        $('#fa-types').on('click', '.fa-type', function () { ledgerType = $(this).attr('data-t'); renderLedger(); });
    }

    // ================= EVENTS =================
    $root.on('click', '.fa-item', function () { selectFund($(this).attr('data-fund')); });
    $root.on('input', '#fa-search', renderUniverse);
    $root.on('change', '#fa-sort', renderUniverse);

    applyRouteOptions();
    return { applyRouteOptions };
}