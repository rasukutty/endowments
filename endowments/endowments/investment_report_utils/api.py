"""Whitelisted methods behind the Investment Analysis page
(/app/investment-analysis). Long work (reading PDFs, writing the narrative)
runs in background jobs and reports progress over realtime events:
  investment_extraction_progress  - per-document extraction
  investment_report_progress      - report generation
"""

import json
import time
from typing import ClassVar

import frappe
from frappe import _
from frappe.utils import cint, now_datetime

from endowments.endowments.investment_report_utils import analysis, charts, extraction, narrative


def _check(doctype="Investment Report", ptype="read"):
	if not frappe.has_permission(doctype, ptype):
		frappe.throw(_("Not permitted"), frappe.PermissionError)


def _as_list(value):
	if not value:
		return []
	if isinstance(value, str):
		value = json.loads(value)
	return [v for v in value if v]


# ---------------------------------------------------------------------------
# Filters & documents
# ---------------------------------------------------------------------------


@frappe.whitelist()
def get_filter_options(financial_year=None):
	_check("Fund Document")
	years = frappe.db.sql_list(
		"""select distinct financial_year from `tabFund Document`
		where ifnull(financial_year, '') != '' order by financial_year desc"""
	)
	fund_filter = {"financial_year": financial_year} if financial_year else {}
	funds = frappe.get_all(
		"Fund Document", filters=fund_filter, pluck="fund_name", distinct=True, order_by="fund_name asc"
	)
	return {
		"financial_years": years,
		"quarters": ["Q1", "Q2", "Q3", "Q4"],
		"fund_statuses": ["Existing", "Pipeline", "All"],
		"funds": sorted({f for f in funds if f}),
	}


@frappe.whitelist()
def get_documents(financial_year, quarter=None, fund_status=None, funds=None):
	_check("Fund Document")
	docs = analysis.get_period_documents(financial_year, quarter or None, fund_status, _as_list(funds))
	for d in docs:
		d.pop("extracted_json", None)
	return docs


# ---------------------------------------------------------------------------
# Extraction
# ---------------------------------------------------------------------------


@frappe.whitelist()
def extract_documents(names, force=0):
	_check("Document Extraction", "write")
	names = _as_list(names)
	if not names:
		frappe.throw(_("Select at least one document."))
	# Create the rows now so the page immediately shows them as queued.
	for n in names:
		extraction.get_or_create_extraction(n)
	frappe.enqueue(
		"endowments.endowments.investment_report_utils.api.extract_documents_job",
		queue="long",
		timeout=60 * 60,
		names=names,
		force=cint(force),
		user=frappe.session.user,
	)
	return {"queued": len(names)}


def extract_documents_job(names, force=0, user=None):
	total, done = len(names), {"n": 0}

	def on_done(name, status):
		done["n"] += 1
		frappe.publish_realtime(
			"investment_extraction_progress",
			{"fund_document": name, "status": status, "done": done["n"], "total": total},
			user=user,
		)

	extraction.extract_many(names, force=bool(force), on_done=on_done)


@frappe.whitelist()
def extraction_counts():
	"""Sidebar badge in the Investments portal: documents the AI has read
	that nobody has verified yet."""
	if not frappe.has_permission("Document Extraction", "read"):
		return {"to_verify": 0, "failed": 0}
	return {
		"to_verify": frappe.db.count("Document Extraction", {"status": "Extracted"}),
		"failed": frappe.db.count("Document Extraction", {"status": "Failed"}),
	}


@frappe.whitelist()
def get_extraction(fund_document):
	_check("Document Extraction")
	if not frappe.db.exists("Document Extraction", fund_document):
		return None
	doc = frappe.get_doc("Document Extraction", fund_document)
	fd = (
		frappe.db.get_value("Fund Document", fund_document, ["file", "original_filename"], as_dict=True) or {}
	)
	return {
		"name": doc.name,
		"status": doc.status,
		"fund_name": doc.fund_name,
		"category": doc.category,
		"extracted_json": doc.extracted_json,
		"error": doc.error,
		"model": doc.model,
		"verified_by": doc.verified_by,
		"verified_on": doc.verified_on,
		"cost_usd": doc.cost_usd,
		"file": fd.get("file"),
		"filename": fd.get("original_filename"),
	}


@frappe.whitelist()
def save_extraction(fund_document, extracted_json, verify=0):
	_check("Document Extraction", "write")
	doc = frappe.get_doc("Document Extraction", fund_document)
	try:
		parsed = json.loads(extracted_json)
	except ValueError as e:
		frappe.throw(_("Invalid JSON: {0}").format(e))
	doc.extracted_json = json.dumps(parsed, indent=2, ensure_ascii=False)
	doc.status = "Verified" if cint(verify) else "Extracted"
	doc.save()
	return doc.status


# ---------------------------------------------------------------------------
# Reports
# ---------------------------------------------------------------------------


@frappe.whitelist()
def create_report(
	financial_year, quarter=None, fund_status="Existing", funds=None, meeting_date=None, report_title=None
):
	_check("Investment Report", "create")
	period = f"{financial_year} {quarter}" if quarter else f"{financial_year}"
	doc = frappe.get_doc(
		{
			"doctype": "Investment Report",
			"report_title": report_title or f"Investment Review - {period}",
			"financial_year": financial_year,
			"quarter": quarter or "",
			"fund_status": fund_status or "Existing",
			"funds": json.dumps(_as_list(funds)) if _as_list(funds) else "",
			"meeting_date": meeting_date or None,
			"status": "Draft",
		}
	)
	doc.insert()
	_enqueue_generation(doc)
	return doc.name


@frappe.whitelist()
def regenerate_report(name, narrative_only=0):
	doc = frappe.get_doc("Investment Report", name)
	doc.check_permission("write")
	if doc.status == "Approved":
		frappe.throw(_("Approved reports cannot be regenerated. Create a new report."))
	_enqueue_generation(doc, narrative_only=cint(narrative_only))
	return name


def _enqueue_generation(doc, narrative_only=0):
	doc.db_set(
		{
			"status": "Generating",
			"progress": "Queued",
			"error": None,
			"progress_log": ProgressLog.initial_json(narrative_only),
		}
	)
	frappe.db.commit()
	frappe.enqueue(
		"endowments.endowments.investment_report_utils.api.generate_report_job",
		queue="long",
		timeout=2 * 60 * 60,
		name=doc.name,
		narrative_only=narrative_only,
		user=frappe.session.user,
		enqueue_after_commit=True,
	)


class ProgressLog:
	"""Step-by-step log of one generation run. Saved on the report (so the page
	can show it after a refresh) and pushed live over realtime on every change.

	Steps: find -> read (one entry per document) -> calculate -> write -> done.
	Each step/document: status queued | running | done | failed | skipped,
	plus a detail line, start/end times (epoch seconds) and AI cost.
	"""

	STEPS: ClassVar = [
		("find", "Find source documents"),
		("read", "Read documents with AI"),
		("calculate", "Calculate figures"),
		("write", "Write commentary"),
		("done", "Report ready"),
	]

	def __init__(self, name, user, narrative_only=False):
		self.name, self.user = name, user
		self.log = {
			"started": time.time(),
			"narrative_only": bool(narrative_only),
			"steps": [
				{"key": k, "label": l, "status": "queued", "detail": "", "started": None, "ended": None}
				for k, l in self.STEPS
			],
			"documents": [],
		}

	@classmethod
	def initial_json(cls, narrative_only=False):
		return json.dumps(cls(None, None, narrative_only).log)

	def _step(self, key):
		return next(s for s in self.log["steps"] if s["key"] == key)

	def start(self, key, detail=""):
		st = self._step(key)
		st.update(status="running", detail=detail, started=time.time(), ended=None)
		self.save()

	def finish(self, key, detail=None, status="done"):
		st = self._step(key)
		st["status"] = status
		st["ended"] = time.time()
		if st["started"] is None:
			st["started"] = st["ended"]
		if detail is not None:
			st["detail"] = detail
		self.save()

	def fail_running(self, error):
		for st in self.log["steps"]:
			if st["status"] == "running":
				st.update(status="failed", detail=error[:300], ended=time.time())
				break
		self.save()

	def set_documents(self, docs, todo):
		self.log["documents"] = [
			{
				"name": d.name,
				"fund": d.fund_name or "-",
				"category": d.category or "",
				"file": d.original_filename or "",
				"status": "queued" if d.name in todo else "cached",
				"detail": "" if d.name in todo else "Already read earlier - reused",
				"started": None,
				"ended": None,
				"cost": None,
			}
			for d in docs
		]

	def doc(self, name, **kw):
		for d in self.log["documents"]:
			if d["name"] == name:
				d.update(kw)
		self.save()

	def pct(self):
		weights = {"find": 5, "read": 65, "calculate": 10, "write": 18, "done": 2}
		total = 0.0
		for st in self.log["steps"]:
			w = weights[st["key"]]
			if st["status"] in ("done", "skipped"):
				total += w
			elif st["status"] == "running" and st["key"] == "read":
				docs = [d for d in self.log["documents"] if d["status"] != "cached"]
				finished = sum(1 for d in docs if d["status"] in ("done", "failed"))
				total += w * (finished / len(docs) if docs else 1)
			elif st["status"] == "running":
				total += w * 0.3
		return int(total)

	def save(self):
		if not self.name:
			return
		running = next((s for s in self.log["steps"] if s["status"] == "running"), None)
		message = running["label"] if running else ""
		frappe.db.set_value(
			"Investment Report",
			self.name,
			{"progress_log": json.dumps(self.log, default=str), "progress": message},
			update_modified=False,
		)
		frappe.db.commit()
		frappe.publish_realtime(
			"investment_report_progress",
			{"report": self.name, "log": self.log, "pct": self.pct(), "message": message},
			user=self.user,
		)


def generate_report_job(name, narrative_only=0, user=None):
	doc = frappe.get_doc("Investment Report", name)
	log = ProgressLog(name, user, narrative_only)
	settings = frappe.get_single("Investment AI Settings")
	try:
		funds = _as_list(doc.funds)
		if not narrative_only:
			log.start("find", "Looking in the Document Management System...")
			docs = analysis.get_period_documents(
				doc.financial_year, doc.quarter or None, doc.fund_status, funds
			)
			if not docs:
				frappe.throw(_("No Fund Documents found for this period and scope."))
			todo = [d.name for d in docs if d.extraction_status not in ("Extracted", "Verified")]
			log.set_documents(docs, todo)
			log.finish(
				"find",
				_("{0} documents across {1} funds - {2} to read, {3} already read").format(
					len(docs), len({d.fund_name for d in docs}), len(todo), len(docs) - len(todo)
				),
			)

			if todo:
				workers = cint(settings.parallel_reads) or 4
				log.start(
					"read",
					_("Using {0} - reading {1} at a time").format(
						settings.extraction_model, min(workers, len(todo))
					),
				)
				counter = {"started": 0, "failed": 0}

				def on_start(fd):
					counter["started"] += 1
					log.doc(
						fd,
						status="running",
						started=time.time(),
						detail=_("Reading ({0} of {1})...").format(counter["started"], len(todo)),
					)

				def on_done(fd, status):
					row = (
						frappe.db.get_value("Document Extraction", fd, ["cost_usd", "error"], as_dict=True)
						or {}
					)
					ok = status in ("Extracted", "Verified")
					counter["failed"] += 0 if ok else 1
					log.doc(
						fd,
						status="done" if ok else "failed",
						ended=time.time(),
						cost=row.get("cost_usd"),
						detail=_("Figures extracted")
						if ok
						else (row.get("error") or _("Could not be read"))[:200],
					)

				extraction.extract_many(todo, workers=workers, on_start=on_start, on_done=on_done)
				failed = counter["failed"]
				log.finish(
					"read",
					_("{0} read, {1} failed").format(len(todo) - failed, failed)
					if failed
					else _("{0} documents read").format(len(todo)),
				)
			else:
				log.finish(
					"read", _("Nothing new to read - all documents were read earlier"), status="skipped"
				)

			log.start("calculate", _("Totals, TVPI / DPI, transactions, allocation..."))
			snapshot = analysis.build_snapshot(
				doc.financial_year, doc.quarter or None, doc.fund_status, funds
			)
			log.finish(
				"calculate",
				_("{0} funds, {1} transactions, {2} warnings").format(
					len(snapshot["funds"]), len(snapshot["transactions"]), len(snapshot["warnings"])
				),
			)
		else:
			snapshot = json.loads(doc.snapshot_json or "{}")
			if not snapshot:
				frappe.throw(_("No figures yet - run a full generation first."))
			for key in ("find", "read", "calculate"):
				log.finish(key, _("Using the saved figures"), status="skipped")

		log.start("write", _("Using {0} - usually takes 30-90 seconds").format(settings.narrative_model))
		text = narrative.generate_narrative(snapshot)
		log.finish(
			"write",
			_("Summary, highlights, concerns, {0} fund notes, discussion points").format(
				len(text.get("fund_notes") or [])
			),
		)

		doc.reload()
		doc.snapshot_json = json.dumps(snapshot, indent=1, default=str, ensure_ascii=False)
		doc.narrative_json = json.dumps(text, indent=1, ensure_ascii=False)
		doc.documents_used = snapshot["coverage"]["documents"]
		doc.generated_on = now_datetime()
		doc.status = "Ready"
		doc.error = None
		doc.save(ignore_permissions=True)
		frappe.db.commit()
		log.finish("done", _("Total time {0}s").format(int(time.time() - log.log["started"])))
		frappe.publish_realtime(
			"investment_report_progress", {"report": name, "done": 1, "log": log.log, "pct": 100}, user=user
		)
	except Exception as e:
		frappe.db.rollback()
		frappe.log_error(frappe.get_traceback(), f"Investment Report generation failed: {name}")
		frappe.db.set_value("Investment Report", name, {"status": "Failed", "error": str(e)[:1000]})
		log.fail_running(str(e))
		frappe.publish_realtime(
			"investment_report_progress", {"report": name, "failed": 1, "log": log.log, "pct": 100}, user=user
		)


@frappe.whitelist()
def list_reports(limit=20):
	_check()
	return frappe.get_all(
		"Investment Report",
		fields=[
			"name",
			"report_title",
			"financial_year",
			"quarter",
			"fund_status",
			"status",
			"meeting_date",
			"generated_on",
			"approved_by",
			"documents_used",
			"modified",
		],
		order_by="modified desc",
		limit_page_length=cint(limit) or 20,
	)


@frappe.whitelist()
def get_report(name):
	doc = frappe.get_doc("Investment Report", name)
	doc.check_permission("read")
	snapshot = analysis.enrich_snapshot(json.loads(doc.snapshot_json)) if doc.snapshot_json else None
	return {
		"name": doc.name,
		"report_title": doc.report_title,
		"financial_year": doc.financial_year,
		"quarter": doc.quarter,
		"fund_status": doc.fund_status,
		"meeting_date": doc.meeting_date,
		"status": doc.status,
		"progress": doc.progress,
		"error": doc.error,
		"progress_log": json.loads(doc.progress_log) if doc.progress_log else None,
		"generated_on": doc.generated_on,
		"approved_by": doc.approved_by,
		"approved_on": doc.approved_on,
		"report_pdf": doc.report_pdf,
		"snapshot": snapshot,
		"narrative": json.loads(doc.narrative_json) if doc.narrative_json else None,
		"charts": charts.build_charts(snapshot) if snapshot else {},
	}


@frappe.whitelist()
def update_narrative(name, narrative_json):
	doc = frappe.get_doc("Investment Report", name)
	doc.check_permission("write")
	if doc.status == "Approved":
		frappe.throw(_("Approved reports cannot be edited."))
	doc.narrative_json = json.dumps(json.loads(narrative_json), indent=1, ensure_ascii=False)
	doc.save()
	return "ok"


@frappe.whitelist()
def approve_report(name):
	doc = frappe.get_doc("Investment Report", name)
	doc.check_permission("write")
	if doc.status != "Ready":
		frappe.throw(_("Only a report in Ready status can be approved."))
	doc.status = "Approved"
	doc.approved_by = frappe.session.user
	doc.approved_on = now_datetime()
	doc.save()

	# Keep the exact PDF the committee saw, attached to the report.
	from frappe.utils.file_manager import save_file

	from endowments.endowments.investment_report_utils.pdf import render_pdf

	saved = save_file(f"{doc.name}.pdf", render_pdf(doc.name), "Investment Report", doc.name, is_private=1)
	doc.db_set("report_pdf", saved.file_url)
	return saved.file_url


@frappe.whitelist()
def download_pdf(name):
	frappe.get_doc("Investment Report", name).check_permission("read")
	from endowments.endowments.investment_report_utils.pdf import render_pdf

	frappe.local.response.filename = f"{name}.pdf"
	frappe.local.response.filecontent = render_pdf(name)
	frappe.local.response.type = "download"


@frappe.whitelist()
def preview_pdf(name):
	"""Show the report PDF inside the browser (inline) instead of downloading.
	Always rendered fresh in the current design. For an approved report the
	figures and commentary are frozen at approval, so the content is identical
	to what was approved; the PDF saved at approval stays attached to the record."""
	frappe.get_doc("Investment Report", name).check_permission("read")
	from endowments.endowments.investment_report_utils.pdf import render_pdf

	frappe.local.response.filename = f"{name}.pdf"
	frappe.local.response.filecontent = render_pdf(name)
	frappe.local.response.type = "pdf"
