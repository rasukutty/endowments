frappe.pages['endowment-dashboard'].on_page_load = function(wrapper) {
    let is_first_load = true; // ✅ flag to track first load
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
            .cards-loading-overlay {
                position: relative;
                min-height: 220px;
            }
            .cards-loading-overlay::before {
                content: "";
                position: absolute;
                inset: 0;
                background: rgba(255, 255, 255, 0.85);
                z-index: 9;
                border-radius: 8px;
            }

            .cards-loading {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                z-index: 10;
                text-align: center;
            }

            .cards-loading .spinner {
                width: 42px;
                height: 42px;
                border: 4px solid #e9ecef;
                border-top: 4px solid #667eea;
                border-radius: 50%;
                animation: spin 0.9s linear infinite;
                margin: 0 auto 10px;
            }

            .cards-loading .label {
                font-size: 13px;
                color: #6c757d;
                font-weight: 500;
                letter-spacing: 0.3px;
            }

            @keyframes spin {
                to { transform: rotate(360deg); }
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
        default: '2025-03-31'
    });

    const end_date = page.add_field({
        label: 'End Date',
        fieldtype: 'Date',
        fieldname: 'end_date',
        default: '2025-11-30'
    });

    const refresh_btn = page.add_field({
        label: ' ',
        fieldtype: 'Button',
        fieldname: 'refresh_btn'
    });

    refresh_btn.$input.addClass('btn-primary');
    refresh_btn.$input.text('Refresh');

    refresh_btn.$input.on('click', () => {
        refresh_cards();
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
    function show_loading() {
        refresh_btn.$input.prop('disabled', true).text('Loading...');
        cards_wrapper.html(`
            <div class="col-12 text-center text-muted" style="padding:40px">
                <i class="fa fa-spinner fa-spin fa-2x"></i><br><br>
                Loading dashboard...
            </div>
        `);
    }

    function hide_loading() {
        refresh_btn.$input.prop('disabled', false).text('Refresh');
    }


    function refresh_cards() {
        if (!start_date.get_value() || !end_date.get_value()) return;

        show_loading();

        frappe.call({
            method: "endowments.endowments.report.transaction_report.transaction_report.get_transaction_totals",
            args: {
                start_date: start_date.get_value(),
                end_date: end_date.get_value()
            },
            callback: function(r) {
                hide_loading();
                is_first_load = false;   // ✅ mark first load done

                if (!r.message) return;

                const t = r.message;
                cards_wrapper.empty();

                cards_wrapper.append(create_card("Closing Value", `₹ ${formatNumber(t.closing_value)} Cr`, "blue"));
                cards_wrapper.append(create_card("Avg Investment", `₹ ${formatNumber(t.avg_investment)} Cr`, "blue"));
                cards_wrapper.append(create_card("XIRR %", `${t.xirr_percent?.toFixed(2)} %`, t.xirr_percent >= 0 ? "green" : "red"));
                cards_wrapper.append(create_card("Pre-Tax Return %", `${t.pre_tax_return_pct?.toFixed(2)} %`, t.pre_tax_return_pct >= 0 ? "green" : "red"));
                // cards_wrapper.append(create_card("Post-Tax Return %", `${t.post_tax_return_pct?.toFixed(2)} %`, t.post_tax_return_pct >= 0 ? "green" : "red"));
                cards_wrapper.append(create_card("XIRR", `₹ ${formatNumber(t.xirr)} Cr`, t.xirr >= 0 ? "green" : "red"));
                cards_wrapper.append(create_card("Pre-Tax Return", `₹ ${formatNumber(t.pre_tax_return)} Cr`, t.pre_tax_return >= 0 ? "green" : "red"));
                // cards_wrapper.append(create_card("Post-Tax Return", `₹ ${formatNumber(t.post_tax_return)} Cr`, t.post_tax_return >= 0 ? "green" : "red"));
                cards_wrapper.append(create_card("Quantity with Sign", formatNumber(t.quantity_with_sign), "blue"));
                cards_wrapper.append(create_card("Total Investment", `₹ ${formatNumber(t.total_investment)} Cr`, "blue"));
                cards_wrapper.append(create_card("Total Return", `₹ ${formatNumber(t.total_return)} Cr`, "blue"));
                cards_wrapper.append(create_card("Value with Sign", `₹ ${formatNumber(t.value_with_sign)} Cr`, t.value_with_sign >= 0 ? "blue" : "red"));
            }
        });
    }
 // Auto refresh
    // start_date.df.onchange = refresh_cards;
    // end_date.df.onchange = refresh_cards;

    // start_date.refresh();
    // end_date.refresh();
    // refresh_cards();
        
	function formatNumber(num) {
        return parseFloat(num || 0).toLocaleString('en-IN', {
            maximumFractionDigits: 1,
            minimumFractionDigits: 1
        });
    }
// 🚀 First-time auto load with default dates
refresh_cards();
};
