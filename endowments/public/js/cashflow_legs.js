// Preview of the Transactions a push will create (double entry), shown
// before pushing - on Bank Statement Upload's Push step and the Sync to
// Transactions page. Data comes from transaction_sync.preview_transaction_legs,
// which uses the same leg builder as the push itself, so what is shown here
// is exactly what gets created.
//
//   cashflowLegs.load($container, { import_name } | { names: [...] })
(function () {
	const METHOD =
		"endowments.endowments.cashflow_utils.transaction_sync.preview_transaction_legs";
	const PAGE = 50;
	const esc = (v) => frappe.utils.escape_html(v == null ? "" : String(v));
	const money = (v) => {
		const n = Number(v) || 0;
		return (
			(n < 0 ? "−" : "") +
			"₹ " +
			Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })
		);
	};
	const num = (v) => (Number(v) || 0).toLocaleString("en-IN");

	function styles() {
		if (document.getElementById("cfl-styles")) return;
		$('<style id="cfl-styles">')
			.text(
				`
  .cfl-summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 12px; }
  .cfl-chip { border: 1px solid var(--line, #D9DEE6); border-radius: 10px; padding: 10px 14px; background: #fff; text-align: left; }
  .cfl-chip b { display: block; font-size: 20px; color: var(--ink, #162132); line-height: 1.2; font-variant-numeric: tabular-nums; }
  .cfl-chip span { font-size: 12px; color: var(--ink-500, #6B7689); }
  button.cfl-chip { cursor: pointer; font: inherit; } button.cfl-chip:hover { border-color: #cbd5e1; }
  button.cfl-chip.on { border-color: var(--ink-700, #3D4859); box-shadow: 0 0 0 1px var(--ink-700, #3D4859) inset; }
  .cfl-info { display: flex; gap: 8px; align-items: flex-start; background: #F7F8FA; border: 1px solid var(--line, #D9DEE6);
    color: var(--ink-700, #3D4859); border-radius: 8px; padding: 9px 12px; font-size: 12.5px; margin-bottom: 12px; }
  .cfl-info a { color: var(--ink, #162132); font-weight: 600; text-decoration: underline; cursor: pointer; }
  .cfl-rule { font-size: 12.5px; color: var(--ink-500, #6B7689); margin-bottom: 10px; line-height: 1.5; }
  .cfl-rule b { color: var(--ink-700, #3D4859); font-weight: 600; }
  .cfl-wrap { overflow-x: auto; border: 1px solid var(--line, #D9DEE6); border-radius: 10px; }
  table.cfl-tbl { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.cfl-tbl th { text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: #8a96a8;
    background: #F7F8FA; padding: 9px 14px; white-space: nowrap; border-bottom: 1px solid var(--line, #D9DEE6); }
  table.cfl-tbl td { padding: 7px 14px; white-space: nowrap; color: var(--ink-700, #3D4859); }
  table.cfl-tbl .r { text-align: right; font-variant-numeric: tabular-nums; }
  .cfl-meta { color: var(--ink-500, #6B7689); font-size: 12.5px; }
  .cfl-leg { color: var(--ink-500, #6B7689); font-size: 12px; }
  .cfl-type { display: inline-block; min-width: 64px; text-align: center; font-size: 12px; font-weight: 600; padding: 2px 10px;
    border-radius: 99px; background: #E8ECF1; color: var(--ink, #162132); }
  .cfl-fund { color: var(--ink, #162132); }
  /* collapsible list: one summary line per Cashflow row, legs underneath */
  .cfl-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 8px; flex-wrap: wrap; }
  .cfl-bar .cfl-rule { margin: 0; flex: 1 1 420px; }
  .cfl-bar-actions { display: flex; gap: 6px; }
  tr.cfl-sum { cursor: pointer; } tr.cfl-sum:hover td { background: #F7F8FA; }
  tr.cfl-sum td { padding: 10px 14px; border-top: 1px solid var(--line, #D9DEE6); vertical-align: middle; }
  tr.cfl-sum:first-child td { border-top: 0; }
  tr.cfl-sum.open td { background: #F7F8FA; }
  tr.cfl-sum:focus-visible { outline: 2px solid var(--primary, #335FFF); outline-offset: -2px; }
  .cfl-caret { display: inline-block; width: 14px; color: var(--ink-500, #6B7689); transition: transform .15s; }
  tr.cfl-sum.open .cfl-caret { transform: rotate(90deg); }
  .cfl-id { font-weight: 600; color: var(--ink, #162132); }
  td.cfl-sum-part { white-space: normal !important; max-width: 420px; }
  td.cfl-sum-part div { display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere;
    color: var(--ink-500, #6B7689); font-size: 12.5px; }
  .cfl-dir { font-size: 11.5px; color: var(--ink-500, #6B7689); display: block; }
  .cfl-creates b { color: var(--ink, #162132); }
  .cfl-status { display: inline-block; font-size: 11.5px; font-weight: 600; padding: 2px 9px; border-radius: 99px; background: #E8ECF1; color: var(--ink-700, #3D4859); white-space: nowrap; }
  .cfl-status.ready { background: #E5EBFF; color: #335FFF; }
  tr.cfl-detail { display: none; } tr.cfl-detail.open { display: table-row; }
  tr.cfl-detail > td { padding: 0 14px 14px 42px; background: #F7F8FA; }
  table.cfl-legs { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid var(--line, #D9DEE6); border-radius: 8px; }
  table.cfl-legs th { background: #fff; font-size: 10.5px; padding: 7px 12px; }
  table.cfl-legs td { padding: 8px 12px; border-top: 1px solid #f1f4f8; }
  .cfl-detail-note { font-size: 12px; color: var(--ink-500, #6B7689); margin-top: 8px; }
  .cfl-full { font-size: 12px; color: var(--ink-500, #6B7689); margin: 10px 0 8px; overflow-wrap: anywhere; }
  .cfl-foot { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; font-size: 12.5px; color: var(--ink-500, #6B7689); }
  .cfl-foot button { margin-left: 6px; }
  .cfl-muted { color: var(--ink-500, #6B7689); padding: 14px 2px; font-size: 13px; }
`
			)
			.appendTo("head");
	}

	function render($c, state, d) {
		const s = d.summary;
		if (!s.rows) {
			$c.html(`<div class="cfl-muted">${__("Nothing pending to push.")}</div>`);
			return;
		}
		const missing = (d.missing_bank_accounts || [])
			.map((b) => `<a data-bank="${esc(b)}">${esc(b)}</a>`)
			.join(", ");
		const signed = (v) => (Number(v) > 0 ? "+" : "") + money(v);
		const groups = d.rows
			.map((r, i) => {
				const moneyIn = r.amount_with_sign < 0;
				const legs = r.legs || [];
				const creates = r.issue
					? `<span class="cfl-meta" title="${esc(r.issue)}">${__(
							"On hold - click to see why"
					  )}</span>`
					: `<b>${legs.length}</b> · ${legs
							.map((l) => esc(l.transaction_type || "—"))
							.join(" + ")}`;
				const status = r.issue
					? `<span class="cfl-status">${__("On hold")}</span>`
					: `<span class="cfl-status ready">${__("Ready")}</span>`;
				const legRows = legs
					.map(
						(l) => `
				<tr>
					<td class="cfl-leg">${l.leg === "Bank" ? __("Bank account") : __("Investment")}</td>
					<td><span class="cfl-type">${esc(l.transaction_type || "—")}</span></td>
					<td class="cfl-fund">${esc(l.fund_name || l.isin || "—")}${
							l.leg !== "Bank" && l.new_mis
								? ` <span class="cfl-meta">· ${esc(l.new_mis)}${
										l.sub_cat ? " / " + esc(l.sub_cat) : ""
								  }</span>`
								: ""
						}</td>
					<td>${esc(l.entity || "—")}</td>
					<td class="r">${esc(signed(l.value_at_cost))}</td>
					<td class="r">${esc(money(l.total_cost))}</td>
				</tr>`
					)
					.join("");
				const note = r.issue
					? `ⓘ ${__(
							"On hold - these Transactions will be created once this is fixed"
					  )}: ${esc(r.issue)}`
					: r.note
					? `ⓘ ${esc(r.note)}`
					: "";
				return `
				<tr class="cfl-sum" data-i="${i}" tabindex="0" role="button" aria-expanded="false">
					<td><span class="cfl-caret">›</span></td>
					<td><a class="cfl-id" href="${frappe.utils.get_form_link(
						"Cashflow",
						r.name
					)}" target="_blank">${esc(r.name)}</a>
						<span class="cfl-dir">${esc(r.date ? frappe.datetime.str_to_user(r.date) : "")} · ${esc(
					r.bank || ""
				)}</span></td>
					<td class="cfl-sum-part"><div title="${esc(r.particulars || "")}">${esc(
					r.particulars || ""
				)}</div></td>
					<td class="r"><b>${esc(money(Math.abs(r.amount_with_sign)))}</b><span class="cfl-dir">${
					moneyIn ? __("Money in") : __("Money out")
				}</span></td>
					<td class="cfl-creates">${creates}</td>
					<td>${status}</td>
				</tr>
				<tr class="cfl-detail" data-i="${i}"><td colspan="6">
					<div class="cfl-full">${esc(r.particulars || "")}</div>
					<table class="cfl-legs">
						<thead><tr><th>${__("Transaction for")}</th><th>${__("Type")}</th><th>${__(
					"Fund / account"
				)}</th><th>${__("Entity")}</th><th class="r">${__(
					"Value at cost"
				)}</th><th class="r">${__("Total cost")}</th></tr></thead>
						<tbody>${legRows}</tbody>
					</table>
					${note ? `<div class="cfl-detail-note">${note}</div>` : ""}
				</td></tr>`;
			})
			.join("");

		const from = d.total_listed ? state.start + 1 : 0;
		const to = state.start + d.rows.length;
		$c.html(`
			<div class="cfl-summary">
				<div class="cfl-chip"><b>${num(s.rows)}</b><span>${__("Cashflow rows")}</span></div>
				<div class="cfl-chip"><b>${num(s.transactions)}</b><span>${__(
			"Transactions to create"
		)}</span></div>
				<div class="cfl-chip"><b>${num(s.two_legs)}</b><span>${__("Investments (2 each)")}</span></div>
				<div class="cfl-chip"><b>${num(s.one_leg)}</b><span>${__("Expenses (1 each)")}</span></div>
				<button type="button" class="cfl-chip ${
					state.only_issues ? "on" : ""
				}" data-cfl="issues" title="${__("Show only these rows")}">
					<b>${num(s.with_issue)}</b><span>${__("On hold (needs a fix)")}</span></button>
			</div>
			${
				missing
					? `<div class="cfl-info">ⓘ <span>${__(
							"Add the bank account (Account Name and Entity) on these Cashflow Banks so their rows can be pushed"
					  )}: ${missing}</span></div>`
					: ""
			}
			<div class="cfl-bar">
				<div class="cfl-rule">${__(
					"Every Cashflow row is recorded as two Transactions: one for the <b>investment</b> (the fund or bond) and one for the <b>bank account</b> (the cash). Click a row to see them. Money in: the investment is <b>Sold</b> (or pays <b>Interest</b>) and the bank account <b>Buys</b>. Money out: the investment is <b>Bought</b> and the bank account <b>Sells</b>. Expenses are one Transaction on the bank account."
				)}</div>
				<div class="cfl-bar-actions">
					<button type="button" class="btn btn-xs btn-default" data-cfl="expand">${__("Expand all")}</button>
					<button type="button" class="btn btn-xs btn-default" data-cfl="collapse">${__(
						"Collapse all"
					)}</button>
				</div>
			</div>
			${
				d.rows.length
					? `<div class="cfl-wrap"><table class="cfl-tbl">
				<thead><tr><th style="width:28px"></th><th>${__("Cashflow")}</th><th>${__(
							"Particulars"
					  )}</th><th class="r">${__("Amount")}</th><th>${__(
							"Transactions it creates"
					  )}</th><th>${__("Status")}</th></tr></thead>
				<tbody>${groups}</tbody></table></div>`
					: `<div class="cfl-muted">${__("Every row can be pushed.")}</div>`
			}
			<div class="cfl-foot">
				<span>${__("Showing {0}-{1} of {2}", [num(from), num(to), num(d.total_listed)])}</span>
				<span><button type="button" class="btn btn-xs btn-default" data-cfl="prev" ${
					state.start ? "" : "disabled"
				}>${__("Previous")}</button>
				<button type="button" class="btn btn-xs btn-default" data-cfl="next" ${
					to < d.total_listed ? "" : "disabled"
				}>${__("Next")}</button></span>
			</div>`);

		$c.find('[data-cfl="prev"]').on("click", () =>
			fetch($c, Object.assign(state, { start: Math.max(0, state.start - PAGE) }))
		);
		$c.find('[data-cfl="next"]').on("click", () =>
			fetch($c, Object.assign(state, { start: state.start + PAGE }))
		);
		$c.find('[data-cfl="issues"]').on("click", () =>
			fetch($c, Object.assign(state, { only_issues: state.only_issues ? 0 : 1, start: 0 }))
		);
		const toggle = ($sum, open) => {
			$sum.toggleClass("open", open).attr("aria-expanded", open ? "true" : "false");
			$c.find(`tr.cfl-detail[data-i="${$sum.attr("data-i")}"]`).toggleClass("open", open);
		};
		$c.find("tr.cfl-sum")
			.on("click", function (e) {
				if ($(e.target).closest("a").length) return; // the CF link opens the record
				toggle($(this), !$(this).hasClass("open"));
			})
			.on("keydown", function (e) {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					toggle($(this), !$(this).hasClass("open"));
				}
			});
		$c.find('[data-cfl="expand"]').on("click", () =>
			$c.find("tr.cfl-sum").each(function () {
				toggle($(this), true);
			})
		);
		$c.find('[data-cfl="collapse"]').on("click", () =>
			$c.find("tr.cfl-sum").each(function () {
				toggle($(this), false);
			})
		);
		$c.find("a[data-bank]").on("click", function () {
			frappe.set_route("Form", "Cashflow Bank", $(this).attr("data-bank"));
		});
	}

	function fetch($c, state) {
		$c.css("opacity", 0.6);
		const args = {
			mapped_only: state.mapped_only || 0,
			only_issues: state.only_issues || 0,
			start: state.start,
			page_length: PAGE,
		};
		if (state.import_name) args.import_name = state.import_name;
		if (state.names) args.names = JSON.stringify(state.names);
		return frappe
			.xcall(METHOD, args, "GET")
			.then((d) => {
				$c.css("opacity", "");
				render($c, state, d);
			})
			.catch(() => {
				$c.css("opacity", "");
				$c.html(
					`<div class="cfl-muted">${__(
						"Could not load the preview."
					)} <a data-cfl="retry">${__("Retry")}</a></div>`
				);
				$c.find('[data-cfl="retry"]').on("click", () => fetch($c, state));
			});
	}

	window.cashflowLegs = {
		load($container, scope) {
			styles();
			const state = Object.assign({ start: 0, only_issues: 0 }, scope);
			if (!$container.children().length)
				$container.html(
					`<div class="cfl-muted">${__("Working out the Transactions...")}</div>`
				);
			return fetch($container, state);
		},
	};
})();
