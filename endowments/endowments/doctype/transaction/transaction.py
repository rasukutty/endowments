# Copyright (c) 2025, apf and contributors
# For license information, please see license.txt

from frappe.model.document import Document

# Real data uses several literal "no value" placeholders in isin/fund_name
# ("0", "NA", "N/A", "NIL", ...) instead of leaving the field blank (see
# bank_statement_matching.py's _PLACEHOLDER_IDENTIFIERS, same issue there) -
# worth excluding here too so a title doesn't open with a useless "NA - ".
_PLACEHOLDER_VALUES = {"0", "NA", "N/A", "NIL", "NONE", "-", "--", "NULL"}


def _clean(value):
	value = (value or "").strip()
	return value if value and value.upper() not in _PLACEHOLDER_VALUES else None


class Transaction(Document):
	def validate(self):
		self.set_title()

	def set_title(self):
		# The name is a bare autoincrement integer - on its own it's
		# meaningless in a Link field's dropdown (e.g. the Classification
		# Rule form's "Source Transaction" field just showed "15279"). This
		# gives every Transaction a readable label instead, built from
		# whatever identifying/classification info it actually has.
		identifier = _clean(self.fund_name) or _clean(self.isin)
		classification = _clean(self.new_mis) or _clean(self.type)
		parts = [p for p in (identifier, classification, _clean(self.sub_cat)) if p]
		self.title = " - ".join(parts) or self.name or "Transaction"
