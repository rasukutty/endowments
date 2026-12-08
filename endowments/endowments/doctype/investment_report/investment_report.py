import frappe
from frappe.model.document import Document


class InvestmentReport(Document):
	def validate(self):
		# An approved report is the record of what the committee saw - lock it.
		before = self.get_doc_before_save()
		if before and before.status == "Approved" and not self.flags.allow_approved_edit:
			for field in ("snapshot_json", "narrative_json", "financial_year", "quarter", "funds"):
				if self.get(field) != before.get(field):
					frappe.throw(
						"This report is Approved and can no longer be changed. Create a new report instead."
					)
