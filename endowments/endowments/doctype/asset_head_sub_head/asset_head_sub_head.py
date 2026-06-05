import frappe
from frappe.model.document import Document


class AssetHeadSubHead(Document):
	def validate(self):
		# Skip duplicate check during fixture import / migrate sync
		if frappe.flags.in_import or frappe.flags.in_migrate:
			return

		existing = frappe.db.get_value(
			'Asset Head Sub Head',
			{'asset_head': self.asset_head, 'sub_head': self.sub_head, 'name': ('!=', self.name)},
			'name'
		)
		if existing:
			ah_name = frappe.db.get_value('Asset Head', self.asset_head, 'asset_name') or self.asset_head
			sh_name = frappe.db.get_value('Sub Head',   self.sub_head,   'name1')      or self.sub_head
			frappe.throw(
				f"The combination <b>{ah_name}</b> → <b>{sh_name}</b> already exists in Asset Head Sub Head."
			)
