import os

import frappe
from frappe.tests import IntegrationTestCase
from frappe.utils import get_files_path
from frappe.utils.file_manager import save_file

from endowments.endowments.cashflow_utils.bank_statement_matching import (
	_banks_for_rows,
	get_bank_accounts_by_number,
	read_statement_rows,
	resolve_bank,
	start_bank_statement_import,
)

HEADER = "Value Date,Account Number,Account Name,Transaction Amount,Narrative\n"


def _bank(code, account_number):
	return (
		frappe.get_doc(
			{
				"doctype": "Cashflow Bank",
				"bank_code": code,
				"bank_name": code,
				"account_number": account_number,
				"active": 1,
			}
		)
		.insert(ignore_permissions=True)
		.name
	)


class TestBankPerRow(IntegrationTestCase):
	@classmethod
	def setUpClass(cls):
		super().setUpClass()  # rolled back with the class
		cls.full = _bank("_T BSM Full", "77120089008")
		cls.masked = _bank("_T BSM Masked", "XXXX6690")

	def setUp(self):
		self.files = []

	def tearDown(self):
		# File rows roll back with the class, but Frappe removes the copy on
		# disk only after a commit, which tests never do - delete it here.
		# save_file can leave a copy under the requested name as well as the
		# File's own (hashed) name, so remove both.
		for f, requested in self.files:
			for path in {f.get_full_path(), get_files_path(requested, is_private=1)}:
				if os.path.exists(path):
					os.remove(path)

	def _csv(self, body, header=HEADER):
		requested = f"_t_bsm_{frappe.generate_hash(length=6)}.csv"
		f = save_file(requested, (header + body).encode(), "Cashflow Bank", self.full, is_private=1)
		self.files.append((f, requested))
		return f.file_url

	def test_exact_and_masked_numbers_resolve(self):
		accounts = get_bank_accounts_by_number()
		self.assertEqual(resolve_bank("77120089008", accounts), self.full)
		self.assertEqual(resolve_bank("88526690", accounts), self.masked)  # ends with the masked digits
		self.assertEqual(resolve_bank(77120089008.0, accounts), self.full)  # Excel float, no stray 0
		self.assertIsNone(resolve_bank("", accounts))
		self.assertIsNone(resolve_bank("11112222", accounts))

	def test_two_banks_matching_one_row_is_not_guessed(self):
		accounts = {"6690": "A", "526690": "B"}
		self.assertIsNone(resolve_bank("88526690", accounts))

	def test_rows_from_a_mixed_file_get_their_own_bank(self):
		url = self._csv(
			"08/31/2026,77120089008,AZIM PREMJI TRUST,100,X\n" "08/31/2026,88526690,PRAZIM,-50,Y\n"
		)
		banks, unmatched = _banks_for_rows(read_statement_rows(url), get_bank_accounts_by_number())
		self.assertEqual(banks, [self.full, self.masked])
		self.assertEqual(unmatched, {})

	def test_unknown_account_stops_the_import(self):
		url = self._csv(
			"08/31/2026,77120089008,AZIM PREMJI TRUST,100,X\n" "08/31/2026,11112222,UNKNOWN TRUST,-50,Y\n"
		)
		before = frappe.db.count("Bank Statement Import")
		with self.assertRaises(frappe.ValidationError) as ctx:
			start_bank_statement_import(url)
		self.assertIn("11112222", str(ctx.exception))
		self.assertEqual(frappe.db.count("Bank Statement Import"), before)

	def test_file_without_account_column_is_refused(self):
		url = self._csv("08/31/2026,100,X\n", header="Value Date,Transaction Amount,Narrative\n")
		with self.assertRaises(frappe.ValidationError) as ctx:
			start_bank_statement_import(url)
		self.assertIn("Account Number", str(ctx.exception))


class TestBulkTemplate(IntegrationTestCase):
	def test_template_round_trips_through_the_bulk_reader(self):
		from io import BytesIO

		import openpyxl

		from endowments.endowments.cashflow_utils.bank_statement_matching import (
			BULK_HEADER_MAP,
			BULK_TEMPLATE_SHEET,
			_read_bulk_rows,
			download_bulk_template,
		)

		download_bulk_template()
		wb = openpyxl.load_workbook(BytesIO(frappe.response["filecontent"]))
		self.assertEqual(wb.sheetnames[0], BULK_TEMPLATE_SHEET)
		header = [c.value for c in wb[BULK_TEMPLATE_SHEET][1]]
		self.assertTrue(all(h.lower() in BULK_HEADER_MAP for h in header), header)

		# Fill the data sheet with the Example sheet's two rows, as a user would.
		for row in wb["Example"].iter_rows(min_row=2, max_row=3, values_only=True):
			wb[BULK_TEMPLATE_SHEET].append(list(row))
		buf = BytesIO()
		wb.save(buf)
		requested = f"_t_bsm_{frappe.generate_hash(length=6)}.xlsx"
		f = save_file(requested, buf.getvalue(), "Bank Statement Import", "_t", is_private=1)
		try:
			rows = _read_bulk_rows(f.file_url)
		finally:
			for path in {f.get_full_path(), get_files_path(requested, is_private=1)}:
				if os.path.exists(path):
					os.remove(path)

		self.assertEqual(len(rows), 2)  # Example sheet itself is not read
		self.assertEqual(rows[0]["bank"], "1 - CITI APT")
		self.assertEqual(rows[0]["date"], "2021-01-11")
		self.assertEqual(rows[1]["debit_amt"], -3920904000)
		self.assertEqual(rows[1]["isin"], "INE261F14HJ8")
		self.assertEqual(rows[1]["sub_cat"], "CP")
