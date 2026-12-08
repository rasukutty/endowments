"""Server-side SVG charts for the Investment Committee pack.

One renderer for both the page and the PDF (wkhtmltopdf has JavaScript
disabled, so charts can't be drawn client-side there). Every chart is plain
inline SVG: thin bars (<=24px) with a 4px rounded data end and a square
baseline, hairline solid grid/axes, values labelled selectively, a legend for
two or more series, and a <title> on every mark for hover.

Colours (validated with the dataviz palette checker on a white surface):
  categorical  blue #257de0 (paid-in) · orange #f47230 (distributions) · aqua #00b894 (NAV)
  diverging    blue #257de0 (ahead / money in) <-> red #ec4647 (behind / money out)
Orange and aqua are under 3:1 contrast, so every chart that uses them prints
the values and has a table in the appendix.
"""

from html import escape

BLUE, ORANGE, AQUA, RED = "#257de0", "#f47230", "#00b894", "#ec4647"
INK, INK_2 = "#0f1b2d", "#5b6b80"
GRID, BASE, TRACK = "#e7e7e7", "#c2c2c2", "#eef1f5"
FONT = "Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif"
W = 640


def _t(text, x, y, size=12, fill=INK_2, anchor="start", weight=400):
	return (
		f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" '
		f'font-weight="{weight}" font-family="{FONT}">{escape(str(text))}</text>'
	)


def _clip(label, n=25):
	"""Shorten from the MIDDLE so the distinguishing end survives
	("Trifecta Venture Debt Fund - II" -> "Trifecta Venture…Fund - II")."""
	label = str(label or "-")
	if len(label) <= n:
		return label
	words = label.split()
	tail = words[-1]
	i = len(words) - 2
	while i > 0 and len(words[i]) + 1 + len(tail) <= (n - 1) // 2 + 2:
		tail = words[i] + " " + tail
		i -= 1
	head = ""
	for w in words[: i + 1]:
		if len(head) + len(w) + (1 if head else 0) + 1 + len(tail) > n:
			break
		head = (head + " " + w).strip()
	head = head or label[: max(n - 1 - len(tail), 3)]
	return f"{head}…{tail}"


def _hbar(x0, x1, y, h, fill, r=4):
	"""Horizontal bar, rounded only at the data end (x1)."""
	w = abs(x1 - x0)
	if w < 0.5:
		return ""
	r = min(r, w, h / 2)
	if x1 >= x0:
		d = f"M{x0:.1f},{y:.1f} H{x1 - r:.1f} Q{x1:.1f},{y:.1f} {x1:.1f},{y + r:.1f} V{y + h - r:.1f} Q{x1:.1f},{y + h:.1f} {x1 - r:.1f},{y + h:.1f} H{x0:.1f} Z"
	else:
		d = f"M{x0:.1f},{y:.1f} H{x1 + r:.1f} Q{x1:.1f},{y:.1f} {x1:.1f},{y + r:.1f} V{y + h - r:.1f} Q{x1:.1f},{y + h:.1f} {x1 + r:.1f},{y + h:.1f} H{x0:.1f} Z"
	return f'<path d="{d}" fill="{fill}"/>'


def _vbar(x, y0, y1, w, fill, r=4):
	"""Vertical column from baseline y0 to y1, rounded only at the data end."""
	h = abs(y1 - y0)
	if h < 0.5:
		return ""
	r = min(r, h, w / 2)
	if y1 <= y0:  # upwards
		d = f"M{x:.1f},{y0:.1f} V{y1 + r:.1f} Q{x:.1f},{y1:.1f} {x + r:.1f},{y1:.1f} H{x + w - r:.1f} Q{x + w:.1f},{y1:.1f} {x + w:.1f},{y1 + r:.1f} V{y0:.1f} Z"
	else:  # downwards
		d = f"M{x:.1f},{y0:.1f} V{y1 - r:.1f} Q{x:.1f},{y1:.1f} {x + r:.1f},{y1:.1f} H{x + w - r:.1f} Q{x + w:.1f},{y1:.1f} {x + w:.1f},{y1 - r:.1f} V{y0:.1f} Z"
	return f'<path d="{d}" fill="{fill}"/>'


def _svg(h, body):
	return (
		f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {h}" width="{W}" height="{h}" '
		f'role="img" class="iar-svg">{body}</svg>'
	)


def _legend(items, y=12, x=0):
	out, cx = [], x
	for label, color in items:
		out.append(f'<rect x="{cx}" y="{y - 8}" width="10" height="10" rx="2" fill="{color}"/>')
		out.append(_t(label, cx + 15, y + 1, 12, INK_2))
		cx += 15 + len(label) * 6.9 + 18
	return "".join(out)


def _nice_max(v):
	if v <= 0:
		return 1
	import math

	exp = 10 ** math.floor(math.log10(v))
	for m in (1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10):
		if v <= m * exp:
			return m * exp
	return 10 * exp


def _cr(v):
	return f"{v / 1e7:,.1f}"


# ---------------------------------------------------------------------------
# Charts
# ---------------------------------------------------------------------------


def ranked_bars(items, fmt, ref=None, ref_label=None, color=BLUE, label_w=190):
	"""One series, ranked largest first. items: [{label, value, tip}]."""
	items = [i for i in items if i.get("value") is not None]
	if not items:
		return ""
	items = sorted(items, key=lambda i: -i["value"])
	row, bar_h, top = 30, 14, 8
	vmax = max([i["value"] for i in items] + [ref or 0])
	vmax = _nice_max(vmax * 1.08)
	x0, x_end = label_w, W - 70
	scale = (x_end - x0) / vmax
	h = top + row * len(items) + 8
	out = [f'<line x1="{x0}" y1="{top - 2}" x2="{x0}" y2="{h - 6}" stroke="{BASE}" stroke-width="1"/>']
	if ref is not None:
		rx = x0 + ref * scale
		out.append(
			f'<line x1="{rx:.1f}" y1="{top - 2}" x2="{rx:.1f}" y2="{h - 6}" stroke="{INK_2}" stroke-width="1"/>'
		)
		if ref_label:
			out.append(_t(ref_label, rx + 4, h - 8, 11, INK_2))
	for idx, i in enumerate(items):
		y = top + idx * row
		by = y + (row - bar_h) / 2
		x1 = x0 + max(i["value"], 0) * scale
		tip = i.get("tip") or "{}: {}".format(i["label"], fmt(i["value"]))
		out.append(
			f'<g><title>{escape(tip)}</title><rect x="0" y="{y}" width="{W}" height="{row}" fill="transparent"/>'
		)
		out.append(_t(_clip(i["label"]), x0 - 10, by + bar_h - 3, 12.5, INK, "end"))
		out.append(_hbar(x0, x1, by, bar_h, i.get("color") or color))
		out.append(_t(fmt(i["value"]), x1 + 6, by + bar_h - 3, 12, INK, weight=600))
		out.append("</g>")
	return _svg(h, "".join(out))


def diverging_bars(items, fmt, pos_label, neg_label, label_w=190):
	"""Above/below a zero baseline (blue = ahead, red = behind)."""
	items = [i for i in items if i.get("value") is not None]
	if not items:
		return ""
	items = sorted(items, key=lambda i: -i["value"])
	row, bar_h, top = 30, 14, 26
	vmax = _nice_max(max(abs(i["value"]) for i in items) * 1.15)
	x_left, x_right = label_w + 40, W - 40
	mid = (x_left + x_right) / 2
	scale = (x_right - mid) / vmax
	h = top + row * len(items) + 8
	out = [
		_legend([(pos_label, BLUE), (neg_label, RED)], 12, label_w),
		f'<line x1="{mid:.1f}" y1="{top - 2}" x2="{mid:.1f}" y2="{h - 6}" stroke="{BASE}" stroke-width="1"/>',
	]
	for idx, i in enumerate(items):
		y = top + idx * row
		by = y + (row - bar_h) / 2
		v = i["value"]
		x1 = mid + v * scale
		out.append(
			f'<g><title>{escape(i.get("tip") or i["label"])}</title><rect x="0" y="{y}" width="{W}" height="{row}" fill="transparent"/>'
		)
		out.append(_t(_clip(i["label"]), label_w, by + bar_h - 3, 12.5, INK, "end"))
		out.append(_hbar(mid, x1, by, bar_h, BLUE if v >= 0 else RED))
		out.append(
			_t(fmt(v), x1 + (6 if v >= 0 else -6), by + bar_h - 3, 11, INK, "start" if v >= 0 else "end", 600)
		)
		out.append("</g>")
	return _svg(h, "".join(out))


def value_created(paid_in, distributions, nav):
	"""Paid-in vs total value (distributions + NAV), INR crore. Shows TVPI visually."""
	if not paid_in and not nav:
		return ""
	distributions, nav, paid_in = distributions or 0, nav or 0, paid_in or 0
	label_w, top, row, bar_h = 110, 30, 40, 22
	vmax = _nice_max(max(paid_in, distributions + nav) * 1.12)
	x0, x_end = label_w, W - 90
	scale = (x_end - x0) / vmax
	h = top + row * 2 + 26
	out = [
		_legend([("Paid in (drawn)", BLUE), ("Distributions", ORANGE), ("Current NAV", AQUA)], 12, label_w)
	]
	# gridlines + ticks
	for k in range(5):
		v = vmax * k / 4
		gx = x0 + v * scale
		out.append(
			f'<line x1="{gx:.1f}" y1="{top - 4}" x2="{gx:.1f}" y2="{top + row * 2 - 6}" stroke="{GRID if k else BASE}" stroke-width="1"/>'
		)
		out.append(_t(_cr(v), gx, top + row * 2 + 8, 11, INK_2, "middle"))
	out.append(_t("Rs crore", W - 4, top + row * 2 + 8, 11, INK_2, "end"))
	# Paid in
	y = top + (row - bar_h) / 2
	x1 = x0 + paid_in * scale
	out.append(f"<g><title>Paid in: Rs {_cr(paid_in)} Cr</title>")
	out.append(_t("Paid in", x0 - 10, y + 15, 13, INK, "end", 600))
	out.append(_hbar(x0, x1, y, bar_h, BLUE))
	out.append(_t(f"{_cr(paid_in)} Cr", x1 + 6, y + 15, 12.5, INK, weight=600) + "</g>")
	# Total value = distributions + NAV (2px surface gap between segments)
	y = top + row + (row - bar_h) / 2
	xd = x0 + distributions * scale
	xn = xd + nav * scale
	out.append(f"<g><title>Distributions Rs {_cr(distributions)} Cr + NAV Rs {_cr(nav)} Cr</title>")
	out.append(_t("Total value", x0 - 10, y + 15, 13, INK, "end", 600))
	if distributions:
		out.append(
			f'<rect x="{x0}" y="{y}" width="{max(xd - x0 - 1, 0):.1f}" height="{bar_h}" fill="{ORANGE}"/>'
		)
	out.append(_hbar(xd + (1 if distributions else 0), xn, y, bar_h, AQUA))
	tvpi = (distributions + nav) / paid_in if paid_in else None
	out.append(
		_t(
			f"{_cr(distributions + nav)} Cr" + (f"  ·  {tvpi:.2f}x" if tvpi else ""),
			xn + 6,
			y + 15,
			11.5,
			INK,
			weight=600,
		)
		+ "</g>"
	)
	return _svg(h, "".join(out))


def meter_list(items, label_w=190):
	"""Per fund: share of commitment already drawn. items: [{label, ratio(0-100), text}]."""
	items = [i for i in items if i.get("ratio") is not None]
	if not items:
		return ""
	row, bar_h, top = 30, 10, 6
	x0, x_end = label_w, W - 150
	h = top + row * len(items) + 4
	out = []
	for idx, i in enumerate(sorted(items, key=lambda i: -i["ratio"])):
		y = top + idx * row
		by = y + (row - bar_h) / 2
		ratio = max(0, min(i["ratio"], 100))
		out.append(
			f'<g><title>{escape(i["label"])}: {escape(i["text"])}</title><rect x="0" y="{y}" width="{W}" height="{row}" fill="transparent"/>'
		)
		out.append(_t(_clip(i["label"]), x0 - 10, by + bar_h - 1, 12.5, INK, "end"))
		out.append(f'<rect x="{x0}" y="{by}" width="{x_end - x0}" height="{bar_h}" rx="5" fill="{TRACK}"/>')
		if ratio:
			out.append(
				f'<rect x="{x0}" y="{by}" width="{(x_end - x0) * ratio / 100:.1f}" height="{bar_h}" rx="5" fill="{BLUE}"/>'
			)
		out.append(_t(i["text"], x_end + 10, by + bar_h - 1, 12, INK, weight=600) + "</g>")
	return _svg(h, "".join(out))


def activity_columns(months):
	"""Monthly distributions (up, blue) vs capital calls (down, red), Rs crore."""
	if not months:
		return ""
	months = months[-12:]
	top, bottom, left = 30, 34, 46
	plot_h = 170
	vmax = _nice_max(max(max(m["distributions"], m["calls"]) for m in months) * 1.1)
	half = plot_h / 2
	mid = top + half
	scale = half / vmax
	band = (W - left - 10) / len(months)
	col = min(20, band * 0.32)
	h = top + plot_h + bottom
	out = [_legend([("Distributions (money in)", BLUE), ("Capital calls (money out)", RED)], 12, left)]
	for v in (vmax, vmax / 2, 0, -vmax / 2, -vmax):
		gy = mid - v * scale
		out.append(
			f'<line x1="{left}" y1="{gy:.1f}" x2="{W - 10}" y2="{gy:.1f}" stroke="{BASE if v == 0 else GRID}" stroke-width="1"/>'
		)
		out.append(_t(_cr(abs(v)), left - 6, gy + 3, 10, INK_2, "end"))
	names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
	for idx, m in enumerate(months):
		cx = left + band * idx + band / 2
		try:
			yy, mm = m["month"].split("-")
			lab = f"{names[int(mm) - 1]} {yy[2:]}"
		except Exception:
			lab = m["month"]
		tip = f"{lab}: distributions Rs {_cr(m['distributions'])} Cr, calls Rs {_cr(m['calls'])} Cr"
		out.append(
			f'<g><title>{escape(tip)}</title><rect x="{cx - band / 2:.1f}" y="{top}" width="{band:.1f}" height="{plot_h}" fill="transparent"/>'
		)
		out.append(_vbar(cx - col - 1, mid, mid - m["distributions"] * scale, col, BLUE))
		out.append(_vbar(cx + 1, mid, mid + m["calls"] * scale, col, RED))
		out.append(_t(lab, cx, top + plot_h + 16, 11, INK_2, "middle") + "</g>")
	return _svg(h, "".join(out))


# ---------------------------------------------------------------------------
# Build every chart for a snapshot
# ---------------------------------------------------------------------------


def build_charts(snapshot):
	funds = snapshot.get("funds") or []
	inr = [f for f in funds if (f.get("currency") or "INR") == "INR"]
	t = (snapshot.get("totals") or {}).get("INR") or {}

	charts = {}
	charts["value_created"] = (
		value_created(t.get("drawn_down"), t.get("distributions"), t.get("nav")) if t else ""
	)
	charts["allocation"] = ranked_bars(
		[
			{
				"label": a["asset_head"],
				"value": a["pct"],
				"tip": f"{a['asset_head']}: {a['pct']}% of NAV (Rs {_cr(a['nav'])} Cr)",
			}
			for a in snapshot.get("allocation") or []
		],
		lambda v: f"{v:.1f}%",
	)
	charts["deployment"] = meter_list(
		[
			{
				"label": f["fund_name"],
				"ratio": f["metrics"].get("drawn_pct"),
				"text": f"{f['metrics']['drawn_pct']:.0f}% · {_cr(f['position']['drawn_down'] or 0)} of {_cr(f['position']['commitment'] or 0)} Cr",
			}
			for f in inr
			if f["metrics"].get("drawn_pct") is not None
		]
	)
	charts["tvpi"] = ranked_bars(
		[
			{
				"label": f["fund_name"],
				"value": f["metrics"].get("tvpi"),
				"tip": f"{f['fund_name']}: TVPI {f['metrics'].get('tvpi')}x (NAV + distributions per rupee paid in)",
			}
			for f in funds
		],
		lambda v: f"{v:.2f}x",
		ref=1.0,
		ref_label="1.0x = money back",
	)
	charts["benchmark"] = diverging_bars(
		[
			{
				"label": f["fund_name"],
				"value": f["metrics"].get("excess_return"),
				"tip": f"{f['fund_name']}: {f['performance'].get('period_return_pct')}% vs {f['performance'].get('benchmark_name') or 'benchmark'} {f['performance'].get('benchmark_return_pct')}%",
			}
			for f in funds
		],
		lambda v: f"{v:+.1f} pts",
		"Ahead of benchmark",
		"Behind benchmark",
	)
	charts["irr"] = ranked_bars(
		[
			{
				"label": f["fund_name"],
				"value": f["performance"].get("irr_pct"),
				"tip": f"{f['fund_name']}: reported IRR {f['performance'].get('irr_pct')}%",
			}
			for f in funds
		],
		lambda v: f"{v:.1f}%",
	)
	charts["activity"] = activity_columns(snapshot.get("monthly_activity") or [])
	return charts
