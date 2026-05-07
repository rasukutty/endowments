// Copyright (c) 2025, apf and contributors
// For license information, please see license.txt

frappe.query_reports["Transaction report"] = {
   
    "filters": [
        {
            fieldname: "fund_name",
            label: "Fund Name",
            fieldtype: "MultiSelectList",
            reqd: 1,
            options: "fund name",

            get_data: function(txt) {

                return frappe.call({
                    method: "frappe.desk.search.search_link",
                    args: {
                        doctype: "fund name",
                        txt: txt,
                        page_length: 20,
                        filters: {},
                        ignore_user_permissions: 0
                    }
                }).then(r => {
                    return r.message || [];
                });

            }
        },    
        {
            "fieldname": "sub_cat",
            "label": "Sub-Cat",
            "fieldtype": "MultiSelectList",
            "reqd": 1,
            options: "sub category",
            get_data: function(txt) {

                return frappe.call({
                    method: "frappe.desk.search.search_link",
                    args: {
                        doctype: "sub category",
                        txt: txt,
                        page_length: 20,
                        filters: {},
                        ignore_user_permissions: 0
                    }
                }).then(r => {
                    return r.message || [];
                });

            }
        },
        {
            "fieldname": "start_date",
            "label": "Start Date",
            "fieldtype": "Date",
            "reqd": 1
        },
        {
            "fieldname": "end_date",
            "label": "End Date",
            "fieldtype": "Date",
            "reqd": 1
        },
        {
            "fieldname": "view_type",
            "label": "View Type",
            "fieldtype": "Select",
            "options": [
                "Detailed",
                "Entity Pivot",
                "MIS1 Summary",
                "MIS1 → Sub Category",
                "MIS1 → Entity"
            ],
            "default": "Detailed",
            "reqd": 1
        }
        // {
        //     "fieldname": "show_closing_only",
        //     "label": "Closing + Total Rows",
        //     "fieldtype": "Check",
        //     "default": 1
        // }
    ],
    
    tree: true,
    parent_field: "sub_cat",
    name_field: "fund_name",
    initial_depth: 0,
    
};


