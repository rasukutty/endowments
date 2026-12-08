"""
Daily Bloomberg -> Frappe `mutual fund prices` sync.

Runs on the PC where the Bloomberg Terminal is installed and LOGGED IN
(BLPAPI only talks to the local Terminal on localhost:8194).

Flow:
  1. Ask Frappe which tickers to fetch           (get_bloomberg_tickers)
  2. Fetch daily PX_LAST from Bloomberg          (HistoricalDataRequest)
  3. Send the prices to Frappe (no duplicates)   (upsert_mutual_fund_prices)

Setup on the Terminal PC (once):
    pip install blpapi requests
    set FRAPPE_URL=https://endowments.frappe.cloud
    set FRAPPE_API_KEY=xxxxxxxx
    set FRAPPE_API_SECRET=xxxxxxxx

Usage:
    python bloomberg_mf_sync.py                       # last 7 days (daily run)
    python bloomberg_mf_sync.py --days 30             # last 30 days
    python bloomberg_mf_sync.py --start 2024-01-01 --end 2024-12-31   # backfill
    python bloomberg_mf_sync.py --dry-run             # fetch only, write CSV, don't upload
    python bloomberg_mf_sync.py --tickers "SENSEXT Index" "ABC IN Equity" --dry-run

Re-running is safe: existing (date, ticker) rows are updated only if the
price changed, so a 7-day window also fills any days the PC was off.
"""

import argparse
import csv
import datetime as dt
import logging
import os
import sys

import requests

FIELD = "PX_LAST"
TICKERS_PER_REQUEST = 50
UPLOAD_BATCH = 2000
BLOOMBERG_TIMEOUT_MS = 30000

LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "logs")
os.makedirs(LOG_DIR, exist_ok=True)
logging.basicConfig(
	level=logging.INFO,
	format="%(asctime)s %(levelname)s %(message)s",
	handlers=[
		logging.FileHandler(os.path.join(LOG_DIR, "bloomberg_mf_sync.log"), encoding="utf-8"),
		logging.StreamHandler(sys.stdout),
	],
)
log = logging.getLogger("bloomberg_mf_sync")


# ── Frappe REST client ────────────────────────────────────────────────────
class Frappe:
	def __init__(self):
		self.url = (os.environ.get("FRAPPE_URL") or "").rstrip("/")
		key, secret = os.environ.get("FRAPPE_API_KEY"), os.environ.get("FRAPPE_API_SECRET")
		if not (self.url and key and secret):
			raise SystemExit("Set FRAPPE_URL, FRAPPE_API_KEY and FRAPPE_API_SECRET environment variables")
		self.s = requests.Session()
		self.s.headers["Authorization"] = f"token {key}:{secret}"

	def _call(self, verb, method, **kw):
		r = self.s.request(
			verb, f"{self.url}/api/method/endowments.utils.bloomberg_prices.{method}", timeout=300, **kw
		)
		if not r.ok:
			raise RuntimeError(f"Frappe {method} failed: HTTP {r.status_code} {r.text[:500]}")
		return r.json()["message"]

	def tickers(self):
		return [t["ticker"] for t in self._call("GET", "get_bloomberg_tickers")]

	def upsert(self, rows):
		return self._call("POST", "upsert_mutual_fund_prices", json={"rows": rows})


# ── Bloomberg fetch (guide sections 8 & 9) ────────────────────────────────
def fetch_history(tickers, start, end):
	"""Return list of {date, fund_name, price}; logs bad tickers instead of failing."""
	import blpapi

	session = blpapi.Session()  # defaults to localhost:8194
	if not session.start():
		raise RuntimeError("Bloomberg session failed to start - is the Terminal running and logged in?")
	try:
		if not session.openService("//blp/refdata"):
			raise RuntimeError("Could not open //blp/refdata (Terminal may still be loading)")
		service = session.getService("//blp/refdata")

		rows, bad = [], []
		for i in range(0, len(tickers), TICKERS_PER_REQUEST):
			chunk = tickers[i : i + TICKERS_PER_REQUEST]
			req = service.createRequest("HistoricalDataRequest")
			for t in chunk:
				req.getElement("securities").appendValue(t)
			req.getElement("fields").appendValue(FIELD)
			req.set("startDate", start.strftime("%Y%m%d"))
			req.set("endDate", end.strftime("%Y%m%d"))
			req.set("periodicitySelection", "DAILY")
			session.sendRequest(req)

			while True:
				event = session.nextEvent(BLOOMBERG_TIMEOUT_MS)
				if event.eventType() == blpapi.Event.TIMEOUT:
					raise RuntimeError("Bloomberg response timed out")
				for msg in event:
					if msg.hasElement("responseError"):
						raise RuntimeError(f"Bloomberg request error: {msg.getElement('responseError')}")
					if not msg.hasElement("securityData"):
						continue
					sd = msg.getElement("securityData")  # one security per message for historical
					ticker = sd.getElementAsString("security")
					if sd.hasElement("securityError"):
						bad.append(ticker)
						continue
					fd = sd.getElement("fieldData")
					for j in range(fd.numValues()):
						point = fd.getValueAsElement(j)
						if not point.hasElement(FIELD):
							continue
						d = point.getElementAsDatetime("date")
						rows.append(
							{
								"date": dt.date(d.year, d.month, d.day).isoformat(),
								"fund_name": ticker,
								"price": point.getElementAsFloat(FIELD),
							}
						)
				if event.eventType() == blpapi.Event.RESPONSE:
					break
	finally:
		session.stop()

	if bad:
		log.warning("Invalid/unknown Bloomberg tickers (%d): %s", len(bad), ", ".join(bad))
	return rows


def main():
	p = argparse.ArgumentParser(
		description="Sync daily PX_LAST from Bloomberg into Frappe 'mutual fund prices'"
	)
	p.add_argument("--days", type=int, default=7, help="look-back window in days (default 7)")
	p.add_argument("--start", type=dt.date.fromisoformat, help="start date YYYY-MM-DD (overrides --days)")
	p.add_argument("--end", type=dt.date.fromisoformat, default=dt.date.today(), help="end date YYYY-MM-DD")
	p.add_argument("--tickers", nargs="+", help="fetch only these tickers instead of asking Frappe")
	p.add_argument("--dry-run", action="store_true", help="don't upload; write fetched prices to a CSV")
	a = p.parse_args()

	start = a.start or (a.end - dt.timedelta(days=a.days))
	frappe = None if (a.dry_run and a.tickers) else Frappe()
	tickers = a.tickers or frappe.tickers()
	log.info("Fetching %s for %d tickers, %s to %s", FIELD, len(tickers), start, a.end)

	rows = fetch_history(tickers, start, a.end)
	log.info("Fetched %d price rows", len(rows))

	if a.dry_run:
		out = os.path.join(LOG_DIR, f"bloomberg_prices_{dt.datetime.now():%Y%m%d_%H%M%S}.csv")
		with open(out, "w", newline="", encoding="utf-8") as f:
			w = csv.DictWriter(f, fieldnames=["date", "fund_name", "price"])
			w.writeheader()
			w.writerows(rows)
		log.info("Dry run - written to %s (nothing uploaded)", out)
		return

	totals = {"inserted": 0, "updated": 0, "unchanged": 0, "errors": 0}
	for i in range(0, len(rows), UPLOAD_BATCH):
		res = frappe.upsert(rows[i : i + UPLOAD_BATCH])
		for k in ("inserted", "updated", "unchanged"):
			totals[k] += res[k]
		totals["errors"] += len(res["errors"])
		for e in res["errors"]:
			log.warning("Row rejected by Frappe: %s", e)
	log.info("Upload done: %s", totals)


if __name__ == "__main__":
	try:
		main()
	except Exception:
		log.exception("Sync failed")
		sys.exit(1)
