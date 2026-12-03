"""Step 4: render the Investment Report as a meeting-ready PDF (wkhtmltopdf,
so the template uses tables rather than flex/grid)."""

import json

import frappe
from frappe.utils import format_date
from frappe.utils.pdf import get_pdf
from jinja2 import Undefined

from endowments.endowments.investment_report_utils import analysis, charts

TEMPLATE = "endowments/templates/investment_report/report_pdf.html"


def _inr_cr(v):
	if v is None or isinstance(v, Undefined):
		return "-"
	return "{:,.2f}".format(v / 1e7)


def _money(v, currency):
	if v is None or isinstance(v, Undefined):
		return "-"
	if (currency or "INR") == "INR":
		return _inr_cr(v)
	return "{} {:,.0f}".format(currency, v)


def _num(v, suffix="", digits=2):
	if v is None or v == "" or isinstance(v, Undefined):
		return "-"
	try:
		return "{:,.{d}f}{s}".format(float(v), d=digits, s=suffix)
	except (TypeError, ValueError):
		return str(v)


def render_html(name):
	doc = frappe.get_doc("Investment Report", name)
	snapshot = analysis.enrich_snapshot(json.loads(doc.snapshot_json or "{}"))
	if not snapshot:
		frappe.throw("This report has no data yet. Generate it first.")
	return frappe.render_template(
		TEMPLATE,
		{
			"doc": doc,
			"s": snapshot,
			"charts": charts.build_charts(snapshot),
			"n": json.loads(doc.narrative_json or "{}"),
			"largest_tx": sorted(
				[t for t in snapshot.get("transactions") or [] if t.get("type") != "Other"],
				key=lambda t: -abs(t.get("amount") or 0),
			)[:10],
			"inr_cr": _inr_cr,
			"money": _money,
			"num": _num,
			"fdate": lambda d: format_date(d) if d else "-",
		},
	)


def render_pdf(name):
	title = frappe.db.get_value("Investment Report", name, "report_title") or ""
	data = get_pdf(
		render_html(name),
		{
			"page-size": "A4",
			"margin-top": "12mm",
			"margin-bottom": "14mm",
			"margin-left": "12mm",
			"margin-right": "12mm",
			"footer-center": "Page [page] of [topage]",
			"footer-font-size": "7",
		},
	)
	return _set_title(data, f"{name} · {title}")


def _set_title(data, title):
	"""Frappe's get_pdf rebuilds the file and drops metadata - put the title
	back so PDF viewers show the report name instead of the URL."""
	import io

	from pypdf import PdfReader, PdfWriter

	writer = PdfWriter(clone_from=PdfReader(io.BytesIO(data)))
	writer.add_metadata({"/Title": title, "/Subject": "Investment Committee meeting pack"})
	out = io.BytesIO()
	writer.write(out)
	return out.getvalue()
