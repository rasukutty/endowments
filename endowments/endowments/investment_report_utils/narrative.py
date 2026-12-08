"""Step 3 of the report: Gemini writes the committee commentary from the
figures snapshot. It may quote figures but never invents or recalculates them."""

import json

import frappe

from endowments.endowments.investment_report_utils import openrouter
from endowments.endowments.investment_report_utils.analysis import compact_for_prompt

SYSTEM_PROMPT = """You write the commentary for an Investment Committee (IC) meeting pack of an Indian endowment.
The pack is mostly charts and tables; your text sits beside them, so it must be SHORT and scannable.
Committee members read it in the 5 minutes before the meeting.

Strict rules:
- Use ONLY the figures in the data provided. Quote them as given (INR amounts are already in crore - write "Rs 12.34 Cr").
- Do NOT calculate new numbers, add values, or estimate anything missing. If data is missing, say so in a few words.
- "Reported" performance comes from fund manager documents; TVPI/DPI marked calculated come from our statements.
- Each fund already has a scorecard (On track / Watch / Action needed) with reasons - stay consistent with it.
- Board tone: factual, neutral, no marketing language, no filler ("It is worth noting that...").
- Length limits are hard limits.

Return exactly this JSON:
{
  "executive_summary": "max 3 sentences - the overall position and the one thing the committee must know",
  "key_highlights": ["max 4 points, each max 18 words"],
  "key_concerns": ["max 4 points, each max 18 words"],
  "portfolio_commentary": "max 2 sentences on commitments, deployment, NAV, allocation",
  "transactions_commentary": "max 3 sentences on the period's transactions: capital called, distributions/redemptions and net cash flow (use cash_flows_by_fund), naming the funds behind the largest movements",
  "performance_commentary": "max 2 sentences: strongest and weakest funds, vs benchmark",
  "fund_notes": [{"fund_name": "exact fund name from data", "note": "max 2 sentences"}],
  "pipeline_commentary": "max 2 sentences, or empty string if no pipeline",
  "discussion_points": ["3-5 questions for the fund managers / team, each max 20 words"],
  "decisions_required": ["0-4 decisions the committee must take (approve, defer, escalate...), each max 20 words; empty list if none"]
}"""

NARRATIVE_KEYS = [
	"executive_summary",
	"key_highlights",
	"key_concerns",
	"portfolio_commentary",
	"transactions_commentary",
	"performance_commentary",
	"fund_notes",
	"pipeline_commentary",
	"discussion_points",
	"decisions_required",
]


def generate_narrative(snapshot):
	settings = frappe.get_single("Investment AI Settings")
	data = compact_for_prompt(snapshot)
	result, _usage = openrouter.chat_json(
		settings.narrative_model,
		SYSTEM_PROMPT,
		"Data for the period "
		+ data["period"]["label"]
		+ ":\n"
		+ json.dumps(data, ensure_ascii=False, default=str),
		temperature=0.3,
	)
	# Guarantee every section exists so the page/PDF never breaks on a missing key.
	for k in NARRATIVE_KEYS:
		if k not in result:
			result[k] = (
				[]
				if k
				in ("key_highlights", "key_concerns", "fund_notes", "discussion_points", "decisions_required")
				else ""
			)
	return {k: result[k] for k in NARRATIVE_KEYS}
