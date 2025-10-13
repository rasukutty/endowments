// Copyright (c) 2025, apf and contributors
// For license information, please see license.txt

frappe.query_reports["Transaction report"] = {
    "filters": [
        {
            "fieldname": "fund_name",
            "label": "Fund Name",
            "fieldtype": "MultiSelectList",
            // "options": "\nAll\nADITYA BIRLA SUN LIFE ARBITRAGE - DIR-GR\nAXIS ARBITRAGE FUND - DIRECT - GROWTH\nEDELWEISS ARBITRAGE FUND DIR GROWTH\nHDFC ARBITRAGE FUND WHOLESALE PLN GR DIR\nICICI PRUDENT EQ. ARBITRAGE FUND-DIR-GR\nIDFC  ARBITRAGE FUND-DIRECT PLAN-GROWTH\nINVESCO INDIA ARBITRAGE FUND-DIRECT-GR\nKOTAK EQUITY ARBITRAGE FUND - GR-DIRECT\nL&T ARBITRAGE OPPORTUNITIES FUND-DIR-GR\nNIPPON INDIA ARBITRAGE FUND- DIR-GROWTH\nSBI ARBITRAGE OPPORTUNITIES FUND-DIR-GR\nTATA MONEY MARKET FUND- DIR GROWTH\nUTI ARBITRAGE FUND - DIRECT PL - GROWTH\nFRANKLIN TEMP ASS MG IND CRRSK FD\nFranklin India Dynamic Accrual Direct-G\nFRANKLIN TEMP ASSMG SHRT TR INC\nICICI PR CONSTAN MAT GILT FD DIR GR\nIPRU NIFTY 10Y BNCM GSEC ETF\nHDFC GILT FUND-LTP-DIRECT-GROWTH\nIDFC GILT 2028 INDEX FD DIRECT PLAN GR\nSBI MAGNUM CONSTANT MATURITY FUND DIR-GR\nSBI ETF 10 Year GILT ETF\nNIPPON INDIA ETF LONG TERM GILT\nMIRAE GILT FUND\nHDFC - Equity Flexi Cap Fund - Growth\nPARAG PARIKH FLEX CAP FD DIR PL GRP\nABSL Quant Fund - Dir- Gr\nFranklin India Focused Equity-G\nFranklin India Focused Equity Direct-G\nKotak Select Focus Direct-G\nKotak Focused Equity Fund\nHDFC MF FOCUSED 30 FD DIR GROWTH\nSBI Emerging Business Direct - G\nAxis Focused 25 Direct-G\nKOTAK GL INNOVATI FD OF FD DR PL GR\nFranklin India Bluechip-G\nFranklin India Bluechip Direct-G\nICICI Pru Balanced Advantage Direct-G\nICICI Pru Dynamic Direct-G\nICICI Pru Blue Chip Direct G\nIDFC Premier Equity Fund\nSBI Bluechip-G\nSBI Bluechip Direct-G\nReliance Equity Opportunities Direct-G\nReliance Top 200 Retail Direct-G\nAditya Birla Frontline SL Top 100\nBirla SL Equity Direct-G\nBirla SL Frontline Equity Direct-G\nMirae Asset India Equity Direct - G\nAxis Bluechip Direct-G\nFranklin India Prima-G\nFranklin India Prima Direct-G\nFranklin India Prima Plus Direct-G\nSundaram Select Midcap Reg Direct-G\nAxis Multicap Fund Direct-G\nKOTAK SMALL CAP FUND - DIRECT PLAN - GR\nHDFC SMALL CAP FUND-DIRECT-GR\nKOTAK MAHINDRA MF QUANT FD DI GR\nADITYA BIRLA SENSEX EXCHANGE TR FD\nAXIS MUTUAL FD SNP BSE SENSEX ETF\nHDFC MUTUAL FUND HDFC SENSEX ETF\nNIPPON INDIA ETF Sensex\nSBI MF ETF SENSEX OPEN ENDED\nUTI SENSEX EXCHANGE TRADED FUND\nICICI PRUDENTIAL SENSEX ETF FUND\nBIRLA SUN LIFE NIFTY ETF - GROWTH\nHDFC Nifty 50 ETF - Growth Option\nICICI PRUDENTIAL NIFTY ETF\nINVESCO IND NIFTY EXCHANGE TRADED FUND\nMIRAE ASSET NIFTY 50 ETF\nNippon India ETF Nifty BEes\nSBI MF ETF NIFTY50 OPEN ENDED",
            "reqd": 1,
            get_data: function(txt) {
                let funds = [
                    "All",
                    "ADITYA BIRLA SUN LIFE ARBITRAGE - DIR-GR",
                    "AXIS ARBITRAGE FUND - DIRECT - GROWTH",
                    "EDELWEISS ARBITRAGE FUND DIR GROWTH",
                    "HDFC ARBITRAGE FUND WHOLESALE PLN GR DIR",
                    "ICICI PRUDENT EQ. ARBITRAGE FUND-DIR-GR",
                    "IDFC  ARBITRAGE FUND-DIRECT PLAN-GROWTH",
                    "INVESCO INDIA ARBITRAGE FUND-DIRECT-GR",
                    "KOTAK EQUITY ARBITRAGE FUND - GR-DIRECT",
                    "L&T ARBITRAGE OPPORTUNITIES FUND-DIR-GR",
                    "NIPPON INDIA ARBITRAGE FUND- DIR-GROWTH",
                    "SBI ARBITRAGE OPPORTUNITIES FUND-DIR-GR",
                    "TATA MONEY MARKET FUND- DIR GROWTH",
                    "UTI ARBITRAGE FUND - DIRECT PL - GROWTH",
                    "FRANKLIN TEMP ASS MG IND CRRSK FD",
                    "Franklin India Dynamic Accrual Direct-G",
                    "FRANKLIN TEMP ASSMG SHRT TR INC",
                    "ICICI PR CONSTAN MAT GILT FD DIR GR",
                    "IPRU NIFTY 10Y BNCM GSEC ETF",
                    "HDFC GILT FUND-LTP-DIRECT-GROWTH",
                    "IDFC GILT 2028 INDEX FD DIRECT PLAN GR",
                    "SBI MAGNUM CONSTANT MATURITY FUND DIR-GR",
                    "SBI ETF 10 Year GILT ETF",
                    "NIPPON INDIA ETF LONG TERM GILT",
                    "MIRAE GILT FUND",
                    "HDFC - Equity Flexi Cap Fund - Growth",
                    "PARAG PARIKH FLEX CAP FD DIR PL GRP",
                    "ABSL Quant Fund - Dir- Gr",
                    "Franklin India Focused Equity-G",
                    "Franklin India Focused Equity Direct-G",
                    "Kotak Select Focus Direct-G",
                    "Kotak Focused Equity Fund",
                    "HDFC MF FOCUSED 30 FD DIR GROWTH",
                    "SBI Emerging Business Direct - G",
                    "Axis Focused 25 Direct-G",
                    "KOTAK GL INNOVATI FD OF FD DR PL GR",
                    "Franklin India Bluechip-G",
                    "Franklin India Bluechip Direct-G",
                    "ICICI Pru Balanced Advantage Direct-G",
                    "ICICI Pru Dynamic Direct-G",
                    "ICICI Pru Blue Chip Direct G",
                    "IDFC Premier Equity Fund",
                    "SBI Bluechip-G",
                    "SBI Bluechip Direct-G",
                    "Reliance Equity Opportunities Direct-G",
                    "Reliance Top 200 Retail Direct-G",
                    "Aditya Birla Frontline SL Top 100",
                    "Birla SL Equity Direct-G",
                    "Birla SL Frontline Equity Direct-G",
                    "Mirae Asset India Equity Direct - G",
                    "Axis Bluechip Direct-G",
                    "Franklin India Prima-G",
                    "Franklin India Prima Direct-G",
                    "Franklin India Prima Plus Direct-G",
                    "Sundaram Select Midcap Reg Direct-G",
                    "Axis Multicap Fund Direct-G",
                    "KOTAK SMALL CAP FUND - DIRECT PLAN - GR",
                    "HDFC SMALL CAP FUND-DIRECT-GR",
                    "KOTAK MAHINDRA MF QUANT FD DI GR",
                    "ADITYA BIRLA SENSEX EXCHANGE TR FD",
                    "AXIS MUTUAL FD SNP BSE SENSEX ETF",
                    "HDFC MUTUAL FUND HDFC SENSEX ETF",
                    "NIPPON INDIA ETF Sensex",
                    "SBI MF ETF SENSEX OPEN ENDED",
                    "UTI SENSEX EXCHANGE TRADED FUND",
                    "ICICI PRUDENTIAL SENSEX ETF FUND",
                    "BIRLA SUN LIFE NIFTY ETF - GROWTH",
                    "HDFC Nifty 50 ETF - Growth Option",
                    "ICICI PRUDENTIAL NIFTY ETF",
                    "INVESCO IND NIFTY EXCHANGE TRADED FUND",
                    "MIRAE ASSET NIFTY 50 ETF",
                    "Nippon India ETF Nifty BEes",
                    "SBI MF ETF NIFTY50 OPEN ENDED"
                ];

                return funds
                    .filter(f => f.toLowerCase().includes(txt.toLowerCase()))
                    .map(f => ({ value: f, description: "" }));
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
            "fieldname": "sub_cat",
            "label": "Sub-Cat",
            "fieldtype": "Select",
            "options": ([
                "CP",
                "Direct M2M - GSEC",
                "Direct M2M - Corp Bonds",
                "MF",
                "Direct HTM",
                "AIF",
                "Taxfree",
                "Arbitrage fund",
                "Liquid MF"
            ])
        },
        {
            "fieldname": "show_closing_only",
            "label": "Closing + Total Rows",
            "fieldtype": "Check"
        }
    ]
};
