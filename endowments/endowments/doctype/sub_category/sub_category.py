# Copyright (c) 2025, apf and contributors
# For license information, please see license.txt

import frappe
from frappe import _
from frappe.model.document import Document


class subcategory(Document):
	def autoname(self):
		# Readable ID instead of an opaque hash - "New MIS - Label", e.g.
		# "Equity - Buy". label alone can't be the name (it repeats across
		# several different New MIS categories - "Buy"/"Sell"/"Interest" each
		# appear under 8+ of them), but the (new_mis, label) PAIR is unique
		# (enforced in validate() below), so this combination always is too.
		self.name = f"{(self.new_mis or '').strip()} - {(self.label or '').strip()}".strip(" -")

	def validate(self):
		# label is only unique WITHIN its parent New MIS - the same label
		# (e.g. "Buy") legitimately repeats under several different New MIS
		# categories, so the uniqueness check must be scoped to (new_mis,
		# label) together, not just label.
		duplicate = frappe.db.exists(
			"Sub Category",
			{
				"new_mis": self.new_mis,
				"label": self.label,
				"name": ["!=", self.name],
			},
		)
		if duplicate:
			frappe.throw(
				_('Sub Category "{0}" already exists under New MIS "{1}"').format(self.label, self.new_mis)
			)
