# Copyright (c) 2025, apf and Contributors
# See license.txt

import frappe
from frappe.tests import IntegrationTestCase

from endowments.endowments.doctype.transactions.transactions import get_related_transactions

ISIN = "TESTREL0000001"


class TestTransactions(IntegrationTestCase):
	def _txn(self, ttype, amount, isin=ISIN, entity="TEST ENTITY"):
		return frappe.get_doc(
			{
				"doctype": "Transactions",
				"isin": isin,
				"entity": entity,
				"fund_name": "Test Related Fund",
				"transaction_type": ttype,
				"transaction_date": "2026-01-15",
				"total_cost": abs(amount),
				"value_at_cost": amount,
				"quantity": 1,
			}
		).insert()

	def test_related_transactions_grouped_by_isin_and_entity(self):
		buy = self._txn("Buy", -1000)
		self._txn("Buy", -500)
		self._txn("Sell", 1200)
		self._txn("Expenses", -50)
		self._txn("Buy", -999, entity="OTHER ENTITY")  # same ISIN, other entity: excluded
		self._txn("Buy", -999, isin="TESTREL0000002")  # other ISIN: excluded

		data = get_related_transactions(buy.name)
		self.assertEqual(data["basis"], "isin")
		self.assertEqual(data["holding"]["isin"], ISIN)
		self.assertEqual(data["count"], 4)
		by_type = {s["type"]: s for s in data["by_type"]}
		self.assertEqual(by_type["Buy"]["count"], 2)
		self.assertEqual(by_type["Buy"]["total_cost"], 1500)
		self.assertEqual(by_type["Sell"]["value_at_cost"], 1200)
		self.assertEqual(by_type["Expenses"]["count"], 1)
		self.assertEqual(data["net_value_at_cost"], -350)

	def test_no_isin_falls_back_to_new_mis_and_sub_cat(self):
		def cat_txn(ttype, amount, sub_cat="TEST FT from HDFC"):
			return frappe.get_doc(
				{
					"doctype": "Transactions",
					"isin": "NA",
					"entity": "TEST ENTITY",
					"new_mis": "TEST Interbank",
					"sub_cat": sub_cat,
					"transaction_type": ttype,
					"transaction_date": "2026-01-15",
					"total_cost": abs(amount),
					"value_at_cost": amount,
				}
			).insert()

		first = cat_txn("Buy", -100)
		cat_txn("Sell", 100)
		cat_txn("Sell", 999, sub_cat="TEST FT to HDFC")  # other sub category: excluded

		data = get_related_transactions(first.name)
		self.assertEqual(data["basis"], "category")
		self.assertEqual(data["holding"]["sub_cat"], "TEST FT from HDFC")
		self.assertEqual(data["count"], 2)
		self.assertEqual({s["type"] for s in data["by_type"]}, {"Buy", "Sell"})

	def test_no_isin_and_no_category_returns_no_holding(self):
		txn = self._txn("Expenses", -10, isin="NA")
		self.assertIsNone(get_related_transactions(txn.name)["holding"])

	def test_requires_read_permission(self):
		txn = self._txn("Buy", -10)
		user = "no-txn-read@test.local"
		if not frappe.db.exists("User", user):
			frappe.get_doc(
				{"doctype": "User", "email": user, "first_name": "NoRead", "send_welcome_email": 0}
			).insert()
		frappe.set_user(user)
		try:
			with self.assertRaises(frappe.PermissionError):
				get_related_transactions(txn.name)
		finally:
			frappe.set_user("Administrator")

	def test_current_record_always_in_recent_list(self):
		# Own ISIN: test data isn't rolled back between tests in this class.
		old = self._txn("Buy", -1, isin="TESTREL0000003")
		old.db_set("transaction_date", "2020-01-01")
		for _ in range(17):
			self._txn("Sell", 1, isin="TESTREL0000003")  # newer rows push the old one out of the latest 15
		recent = get_related_transactions(old.name)["recent"]
		self.assertEqual(len(recent), 15)
		self.assertIn(str(old.name), [str(r.name) for r in recent])

	def test_filter_options_list_existing_values(self):
		from endowments.endowments.doctype.transactions.transactions import get_filter_options

		self._txn("Buy", -10, isin="TESTREL0000004", entity="TEST OPT ENTITY")
		options = get_filter_options()
		self.assertIn("TEST OPT ENTITY", options["entity"])
		self.assertIn("Buy", options["transaction_type"])
		self.assertNotIn("", options["entity"])

	def test_filter_options_require_read_permission(self):
		from endowments.endowments.doctype.transactions.transactions import get_filter_options

		user = "no-txn-read@test.local"
		if not frappe.db.exists("User", user):
			frappe.get_doc(
				{"doctype": "User", "email": user, "first_name": "NoRead", "send_welcome_email": 0}
			).insert()
		frappe.set_user(user)
		try:
			with self.assertRaises(frappe.PermissionError):
				get_filter_options()
		finally:
			frappe.set_user("Administrator")


class TestUnitCost(IntegrationTestCase):
	def _new(self, quantity, total_cost, unit_cost=None):
		return frappe.get_doc(
			{
				"doctype": "Transactions",
				"isin": "_T_UC_ISIN",
				"entity": "TEST ENTITY",
				"transaction_type": "Buy",
				"transaction_date": "2026-08-31",
				"quantity": quantity,
				"total_cost": total_cost,
				"unit_cost": unit_cost,
			}
		).insert(ignore_permissions=True)

	def test_new_record_gets_total_cost_over_quantity(self):
		doc = self._new(500, 1_000_000, unit_cost=99)  # an entered value is replaced
		self.assertAlmostEqual(doc.unit_cost, 2000)

	def test_no_quantity_leaves_unit_cost_alone(self):
		doc = self._new(0, 1_000_000)
		self.assertFalse(doc.unit_cost)

	def test_existing_market_price_kept_until_numbers_change(self):
		doc = self._new(1000, 1_007_869_068.49)
		# An imported bond quoted per 100 of face value, not cost / quantity.
		frappe.db.set_value("Transactions", doc.name, "unit_cost", 100.7634)
		doc = frappe.get_doc("Transactions", doc.name)
		doc.fund_name = "Renamed"
		doc.save(ignore_permissions=True)
		self.assertAlmostEqual(doc.unit_cost, 100.7634)
		doc.quantity = 2000
		doc.save(ignore_permissions=True)
		self.assertAlmostEqual(doc.unit_cost, 1_007_869_068.49 / 2000)
