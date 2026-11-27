import json

import frappe
from frappe.model.document import Document
from frappe.utils import now_datetime


class DocumentExtraction(Document):
	def validate(self):
		if self.extracted_json:
			try:
				json.loads(self.extracted_json)
			except ValueError as e:
				frappe.throw(f"Extracted JSON is not valid JSON: {e}")
		# Stamp who verified the figures - the report shows this per document.
		if self.status == "Verified" and self.has_value_changed("status"):
			self.verified_by = frappe.session.user
			self.verified_on = now_datetime()
		elif self.status != "Verified":
			self.verified_by = None
			self.verified_on = None
