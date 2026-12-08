import frappe
from frappe.tests import IntegrationTestCase

from endowments.endowments.cashflow_utils.transaction_sync import (
	preview_transaction_legs,
	push_cashflow_rows_to_transaction,
)
from endowments.patches.v1_0 import (
	copy_cashflow_pushes_to_transactions,
	fill_tax_rates_on_pushed_transactions,
	set_asset_group_on_pushed_transactions,
	set_transaction_type_from_cashflow_category,
)

BANK_CODE = "TEST-SYNC-BANK"
BANK_NO_ACCOUNT = "TEST-SYNC-BANK-NOACCT"
ACCOUNT = "TEST Bank Account"
ENTITY = "TEST ENTITY"
FIELDS = [
	"transaction_type",
	"transaction_category",
	"value_at_cost",
	"total_cost",
	"isin",
	"new_mis",
	"entity",
]


class TestTransactionSync(IntegrationTestCase):
	"""push_cashflow_rows_to_transaction() commits, so every record made here
	is deleted again in cleanup instead of relying on the test rollback."""

	def setUp(self):
		frappe.set_user("Administrator")
		for code, account in ((BANK_CODE, ACCOUNT), (BANK_NO_ACCOUNT, None)):
			if not frappe.db.exists("Cashflow Bank", code):
				frappe.get_doc(
					{
						"doctype": "Cashflow Bank",
						"bank_code": code,
						"bank_name": code,
						"account_name": account,
						"entity": ENTITY if account else None,
					}
				).insert()
		self.addCleanup(self._cleanup)

	def _cleanup(self):
		names = frappe.get_all(
			"Cashflow", filters={"bank": ["in", [BANK_CODE, BANK_NO_ACCOUNT]]}, pluck="name"
		)
		# Only ever delete Transactions linked to this test's own Cashflow rows.
		# (Never filter with an empty "in" list: Frappe treats [""] as also
		# matching blank/NULL references, i.e. every imported Transaction.)
		if names:
			for dt in ("Transactions", "Transaction"):
				for t in frappe.get_all(dt, filters={"cashflow_reference": ["in", names]}, pluck="name"):
					frappe.delete_doc(dt, t, force=True)
		for n in names:
			frappe.delete_doc("Cashflow", n, force=True)
		for code in (BANK_CODE, BANK_NO_ACCOUNT):
			if frappe.db.exists("Cashflow Bank", code):
				frappe.delete_doc("Cashflow Bank", code, force=True)
		frappe.db.commit()

	def _cashflow(self, category, money_in=True, bank=BANK_CODE, amount=1000):
		# Bank statement convention: credit (positive) = money in, debit (negative) = money out.
		return frappe.get_doc(
			{
				"doctype": "Cashflow",
				"bank": bank,
				"date": "2026-08-31",
				"particulars": f"Test {category} row",
				"credit_amt": amount if money_in else 0,
				"debit_amt": 0 if money_in else -amount,
				"isin": "TESTISIN0001",
				"fund_name": "Test Fund",
				"new_mis": "Equity",
				"sub_cat": "AIF",
				"transaction_category": category,
			}
		).insert()

	def _legs(self, cf):
		rows = frappe.get_all("Transactions", filters={"cashflow_reference": cf.name}, fields=FIELDS)
		bank = [r for r in rows if r.new_mis == "Bank"]
		security = [r for r in rows if r.new_mis != "Bank"]
		return rows, (bank[0] if bank else None), (security[0] if security else None)

	def test_buy_money_in_creates_bank_buy_and_security_sell(self):
		cf = self._cashflow("Buy", money_in=True)
		result = push_cashflow_rows_to_transaction([cf.name])
		self.assertEqual((result["created"], result["transactions_created"]), (1, 2))

		rows, bank, security = self._legs(cf)
		self.assertEqual(len(rows), 2)
		self.assertEqual(
			(bank.isin, bank.entity, bank.transaction_type, bank.value_at_cost),
			(ACCOUNT, ENTITY, "Buy", -1000),
		)
		self.assertEqual(
			(security.isin, security.transaction_type, security.value_at_cost), ("TESTISIN0001", "Sell", 1000)
		)
		self.assertEqual(bank.total_cost, security.total_cost)
		self.assertEqual(frappe.db.get_value("Cashflow", cf.name, "pushed_to_transaction"), 1)

	def test_sell_money_out_creates_bank_sell_and_security_buy(self):
		cf = self._cashflow("Sell", money_in=False)
		push_cashflow_rows_to_transaction([cf.name])
		rows, bank, security = self._legs(cf)
		self.assertEqual(len(rows), 2)
		self.assertEqual((bank.transaction_type, bank.value_at_cost), ("Sell", 1000))
		self.assertEqual((security.transaction_type, security.value_at_cost), ("Buy", -1000))

	def test_interest_creates_bank_buy_and_zero_cost_interest(self):
		cf = self._cashflow("Interest", money_in=True)
		push_cashflow_rows_to_transaction([cf.name])
		rows, bank, security = self._legs(cf)
		self.assertEqual(len(rows), 2)
		self.assertEqual((bank.transaction_type, bank.value_at_cost), ("Buy", -1000))
		self.assertEqual(
			(security.transaction_type, security.value_at_cost, security.total_cost), ("Interest", 0, 1000)
		)

	def test_expenses_create_one_bank_leg(self):
		cf = self._cashflow("Expenses and Taxes", money_in=False)
		result = push_cashflow_rows_to_transaction([cf.name])
		self.assertEqual(result["transactions_created"], 1)
		rows, bank, security = self._legs(cf)
		self.assertEqual(len(rows), 1)
		self.assertIsNone(security)
		self.assertEqual((bank.isin, bank.transaction_type, bank.value_at_cost), (ACCOUNT, "Expenses", 1000))
		self.assertEqual(bank.transaction_category, "Expenses and Taxes")  # original wording kept

	def test_taxes_maps_to_tds(self):
		cf = self._cashflow("Taxes", money_in=False)
		push_cashflow_rows_to_transaction([cf.name])
		_rows, _bank, security = self._legs(cf)
		self.assertEqual((security.transaction_type, security.transaction_category), ("TDS", "Taxes"))

	def test_blank_category_is_worked_out_from_the_cash(self):
		money_in = self._cashflow("", money_in=True)
		money_out = self._cashflow("", money_in=False)
		expense = self._cashflow("", money_in=False)
		frappe.db.set_value("Cashflow", expense.name, "new_mis", "Expenses")
		interest = self._cashflow("", money_in=True)
		frappe.db.set_value(
			"Cashflow",
			interest.name,
			"particulars",
			"IINE020B07HN3 A/C 8030510106 000000000008.46 INTR49622504474",
		)

		preview = {
			r["name"]: r
			for r in preview_transaction_legs(
				names=[money_in.name, money_out.name, expense.name, interest.name]
			)["rows"]
		}
		self.assertTrue(all(r["note"] and not r["issue"] for r in preview.values()))

		result = push_cashflow_rows_to_transaction(
			[money_in.name, money_out.name, expense.name, interest.name]
		)
		self.assertEqual((result["created"], result["transactions_created"]), (4, 7))
		_r, bank, security = self._legs(money_in)
		self.assertEqual((bank.transaction_type, security.transaction_type), ("Buy", "Sell"))
		_r, bank, security = self._legs(money_out)
		self.assertEqual((bank.transaction_type, security.transaction_type), ("Sell", "Buy"))
		rows, bank, security = self._legs(expense)
		self.assertEqual((len(rows), bank.transaction_type), (1, "Expenses"))
		_r, bank, security = self._legs(interest)
		self.assertEqual(
			(bank.transaction_type, security.transaction_type, security.value_at_cost), ("Buy", "Interest", 0)
		)

	def test_blank_category_expense_with_money_in_waits_for_review(self):
		cf = self._cashflow("", money_in=True)
		frappe.db.set_value("Cashflow", cf.name, "new_mis", "Expenses")
		result = push_cashflow_rows_to_transaction([cf.name])
		self.assertEqual(result["incomplete"], 1)
		self.assertIn("check the classification", result["incomplete_rows"][0]["issue"])
		self.assertFalse(frappe.db.exists("Transactions", {"cashflow_reference": cf.name}))

	def test_related_panel_shows_the_pair_from_the_same_cashflow_row(self):
		from endowments.endowments.doctype.transactions.transactions import get_related_transactions

		cf = self._cashflow("Buy", money_in=True)
		other = self._cashflow("Buy", money_in=True)  # same bank account, different Cashflow row
		push_cashflow_rows_to_transaction([cf.name, other.name])
		_rows, bank, _security = self._legs(cf)
		bank_name = frappe.get_value(
			"Transactions", {"cashflow_reference": cf.name, "new_mis": "Bank"}, "name"
		)

		entry = get_related_transactions(bank_name)["cashflow_entry"]
		self.assertEqual(entry["cashflow"]["name"], cf.name)
		self.assertEqual([l["side"] for l in entry["legs"]], ["Investment", "Bank account"])
		self.assertEqual([l["transaction_type"] for l in entry["legs"]], ["Sell", "Buy"])

	def test_push_sets_asset_group_from_new_mis(self):
		equity = self._cashflow("Buy", money_in=True)  # helper classifies as New MIS "Equity"
		other = self._cashflow("Buy", money_in=True)
		frappe.db.set_value("Cashflow", other.name, "new_mis", "Interbank")  # not in the mapping
		push_cashflow_rows_to_transaction([equity.name, other.name])
		_r, bank, security = self._legs(equity)
		self.assertEqual(
			frappe.db.get_value(
				"Transactions", {"cashflow_reference": equity.name, "new_mis": "Equity"}, "new_mis1"
			),
			"Equity",
		)
		self.assertEqual(
			frappe.db.get_value(
				"Transactions", {"cashflow_reference": equity.name, "new_mis": "Bank"}, "new_mis1"
			),
			"Short term debt",
		)
		self.assertFalse(
			frappe.db.get_value(
				"Transactions", {"cashflow_reference": other.name, "new_mis": "Interbank"}, "new_mis1"
			)
		)

	def test_asset_group_patch_fills_blank_only(self):
		cf = self._cashflow("Buy", money_in=True)
		push_cashflow_rows_to_transaction([cf.name])
		txn = frappe.get_value("Transactions", {"cashflow_reference": cf.name, "new_mis": "Equity"}, "name")
		frappe.db.set_value("Transactions", txn, "new_mis1", "")
		set_asset_group_on_pushed_transactions.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "new_mis1"), "Equity")
		frappe.db.set_value("Transactions", txn, "new_mis1", "Long term Debt")  # set by hand: kept
		set_asset_group_on_pushed_transactions.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "new_mis1"), "Long term Debt")

	def _history(self, new_mis, sub_cat, isin, rates, entity=ENTITY):
		f = ("security_tax_rate", "entity_rate", "income_tax_rate", "gain_tax_rate", "entity_max_tax_rate")
		doc = frappe.get_doc(
			{
				"doctype": "Transactions",
				"isin": isin,
				"entity": entity,
				"new_mis": new_mis,
				"sub_cat": sub_cat,
				"transaction_date": "2025-01-01",
				"transaction_type": "Buy",
				**dict(zip(f, rates, strict=False)),
			}
		).insert()
		self.addCleanup(lambda: frappe.delete_doc("Transactions", doc.name, force=True) or frappe.db.commit())
		return doc

	def test_push_fills_tax_rates_from_history(self):
		# Same New MIS + Sub Cat + Entity, different security -> the group's rates.
		self._history("Equity", "AIF", "TESTOTHERISIN", ("0.11", "0.12", "0.13", "0.14", "0.15"))
		# The bank account's own history.
		self._history("Bank", "CP", ACCOUNT, ("0.21", "0.22", "0.23", "0.24", "0.25"))
		frappe.db.commit()
		cf = self._cashflow("Buy", money_in=True)
		push_cashflow_rows_to_transaction([cf.name])
		inv = frappe.db.get_value(
			"Transactions",
			{"cashflow_reference": cf.name, "new_mis": "Equity"},
			["security_tax_rate", "gain_tax_rate", "entity_max_tax_rate"],
			as_dict=True,
		)
		bank = frappe.db.get_value(
			"Transactions",
			{"cashflow_reference": cf.name, "new_mis": "Bank"},
			["security_tax_rate", "income_tax_rate"],
			as_dict=True,
		)
		self.assertEqual(
			(inv.security_tax_rate, inv.gain_tax_rate, inv.entity_max_tax_rate), ("0.11", "0.14", "0.15")
		)
		self.assertEqual((bank.security_tax_rate, bank.income_tax_rate), ("0.21", "0.23"))

	def test_same_isin_rates_win_and_patch_fills_blanks(self):
		self._history("Equity", "AIF", "TESTOTHERISIN", ("0.11", "0.12", "0.13", "0.14", "0.15"))
		self._history(
			"Equity", "AIF", "TESTISIN0001", ("0.31", "0.32", "0.33", "0.34", "0.35")
		)  # this security
		frappe.db.commit()
		cf = self._cashflow("Buy", money_in=True)
		push_cashflow_rows_to_transaction([cf.name])
		txn = frappe.db.get_value(
			"Transactions", {"cashflow_reference": cf.name, "new_mis": "Equity"}, "name"
		)
		self.assertEqual(frappe.db.get_value("Transactions", txn, "gain_tax_rate"), "0.34")
		frappe.db.set_value("Transactions", txn, {"gain_tax_rate": "", "income_tax_rate": "0.99"})
		fill_tax_rates_on_pushed_transactions.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "gain_tax_rate"), "0.34")
		self.assertEqual(
			frappe.db.get_value("Transactions", txn, "income_tax_rate"), "0.99"
		)  # never overwritten

	def test_missing_bank_account_creates_nothing(self):
		cf = self._cashflow("Buy", money_in=True, bank=BANK_NO_ACCOUNT)
		result = push_cashflow_rows_to_transaction([cf.name])
		self.assertEqual((result["created"], result["incomplete"]), (0, 1))
		self.assertFalse(frappe.db.exists("Transactions", {"cashflow_reference": cf.name}))
		self.assertEqual(frappe.db.get_value("Cashflow", cf.name, "pushed_to_transaction"), 0)

	def test_category_against_cash_direction_creates_nothing(self):
		cf = self._cashflow("Buy", money_in=False)  # Buy should be money in
		result = push_cashflow_rows_to_transaction([cf.name])
		self.assertEqual(result["incomplete"], 1)
		self.assertIn("check the category", result["incomplete_rows"][0]["issue"])
		self.assertFalse(frappe.db.exists("Transactions", {"cashflow_reference": cf.name}))

	def test_preview_matches_what_push_creates(self):
		rows = [
			self._cashflow("Buy", True),
			self._cashflow("Expenses", False),
			self._cashflow("Sell", True),
			self._cashflow("Buy", True, bank=BANK_NO_ACCOUNT),
		]
		names = [r.name for r in rows]
		preview = preview_transaction_legs(names=names, page_length=50)
		self.assertEqual(
			preview["summary"], {"rows": 4, "transactions": 3, "two_legs": 1, "one_leg": 1, "with_issue": 2}
		)
		self.assertEqual(preview["missing_bank_accounts"], [BANK_NO_ACCOUNT])
		self.assertFalse(
			frappe.db.exists("Transactions", {"cashflow_reference": ["in", names]})
		)  # preview writes nothing

		push_cashflow_rows_to_transaction(names)
		for row in preview["rows"]:
			created = sorted(
				(r.transaction_type, r.value_at_cost)
				for r in frappe.get_all(
					"Transactions", filters={"cashflow_reference": row["name"]}, fields=FIELDS
				)
			)
			expected = (
				[]
				if row["issue"]
				else sorted((l["transaction_type"], l["value_at_cost"]) for l in row["legs"])
			)
			self.assertEqual(created, expected)

	def test_preview_requires_read_permission(self):
		user = "no-cf-read@test.local"
		if not frappe.db.exists("User", user):
			frappe.get_doc(
				{"doctype": "User", "email": user, "first_name": "NoRead", "send_welcome_email": 0}
			).insert()
		frappe.set_user(user)
		try:
			with self.assertRaises(frappe.PermissionError):
				preview_transaction_legs(names=["CF-00001"])
		finally:
			frappe.set_user("Administrator")
			frappe.delete_doc("User", user, force=True)

	def test_patch_maps_expenses_and_taxes_on_pushed_rows(self):
		cf = self._cashflow("Expenses and Taxes", money_in=False)
		push_cashflow_rows_to_transaction([cf.name])
		txn = frappe.get_value("Transactions", {"cashflow_reference": cf.name}, "name")

		# Pushed before the mapping: blank type, and an older push that stored the raw wording.
		frappe.db.set_value("Transactions", txn, "transaction_type", "")
		set_transaction_type_from_cashflow_category.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "transaction_type"), "Expenses")

		frappe.db.set_value("Transactions", txn, "transaction_type", "Expenses and Taxes")
		set_transaction_type_from_cashflow_category.execute()
		set_transaction_type_from_cashflow_category.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "transaction_type"), "Expenses")
		self.assertEqual(
			frappe.db.get_value("Transactions", txn, "transaction_category"), "Expenses and Taxes"
		)

	def test_patch_backfills_blank_transaction_type_and_is_rerunnable(self):
		cf = self._cashflow("Interest", money_in=True)
		push_cashflow_rows_to_transaction([cf.name])
		txn = frappe.get_value(
			"Transactions", {"cashflow_reference": cf.name, "new_mis": ["!=", "Bank"]}, "name"
		)

		# A row pushed before the fix: type and category both blank on the Transaction.
		frappe.db.set_value("Transactions", txn, {"transaction_type": "", "transaction_category": ""})
		set_transaction_type_from_cashflow_category.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "transaction_type"), "Interest")
		self.assertEqual(frappe.db.get_value("Transactions", txn, "transaction_category"), "Interest")

		# A value entered by hand is never overwritten, and a second run is a no-op.
		frappe.db.set_value("Transactions", txn, "transaction_type", "Sell")
		set_transaction_type_from_cashflow_category.execute()
		set_transaction_type_from_cashflow_category.execute()
		self.assertEqual(frappe.db.get_value("Transactions", txn, "transaction_type"), "Sell")

	def test_copy_patch_moves_old_pushes_into_transactions_once(self):
		# A row pushed before the switch: it only exists in the old Transaction doctype.
		cf = self._cashflow("Expenses and Taxes", money_in=False)
		frappe.get_doc(
			{
				"doctype": "Transaction",
				"cashflow_reference": cf.name,
				"transaction_category": "Expenses and Taxes",
				"new_mis": "Equity",
				"sub_cat": "AIF",
				"transaction_date": "2026-08-31",
				"value_at_cost": 1000,
			}
		).insert()

		copy_cashflow_pushes_to_transactions.execute()
		copy_cashflow_pushes_to_transactions.execute()  # second run must not duplicate

		rows = frappe.get_all(
			"Transactions",
			filters={"cashflow_reference": cf.name},
			fields=["transaction_type", "transaction_category", "value_at_cost"],
		)
		self.assertEqual(len(rows), 1)
		self.assertEqual(rows[0].transaction_type, "Expenses")
		self.assertEqual(rows[0].transaction_category, "Expenses and Taxes")
		self.assertEqual(rows[0].value_at_cost, 1000)
		# The original is left in place.
		self.assertTrue(frappe.db.exists("Transaction", {"cashflow_reference": cf.name}))
