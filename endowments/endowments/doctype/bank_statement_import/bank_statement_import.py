import frappe
from frappe.model.document import Document


class BankStatementImport(Document):
	def before_insert(self):
		if not self.imported_by:
			self.imported_by = frappe.session.user
