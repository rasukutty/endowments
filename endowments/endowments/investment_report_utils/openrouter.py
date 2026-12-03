"""Thin OpenRouter client (OpenAI-compatible chat completions API).

Every call is logged to Investment AI Settings usage counters so the team can
see what the reports cost.
"""

import base64
import json
import re

import frappe
import requests

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


def get_settings():
	settings = frappe.get_single("Investment AI Settings")
	if not settings.enabled:
		frappe.throw("Investment AI is disabled in Investment AI Settings.")
	api_key = settings.get_password("openrouter_api_key", raise_exception=False)
	if not api_key:
		frappe.throw("Set the OpenRouter API Key in Investment AI Settings first.")
	return settings, api_key


def pdf_part(filename, pdf_bytes):
	"""Content part that sends a PDF to the model (Gemini reads PDFs natively)."""
	b64 = base64.b64encode(pdf_bytes).decode()
	return {"type": "file", "file": {"filename": filename, "file_data": f"data:application/pdf;base64,{b64}"}}


def build_request(model, system_prompt, user_content, temperature=0.1, reasoning_effort=None):
	"""Everything that needs the database (settings, API key) - call on the
	main thread. The returned dict can be sent from any thread with send()."""
	settings, api_key = get_settings()
	payload = {
		"model": model,
		"temperature": temperature,
		"response_format": {"type": "json_object"},
		"messages": [
			{"role": "system", "content": system_prompt},
			{"role": "user", "content": user_content},
		],
		"usage": {"include": True},
	}
	if reasoning_effort and reasoning_effort != "default":
		# Gemini "thinks" before answering by default - ~5x the tokens and time.
		# Copying figures out of a statement doesn't need it.
		payload["reasoning"] = {"effort": reasoning_effort}
	if settings.deny_data_collection:
		payload["provider"] = {"data_collection": "deny"}
	return {
		"model": model,
		"headers": {
			"Authorization": f"Bearer {api_key}",
			"Content-Type": "application/json",
			"X-Title": "Endowments Investment Report",
		},
		"payload": payload,
		"timeout": settings.request_timeout or 300,
	}


def send(request):
	"""Pure HTTP - no frappe calls, so it is safe to run in worker threads.
	Returns (parsed_json, usage)."""
	resp = requests.post(
		OPENROUTER_URL, headers=request["headers"], json=request["payload"], timeout=request["timeout"]
	)
	if resp.status_code != 200:
		raise Exception(_friendly_error(resp.status_code, resp.text, request["model"]))
	body = resp.json()
	if body.get("error"):
		raise Exception(f"OpenRouter error: {body['error']}")
	try:
		text = body["choices"][0]["message"]["content"] or ""
	except (KeyError, IndexError):
		raise Exception(f"Unexpected OpenRouter response: {str(body)[:500]}")
	return parse_json(text), body.get("usage") or {}


def chat_json(model, system_prompt, user_content, temperature=0.1, reasoning_effort=None):
	"""Call the model and return (parsed_json, usage). Main thread only."""
	result, usage = send(build_request(model, system_prompt, user_content, temperature, reasoning_effort))
	record_usage(usage)
	return result, usage


def parse_json(text):
	"""Models sometimes wrap JSON in ```json fences or add a sentence - strip that."""
	text = (text or "").strip()
	fence = re.search(r"```(?:json)?\s*(.*?)```", text, re.S)
	if fence:
		text = fence.group(1).strip()
	try:
		return json.loads(text)
	except ValueError:
		start, end = text.find("{"), text.rfind("}")
		if start != -1 and end > start:
			return json.loads(text[start : end + 1])
		raise Exception(f"Model did not return valid JSON: {text[:300]}")


def record_usage(usage):
	try:
		cost = float(usage.get("cost") or 0)
		total = frappe.db.get_single_value("Investment AI Settings", "total_cost_usd") or 0
		calls = frappe.db.get_single_value("Investment AI Settings", "total_calls") or 0
		frappe.db.set_single_value(
			"Investment AI Settings", {"total_cost_usd": total + cost, "total_calls": calls + 1}
		)
	except Exception:
		frappe.log_error(frappe.get_traceback(), "Investment AI usage logging failed")


def _friendly_error(status, text, model):
	"""Turn OpenRouter's common failures into a message a user can act on."""
	low = (text or "").lower()
	if status == 404 and ("zdr" in low or "guardrail" in low or "data policy" in low):
		return (
			f"OpenRouter blocked model '{model}': your OpenRouter account privacy settings "
			"(e.g. 'ZDR endpoints only' or provider restrictions) exclude every provider for this model. "
			"Fix it at https://openrouter.ai/settings/privacy, or choose a different model in Investment AI Settings."
		)
	if status == 401:
		return "OpenRouter rejected the API key (401). Check the key in Investment AI Settings."
	if status == 402:
		return "OpenRouter says the account has insufficient credits (402). Add credits at https://openrouter.ai/settings/credits."
	if status == 404:
		return f"OpenRouter could not find model '{model}' (404). Check the model ID at https://openrouter.ai/models."
	if status == 429:
		return "OpenRouter rate limit reached (429). Wait a minute and retry."
	return f"OpenRouter error {status}: {(text or '')[:500]}"
