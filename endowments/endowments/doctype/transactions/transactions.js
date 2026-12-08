// Copyright (c) 2025, apf and contributors
// For license information, please see license.txt

// "Related transactions" panel: every Transaction of the same holding
// (same ISIN + Entity, the key the reports group by), summed per
// Transaction Type, so from one record you can see its Buys, Sells,
// Expenses, etc. Data: transactions.get_related_transactions (permission-aware).

frappe.ui.form.on("Transactions", {
	refresh(frm) {
		if (frm.is_new()) return;
		const body = cf_related_section(frm);
		body.html(`<div class="cf-rel-muted">${__("Loading related transactions...")}</div>`);
		const docname = frm.doc.name;
		frappe
			.xcall(
				"endowments.endowments.doctype.transactions.transactions.get_related_transactions",
				{ name: docname },
				"GET"
			)
			.then((data) => {
				if (frm.doc.name !== docname) return; // user moved to another record meanwhile
				cf_render_related(frm, body, data);
			})
			.catch(() =>
				body.html(
					`<div class="cf-rel-muted">${__("Could not load related transactions.")}</div>`
				)
			);
	},
});

function cf_related_section(frm) {
	cf_related_styles();
	if (!frm.__cf_related_body || !document.body.contains(frm.__cf_related_body[0])) {
		frm.__cf_related_body = frm.dashboard.add_section("", __("Related transactions"));
	}
	frm.dashboard.show();
	return frm.__cf_related_body;
}

function cf_render_related(frm, body, data) {
	const entry = data && data.cashflow_entry;
	if (!entry) {
		cf_render_holding(frm, body, data);
		return;
	}
	const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
	const money = (v) => format_currency(v || 0, frappe.defaults.get_default("currency"), 2);
	const num = (v) => (Number(v) || 0).toLocaleString("en-IN", { maximumFractionDigits: 3 });
	const cf = entry.cashflow || {};
	const signed = Number(cf.amount_with_sign) || 0;
	const moneyIn = signed < 0;
	const amount = format_currency(Math.abs(signed), frappe.defaults.get_default("currency"), 2);

	const field = (label, value, cls = "") =>
		`<div class="cf-pair-row"><span>${label}</span><b class="${cls}">${value}</b></div>`;
	const card = (l) => {
		const isBank = l.side === "Bank account";
		const current = l.name == frm.doc.name;
		return `
		<div class="cf-pair-card ${current ? "is-current" : ""}" data-name="${esc(
			l.name
		)}" role="button" tabindex="0">
			<div class="cf-pair-top">
				<div>
					<div class="cf-pair-side">${isBank ? __("Bank account") : __("Investment")}</div>
					<div class="cf-pair-fund">${esc(l.fund_name || l.isin || "—")}</div>
				</div>
				${current ? `<span class="cf-pair-this">${__("This record")}</span>` : ""}
			</div>
			<div class="cf-pair-amount">
				<span class="cf-rel-type">${esc(l.transaction_type || "—")}</span>
				<b>${esc(money(l.value_at_cost))}</b>
			</div>
			<div class="cf-pair-fields">
				${field(
					__("Date"),
					esc(l.transaction_date ? frappe.datetime.str_to_user(l.transaction_date) : "—")
				)}
				${field(__("Entity"), esc(l.entity || "—"))}
				${field(__("ISIN"), esc(l.isin || "—"))}
				${field(
					__("New MIS / Sub Cat"),
					`${esc(l.new_mis || "—")}${l.sub_cat ? " / " + esc(l.sub_cat) : ""}`
				)}
				${field(__("Quantity"), esc(num(l.quantity)), "num")}
				${field(__("Unit cost"), esc(money(l.unit_cost)), "num")}
				${field(__("Total cost"), esc(money(l.total_cost)), "num")}
				${field(__("ID"), esc(l.name))}
			</div>
		</div>`;
	};
	const legs = entry.legs;
	const arrow =
		legs.length === 2
			? `<div class="cf-pair-arrow" title="${moneyIn ? __("Money in") : __("Money out")}">
				<span>${moneyIn ? "→" : "←"}</span><small>${esc(amount)}</small></div>`
			: "";
	const cards =
		legs.length === 2 ? card(legs[0]) + arrow + card(legs[1]) : legs.map(card).join("");
	const holdingName = data.holding
		? data.basis === "isin"
			? data.holding.fund_name || data.holding.isin
			: `${data.holding.new_mis} › ${data.holding.sub_cat}`
		: "";

	body.html(`
		<div class="cf-rel">
			<div class="cf-pair-head">
				<div class="cf-pair-head-main">
					<div class="cf-rel-holding">${__("Pushed from Cashflow")} <a href="${frappe.utils.get_form_link(
		"Cashflow",
		cf.name
	)}">${esc(cf.name)}</a></div>
					<div class="cf-rel-sub">${esc(cf.date ? frappe.datetime.str_to_user(cf.date) : "")}${
		cf.bank ? ` · ${esc(cf.bank)}` : ""
	}</div>
					${
						cf.particulars
							? `<div class="cf-pair-part" title="${esc(cf.particulars)}">${esc(
									cf.particulars
							  )}</div>`
							: ""
					}
				</div>
				${
					cf.amount_with_sign != null
						? `<div class="cf-pair-total"><span>${
								moneyIn ? __("Money in") : __("Money out")
						  }</span><b>${esc(amount)}</b></div>`
						: ""
				}
			</div>
			<div class="cf-rel-sub" style="margin: 4px 0 12px">${
				legs.length === 2
					? __(
							"Recorded as 2 Transactions - the investment and the bank account on the other side of the same money."
					  )
					: __("Recorded as {0} Transaction(s).", [legs.length])
			}</div>
			<div class="cf-pair ${legs.length === 2 ? "two" : ""}">${cards}</div>
			${
				data.holding
					? `<div class="cf-rel-foot"><span></span>
				<button type="button" class="btn btn-xs btn-default cf-rel-holding-btn">${__(
					"Show all {0} transactions for {1}",
					[(Number(data.count) || 0).toLocaleString("en-IN"), esc(holdingName)]
				)}</button></div>
				<div class="cf-rel-holding-area" style="margin-top:14px"></div>`
					: ""
			}
		</div>`);

	body.find(".cf-pair-card").on("click keydown", function (e) {
		if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
		const name = $(this).attr("data-name");
		if (name != frm.doc.name) frappe.set_route("Form", "Transactions", name);
	});
	body.find(".cf-rel-holding-btn").on("click", function () {
		const $area = body.find(".cf-rel-holding-area");
		if ($area.children().length) {
			$area.empty();
			return;
		}
		cf_render_holding(frm, $area, data);
	});
}

function cf_render_holding(frm, body, data) {
	const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
	const money = (v) => format_currency(v || 0, frappe.defaults.get_default("currency"), 2);
	const num = (v) => (Number(v) || 0).toLocaleString("en-IN");

	if (!data || !data.holding) {
		body.html(
			`<div class="cf-rel-muted">${__(
				"This transaction has no ISIN and no New MIS / Sub Category, so it can't be linked to other transactions."
			)}</div>`
		);
		return;
	}
	const h = data.holding;
	const byIsin = data.basis === "isin";
	const base = byIsin
		? { isin: h.isin, entity: h.entity || ["is", "not set"] }
		: { new_mis: h.new_mis, sub_cat: h.sub_cat, entity: h.entity || ["is", "not set"] };
	const title = byIsin ? h.fund_name || h.isin : `${h.new_mis} › ${h.sub_cat}`;
	const basisLine = byIsin
		? `${__("Same ISIN")}: <b>${esc(h.isin)}</b>`
		: `${__("No ISIN - grouped by New MIS / Sub Category")}`;
	const tone = (t) =>
		({
			BUY: "buy",
			SELL: "sell",
			INTEREST: "income",
			"SB INTEREST": "income",
			EXPENSES: "expense",
			TDS: "expense",
		}[String(t).toUpperCase()] || "other");

	const cards = data.by_type
		.map(
			(s) => `
		<button type="button" class="cf-rel-card tone-${tone(s.type)}" data-type="${esc(
				s.type
			)}" title="${__("Open these in the Transaction list")}">
			<span class="cf-rel-card-type">${esc(s.type)}</span>
			<span class="cf-rel-card-count">${num(s.count)}</span>
			<span class="cf-rel-card-amt">${esc(money(s.total_cost))}</span>
		</button>`
		)
		.join("");

	const rows = data.recent
		.map(
			(r) => `
		<tr class="${r.name == frm.doc.name ? "is-current" : ""}" data-name="${esc(r.name)}">
			<td>${esc(r.transaction_date ? frappe.datetime.str_to_user(r.transaction_date) : "—")}</td>
			<td><span class="cf-rel-pill tone-${tone(r.transaction_type)}">${esc(
				r.transaction_type || __("(No type)")
			)}</span></td>
			<td>${esc(r.fund_name || "—")}${
				r.isin && r.isin !== r.fund_name
					? `<small class="cf-rel-small">${esc(r.isin)}</small>`
					: ""
			}</td>
			<td>${esc(r.entity || "—")}</td>
			<td>${esc(r.new_mis || "—")}${
				r.sub_cat ? `<small class="cf-rel-small">${esc(r.sub_cat)}</small>` : ""
			}</td>
			<td class="r">${esc(num(r.quantity))}${
				Number(r.unit_cost)
					? `<small class="cf-rel-small">@ ${esc(money(r.unit_cost))}</small>`
					: ""
			}</td>
			<td class="r">${esc(money(r.value_at_cost))}<small class="cf-rel-small">${__("Total")} ${esc(
				money(r.total_cost)
			)}</small></td>
			<td class="cf-rel-id">${esc(r.name)}${
				r.name == frm.doc.name ? ` <em>${__("this one")}</em>` : ""
			}</td>
		</tr>`
		)
		.join("");

	body.html(`
		<div class="cf-rel">
			<div class="cf-rel-head">
				<div>
					<div class="cf-rel-holding">${esc(title)}</div>
					<div class="cf-rel-sub">${basisLine} · ${__("Entity")}: <b>${esc(h.entity || "—")}</b> · ${num(
		data.count
	)} ${__("transactions")}${
		data.capped ? ` (${__("first {0} shown", [num(data.count)])})` : ""
	}</div>
				</div>
				<div class="cf-rel-net"><span>${__("Net value at cost")}</span><b>${esc(
		money(data.net_value_at_cost)
	)}</b></div>
			</div>
			<div class="cf-rel-cards">${cards}</div>
			<div class="cf-rel-table-wrap">
				<table class="cf-rel-table">
					<thead><tr><th>${__("Date")}</th><th>${__("Type")}</th><th>${__("Fund / account")}</th><th>${__(
		"Entity"
	)}</th><th>${__("New MIS / Sub Cat")}</th><th class="r">${__(
		"Qty / unit cost"
	)}</th><th class="r">${__("Value at cost / total")}</th><th>${__("ID")}</th></tr></thead>
					<tbody>${rows}</tbody>
				</table>
			</div>
			<div class="cf-rel-foot">
				<span>${__("Latest {0} of {1}", [num(data.recent.length), num(data.count)])}</span>
				<button type="button" class="btn btn-xs btn-default cf-rel-all">${__("View all {0} in list", [
					num(data.count),
				])}</button>
			</div>
		</div>`);

	body.find(".cf-rel-card").on("click", function () {
		frappe.set_route(
			"List",
			"Transactions",
			Object.assign({}, base, {
				transaction_type:
					$(this).attr("data-type") === "(No type)"
						? ["is", "not set"]
						: $(this).attr("data-type"),
			})
		);
	});
	body.find(".cf-rel-all").on("click", () => frappe.set_route("List", "Transactions", base));
	body.find("tr[data-name]").on("click", function () {
		const name = $(this).attr("data-name");
		if (name != frm.doc.name) frappe.set_route("Form", "Transactions", name);
	});
}

function cf_related_styles() {
	if (document.getElementById("cf-rel-styles")) return;
	$('<style id="cf-rel-styles">')
		.text(
			`
  .cf-rel { padding: 4px 2px 2px; }
  .cf-rel-type { display: inline-block; min-width: 64px; text-align: center; padding: 1px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 600; background: var(--subtle-fg); color: var(--heading-color); }
  .cf-rel-holding a { color: inherit; text-decoration: underline; }
  .cf-pair-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; flex-wrap: wrap; }
  .cf-pair-head-main { flex: 1 1 420px; min-width: 0; }
  .cf-pair-part { font-size: 12px; color: var(--text-muted); margin-top: 3px; overflow-wrap: anywhere;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .cf-pair-total { text-align: right; } .cf-pair-total span { display: block; font-size: 12px; color: var(--text-muted); }
  .cf-pair-total b { font-size: 18px; color: var(--heading-color); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cf-pair { display: grid; grid-template-columns: 1fr; gap: 12px; }
  .cf-pair.two { grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: stretch; }
  .cf-pair-card { border: 1px solid var(--border-color); border-radius: 10px; background: var(--fg-color); padding: 14px 16px;
    cursor: pointer; transition: border-color .15s, box-shadow .15s; }
  .cf-pair-card:hover { border-color: #cbd5e1; box-shadow: 0 4px 14px rgba(15, 27, 45, .06); }
  .cf-pair-card.is-current { cursor: default; border-color: var(--primary, #0f766e); box-shadow: 0 0 0 1px var(--primary, #0f766e) inset; }
  .cf-pair-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .cf-pair-side { font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-muted); }
  .cf-pair-fund { font-size: 14px; font-weight: 600; color: var(--heading-color); margin-top: 2px; overflow-wrap: anywhere; }
  .cf-pair-this { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 99px; white-space: nowrap;
    background: color-mix(in srgb, var(--primary, #0f766e) 12%, transparent); color: var(--primary, #0f766e); }
  .cf-pair-amount { display: flex; align-items: center; gap: 10px; margin: 10px 0 12px; }
  .cf-pair-amount b { font-size: 18px; color: var(--heading-color); font-variant-numeric: tabular-nums; }
  .cf-pair-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; border-top: 1px solid var(--border-color); padding-top: 10px; }
  .cf-pair-row { display: flex; flex-direction: column; min-width: 0; }
  .cf-pair-row span { font-size: 11px; color: var(--text-muted); }
  .cf-pair-row b { font-size: 12.5px; font-weight: 500; color: var(--text-color); overflow-wrap: anywhere; }
  .cf-pair-row b.num { font-variant-numeric: tabular-nums; }
  .cf-pair-arrow { display: flex; flex-direction: column; align-items: center; justify-content: center; color: var(--text-muted); padding: 0 2px; }
  .cf-pair-arrow span { font-size: 22px; line-height: 1; }
  .cf-pair-arrow small { font-size: 11px; white-space: nowrap; margin-top: 4px; }
  @media (max-width: 900px) { .cf-pair.two { grid-template-columns: 1fr; } .cf-pair-arrow { flex-direction: row; gap: 8px; }
    .cf-pair-arrow span { transform: rotate(90deg); } }
  .cf-rel-holding-area .cf-rel-table td { white-space: normal; padding: 7px 10px; }
  .cf-rel-holding-area .cf-rel-table th { padding: 8px 10px; white-space: normal; }
  .cf-rel-holding-area .cf-rel-table td.cf-rel-id { font-size: 11.5px; overflow-wrap: anywhere; }
  .cf-rel-holding-area .cf-rel-table { table-layout: fixed; }
  .cf-rel-holding-area .cf-rel-table td.cf-rel-id em { display: block; white-space: nowrap; }
  .cf-rel-holding-area .cf-rel-table td { overflow-wrap: anywhere; font-size: 12px; }
  .cf-rel-holding-area .cf-rel-table th:nth-child(1) { width: 10%; } .cf-rel-holding-area .cf-rel-table th:nth-child(2) { width: 10%; }
  .cf-rel-holding-area .cf-rel-table th:nth-child(3) { width: 21%; } .cf-rel-holding-area .cf-rel-table th:nth-child(4) { width: 8%; }
  .cf-rel-holding-area .cf-rel-table th:nth-child(5) { width: 16%; } .cf-rel-holding-area .cf-rel-table th:nth-child(6) { width: 9%; }
  .cf-rel-holding-area .cf-rel-table th:nth-child(7) { width: 16%; } .cf-rel-holding-area .cf-rel-table th:nth-child(8) { width: 10%; }
  .cf-rel-small { display: block; font-size: 11px; color: var(--text-muted); font-weight: 400; }
  .cf-rel-holding-area .cf-rel-table td:first-child { white-space: nowrap; }
  .cf-rel-holding-area .cf-rel-table td.r { white-space: normal; }
  .cf-rel-muted { color: var(--text-muted); font-size: 13px; padding: 6px 2px; }
  .cf-rel-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
  .cf-rel-holding { font-size: 15px; font-weight: 600; color: var(--heading-color); }
  .cf-rel-sub { font-size: 12.5px; color: var(--text-muted); margin-top: 2px; }
  .cf-rel-net { text-align: right; } .cf-rel-net span { display: block; font-size: 12px; color: var(--text-muted); }
  .cf-rel-net b { font-size: 17px; color: var(--heading-color); font-variant-numeric: tabular-nums; }
  .cf-rel-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .cf-rel-card { text-align: left; border: 1px solid var(--border-color); border-left: 3px solid var(--tone, #94a3b8); border-radius: 8px;
    background: var(--fg-color); padding: 9px 12px; cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
  .cf-rel-card:hover { box-shadow: 0 4px 12px rgba(15, 27, 45, .08); }
  .cf-rel-card-type { font-size: 12px; font-weight: 600; color: var(--tone, #475569); }
  .cf-rel-card-count { font-size: 19px; font-weight: 700; color: var(--heading-color); line-height: 1.2; }
  .cf-rel-card-amt { font-size: 12px; color: var(--text-muted); font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tone-buy { --tone: #0f766e; } .tone-sell { --tone: #c2410c; } .tone-income { --tone: #15803d; }
  .tone-expense { --tone: #b45309; } .tone-other { --tone: #64748b; }
  .cf-rel-table-wrap { overflow-x: auto; border: 1px solid var(--border-color); border-radius: 8px; }
  .cf-rel-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  .cf-rel-table th { text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em;
    color: var(--text-muted); background: var(--subtle-fg); padding: 8px 12px; white-space: nowrap; }
  .cf-rel-table td { padding: 8px 12px; border-top: 1px solid var(--border-color); white-space: nowrap; }
  .cf-rel-table .r { text-align: right; font-variant-numeric: tabular-nums; }
  .cf-rel-table tbody tr { cursor: pointer; } .cf-rel-table tbody tr:hover td { background: var(--subtle-fg); }
  .cf-rel-table tr.is-current td { background: var(--subtle-accent); font-weight: 600; cursor: default; }
  .cf-rel-id em { font-style: normal; font-size: 11px; color: var(--text-muted); font-weight: 500; }
  .cf-rel-pill { display: inline-block; padding: 1px 8px; border-radius: 99px; font-size: 11.5px; font-weight: 600;
    color: var(--tone, #475569); background: color-mix(in srgb, var(--tone, #64748b) 12%, transparent); }
  .cf-rel-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 12px; color: var(--text-muted); }
`
		)
		.appendTo("head");
}
