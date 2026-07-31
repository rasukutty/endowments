# ============================================================
#  MIS DASHBOARD DATA ENDPOINT
#  Aggregates closing positions into the 5 dashboard panels.
#  Reuses execute() from transaction_report.py — single source of truth
#  for cash flows, XIRR, and returns.
# ============================================================

import json
import hashlib
from collections import defaultdict

import frappe
from frappe.utils import getdate, flt

# Adjust this import path to match your app structure
from endowments.endowments.report.transaction_report.transaction_report import (
    execute,
    _normalize_multiselect,
)


# ----------------------------------------------------------------------
# Configuration
# ----------------------------------------------------------------------
CACHE_NAMESPACE = "mis_dashboard"
CACHE_TTL_SECONDS = 600  # 10 minutes — MIS is monthly, freshness can be relaxed
CRORE = 10_000_000


# ----------------------------------------------------------------------
# Benchmark labels — keep here so the frontend stays generic
# ----------------------------------------------------------------------
BENCHMARK_LABELS = {
    "EQUITY":          "Sensex",
    "LONG TERM DEBT":  "CRISIL",
    "SHORT TERM DEBT": "Mibor",
}


# ----------------------------------------------------------------------
# Helpers
# ----------------------------------------------------------------------
def _cache_key(*parts):
    """Stable hash of filter inputs into a short cache key."""
    canonical = []
    for p in parts:
        if isinstance(p, list):
            canonical.append(sorted(str(x) for x in p))
        else:
            canonical.append(str(p) if p is not None else "")
    blob = json.dumps(canonical, sort_keys=True, default=str)
    digest = hashlib.sha1(blob.encode("utf-8")).hexdigest()[:16]
    return f"{CACHE_NAMESPACE}:summary:{digest}"


def _cr(value, precision=2):
    """Convert raw INR to crores, safe against None."""
    if value is None or value == "":
        return 0.0
    return flt(flt(value) / CRORE, precision)


def _pct(value, precision=2):
    """Round a percentage value safely."""
    if value is None or value == "":
        return 0.0
    return flt(value, precision)


def _bps(actual_pct, benchmark_pct):
    """Compute basis-points difference between two percentage values.

    Both inputs are expected as PERCENTAGE values (e.g., 9.19 for 9.19%,
    NOT decimals like 0.0919). 1 percentage point = 100 basis points,
    so the calculation is `(actual - benchmark) * 100`.

    Examples:
        _bps(9.19, 6.40)  → 279       (9.19% beats 6.40% by 279 bps)
        _bps(7.38, 10.06) → -268      (lags by 268 bps)
        _bps(0, 0)        → 0
    """
    if actual_pct is None or benchmark_pct is None:
        return 0
    return int(round((flt(actual_pct) - flt(benchmark_pct)) * 100))


def _safe_div(num, den):
    """Division that returns 0 instead of raising on zero denominator."""
    if not den:
        return 0
    return flt(num) / flt(den)


def _norm(s):
    """Uppercase + strip — matches the convention used in transaction_report."""
    return (s or "").strip().upper()


# ----------------------------------------------------------------------
# Aggregation: walk closing rows, group, sum.
# ----------------------------------------------------------------------
def _collect_closing_rows(report_data):
    """Pull the closing rows out of the report's mixed-indent output.

    The report emits rows with indent levels:
      0 → sub_cat subtotal
      1 → fund-level closing row (one per fund/entity at end_date)
      2 → individual transactions
    For MIS aggregation we want indent=1 closing rows; they have the
    final mark-to-market and accumulated returns per position.
    """
    closing_rows = []
    for row in report_data:
        # Skip the grand total row
        if row.get("isin") == "TOTAL":
            continue
        # We want the per-fund closing rows, not subtotals or transactions
        if row.get("indent") == 1 and row.get("transaction_type") == "Closing":
            closing_rows.append(row)
    return closing_rows


def _build_asset_class_panel(closing_rows, start_date=None, end_date=None):
    """Group closing rows by `new_mis1` → 3 asset class buckets + total.

    Per the foundation's data model:
      new_mis1 → asset class    (Equity / Long term Debt / Short term debt)
      sub_cat  → instrument     (Direct, MF, ETF, AIF, etc.)

    The start_date/end_date parameters are passed through to
    `_compute_benchmarks` so each row can show its corresponding
    period-return benchmark (Sensex / CBI / MIBOR).

    Returns the structure consumed by the dashboard's Portfolio Mix panel.
    """
    buckets = defaultdict(lambda: {
        "aum": 0.0,
        "avg_aum": 0.0,
        "pre_tax_return": 0.0,
        "value_with_sign": 0.0,
    })

    # Track the raw new_mis1 values that fall into each normalized bucket,
    # so the frontend can drill down using the actual stored values.
    raw_new_mis1_by_bucket = defaultdict(set)

    for r in closing_rows:
        # Asset class lives in new_mis1 (NOT new_mis — that's a different
        # cut). Normalize spellings: "Equity", "Long term Debt", and
        # "Short term debt" become EQUITY / LONG TERM DEBT / SHORT TERM DEBT.
        raw_mis = (r.get("new_mis1") or "").strip()
        mis = _norm(r.get("new_mis1")) or "OTHERS"
        if mis.startswith("EQUITY"):
            mis = "EQUITY"
        elif "LONG" in mis and "DEBT" in mis:
            mis = "LONG TERM DEBT"
        elif "SHORT" in mis and "DEBT" in mis:
            mis = "SHORT TERM DEBT"

        if raw_mis:
            raw_new_mis1_by_bucket[mis].add(raw_mis)

        buckets[mis]["aum"] += flt(r.get("closing_value") or 0)
        buckets[mis]["avg_aum"] += flt(r.get("avg_investment") or 0)
        buckets[mis]["pre_tax_return"] += flt(r.get("pre_tax_return") or 0)
        buckets[mis]["value_with_sign"] += flt(r.get("value_with_sign") or 0)

    # Fetch benchmarks for the period — Sensex / CBI / MIBOR.
    # Same calc as transaction_report.build_pivot_view so MIS stays
    # consistent with the Detailed/Pivot reports.
    benchmarks = _compute_benchmarks(start_date, end_date)

    total_aum = sum(b["aum"] for b in buckets.values())
    total_avg = sum(b["avg_aum"] for b in buckets.values())
    total_return = sum(b["pre_tax_return"] for b in buckets.values())

    # Build asset class rows in canonical display order
    display_order = ["EQUITY", "LONG TERM DEBT", "SHORT TERM DEBT"]
    asset_classes = []
    weighted_benchmark = 0.0

    for mis in display_order:
        if mis not in buckets:
            continue
        b = buckets[mis]
        annualized = _safe_div(b["pre_tax_return"], b["avg_aum"]) * 100
        bench_pct = benchmarks.get(mis, 0) * 100
        weight = _safe_div(b["aum"], total_aum)
        weighted_benchmark += weight * bench_pct

        asset_classes.append({
            "name": mis.title() if mis != "EQUITY" else "Equity",
            "key": mis,
            "aum_cr":           _cr(b["aum"]),
            "avg_aum_cr":       _cr(b["avg_aum"]),
            "pct":              flt(weight * 100, 2),
            "annualized_pct":   flt(annualized, 2),
            "benchmark_pct":    flt(bench_pct, 2),
            "benchmark_label":  BENCHMARK_LABELS.get(mis, "Benchmark"),
            "alpha_bps":        _bps(annualized, bench_pct),
            # Drilldown: filter by the raw new_mis1 values for this class.
            # `category` maps to new_mis1 in execute().
            "drill": {
                "field": "category",
                "values": sorted(raw_new_mis1_by_bucket.get(mis, [])),
            },
        })

    portfolio_annualized = _safe_div(total_return, total_avg) * 100

    return {
        "rows": asset_classes,
        "total": {
            "aum_cr":          _cr(total_aum),
            "avg_aum_cr":      _cr(total_avg),
            "annualized_pct":  flt(portfolio_annualized, 2),
            "benchmark_pct":   flt(weighted_benchmark, 2),
            "alpha_bps":       _bps(portfolio_annualized, weighted_benchmark),
        }
    }


def _get_nearest_value(doctype, target_date):
    """Fetch the most recent `value` from `doctype` on or before `target_date`.

    Used for benchmark series (Sensextr, CBI) that store one value per
    trading day. Returns None if no record exists or the doctype is missing.
    """
    if not frappe.db.exists("DocType", doctype):
        return None
    # `doctype` is interpolated into the table name (cannot be parameterized).
    # All callers pass hardcoded literals, but allowlist defensively so this
    # can never become SQL injection if a future caller passes user input.
    if doctype not in {"Sensextr", "CBI", "MIBOR"}:
        return None
    try:
        row = frappe.db.sql(f"""
            SELECT value, date
            FROM `tab{doctype}`
            WHERE date <= %s
            ORDER BY date DESC
            LIMIT 1
        """, (target_date,), as_dict=True)
        return row[0]["value"] if row else None
    except Exception:
        # Defensive — bad table state or permission shouldn't crash MIS
        return None


def _compute_benchmarks(start_date, end_date):
    """Compute period benchmarks for the three asset classes.

    Ported from build_pivot_view in transaction_report.py — same calls,
    same fallbacks, same fields. Centralising here means the MIS view
    stays consistent with the Detailed/Pivot reports.

    Returns: dict mapping asset class key → period return as a decimal
        (e.g., 0.0367 for 3.67%). Missing data yields 0 with a log entry.
    """
    out = {
        "EQUITY":          0.0,
        "LONG TERM DEBT":  0.0,
        "SHORT TERM DEBT": 0.0,
    }

    if not start_date or not end_date:
        return out

    # ----- Equity → Sensex TR period return -----
    sensex_start = _get_nearest_value("Sensextr", start_date)
    sensex_end = _get_nearest_value("Sensextr", end_date)

    if sensex_start and sensex_end and sensex_start != 0:
        out["EQUITY"] = (sensex_end / sensex_start) - 1
    else:
        frappe.log_error(
            "MIS Benchmark Missing",
            f"Sensextr data missing or zero for {start_date} → {end_date}"
        )

    # ----- Long Term Debt → CBI CAGR (annualised) -----
    bond_start = _get_nearest_value("CBI", start_date)
    bond_end = _get_nearest_value("CBI", end_date)
    days = (end_date - start_date).days

    if bond_start and bond_end and bond_start != 0 and days > 0:
        try:
            out["LONG TERM DEBT"] = (bond_end / bond_start) ** (365 / days) - 1
        except (ValueError, ZeroDivisionError, OverflowError):
            out["LONG TERM DEBT"] = 0
            frappe.log_error(
                "MIS Benchmark Calc Error",
                f"CBI CAGR failed for {start_date} → {end_date}"
            )
    else:
        frappe.log_error(
            "MIS Benchmark Missing",
            f"CBI data missing or zero for {start_date} → {end_date}"
        )

    # ----- Short Term Debt → MIBOR average over period -----
    if frappe.db.exists("DocType", "MIBOR"):
        try:
            mibor = frappe.get_all(
                "MIBOR",
                filters={"date": ["between", [start_date, end_date]]},
                fields=["value"],
            )
            if mibor:
                avg_mibor = sum(flt(r["value"]) for r in mibor) / len(mibor)
                # MIBOR is published as a percentage (e.g., 6.85 means
                # 6.85%), so divide by 100 to align with the decimal
                # representation used by the other benchmarks.
                out["SHORT TERM DEBT"] = avg_mibor / 100
            else:
                frappe.log_error(
                    "MIS Benchmark Missing",
                    f"MIBOR data empty for {start_date} → {end_date}"
                )
        except Exception as e:
            frappe.log_error(
                "MIS Benchmark Calc Error",
                f"MIBOR fetch failed: {e}"
            )
    else:
        frappe.log_error(
            "MIS Benchmark Missing",
            "MIBOR DocType not found — skipping short-term benchmark"
        )

    return out


def _build_entity_mix_panel(closing_rows):
    """Group closing rows by `entity` field.

    Each entity (e.g., APT, IIIT, etc.) gets its own row showing total
    closing AUM and percentage share of the portfolio. Sorted by AUM
    descending so the largest entities appear at the top.

    Returns: { rows: [{name, aum_cr, avg_aum_cr, pct, ret_pct}, ...],
               total: {...} }
    """
    buckets = defaultdict(lambda: {"aum": 0.0, "avg_aum": 0.0, "ret": 0.0})

    for r in closing_rows:
        ent = (r.get("entity") or "").strip() or "Unknown"
        buckets[ent]["aum"] += flt(r.get("closing_value") or 0)
        buckets[ent]["avg_aum"] += flt(r.get("avg_investment") or 0)
        buckets[ent]["ret"] += flt(r.get("pre_tax_return") or 0)

    total_aum = sum(b["aum"] for b in buckets.values()) or 1
    total_avg = sum(b["avg_aum"] for b in buckets.values()) or 1
    total_ret = sum(b["ret"] for b in buckets.values())

    # Sort by closing AUM descending — largest entities first
    sorted_entries = sorted(
        buckets.items(),
        key=lambda kv: kv[1]["aum"],
        reverse=True,
    )

    rows = []
    for name, b in sorted_entries:
        rows.append({
            "name":       name,
            "aum_cr":     _cr(b["aum"]),
            "avg_aum_cr": _cr(b["avg_aum"]),
            "pct":        flt((b["aum"] / total_aum) * 100, 2),
            "ret_pct":    flt(_safe_div(b["ret"], b["avg_aum"]) * 100, 2),
            # Drilldown: filter by this entity.
            "drill": {
                "field": "entity",
                "values": [name] if name != "Unknown" else [],
            },
        })

    return {
        "rows": rows,
        "total": {
            "aum_cr":     _cr(total_aum),
            "avg_aum_cr": _cr(total_avg),
            "pct":        100.0,
            "ret_pct":    flt(_safe_div(total_ret, total_avg) * 100, 2),
        }
    }


def _build_market_cap_panel(closing_rows):
    """Group equity closing rows by market-cap bucket.

    Tries `market_cap` field first, falls back to substring matching on
    `sub_cat` or `fund_name` if that field isn't populated yet.
    """
    BUCKETS = ["LARGE CAP", "MID CAP", "SMALL CAP", "OTHERS"]
    closing_aum = defaultdict(float)
    avg_aum = defaultdict(float)

    for r in closing_rows:
        # Asset class is in new_mis1 (not new_mis)
        if not _norm(r.get("new_mis1")).startswith("EQUITY"):
            continue

        bucket = _classify_market_cap(r)
        closing_aum[bucket] += flt(r.get("closing_value") or 0)
        avg_aum[bucket] += flt(r.get("avg_investment") or 0)

    total_closing = sum(closing_aum.values()) or 1
    total_avg = sum(avg_aum.values()) or 1

    rows = []
    for b in BUCKETS:
        closing_pct = (closing_aum[b] / total_closing) * 100
        ytd_pct = (avg_aum[b] / total_avg) * 100
        rows.append({
            "name": b.title(),
            "closing_pct":  flt(closing_pct, 2),
            "ytd_pct":      flt(ytd_pct, 2),
            "delta_bps":    _bps(closing_pct, ytd_pct),
        })

    return {"rows": rows}


def _classify_market_cap(row):
    """Best-effort market-cap classification.

    Prefer an explicit field; fall back to keyword matching. Tweak the
    heuristics here as your data conventions evolve — keeping it isolated
    means the rest of the dashboard doesn't need to change.
    """
    # 1. Explicit field if present
    explicit = _norm(row.get("market_cap"))
    if explicit in ("LARGE CAP", "MID CAP", "SMALL CAP"):
        return explicit

    # 2. Keyword match on the descriptive fields
    haystack = " ".join([
        _norm(row.get("sub_cat")),
        _norm(row.get("fund_name")),
        _norm(row.get("new_mis1")),
    ])

    if "LARGE" in haystack:
        return "LARGE CAP"
    if "MID" in haystack:
        return "MID CAP"
    if "SMALL" in haystack:
        return "SMALL CAP"

    return "OTHERS"


def _build_equity_instrument_panel(closing_rows):
    """Group equity rows by instrument (`sub_cat` field).

    Filter:  new_mis1 = "Equity"
    Group by: sub_cat → {Direct, MF, ETF, AIF, Private Equity}

    Listed Total = Direct + MF + ETF + AIF (excludes Private Equity)
    Equity Total = Listed Total + Private Equity
    """
    # sub_cat values seen in this asset class:
    #   Direct, MF, ETF, AIF, Private Equity
    INSTRUMENT_MAP = {
        # raw sub_cat (uppercased) : display_bucket
        "DIRECT":            "Direct Holdings",
        "DIRECT HOLDINGS":   "Direct Holdings",
        "MF":                "Mutual Funds",
        "MUTUAL FUND":       "Mutual Funds",
        "MUTUAL FUNDS":      "Mutual Funds",
        "ETF":               "ETFs",
        "ETFS":              "ETFs",
        "AIF":               "Funds (AIF)",
        "FUNDS (AIF)":       "Funds (AIF)",
        "PE":                "Private Equity",
        "PRIVATE EQUITY":    "Private Equity",
    }

    SWATCH = {
        "Direct Holdings": "#2563eb",
        "Mutual Funds":    "#0891b2",
        "ETFs":            "#15803d",
        "Funds (AIF)":     "#b45309",
        "Private Equity":  "#7c3aed",
    }

    DISPLAY_ORDER = [
        "Direct Holdings", "Mutual Funds", "ETFs",
        "Funds (AIF)", "Private Equity",
    ]

    # "Listed Total" = everything except Private Equity
    LISTED_BUCKETS = {"Direct Holdings", "Mutual Funds", "ETFs", "Funds (AIF)"}

    buckets = defaultdict(lambda: {"aum": 0.0, "avg_aum": 0.0, "ret": 0.0})
    raw_subcat_by_bucket = defaultdict(set)  # display bucket → raw sub_cat values

    for r in closing_rows:
        # Filter on new_mis1 — that's the asset class column
        mis = _norm(r.get("new_mis1"))
        if not mis.startswith("EQUITY"):
            continue

        # Group on sub_cat — that's the instrument column
        raw = _norm(r.get("sub_cat"))
        raw_original = (r.get("sub_cat") or "").strip()
        bucket = INSTRUMENT_MAP.get(raw)
        if not bucket:
            # Unknown sub_cat — bucket as Direct so we don't lose it
            bucket = "Direct Holdings"

        if raw_original:
            raw_subcat_by_bucket[bucket].add(raw_original)

        buckets[bucket]["aum"] += flt(r.get("closing_value") or 0)
        buckets[bucket]["avg_aum"] += flt(r.get("avg_investment") or 0)
        buckets[bucket]["ret"] += flt(r.get("pre_tax_return") or 0)

    total_aum = sum(b["aum"] for b in buckets.values()) or 1
    total_avg = sum(b["avg_aum"] for b in buckets.values()) or 1
    total_ret = sum(b["ret"] for b in buckets.values())

    # Per-instrument rows
    rows = []
    listed_aum = listed_avg = listed_ret = 0.0
    for name in DISPLAY_ORDER:
        if name not in buckets:
            continue
        b = buckets[name]
        rows.append({
            "name":       name,
            "aum_cr":     _cr(b["aum"]),
            "avg_aum_cr": _cr(b["avg_aum"]),
            "pct":        flt((b["aum"] / total_aum) * 100, 2),
            "ret_pct":    flt(_safe_div(b["ret"], b["avg_aum"]) * 100, 2),
            "swatch":     SWATCH.get(name, "#64748b"),
            # Drilldown: filter by the raw sub_cat values for this bucket.
            "drill": {
                "field": "sub_cat",
                "values": sorted(raw_subcat_by_bucket.get(name, [])),
            },
        })
        if name in LISTED_BUCKETS:
            listed_aum += b["aum"]
            listed_avg += b["avg_aum"]
            listed_ret += b["ret"]

    return {
        "rows": rows,
        "listed_subtotal": {
            "aum_cr":     _cr(listed_aum),
            "avg_aum_cr": _cr(listed_avg),
            "pct":        flt((listed_aum / total_aum) * 100, 2),
            "ret_pct":    flt(_safe_div(listed_ret, listed_avg) * 100, 2),
        },
        "total": {
            "aum_cr":     _cr(total_aum),
            "avg_aum_cr": _cr(total_avg),
            "pct":        100.0,
            "ret_pct":    flt(_safe_div(total_ret, total_avg) * 100, 2),
        }
    }


def _build_fixed_income_panel(closing_rows):
    """Group debt rows into the foundation's standard FI hierarchy.

    Per the data model:
      new_mis1 = "Short term debt" → bucket A (Liquid MF, CP, Arbitrage)
      new_mis1 = "Long term Debt"  → bucket B (direct holdings) or
                                     bucket C (AIF) based on sub_cat

    Wireframe hierarchy:
      Short-term MF                            ┐
      Commercial Paper                          │ Short-term debt (A)
      Arbitrage Fund                           ┘
      Long-term debt (Gilt Funds)              ┐
      Other Long term M2M G Sec                 │
      Other long term M2M Others                │ Total Direct Holding (B)
      Direct HTM                                │
      Tax Free Bonds                           ┘
      AIF (C)
      Long term debt (D = B+C)
      Total Fixed Income (E = A+D)
    """
    # Maps raw sub_cat values (uppercased) → display name + bucket group.
    # Unknown sub_cats fall into 'long_term_direct' as a safe default
    # (Title-cased) so they're not silently dropped.

    # Short-term sub_cats (when new_mis1 = "Short term debt")
    SHORT_TERM_DISPLAY = {
        "LIQUID MF":        "Short-term MF (Liquid)",
        "SHORT-TERM MF":    "Short-term MF",
        "SHORT TERM MF":    "Short-term MF",
        "CP":               "Commercial Paper",
        "COMMERCIAL PAPER": "Commercial Paper",
        "ARBITRAGE FUND":   "Arbitrage Fund",
    }

    # Long-term direct holding sub_cats (when new_mis1 = "Long term Debt"
    # AND sub_cat ≠ AIF). These all roll up into bucket (B).
    LONG_TERM_DIRECT_DISPLAY = {
        "MF":                          "Long-term MF (Gilt Funds)",
        "LONG-TERM MF":                "Long-term MF (Gilt Funds)",
        "LONG-TERM MF (GILT FUNDS)":   "Long-term MF (Gilt Funds)",
        "GILT FUNDS":                  "Long-term MF (Gilt Funds)",
        "DIRECT M2M - GSEC":           "Other Long-term · M2M GSEC",
        "DIRECT M2M GSEC":             "Other Long-term · M2M GSEC",
        "M2M GSEC":                    "Other Long-term · M2M GSEC",
        "DIRECT M2M - CORP BONDS":     "Other Long-term · M2M Corp Bonds",
        "DIRECT M2M CORP BONDS":       "Other Long-term · M2M Corp Bonds",
        "M2M OTHERS":                  "Other Long-term · M2M Others",
        "OTHER LONG-TERM - M2M - OTHERS": "Other Long-term · M2M Others",
        "DIRECT HTM":                  "Direct HTM",
        "TAXFREE":                     "Tax Free Bonds",
        "TAX FREE":                    "Tax Free Bonds",
        "TAX FREE BONDS":              "Tax Free Bonds",
        "TAX FREE BONDS - HTM":        "Tax Free Bonds",
    }

    # AIF sub_cat (in either short or long term context)
    AIF_KEYS = {"AIF"}

    short_term = defaultdict(lambda: {"aum": 0.0, "avg_aum": 0.0, "ret": 0.0})
    long_term_direct = defaultdict(lambda: {"aum": 0.0, "avg_aum": 0.0, "ret": 0.0})
    aif = {"aum": 0.0, "avg_aum": 0.0, "ret": 0.0}

    # Raw sub_cat values feeding each display bucket (for drilldown)
    st_raw = defaultdict(set)
    lt_raw = defaultdict(set)
    aif_raw = set()

    for r in closing_rows:
        # Skip equity rows entirely — only debt asset classes here
        mis = _norm(r.get("new_mis1"))
        if not mis or mis.startswith("EQUITY"):
            continue

        sub = _norm(r.get("sub_cat"))
        sub_original = (r.get("sub_cat") or "").strip()

        # Decision logic:
        #  1. AIF sub_cat → bucket (C), regardless of short/long term
        #  2. new_mis1 = "Short term debt" → bucket (A)
        #  3. Otherwise → bucket (B) Long-term direct
        if sub in AIF_KEYS:
            bucket = aif
            if sub_original:
                aif_raw.add(sub_original)
        elif "SHORT" in mis and "DEBT" in mis:
            display_name = SHORT_TERM_DISPLAY.get(sub, sub.title() if sub else "Other Short-term")
            bucket = short_term[display_name]
            if sub_original:
                st_raw[display_name].add(sub_original)
        else:
            # Long term Debt (or anything not explicitly short-term)
            display_name = LONG_TERM_DIRECT_DISPLAY.get(sub, sub.title() if sub else "Other Long-term")
            bucket = long_term_direct[display_name]
            if sub_original:
                lt_raw[display_name].add(sub_original)

        bucket["aum"] += flt(r.get("closing_value") or 0)
        bucket["avg_aum"] += flt(r.get("avg_investment") or 0)
        bucket["ret"] += flt(r.get("pre_tax_return") or 0)

    # Compute hierarchy totals
    a_total = {
        "aum":     sum(b["aum"] for b in short_term.values()),
        "avg_aum": sum(b["avg_aum"] for b in short_term.values()),
        "ret":     sum(b["ret"] for b in short_term.values()),
    }
    b_total = {
        "aum":     sum(b["aum"] for b in long_term_direct.values()),
        "avg_aum": sum(b["avg_aum"] for b in long_term_direct.values()),
        "ret":     sum(b["ret"] for b in long_term_direct.values()),
    }
    d_total = {
        "aum":     b_total["aum"] + aif["aum"],
        "avg_aum": b_total["avg_aum"] + aif["avg_aum"],
        "ret":     b_total["ret"] + aif["ret"],
    }
    e_total = {
        "aum":     a_total["aum"] + d_total["aum"],
        "avg_aum": a_total["avg_aum"] + d_total["avg_aum"],
        "ret":     a_total["ret"] + d_total["ret"],
    }

    fi_total = e_total["aum"] or 1

    # Aggregate raw sub_cat sets for the subtotal/total rows
    a_raw = set().union(*st_raw.values()) if st_raw else set()
    b_raw = set().union(*lt_raw.values()) if lt_raw else set()
    c_raw = set(aif_raw)
    d_raw = b_raw | c_raw
    e_raw = a_raw | d_raw

    def _row(name, bucket, level=0, drill_values=None):
        row = {
            "name":     name,
            "aum_cr":   _cr(bucket["aum"]),
            "avg_aum_cr": _cr(bucket["avg_aum"]),
            "pct":      flt((bucket["aum"] / fi_total) * 100, 2),
            "ret_pct":  flt(_safe_div(bucket["ret"], bucket["avg_aum"]) * 100, 2),
            "level":    level,  # 0=detail, 1=subtotal, 2=total
        }
        # Drilldown by raw sub_cat values (empty list disables the click)
        row["drill"] = {
            "field": "sub_cat",
            "values": sorted(drill_values) if drill_values else [],
        }
        return row

    rows = []

    # Short-term details (alphabetical except keep known order)
    ST_ORDER = ["Short-term MF (Liquid)", "Short-term MF", "Commercial Paper", "Arbitrage Fund"]
    for name in ST_ORDER:
        if name in short_term:
            rows.append(_row(name, short_term[name], 0, st_raw.get(name)))
    for name in sorted(short_term.keys()):
        if name not in ST_ORDER:
            rows.append(_row(name, short_term[name], 0, st_raw.get(name)))
    rows.append(_row("Short-term debt (A)", a_total, 1, a_raw))

    # Long-term direct details — preserve wireframe order
    LT_ORDER = [
        "Long-term MF (Gilt Funds)",
        "Other Long-term · M2M GSEC",
        "Other Long-term · M2M Corp Bonds",
        "Other Long-term · M2M Others",
        "Direct HTM",
        "Tax Free Bonds",
    ]
    for name in LT_ORDER:
        if name in long_term_direct:
            rows.append(_row(name, long_term_direct[name], 0, lt_raw.get(name)))
    # Any unmapped long-term buckets fall through alphabetically
    for name in sorted(long_term_direct.keys()):
        if name not in LT_ORDER:
            rows.append(_row(name, long_term_direct[name], 0, lt_raw.get(name)))

    rows.append(_row("Total Direct Holding (B)", b_total, 1, b_raw))
    rows.append(_row("AIF (C)", aif, 0, c_raw))
    rows.append(_row("Long term debt (D = B+C)", d_total, 1, d_raw))

    return {
        "rows": rows,
        "total": _row("Total Fixed Income (E = A+D)", e_total, 2, e_raw),
    }


def _build_credit_rating_panel(closing_rows):
    """Group rated debt closing rows by `credit_rating` field.

    Falls back to "AAA" if unrated — adjust this default to match how
    your foundation's policy treats unrated debt.
    """
    DEFAULT_RATING = "AAA"
    DISPLAY_ORDER = ["AAA", "AA+", "AA", "A+", "A", "BBB", "Other"]

    closing_by_rating = defaultdict(float)
    avg_by_rating = defaultdict(float)

    for r in closing_rows:
        # Skip equity rows — credit rating only applies to debt
        if _norm(r.get("new_mis1")).startswith("EQUITY"):
            continue

        raw = (r.get("credit_rating") or DEFAULT_RATING).strip().upper()
        # Normalize common variants
        if raw in ("UNRATED", "NR", "", "NONE"):
            raw = DEFAULT_RATING

        closing_by_rating[raw] += flt(r.get("closing_value") or 0)
        avg_by_rating[raw] += flt(r.get("avg_investment") or 0)

    total_closing = sum(closing_by_rating.values()) or 1
    total_avg = sum(avg_by_rating.values()) or 1

    # Build rows in display order, append unknowns at the end
    seen = set()
    rows = []
    for name in DISPLAY_ORDER:
        if name in closing_by_rating:
            rows.append({
                "name":         name,
                "aum_cr":       _cr(closing_by_rating[name]),
                "closing_pct":  flt((closing_by_rating[name] / total_closing) * 100, 2),
                "ytd_pct":      flt((avg_by_rating[name] / total_avg) * 100, 2),
            })
            seen.add(name)

    for name in sorted(closing_by_rating.keys()):
        if name not in seen:
            rows.append({
                "name":         name,
                "aum_cr":       _cr(closing_by_rating[name]),
                "closing_pct":  flt((closing_by_rating[name] / total_closing) * 100, 2),
                "ytd_pct":      flt((avg_by_rating[name] / total_avg) * 100, 2),
            })

    return {
        "rows": rows,
        "total": {
            "aum_cr":       _cr(total_closing),
            "closing_pct":  100.0,
            "ytd_pct":      100.0,
        }
    }


# ----------------------------------------------------------------------
# Public API
# ----------------------------------------------------------------------
@frappe.whitelist()
def get_mis_summary(start_date=None, end_date=None,
                    category=None, entity=None,
                    type=None, new_mis=None,
                    sub_cat=None, fund_name=None,
                    bypass_cache=0):
    """Return MIS dashboard data for the period [start_date, end_date].

    The dashboard treats end_date as the "as of" reporting date and
    start_date as the period beginning (typically fiscal-year start).

    All six filters (category, entity, type, new_mis, sub_cat, fund_name)
    are honoured so the MIS Summary view matches the Performance view's
    filter selection. Pass nothing (or empty) to see the whole portfolio.
    """
    # Permission gate
    if not frappe.has_permission("Transactions", "read"):
        frappe.throw("Not permitted to view MIS data.")

    start_date = getdate(start_date) if start_date else None
    end_date = getdate(end_date) if end_date else None
    if not start_date or not end_date:
        frappe.throw("Both start_date and end_date are required.")

    # Normalize all multiselect filters (handles JSON strings, comma
    # lists, single values, or arrays — same as get_transaction_totals)
    category_list  = _normalize_multiselect(category)
    entity_list    = _normalize_multiselect(entity)
    type_list      = _normalize_multiselect(type)
    new_mis_list   = _normalize_multiselect(new_mis)
    sub_cat_list   = _normalize_multiselect(sub_cat)
    fund_name_list = _normalize_multiselect(fund_name)

    # Cache lookup — key must include every filter so each combination
    # gets its own cached entry
    cache_key = _cache_key(
        "summary",
        start_date, end_date,
        category_list, entity_list, type_list,
        new_mis_list, sub_cat_list, fund_name_list,
    )
    if not int(bypass_cache or 0):
        cached = frappe.cache().get_value(cache_key)
        if cached is not None:
            return cached

    # Run the underlying report — single source of truth for all numbers.
    # Forward all six filters so every panel (Portfolio Mix, Entity Mix,
    # Equity Exposure, Non-Equity Exposure) reflects the active selection.
    filters = {
        "start_date": start_date,
        "end_date":   end_date,
        "show_closing_only": 0,
        "category":   category_list,
        "entity":     entity_list,
        "type":       type_list,
        "new_mis":    new_mis_list,
        "sub_cat":    sub_cat_list,
        "fund_name":  fund_name_list,
    }
    columns, data = execute(filters)

    closing_rows = _collect_closing_rows(data)

    # Also pull the grand-total row for the headline numbers — it's the
    # most reliable source because the report computed it consistently.
    total_row = next((r for r in data if r.get("isin") == "TOTAL"), {})

    asset_class_panel = _build_asset_class_panel(closing_rows, start_date, end_date)
    entity_mix_panel  = _build_entity_mix_panel(closing_rows)
    market_cap_panel  = _build_market_cap_panel(closing_rows)
    equity_panel      = _build_equity_instrument_panel(closing_rows)
    fi_panel          = _build_fixed_income_panel(closing_rows)
    credit_panel      = _build_credit_rating_panel(closing_rows)

    # Compose response. Note we keep market_cap and credit_rating in the
    # response for backward compatibility, but the new 4-panel UI doesn't
    # use them.
    result = {
        "meta": {
            "start_date":  start_date.isoformat(),
            "end_date":    end_date.isoformat(),
            "row_count":   len(closing_rows),
            "currency":    "INR",
            "unit":        "Cr",
        },
        "headline": {
            "total_aum_cr":      _cr(total_row.get("closing_value")),
            "total_avg_aum_cr":  _cr(total_row.get("avg_investment")),
            "annualized_pct":    asset_class_panel["total"]["annualized_pct"],
            "benchmark_pct":     asset_class_panel["total"]["benchmark_pct"],
            "alpha_bps":         asset_class_panel["total"]["alpha_bps"],
            "asset_class_count": len(asset_class_panel["rows"]),
        },
        "asset_classes":     asset_class_panel,
        "entity_mix":        entity_mix_panel,
        "market_cap":        market_cap_panel,
        "equity_instrument": equity_panel,
        "fixed_income":      fi_panel,
        "credit_rating":     credit_panel,
    }

    frappe.cache().set_value(cache_key, result, expires_in_sec=CACHE_TTL_SECONDS)
    return result


@frappe.whitelist()
def clear_mis_cache():
    """Manual cache flush — wire to a 'Refresh' button or doc events."""
    if not frappe.has_permission("Transactions", "write"):
        frappe.throw("Not permitted.")
    cache = frappe.cache()
    try:
        cache.delete_keys(f"{CACHE_NAMESPACE}:")
    except AttributeError:
        cache.delete_value(f"{CACHE_NAMESPACE}:*")
    return {"ok": True}