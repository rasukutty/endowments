frappe.pages['endowment-dashboard'].on_page_load = function(wrapper) {
	$('<style>')
        .text(`
            .number-card {
                background: #fff;
                border-radius: 8px;
                padding: 16px;
                margin-bottom: 15px;
                box-shadow: 0 1px 4px rgba(0,0,0,0.08);
                border: 1px solid #e9ecef;
                transition: all 0.3s ease;
            }
            .number-card:hover {
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                transform: translateY(-2px);
            }
            .number-card-label {
                font-size: 12px;
                color: #6c757d;
                margin-bottom: 6px;
                font-weight: 500;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            .number-card-value {
                font-size: 20px;
                font-weight: 600;
                margin: 0;
            }
            .text-green { color: #28a745 !important; }
            .text-red { color: #dc3545 !important; }
            .text-blue { color: #007bff !important; }
            .dashboard-header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 20px;
                border-radius: 12px;
                margin-bottom: 24px;
                text-align: center;
            }
        `)
        .appendTo('head');
	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Endowment Dashboard',
		single_column: true
	});
    // 🔍 Filters
    const start_date = page.add_field({
        label: 'Start Date',
        fieldtype: 'Date',
        fieldname: 'start_date',
        default: '2024-03-31'
    });

    const end_date = page.add_field({
        label: 'End Date',
        fieldtype: 'Date',
        fieldname: 'end_date',
        default: '2025-01-31'
    });

    // 📊 Cards container
    const cards_wrapper = $('<div class="row"></div>').appendTo(page.body);

    function create_card(label, value, indicator) {
        return $(`
            <div class="col-sm-3">
                <div class="number-card">
                    <div class="number-card-label">${label}</div>
                    <div class="number-card-value text-${indicator}">
                        ${value ?? 0}
                    </div>
                </div>
            </div>
        `);
    }

    function refresh_cards() {
        frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_transaction_totals",
            args: {
                start_date: start_date.get_value(),
                end_date: end_date.get_value()
            },
            callback: function(r) {
                if (!r.message) return;

                const t = r.message;
                cards_wrapper.empty();

                cards_wrapper.append(create_card(
                    "Closing Value",
                    `₹ ${formatNumber(t.closing_value)} Cr`,
                    "blue"
                ));

                cards_wrapper.append(create_card(
                    "Avg Investment",
					`₹ ${formatNumber(t.avg_investment)} Cr`,
                    "blue"
                ));

                cards_wrapper.append(create_card(
                    "XIRR %",
                    `${t.xirr_percent?.toFixed(2)} %`,
                    t.xirr_percent >= 0 ? "green" : "red"
                ));

				cards_wrapper.append(create_card(
                    "Pre-Tax Return %",
                    `${t.pre_tax_return_pct?.toFixed(2)} %`,
                    t.pre_tax_return_pct >= 0 ? "green" : "red"
                ));

				cards_wrapper.append(create_card(
                    "Post-Tax Return %",
                    `${t.post_tax_return_pct?.toFixed(2)} %`,
                    t.post_tax_return_pct >= 0 ? "green" : "red"
                ));

				cards_wrapper.append(create_card(
                    "XIRR",
					`₹ ${formatNumber(t.xirr)} Cr`,
                    t.xirr >= 0 ? "green" : "red"
                ));

                cards_wrapper.append(create_card(
                    "Pre-Tax Return",
					`₹ ${formatNumber(t.pre_tax_return)} Cr`,
                    t.pre_tax_return >= 0 ? "green" : "red"
                ));

                cards_wrapper.append(create_card(
                    "Post-Tax Return",
					`₹ ${formatNumber(t.post_tax_return)} Cr`,
					 t.post_tax_return >= 0 ? "green" : "red"
				));

				cards_wrapper.append(create_card(
                    "Quantity with Sign",
					`${formatNumber(t.quantity_with_sign)} Cr`,
					 t.quantity_with_sign >= 0 ? "blue" : "red"
				));

				cards_wrapper.append(create_card(
                    "Total Investment",
					`₹ ${formatNumber(t.total_investment)} Cr`,
					 t.total_investment >= 0 ? "blue" : "red"
				));
				
				cards_wrapper.append(create_card(
                    "Total Investment",
					`₹ ${formatNumber(t.total_investment)} Cr`,
					 t.total_investment >= 0 ? "blue" : "red"
				));

				cards_wrapper.append(create_card(
                    "Total Return",
					`₹ ${formatNumber(t.total_return)} Cr`,
					 t.total_return >= 0 ? "blue" : "red"
				));

				cards_wrapper.append(create_card(
                    "Value with Sign",
					`₹ ${formatNumber(t.value_with_sign)} Cr`,
					 t.value_with_sign >= 0 ? "green" : "red"
				));

                // cards_wrapper.append(create_card(
                //     "Unrealized Profit",
                //     `₹ ${formatNumber(t.unrealized_profit)} Cr`,
                //     t.unrealized_profit >= 0 ? "green" : "red"
                // ));

                // cards_wrapper.append(create_card(
                //     "Tax Liability",
                //     `₹ ${formatNumber(t.tax_liability)} Cr`,
                //     "red"
                // ));
            }
        });
    }

    // Auto refresh
    start_date.onchange = refresh_cards;
    end_date.onchange = refresh_cards;

    refresh_cards();
	function formatNumber(num) {
    return parseFloat(num || 0).toLocaleString('en-IN', {
        maximumFractionDigits: 1,
        minimumFractionDigits: 1
    });
}
};
