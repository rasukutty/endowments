import frappe
from frappe.model.document import Document


class InvestmentAISettings(Document):
	def validate(self):
		if self.max_pages is not None and self.max_pages < 1:
			frappe.throw("Max PDF Pages Sent must be at least 1")
