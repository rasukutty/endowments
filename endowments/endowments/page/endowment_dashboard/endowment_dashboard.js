frappe.pages['endowment-dashboard'].on_page_load = function(wrapper) {

    // ================= STYLE =================
    $('<style>').text(`
        .cards-container {
            display:grid;
            grid-template-columns: repeat(auto-fit, minmax(240px,1fr));
            gap:16px;
            margin-top:20px;
        }

        .number-card {
            background:#fff;
            border-radius:8px;
            padding:16px;
            box-shadow:0 1px 4px rgba(0,0,0,0.08);
            border:1px solid #e9ecef;
            transition:.25s;
            cursor:pointer;
        }

        .number-card:hover {
            transform:translateY(-3px);
            box-shadow:0 6px 16px rgba(0,0,0,0.15);
        }

        .number-card-label {
            font-size:12px;
            color:#6c757d;
            text-transform:uppercase;
        }

        .number-card-value {
            font-size:22px;
            font-weight:600;
        }

        /* MODAL */
        #modernModal {
            display:none;
            position:fixed;
            inset:0;
            background:rgba(0,0,0,0.5);
            backdrop-filter: blur(5px);
            z-index:9999;
            align-items:center;
            justify-content:center;
        }

        .modal-content {
            width:95%;
            max-width:1200px;
            background:#fff;
            border-radius:12px;
            padding:16px;
        }

        #modalTableContainer {
            max-height:65vh;
            overflow:auto;
            border:1px solid #eee;
            border-radius:8px;
        }

        /* ===== DATATABLE FIX ===== */

        .dt-scrollable {
            overflow-x:auto !important;
        }

        .dt-cell__content {
            white-space:nowrap;
            overflow:hidden;
            text-overflow:ellipsis;
        }

        .dt-header .dt-cell__content {
            font-weight:600;
        }

        /* RIGHT ALIGN NUMERIC COLUMNS */
        .dt-cell--col-2 .dt-cell__content,
        .dt-cell--col-3 .dt-cell__content {
            text-align:right !important;
        }

        /* GROUP STYLES */
        .dt-group-l1 {
            font-weight:600;
            color:#667eea;
        }

        .dt-group-l2 {
            font-weight:600;
        }

        .dt-row {
            height:36px !important;
        }
    `).appendTo('head');


    // ================= PAGE =================
    const page = frappe.ui.make_app_page({
        parent: wrapper,
        title: 'Endowment Dashboard',
        single_column: true
    });


    // ================= FILTERS =================
    const start_date = page.add_field({label:'Start Date', fieldtype:'Date', default:'2024-03-31'});
    const end_date = page.add_field({label:'End Date', fieldtype:'Date', default:'2025-01-31'});

    const fund_name = page.add_field({
        label:'Fund Name',
        fieldtype:'MultiSelectList',
        options:'Fund Name',
        get_data: txt => frappe.db.get_link_options('fund name', txt)
    });

    const sub_cat = page.add_field({
        label:'Sub Category',
        fieldtype:'MultiSelectList',
        options:'Sub Category',
        get_data: txt => frappe.db.get_link_options('sub category', txt)
    });

    const refresh_btn = page.add_field({fieldtype:'Button'});
    refresh_btn.$input.addClass('btn-primary').text('Refresh');


    // ================= HTML =================
    page.main.append(`
        <div class="cards-container"></div>

        <div id="modernModal">
            <div class="modal-content">
                <div style="display:flex;gap:5px;margin-bottom:5px;">
                    <input id="searchBox" placeholder="Search..." style="flex:1;padding:4px;">
                    <button id="exportBtn" class="btn btn-primary btn-sm">Export</button>
                    <button id="closeModal" class="btn btn-secondary btn-sm">Close</button>
                </div>

                <div id="modalTableContainer"></div>
            </div>
        </div>
    `);

    const cards = page.main.find('.cards-container');


    // ================= MODAL =================
    function openModal(){
        document.getElementById("modernModal").style.display = "flex";
    }

    function closeModal(){
        document.getElementById("modernModal").style.display = "none";
    }

    $(document).on("click","#closeModal",closeModal);

    $(document).on("click","#modernModal",function(e){
        if(e.target.id === "modernModal") closeModal();
    });


    // ================= HELPERS =================
    function fmt(v){
        return parseFloat(v||0).toLocaleString('en-IN',{maximumFractionDigits:2});
    }

    function formatNumber(num){
        return parseFloat(num||0).toLocaleString('en-IN',{maximumFractionDigits:2});
    }


    // ================= CARD =================
    function makeCard(label,value,color,metric){

        const c=$(`
            <div class="number-card">
                <div class="number-card-label">${label}</div>
                <div class="number-card-value text-${color}">
                    ${value}
                </div>
            </div>
        `);

        c.on('click',()=> loadDrilldown(metric));

        return c;
    }


    // ================= LOAD CARDS =================
    function refreshCards(){

        frappe.call({
            method:"endowments.endowments.report.transaction_report.transaction_report.get_transaction_totals",
            args:{
                start_date:start_date.get_value(),
                end_date:end_date.get_value(),
                fund_name:fund_name.get_value(),
                sub_cat:sub_cat.get_value()
            },
            callback:r=>{

                const t=r.message||{};
                cards.empty();

                cards.append(makeCard("Closing Value",`₹ ${fmt(t.closing_value)} Cr`,"blue","closing"));
                cards.append(makeCard("Avg Investment",`₹ ${fmt(t.avg_investment)} Cr`,"blue","avg"));
                cards.append(makeCard("XIRR %", `${t.xirr_percent?.toFixed(2)} %`, t.xirr_percent >= 0 ? "green" : "red","xirr"));
                cards.append(makeCard("XIRR", `₹ ${fmt(t.xirr)} Cr`, t.xirr >= 0 ? "green" : "red","xirr_value"));
                cards.append(makeCard("Pre-Tax Return %", `${t.pre_tax_return_pct?.toFixed(2)} %`, t.pre_tax_return_pct >= 0 ? "green" : "red","pretax"));
                cards.append(makeCard("Pre-Tax Return", `₹ ${fmt(t.pre_tax_return)} Cr`, t.pre_tax_return >= 0 ? "green" : "red","pretax_value"));
                cards.append(makeCard("Value with Sign", `₹ ${fmt(t.value_with_sign)} Cr`, "blue","value_with_sign"));
                cards.append(makeCard("Total Investment", `₹ ${fmt(t.total_investment)} Cr`, "blue","total_investment"));
                cards.append(makeCard("Total Return", `₹ ${fmt(t.total_return)} Cr`, "blue","total"));
                
            }
        });
    }

    refresh_btn.$input.on('click',refreshCards);


    // ================= DRILLDOWN =================
    function loadDrilldown(metric){
        // ✅ OPEN MODAL FIRST (CRITICAL FIX)
        openModal();

        // loading state
        document.getElementById("modalTableContainer").innerHTML = `
            <div style="padding:30px;text-align:center;">
                <b>Loading...</b>
            </div>
        `;

        frappe.call({
            method:"endowments.endowments.report.transaction_report.transaction_report.get_closing_rows",
            args:{
                start_date:start_date.get_value(),
                end_date:end_date.get_value(),
                fund_name:fund_name.get_value(),
                sub_cat:sub_cat.get_value(),
                metric: metric
            },
            callback:r=>{

                if(!r.message){
                    frappe.msgprint("No data found");
                    return;
                }

                renderTable(r.message);
                openModal();
            }
        });
    }


    // ================= TABLE =================
    function renderTable(rows){

        const container = document.getElementById("modalTableContainer");
        container.innerHTML = `<div id="dt"></div>`;

        const dt = new frappe.DataTable("#dt", {

            columns: [
                {
                    name: "Fund/SubCat",
                    id: "fund_name",
                    width: 300,
                    format: (value, row) => {
                        const r = rows[row.rowIndex];

                        if (r?.indent === 0) return `<span class="dt-group-l1">${value}</span>`;
                        if (r?.indent === 1) return `<span class="dt-group-l2">${value}</span>`;
                        return value || "";
                    }
                },
                { name: "Entity", id: "entity", width: 60 },
                {
                    name: "Closing",
                    id: "closing_value",
                    width: 200,
                    align: "right",
                    format: v => v ? `₹ ${formatNumber(v)}` : ""
                },
                {
                    name: "Avg Investment",
                    id: "avg_investment",
                    width: 200,
                    align: "right",
                    format: v => v ? `₹ ${formatNumber(v)}` : ""
                },
                {
                    name: "XIRR %",
                    id: "xirr_percent",
                    width: 100,
                    align: "right",
                    format: v => v ? `${parseFloat(v).toFixed(2)} %` : ""
                },
                {
                    name: "Pre Tax %",
                    id: "pre_tax_return_pct",
                    width: 100,
                    align: "right",
                    format: v => v ? `${parseFloat(v).toFixed(2)} %` : ""
                },
                { name: "Date", id: "transaction_date", width: 130 },
                { name: "Type", id: "transaction_type", width: 100 },
                { name: "Qty", id: "quantity_with_sign", width: 100, align: "right", format: v => v ? formatNumber(v) : "" },
                { name: "V_sign", id: "value_with_sign", width: 180, align: "right", format: v => v ? `₹ ${formatNumber(v)}` : "" }

            ],

            data: rows,
            treeView: true,
            layout: "fixed",   // 🔥 FIXED
            inlineFilters: true,
            noDataMessage: "No Data"
        });

        setTimeout(()=>{
            dt.rowmanager.collapseAllNodes();
        },100);
    }


    // ================= INIT =================
    refreshCards();

};