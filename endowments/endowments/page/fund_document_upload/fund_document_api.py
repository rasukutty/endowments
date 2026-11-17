import frappe
import re
import os
from frappe.utils import cint, now_datetime

MONTH_TO_QUARTER = {
    'Apr': 'Q1', 'May': 'Q1', 'Jun': 'Q1',
    'Jul': 'Q2', 'Aug': 'Q2', 'Sep': 'Q2',
    'Oct': 'Q3', 'Nov': 'Q3', 'Dec': 'Q3',
    'Jan': 'Q4', 'Feb': 'Q4', 'Mar': 'Q4',
}

# Normalise full or abbreviated month names → 3-letter abbreviation
MONTH_NORMALISE = {
    'january': 'Jan', 'february': 'Feb', 'march': 'Mar',
    'april': 'Apr', 'may': 'May', 'june': 'Jun',
    'july': 'Jul', 'august': 'Aug', 'september': 'Sep',
    'october': 'Oct', 'november': 'Nov', 'december': 'Dec',
    'jan': 'Jan', 'feb': 'Feb', 'mar': 'Mar', 'apr': 'Apr',
    'jun': 'Jun', 'jul': 'Jul', 'aug': 'Aug', 'sep': 'Sep',
    'oct': 'Oct', 'nov': 'Nov', 'dec': 'Dec',
}

def _normalise_month(raw):
    """Convert any month spelling (July, JULY, Jul) to the canonical 3-letter form."""
    return MONTH_NORMALISE.get(raw.lower().strip(), raw.capitalize())


def _extract_month_from_text(text):
    """Scan text for the first recognisable 3-letter month abbreviation.
    Handles tokens like "09Dec'25 SOA" → "Dec".
    Returns canonical month string or empty string."""
    for hit in re.finditer(r'([A-Za-z]{3,9})', text or ''):
        candidate = hit.group(1).lower()
        if candidate in MONTH_NORMALISE:
            return _normalise_month(hit.group(1))
    return ''


def _extract_cal_year_from_text(text):
    """Extract a 2- or 4-digit year from text like "09Dec'25" → 2025."""
    hit = re.search(r"'(\d{2})\b|(?<!\d)(\d{4})(?!\d)", text or '')
    if hit:
        yr = int(hit.group(1) or hit.group(2))
        return 2000 + yr if yr < 100 else yr
    return 0

# New format: {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}_{quarter}_{month}_{category}_{file_reference}
# month token accepts 3–9 letters to handle full names like "July", "August"
NEW_PATTERN = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})_(Q\d)_([A-Za-z]{3,9})_([^_]+)_([^_]+)(?:\.[a-zA-Z]+)?$',
    re.IGNORECASE
)

# New format — month before quarter:
# {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}_{month}_{cal_year_2digit}_{quarter}_{category}_{file_reference}
NEW_PATTERN_MONTH_FIRST = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})_([A-Za-z]{3,9})_(\d{2})_(Q\d)_([^_]+)_([^_]+)(?:\.[a-zA-Z]+)?$',
    re.IGNORECASE
)

# New format — quarter missing (double underscore):
# {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}_{month}_{cal_year_2digit}__{category}_{file_reference}
NEW_PATTERN_NO_QTR = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})_([A-Za-z]{3,9})_(\d{2})__([^_]+)_([^_]+)(?:\.[a-zA-Z]+)?$',
    re.IGNORECASE
)

# New format — month AND year missing (double underscore immediately after FY):
# {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}__[extra_]{category}_{file_reference}
# Month is extracted from the file_reference token (e.g. "09Dec'25 SOA" → Dec, 2025)
NEW_PATTERN_NO_MONTH = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})__([^_]*)_([^_]+)_(.+)$',
    re.IGNORECASE
)

# Legacy patterns (fund_name first, then FY) — also widened to 3–9 letters
PATTERNS = [
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3,9})_(\d{2})_(Q\d+)_([A-Z0-9]+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3,9})_(\d{2})_(Q\d+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3,9})_(\d{2})_(Q\d+)([A-Z]+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3,9})_(\d{2})__([A-Z0-9]+)(?:_([A-Z0-9]+))?(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3,9})_(\d{2})_(?:\.[a-zA-Z]+)?$'),
]


def _validate_asset_sub_head(asset_head, sub_head):
    """Return True if the asset_head + sub_head text combination exists in Asset Head Sub Head."""
    if not asset_head or not sub_head:
        return True   # partial fill — skip
    ah = str(asset_head).strip()
    sh = str(sub_head).strip()
    for m in _get_all_mappings():
        if str(m.get('asset_head') or '').strip() == ah and str(m.get('sub_head') or '').strip() == sh:
            return True
    return False


# ── Cached mapping table ───────────────────────────────────────────────────────
_MAPPING_CACHE = None
_STATUS_CACHE = None

def _get_all_statuses():
    """Return a dict keyed by lowercase name/shortcode → canonical status name. Cached per-request."""
    global _STATUS_CACHE
    if _STATUS_CACHE is not None:
        return _STATUS_CACHE
    rows = frappe.get_all('Current Fund Status', fields=['name', 'shortcode'])
    _STATUS_CACHE = {}
    for s in rows:
        _STATUS_CACHE[s['name'].strip().lower()] = s['name']
        if s.get('shortcode'):
            _STATUS_CACHE[s['shortcode'].strip().lower()] = s['name']
    return _STATUS_CACHE


def _resolve_status_fast(token):
    """Resolve Current Fund Status from cache — no DB calls after first load."""
    if not token:
        return None
    tl = token.strip().lower()
    cache = _get_all_statuses()
    if tl in cache:
        return cache[tl]
    for k, v in cache.items():
        if tl in k or k in tl:
            return v
    return None


def _get_all_mappings():
    """
    Return all rows from Asset Head Sub Head as the single source of truth.
    Each row: {'asset_head': 'Equity', 'sub_head': 'AIF – VD...', 'shortcode': 'EQ'}
    Cached per-call (reset at the start of each whitelist function).
    """
    global _MAPPING_CACHE
    if _MAPPING_CACHE is not None:
        return _MAPPING_CACHE
    rows = frappe.get_all('Asset Head Sub Head',
        fields=['asset_head', 'sub_head', 'shortcode'],
        order_by='asset_head asc'
    )
    _MAPPING_CACHE = rows or []
    return _MAPPING_CACHE


def _find_mapping_by_tokens(asset_token, sub_token):
    """
    Look up Asset Head Sub Head using filename tokens.
      asset_token — shortcode (EQ, NEQ) or asset name (Equity, NonEquity)
      sub_token   — sub head token from filename (AIF-VD, MF, AIF-PM …)

    Returns (asset_head_text, sub_head_text, is_valid)
      is_valid = True  → found; texts are the canonical display values to store
      is_valid = False → neither token matched
      is_valid = None  → asset matched but sub didn't (invalid combo)
    """
    if not asset_token or not sub_token:
        return None, None, False

    asset_norm = _strip_separators(asset_token)
    sub_norm   = _normalize(sub_token)

    mappings = _get_all_mappings()

    matched_asset_heads = set()
    for m in mappings:
        sc = _strip_separators(m.get('shortcode') or '')
        an = _strip_separators(m.get('asset_head') or '')
        if sc == asset_norm or an == asset_norm:
            matched_asset_heads.add(m.get('asset_head') or '')

    if not matched_asset_heads:
        return None, None, False

    for m in mappings:
        if (m.get('asset_head') or '') not in matched_asset_heads:
            continue
        m_sub = _normalize(m.get('sub_head') or '')
        if m_sub == sub_norm:
            return m.get('asset_head'), m.get('sub_head'), True
        # Asset heads without real sub heads (e.g. Knowledge Management, sub head "-")
        # are written as {shortcode}_{shortcode} in filenames.
        if m_sub in ('', '-') and _strip_separators(sub_token) in ('', asset_norm):
            return m.get('asset_head'), m.get('sub_head'), True

    first_match = next((m for m in mappings if (m.get('asset_head') or '') in matched_asset_heads), {})
    return first_match.get('asset_head'), None, None


@frappe.whitelist()
def get_fund_statuses():
    """Return all Current Fund Status records."""
    rows = frappe.get_all('Current Fund Status',
        fields=['name', 'shortcode'],
        order_by='name asc'
    )
    return [{'name': r['name'], 'shortcode': r.get('shortcode') or ''} for r in rows]


@frappe.whitelist()
def get_asset_heads():
    """Return distinct asset heads from Asset Head Sub Head with their shortcodes."""
    seen = set()
    result = []
    for m in _get_all_mappings():
        ah = m.get('asset_head') or ''
        if ah and ah not in seen:
            seen.add(ah)
            result.append({'id': ah, 'label': ah, 'shortcode': m.get('shortcode') or ''})
    return sorted(result, key=lambda x: x['label'])


@frappe.whitelist()
def get_valid_sub_heads(asset_head_id):
    """Return sub heads valid for the given asset head name (asset_head_id is the text value)."""
    if not asset_head_id:
        return []
    ah = str(asset_head_id).strip()
    seen = set()
    result = []
    for m in _get_all_mappings():
        if str(m.get('asset_head') or '').strip() != ah:
            continue
        sh = m.get('sub_head') or ''
        if sh and sh not in seen:
            seen.add(sh)
            result.append({'id': sh, 'label': sh})
    return result


def _resolve_current_fund_status(token):
    """
    Return Current Fund Status name for a given token.
    Resolution order:
      1. Exact name match  (e.g. 'Existing')
      2. Exact shortcode match  (e.g. 'E' → 'Existing')
      3. Case-insensitive name match
      4. Case-insensitive partial name match
    """
    if not token:
        return None

    token_stripped = token.strip()

    # 1. Exact name
    if frappe.db.exists('Current Fund Status', token_stripped):
        return token_stripped

    # 2. Exact shortcode
    result = frappe.db.get_value('Current Fund Status', {'shortcode': token_stripped}, 'name')
    if result:
        return result

    # 3 & 4. Name match
    all_statuses = frappe.get_all('Current Fund Status', fields=['name', 'shortcode'])
    tl = token_stripped.lower()
    for s in all_statuses:
        if (s.get('name') or '').strip().lower() == tl:
            return s['name']
    for s in all_statuses:
        name_lower = (s.get('name') or '').strip().lower()
        if tl in name_lower or name_lower in tl:
            return s['name']

    return None


def _strip_separators(s):
    """Remove hyphens, underscores and spaces for loose matching."""
    return re.sub(r'[\s\-_]+', '', (s or '').lower())


def _normalize(s):
    """
    Normalize for fuzzy matching:
    - Unicode NFKC
    - Strip parenthetical content e.g. "(Venture Debt)"
    - Replace en/em dashes with plain hyphen
    - Remove spaces surrounding hyphens  e.g. "AIF - VD" → "AIF-VD"
    - Lowercase and collapse whitespace
    """
    import unicodedata, re
    s = unicodedata.normalize('NFKC', s or '')
    s = re.sub(r'\s*\(.*?\)\s*', ' ', s)          # strip (...) blocks
    s = s.replace('–', '-').replace('—', '-').replace('‒', '-')
    s = re.sub(r'\s*-\s*', '-', s)                 # remove spaces around hyphens
    return ' '.join(s.lower().split())


def parse_filename(filename):
    name = filename
    ext = ''
    if '.' in name:
        parts = name.rsplit('.', 1)
        name = parts[0]
        ext = parts[1].lower()

    def _build_new_format_result(status, asset_token, sub_token, fund, fy, quarter, month, category, file_ref):
        """Shared helper — normalise, resolve via mapping table, and return a parsed dict."""
        if not fy.upper().startswith('FY'):
            fy = 'FY' + fy
        else:
            fy = fy.upper()
        month    = _normalise_month(month)
        quarter  = MONTH_TO_QUARTER.get(month, quarter.upper() if quarter else '')
        category = category.strip().upper()

        fy_digits  = fy[2:]
        start_year = int('20' + fy_digits[:2]) if len(fy_digits) == 4 else 0
        cal_year   = (start_year + 1) if month in ('Jan','Feb','Mar') else start_year

        # Resolve asset_head and sub_head using the Asset Head Sub Head mapping table
        # This gives us both IDs AND validates the combination in a single lookup
        ah_id, sh_id, is_valid = _find_mapping_by_tokens(asset_token.strip(), sub_token.strip())

        result = {
            'current_fund_status': status.strip(),
            'asset_head_shortcode': asset_token.strip(),
            'sub_head_name': sub_token.strip(),
            'fund_name': fund.strip(),
            'financial_year': fy,
            'month': month,
            'calendar_year': cal_year,
            'quarter': quarter,
            'category': category,
            'file_reference': file_ref.strip(),
            'file_extension': ext,
            'parseable': 1,
            'original_filename': filename,
        }

        if is_valid is True:
            result['_resolved_asset_head'] = ah_id
            result['_resolved_sub_head']   = sh_id
        elif is_valid is None:
            result['invalid_combination']     = True
            result['invalid_combination_msg'] = (
                f"'{ah_id or asset_token}' (Asset Head) has no Sub Head '{sub_token}' in the "
                f"Asset Head Sub Head mapping. Please check the mapping."
            )
        elif is_valid is False and (asset_token or sub_token):
            result['invalid_combination']     = True
            result['invalid_combination_msg'] = (
                f"No mapping found for Asset Head '{asset_token}' / Sub Head '{sub_token}'. "
                f"Please add the combination to the Asset Head Sub Head master."
            )

        return result

    # Try new format: {status}_{asset}_{sub}_{fund}_{FY}_{quarter}_{month}_{cat}_{ref}
    m = NEW_PATTERN.match(name)
    if m:
        status, asset_short, sub_head_val, fund, fy, quarter, month, category, file_ref = m.groups()
        return _build_new_format_result(status, asset_short, sub_head_val, fund, fy, quarter, month, category, file_ref)

    # Try new format: {status}_{asset}_{sub}_{fund}_{FY}_{month}_{year2}_{quarter}_{cat}_{ref}
    m = NEW_PATTERN_MONTH_FIRST.match(name)
    if m:
        status, asset_short, sub_head_val, fund, fy, month, cal_yr_2, quarter, category, file_ref = m.groups()
        return _build_new_format_result(status, asset_short, sub_head_val, fund, fy, quarter, month, category, file_ref)

    # Try new format: {status}_{asset}_{sub}_{fund}_{FY}_{month}_{year2}__{cat}_{ref}  (no quarter)
    m = NEW_PATTERN_NO_QTR.match(name)
    if m:
        status, asset_short, sub_head_val, fund, fy, month, cal_yr_2, category, file_ref = m.groups()
        return _build_new_format_result(status, asset_short, sub_head_val, fund, fy, '', month, category, file_ref)

    # Try new format: {status}_{asset}_{sub}_{fund}_{FY}__[extra_]{cat}_{ref}  (month+year missing)
    # Month is recovered from the file_reference token, e.g. "09Dec'25 SOA" → Dec, 2025
    m = NEW_PATTERN_NO_MONTH.match(name)
    if m:
        status, asset_short, sub_head_val, fund, fy, _extra, category, file_ref = m.groups()
        month    = _extract_month_from_text(file_ref) or _extract_month_from_text(_extra)
        return _build_new_format_result(status, asset_short, sub_head_val, fund, fy, '', month, category, file_ref)

    # Try legacy patterns
    for i, pattern in enumerate(PATTERNS):
        m = pattern.match(name)
        if m:
            groups = m.groups()
            fund = groups[0].strip()
            fy = groups[1]
            month = _normalise_month(groups[2])
            cal_year = '20' + groups[3]
            quarter = MONTH_TO_QUARTER.get(month, '')
            category = ''
            file_reference = ''

            if i == 0:
                quarter = groups[4]
                category = groups[5]
            elif i == 1:
                quarter = groups[4]
            elif i == 2:
                quarter = groups[4]
                category = groups[5]
            elif i == 3:
                category      = groups[4] if groups[4] else ''
                file_reference = groups[5] if len(groups) > 5 and groups[5] else ''

            return {
                'current_fund_status': '',
                'asset_head_shortcode': '',
                'sub_head_name': '',
                'fund_name': fund,
                'financial_year': fy,
                'month': month,
                'calendar_year': cint(cal_year),
                'quarter': quarter,
                'category': category,
                'file_reference': file_reference if i == 3 else '',
                'file_extension': ext,
                'parseable': 1,
                'original_filename': filename,
            }

    # Best-effort fallback — extract whatever we can from the prefix before the FY anchor
    fund_name = ''
    financial_year = ''
    current_fund_status = ''
    asset_head_shortcode = ''
    sub_head_name = ''

    m2 = re.match(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4}|\d{4})', name)
    if m2:
        prefix         = m2.group(1).strip()
        financial_year = m2.group(2)
        if not financial_year.upper().startswith('FY'):
            financial_year = 'FY' + financial_year

        # Try to split the prefix into new-format parts: {status}_{asset}_{sub}_{fund...}
        # The first 3 underscore-separated tokens are the new-format prefix fields;
        # everything after is the fund name.
        parts = prefix.split('_')
        if len(parts) >= 4:
            current_fund_status  = parts[0].strip()
            asset_head_shortcode = parts[1].strip()
            sub_head_name        = parts[2].strip()
            fund_name            = '_'.join(parts[3:]).strip()
        elif len(parts) == 3:
            current_fund_status  = parts[0].strip()
            asset_head_shortcode = parts[1].strip()
            sub_head_name        = parts[2].strip()
            fund_name            = ''
        else:
            fund_name = prefix

    return {
        'current_fund_status': current_fund_status,
        'asset_head_shortcode': asset_head_shortcode,
        'sub_head_name': sub_head_name,
        'fund_name': fund_name,
        'financial_year': financial_year,
        'month': '',
        'calendar_year': 0,
        'quarter': '',
        'category': '',
        'file_reference': '',
        'file_extension': ext,
        'parseable': 0,
        'original_filename': filename,
    }


@frappe.whitelist()
def parse_filenames(filenames, assign_quarter=True):
    import json
    if isinstance(filenames, str):
        filenames = json.loads(filenames)

    results = []
    categories_found = set()

    # Pre-load (and reset) caches once for the whole batch
    global _MAPPING_CACHE, _STATUS_CACHE
    _MAPPING_CACHE = None
    _STATUS_CACHE = None
    _get_all_mappings()
    _get_all_statuses()

    for f in filenames:
        parsed = parse_filename(f)
        if parsed['category']:
            categories_found.add(parsed['category'].strip().upper())

        # For fallback-parsed files (parseable=0), also try mapping-table resolution
        # so Status/Asset Head/Sub Head display in the review table
        if not parsed.get('_resolved_asset_head') and not parsed.get('invalid_combination'):
            shortcode = parsed.get('asset_head_shortcode', '').strip()
            sh_name   = parsed.get('sub_head_name', '').strip()
            if shortcode and sh_name:
                ah_text, sh_text, is_valid = _find_mapping_by_tokens(shortcode, sh_name)
                if is_valid is True:
                    parsed['_resolved_asset_head'] = ah_text
                    parsed['_resolved_sub_head']   = sh_text
                elif is_valid is None:
                    parsed['invalid_combination']     = True
                    parsed['invalid_combination_msg'] = (
                        f"'{ah_text or shortcode}' (Asset Head) has no Sub Head '{sh_name}' in the "
                        f"Asset Head Sub Head mapping."
                    )
                elif is_valid is False:
                    parsed['invalid_combination']     = True
                    parsed['invalid_combination_msg'] = (
                        f"No mapping found for Asset Head '{shortcode}' / Sub Head '{sh_name}'."
                    )

        results.append(parsed)

    # Insert new category codes using INSERT IGNORE — silently skips existing records
    if categories_found:
        # Remove any whitespace-corrupted duplicates (name or category_code has spaces)
        # that may have been created by earlier bugs
        frappe.db.sql("""
            DELETE FROM `tabFund Document Category`
            WHERE (name != TRIM(name) OR category_code != TRIM(category_code))
        """)

        ts   = now_datetime()
        user = frappe.session.user
        # Use INSERT IGNORE directly — bulk_insert can misname records when category
        # codes contain leading/trailing spaces, bypassing the primary-key conflict check.
        for c in categories_found:
            frappe.db.sql(
                "INSERT IGNORE INTO `tabFund Document Category`"
                " (name, category_code, category_name, creation, modified, modified_by, owner, docstatus, idx)"
                " VALUES (%s, %s, '', %s, %s, %s, %s, 0, 0)",
                (c, c, ts, ts, user, user),
            )
    frappe.db.commit()

    # Only surface categories that still need a name — skip ones that already have one
    if categories_found:
        existing_cats = frappe.get_all('Fund Document Category',
            filters={'name': ['in', list(categories_found)]},
            fields=['name', 'category_name'],
        )
        has_name = {c['name'] for c in existing_cats if (c.get('category_name') or '').strip()}
        categories_needing_names = sorted(c for c in categories_found if c not in has_name)
    else:
        categories_needing_names = []

    return {
        'files': results,
        'categories_found': categories_needing_names,
    }


@frappe.whitelist()
def check_duplicate_filenames(filenames):
    import json
    if isinstance(filenames, str):
        filenames = json.loads(filenames)
    existing = frappe.get_all('Fund Document',
        filters={'original_filename': ['in', filenames]},
        pluck='original_filename'
    )
    return existing


@frappe.whitelist()
def check_duplicate_file_references(file_references):
    import json
    if isinstance(file_references, str):
        file_references = json.loads(file_references)
    refs = [r for r in file_references if r and str(r).strip()]
    if not refs:
        return []
    existing = frappe.get_all('Fund Document',
        filters={'file_reference': ['in', refs]},
        fields=['file_reference', 'name'],
    )
    return [r['file_reference'] for r in existing]


@frappe.whitelist()
def check_duplicate_combinations(records):
    """
    Check whether each parsed record already exists in Fund Document based on
    the combination of: current_fund_status, asset_head, sub_head, fund_name,
    financial_year, quarter (auto-derived from month if missing), month,
    category, file_reference.

    Returns a list of original_filename values that are duplicates.
    Uses a single bulk DB query instead of one query per record.
    """
    import json
    if isinstance(records, str):
        records = json.loads(records)

    if not records:
        return []

    # Warm caches once for the whole batch
    global _MAPPING_CACHE, _STATUS_CACHE
    _MAPPING_CACHE = None
    _STATUS_CACHE = None
    _get_all_mappings()
    _get_all_statuses()

    # Pre-process each record and collect all file_refs for the bulk query
    processed = []
    file_refs = set()

    for rec in records:
        fund_name      = (rec.get('fund_name') or '').strip()
        financial_year = (rec.get('financial_year') or '').strip()
        month          = (rec.get('month') or '').capitalize().strip()

        if not fund_name or not financial_year or not month:
            processed.append(None)
            continue

        quarter = (rec.get('quarter') or MONTH_TO_QUARTER.get(month, '')).strip() or None

        asset_head_val = rec.get('_resolved_asset_head') or rec.get('asset_head', '') or None
        sub_head_val   = rec.get('_resolved_sub_head')   or rec.get('sub_head', '')   or None
        if not asset_head_val or not sub_head_val:
            shortcode = rec.get('asset_head_shortcode', '').strip()
            sub_name  = rec.get('sub_head_name', '').strip()
            if shortcode and sub_name:
                ah_m, sh_m, is_valid_m = _find_mapping_by_tokens(shortcode, sub_name)
                if is_valid_m is True:
                    asset_head_val = ah_m
                    sub_head_val   = sh_m

        status   = _resolve_status_fast(rec.get('current_fund_status', '')) or None
        category = (rec.get('category') or '').strip() or None
        file_ref = (rec.get('file_reference') or '').strip() or None

        if not file_ref:
            processed.append(None)
            continue

        file_refs.add(file_ref)
        file_ext = (rec.get('file_extension') or '').strip().lower()
        processed.append({
            'original_filename': rec.get('original_filename', ''),
            'fund_name':         fund_name,
            'financial_year':    financial_year,
            'month':             month,
            'quarter':           quarter,
            'category':          category,
            'file_ref':          file_ref,
            'file_extension':    file_ext,
            'asset_head':        (asset_head_val or '').strip(),
            'sub_head':          (sub_head_val or '').strip(),
            'status':            (status or '').strip(),
        })

    if not file_refs:
        return []

    # Single bulk query — fetch all existing docs whose file_reference matches any input
    existing_docs = frappe.get_all('Fund Document',
        filters={'file_reference': ['in', list(file_refs)]},
        fields=['file_reference', 'fund_name', 'financial_year', 'month', 'quarter',
                'category', 'asset_head', 'sub_head', 'current_fund_status', 'file_extension'],
    )

    # Group by file_ref for O(1) lookup per input record
    existing_by_ref = {}
    for doc in existing_docs:
        ref = (doc.get('file_reference') or '').strip()
        existing_by_ref.setdefault(ref, []).append(doc)

    duplicates = []
    for rec_data in processed:
        if rec_data is None:
            continue
        for doc in existing_by_ref.get(rec_data['file_ref'], []):
            # Mandatory fields
            if ((doc.get('fund_name') or '').strip()      != rec_data['fund_name']      or
                (doc.get('financial_year') or '').strip() != rec_data['financial_year'] or
                (doc.get('month') or '').capitalize().strip() != rec_data['month']):
                continue
            # File extension — PDF and Excel are distinct documents even with the same combination
            if rec_data['file_extension'] and (doc.get('file_extension') or '').strip().lower() != rec_data['file_extension']:
                continue
            # Optional fields — only check if provided in the input
            if rec_data['quarter']    and (doc.get('quarter') or '').strip()             != rec_data['quarter']:    continue
            if rec_data['category']   and (doc.get('category') or '').strip()            != rec_data['category']:   continue
            if rec_data['asset_head'] and (doc.get('asset_head') or '').strip()          != rec_data['asset_head']: continue
            if rec_data['sub_head']   and (doc.get('sub_head') or '').strip()            != rec_data['sub_head']:   continue
            if rec_data['status']     and (doc.get('current_fund_status') or '').strip() != rec_data['status']:     continue
            duplicates.append(rec_data['original_filename'])
            break

    return duplicates


@frappe.whitelist()
def save_fund_documents(records):
    import json
    if isinstance(records, str):
        records = json.loads(records)

    saved = 0
    errors = []

    # Warm both caches once before the loop — never reset inside
    global _MAPPING_CACHE, _STATUS_CACHE
    _MAPPING_CACHE = None
    _STATUS_CACHE = None
    _get_all_mappings()
    _get_all_statuses()

    now  = now_datetime()
    user = frappe.session.user

    # Password-protected PDFs/Excels are unlocked with the category-wise and
    # common passwords configured in Email Fetch Settings (same as email fetch).
    from endowments.utils.email_fetcher import (
        unlock_uploaded_file, _get_password_config,
    )
    password_config = _get_password_config(frappe.get_single("Email Fetch Settings"))
    unlocked = 0

    bulk_fields = [
        'name', 'creation', 'modified', 'modified_by', 'owner', 'docstatus', 'idx',
        'current_fund_status', 'asset_head', 'sub_head', 'file_reference',
        'fund_name', 'financial_year', 'month', 'calendar_year', 'quarter',
        'category', 'file', 'original_filename', 'file_extension', 'parseable',
        'notes', 'source',
    ]
    rows = []

    for r in records:
        try:
            asset_head_val = r.get('_resolved_asset_head') or r.get('asset_head', '') or None
            sub_head_val   = r.get('_resolved_sub_head')   or r.get('sub_head', '')   or None

            if not asset_head_val or not sub_head_val:
                shortcode = r.get('asset_head_shortcode', '').strip()
                sub_name  = r.get('sub_head_name', '').strip()
                if shortcode and sub_name:
                    ah_m, sh_m, is_valid_m = _find_mapping_by_tokens(shortcode, sub_name)
                    if is_valid_m is True:
                        asset_head_val = ah_m
                        sub_head_val   = sh_m
                    elif not r.get('skip_combination_check'):
                        errors.append({'file': r.get('original_filename'),
                                       'error': f"No mapping found for Asset Head '{shortcode}' / Sub Head '{sub_name}' in Asset Head Sub Head master."})
                        continue

            file_url = r.get('file_url', '')
            if file_url:
                new_url = unlock_uploaded_file(
                    file_url, r.get('original_filename', ''),
                    category=r.get('category', ''), password_config=password_config,
                )
                if new_url != file_url:
                    file_url = new_url
                    unlocked += 1

            rows.append([
                frappe.generate_hash(length=10),
                now, now, user, user, 0, 0,
                _resolve_status_fast(r.get('current_fund_status', '')),
                asset_head_val,
                sub_head_val,
                r.get('file_reference', ''),
                r.get('fund_name', ''),
                r.get('financial_year', ''),
                r.get('month', ''),
                cint(r.get('calendar_year', 0)),
                r.get('quarter', ''),
                r.get('category', '') or None,
                file_url,
                r.get('original_filename', ''),
                r.get('file_extension', ''),
                cint(r.get('parseable', 0)),
                r.get('notes', ''),
                'Manual Upload',
            ])
            saved += 1
        except Exception as e:
            errors.append({'file': r.get('original_filename'), 'error': str(e)})

    if rows:
        frappe.db.bulk_insert('Fund Document', bulk_fields, rows)
        frappe.db.commit()

    return {'saved': saved, 'errors': errors, 'unlocked': unlocked}


def _sub_head_code(sub_head, asset_short=''):
    """Short sub head token used in filenames: 'AIF – PM (Public Market)' → 'AIF-PM'.

    Same normalisation _find_mapping_by_tokens uses, so renamed files parse back.
    Sub heads without a real value ('-') use the asset shortcode, e.g. KM_KM.
    """
    import unicodedata
    code = unicodedata.normalize('NFKC', sub_head or '')
    code = re.sub(r'\(.*?\)', ' ', code)
    code = code.replace('–', '-').replace('—', '-').replace('‒', '-')
    code = re.sub(r'\s*-\s*', '-', code).strip()
    code = re.sub(r'\s+', '-', code)
    code = re.sub(r'[^A-Za-z0-9\-]', '', code).strip('-')
    return code or asset_short


_RENAME_REQUIRED = [
    ('current_fund_status', 'Status'), ('asset_head', 'Asset Class'), ('sub_head', 'Sub Asset Class'),
    ('fund_name', 'Fund'), ('financial_year', 'FY'), ('month', 'Month'),
    ('category', 'Category'), ('file_reference', 'File Reference'),
]


def _missing_fields(doc):
    """Labels of fields that must be filled before a document is Clean / renameable."""
    missing = [label for f, label in _RENAME_REQUIRED if not str(doc.get(f) or '').strip()]
    if not (doc.get('quarter') or MONTH_TO_QUARTER.get(doc.get('month') or '')):
        missing.append('Quarter')
    if doc.get('asset_head') and doc.get('sub_head') and not _validate_asset_sub_head(doc.get('asset_head'), doc.get('sub_head')):
        missing.append('valid Asset Class / Sub Asset Class mapping')
    return missing


def _standard_filename(doc):
    """Standard filename for a Fund Document, or (None, error) if it can't be built."""
    missing = _missing_fields(doc)
    if missing:
        return None, f"fill in: {', '.join(missing)}"
    asset_short = frappe.db.get_value('Asset Head Sub Head', {'asset_head': doc.get('asset_head')}, 'shortcode') or ''
    if not asset_short:
        return None, f"no shortcode for Asset Class '{doc.get('asset_head')}' in Asset Head Sub Head"
    quarter = doc.get('quarter') or MONTH_TO_QUARTER.get(doc.get('month'), '')
    ext     = (doc.get('file_extension') or (doc.get('file') or '').rsplit('.', 1)[-1]).lower()
    # "_" separates the parts, so it can't appear inside one; "/" can't appear in a filename
    clean   = lambda v: re.sub(r'[_/\\]+', ' ', str(v or '')).strip()
    parts   = [doc.get('current_fund_status'), asset_short, _sub_head_code(doc.get('sub_head'), asset_short),
               doc.get('fund_name'), doc.get('financial_year'), quarter, doc.get('month'),
               doc.get('category'), doc.get('file_reference')]
    return '_'.join(clean(p) for p in parts) + f".{ext}", None


@frappe.whitelist()
def bulk_update_documents(records):
    import json
    global _MAPPING_CACHE
    _MAPPING_CACHE = None
    if isinstance(records, str):
        records = json.loads(records)

    updated = 0
    errors = []

    for r in records:
        try:
            doc = frappe.get_doc('Fund Document', r['name'])

            new_ref = r.get('file_reference', doc.file_reference or '').strip()

            new_ah = r.get('asset_head', doc.asset_head) or None
            new_sh = r.get('sub_head',   doc.sub_head)   or None

            # Validate combination only when BOTH values are changing from what's stored.
            # If neither changed, skip — the record already exists with this combination.
            combination_changed = (
                str(new_ah or '') != str(doc.asset_head or '') or
                str(new_sh or '') != str(doc.sub_head or '')
            )
            if combination_changed and not r.get('skip_combination_check') and not _validate_asset_sub_head(new_ah, new_sh):
                errors.append({'name': r.get('name'), 'error': f"Invalid combination: Asset Head '{new_ah or ''}' does not map to Sub Head '{new_sh or ''}'. Update the Asset Head Sub Head mapping first, or choose a valid combination."})
                continue

            raw_status = r.get('current_fund_status', doc.current_fund_status)
            doc.current_fund_status = _resolve_current_fund_status(raw_status) or raw_status or doc.current_fund_status
            doc.asset_head          = new_ah
            doc.sub_head            = new_sh
            doc.file_reference      = new_ref or doc.file_reference
            doc.fund_name           = r.get('fund_name', doc.fund_name)
            doc.financial_year      = r.get('financial_year', doc.financial_year)
            doc.month               = r.get('month', doc.month)
            doc.calendar_year       = cint(r.get('calendar_year', doc.calendar_year))
            doc.quarter             = r.get('quarter', doc.quarter)
            doc.category            = r.get('category', doc.category) or None
            doc.notes               = r.get('notes', doc.notes)
            if not doc.quarter and doc.month:
                doc.quarter = MONTH_TO_QUARTER.get(doc.month, '')
            # Clean only when every field the standard filename needs is present;
            # otherwise the document goes (back) to Needs Review.
            doc.parseable = 0 if _missing_fields(doc) else 1
            doc.save(ignore_permissions=True)
            updated += 1
        except Exception as e:
            errors.append({'name': r.get('name'), 'error': str(e)})

    frappe.db.commit()
    return {'updated': updated, 'errors': errors}


@frappe.whitelist()
def get_unparseable_documents():
    docs = frappe.get_all('Fund Document',
        filters={'parseable': 0},
        fields=['name', 'current_fund_status', 'asset_head', 'sub_head', 'file_reference',
                'fund_name', 'financial_year', 'month', 'calendar_year', 'quarter', 'category',
                'original_filename', 'file_extension', 'file', 'notes', 'source', 'email_log'],
        order_by='original_filename asc'
    )
    # Resolve sender_email from linked Email Log
    for doc in docs:
        doc['sender_email'] = ''
        if doc.get('email_log'):
            sender = frappe.db.get_value('Email Log', doc['email_log'],
                                         ['sender_email', 'sender_name'], as_dict=True)
            if sender:
                doc['sender_email'] = sender.get('sender_email') or sender.get('sender_name') or ''
    return docs


@frappe.whitelist()
def get_categories():
    return frappe.get_all('Fund Document Category',
        fields=['category_code', 'category_name'],
        order_by='category_code asc'
    )


@frappe.whitelist()
def create_category(category_code, category_name):
    if frappe.db.exists('Fund Document Category', category_code):
        frappe.db.set_value('Fund Document Category', category_code, 'category_name', category_name)
    else:
        doc = frappe.new_doc('Fund Document Category')
        doc.category_code = category_code
        doc.category_name = category_name
        doc.insert(ignore_permissions=True)
    frappe.db.commit()
    return {'category_code': category_code, 'category_name': category_name}


@frappe.whitelist()
def delete_fund_document(name):
    doc = frappe.get_doc('Fund Document', name)

    if doc.parseable and "System Manager" not in frappe.get_roles():
        frappe.throw(
            "Only a System Manager can delete a fully processed Fund Document.",
            frappe.PermissionError,
        )

    file_url = doc.file

    frappe.delete_doc('Fund Document', name, ignore_permissions=True)

    if file_url:
        file_doc = frappe.get_all('File', filters={'file_url': file_url}, limit=1)
        if file_doc:
            frappe.delete_doc('File', file_doc[0].name, ignore_permissions=True)

    frappe.db.commit()
    return {'deleted': name}


@frappe.whitelist()
def rename_fund_document_file(name):
    """Rename the physical file to the standard format:
    {status}_{asset_head_short}_{sub_head_code}_{fund_name}_{FY}_{quarter}_{month}_{category}_{file_reference}.{ext}

    Refuses (and moves the document to Needs Review) when a field is missing or another
    document already has the same name — never falls back to the legacy format.
    """
    global _MAPPING_CACHE
    _MAPPING_CACHE = None
    frappe.db.commit()
    frappe.clear_document_cache("Fund Document", name)
    doc = frappe.get_doc("Fund Document", name)

    def _refuse(msg):
        if doc.parseable:
            frappe.db.set_value("Fund Document", name, "parseable", 0)
            frappe.db.commit()
        return {"error": msg}

    if not doc.file:
        return _refuse("No file attached")
    new_name, err = _standard_filename(doc)
    if err:
        return _refuse(f"Cannot rename — {err}. Moved to Needs Review.")

    # Same name on another document = same details → likely duplicate; let the user decide
    dup = frappe.db.get_value("Fund Document",
        {"original_filename": new_name, "name": ["!=", doc.name]}, "name")
    if dup:
        return _refuse(f"Another document ({dup}) already has the same details / name '{new_name}' "
                       f"— possible duplicate. Delete one or change its File Reference. Moved to Needs Review.")

    try:
        file_doc = frappe.get_all('File', filters={'file_url': doc.file}, limit=1)
        if file_doc:
            # Physical file record exists — rename on disk and update URL
            f = frappe.get_doc('File', file_doc[0].name)
            old_path = f.get_full_path()
            disk_name = new_name
            new_path = os.path.join(os.path.dirname(old_path), disk_name)

            if os.path.exists(old_path):
                if os.path.exists(new_path) and old_path != new_path:
                    # Orphan file on disk with this name (no document uses it): keep the
                    # displayed/download name, only make the stored path unique.
                    base, dot_ext = disk_name.rsplit('.', 1)
                    counter = 2
                    while os.path.exists(os.path.join(os.path.dirname(old_path), f"{base}_{counter}.{dot_ext}")):
                        counter += 1
                    disk_name = f"{base}_{counter}.{dot_ext}"
                    new_path = os.path.join(os.path.dirname(old_path), disk_name)
                os.rename(old_path, new_path)

            new_url = doc.file.rsplit('/', 1)[0] + '/' + disk_name
            f.file_name = disk_name
            f.file_url  = new_url
            f.save(ignore_permissions=True)

            doc.file              = new_url
            doc.original_filename = new_name
            doc.parseable         = 1
            doc.save(ignore_permissions=True)
            frappe.db.commit()
            return {'renamed': new_name, 'file_url': new_url}
        else:
            # No File doctype record (e.g. email attachment stored differently).
            # Update metadata and mark the document name — physical file stays as-is.
            doc.original_filename = new_name
            doc.parseable         = 1
            doc.save(ignore_permissions=True)
            frappe.db.commit()
            return {'renamed': new_name, 'file_url': doc.file or ''}
    except Exception as e:
        return {'error': str(e)}


_FISCAL_MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']


def _default_file_reference(doc):
    """Reference in the most common existing style: "{fiscal month no.} {Mon}'{YY} {Category}",
    e.g. "03 Jun'26 PU". Empty if month / FY aren't usable."""
    month, fy = doc.get('month') or '', doc.get('financial_year') or ''
    if month not in _FISCAL_MONTHS or not re.match(r'^FY\d{4}$', fy):
        return ''
    yy = fy[4:6] if month in ('Jan', 'Feb', 'Mar') else fy[2:4]
    return f"{_FISCAL_MONTHS.index(month) + 1:02d} {month}'{yy} {doc.get('category') or ''}".strip()


def _has_nonstandard_name(doc):
    """True when the filename isn't in the standard format, uses a long / unknown sub head,
    or still carries an old category code (e.g. after FS was merged into AFS).
    Case-only differences (Others vs OTHERS, .PDF vs .pdf) are not counted."""
    fname = doc.get('original_filename') or ''
    stem  = fname.rsplit('.', 1)[0] if '.' in fname else fname
    if not NEW_PATTERN.match(stem):
        return True
    parsed = parse_filename(fname)
    if parsed.get('invalid_combination'):
        return True
    return (parsed.get('category') or '').strip().upper() != (doc.get('category') or '').strip().upper()


def _plan_filename_fixes():
    """Clean documents with non-standard names and what each would be renamed to."""
    docs = frappe.get_all('Fund Document', filters={'parseable': 1},
        fields=['name', 'original_filename', 'file', 'file_extension', 'current_fund_status', 'asset_head',
                'sub_head', 'fund_name', 'financial_year', 'quarter', 'month', 'category', 'file_reference',
                'keep_filename'])
    owners = {}
    for d in frappe.get_all('Fund Document', fields=['name', 'original_filename']):
        owners.setdefault((d.original_filename or '').lower(), set()).add(d.name)

    plan, proposed = [], {}
    for d in docs:
        if not d.file or not _has_nonstandard_name(d):
            continue
        if d.keep_filename:
            # User chose to keep this name — listed only so the skip can be undone
            plan.append({'name': d.name, 'current': d.original_filename, 'new': '',
                         'auto_file_reference': '', 'action': 'kept'})
            continue
        auto_ref = '' if (d.file_reference or '').strip() else _default_file_reference(d)
        if auto_ref:
            d.file_reference = auto_ref
        new_name, err = _standard_filename(d)
        row = {'name': d.name, 'current': d.original_filename, 'new': new_name or '',
               'auto_file_reference': auto_ref, 'action': 'rename' if new_name else f'skip: {err}'}
        if new_name:
            proposed.setdefault(new_name.lower(), []).append(row)
        plan.append(row)

    for key, rows in proposed.items():
        if len(rows) > 1 or (owners.get(key, set()) - {r['name'] for r in rows}):
            for r in rows:
                r['action'] = 'skip: possible duplicate — same details as another document'
    return plan


@frappe.whitelist()
def set_keep_filename(names, keep=1):
    """Skip (keep=1) or un-skip (keep=0) documents in Fix File Names."""
    import json
    frappe.only_for('System Manager')
    if isinstance(names, str):
        names = json.loads(names)
    for name in names or []:
        frappe.db.set_value('Fund Document', name, 'keep_filename', 1 if cint(keep) else 0, update_modified=False)
    frappe.db.commit()
    return len(names or [])


@frappe.whitelist()
def fix_nonstandard_filenames(dry_run=1, names=None):
    """Fix Clean documents whose filenames aren't standard.

    dry_run=1 (default): return the plan, change nothing.
    dry_run=0 + names: for the selected documents only, fill a missing File Reference
    with the default style and rename, in a background job. A selected document that
    can't be renamed safely is moved to Needs Review.
    """
    import json
    frappe.only_for('System Manager')
    global _MAPPING_CACHE
    _MAPPING_CACHE = None
    if cint(dry_run):
        return _plan_filename_fixes()
    if isinstance(names, str):
        names = json.loads(names)
    names = [n for n in (names or []) if n]
    if not names:
        frappe.throw('Select at least one file to rename.')
    frappe.enqueue('endowments.endowments.page.fund_document_upload.fund_document_api._run_filename_fixes',
                   queue='long', timeout=3600, user=frappe.session.user, names=names)
    return {'queued': len(names)}


def _run_filename_fixes(user=None, names=None):
    global _MAPPING_CACHE
    _MAPPING_CACHE = None
    selected = set(names or [])
    renamed, skipped, lines = 0, 0, []
    for row in _plan_filename_fixes():
        if row['name'] not in selected or row['action'] == 'kept':
            continue
        if row['action'] != 'rename':
            if frappe.db.get_value('Fund Document', row['name'], 'parseable'):
                frappe.db.set_value('Fund Document', row['name'], 'parseable', 0)
            skipped += 1
            lines.append(f"SKIPPED → Needs Review | {row['current']} | {row['action'][6:]}")
            continue
        if row['auto_file_reference']:
            frappe.db.set_value('Fund Document', row['name'], 'file_reference', row['auto_file_reference'])
            frappe.db.commit()
        result = rename_fund_document_file(row['name'])
        if result.get('error'):
            skipped += 1
            lines.append(f"SKIPPED | {row['current']} | {result['error']}")
        else:
            renamed += 1
            lines.append(f"RENAMED | {row['current']} → {result['renamed']}")
    frappe.db.commit()

    summary = f"Fund Document file names fixed: {renamed} renamed, {skipped} skipped (moved to Needs Review)."
    frappe.log_error(title=summary[:140], message=summary + "\n\n" + "\n".join(lines))
    if user:
        frappe.publish_realtime('msgprint', {
            'title': 'File names fixed',
            'message': summary + ' Full list: Error Log → "Fund Document file names fixed".',
        }, user=user)


@frappe.whitelist()
def link_files_to_documents():
    files = frappe.get_all('File',
        fields=['name', 'file_url', 'file_name'],
        filters={'file_url': ['like', '/private/files/%']}
    )
    file_map = {f['file_name']: f['file_url'] for f in files}
    docs = frappe.get_all('Fund Document',
        filters={'file': ''},
        fields=['name', 'original_filename']
    )
    updated = 0
    for doc in docs:
        url = file_map.get(doc['original_filename'])
        if url:
            frappe.db.set_value('Fund Document', doc['name'], 'file', url)
            updated += 1
    frappe.db.commit()
    return {'updated': updated, 'total_docs': len(docs), 'total_files': len(files)}


@frappe.whitelist()
def clear_all_fund_documents():
    """Delete every Fund Document record and its linked File record. System Manager only."""
    frappe.only_for(["System Manager"])

    count = frappe.db.count('Fund Document')

    # Direct SQL bulk deletes — avoids per-row lock timeouts from frappe.delete_doc
    frappe.db.sql("DELETE FROM `tabFile` WHERE attached_to_doctype = 'Fund Document'")
    frappe.db.sql("DELETE FROM `tabVersion` WHERE ref_doctype = 'Fund Document'")
    frappe.db.sql("DELETE FROM `tabDocument Share` WHERE share_doctype = 'Fund Document'")
    frappe.db.sql("DELETE FROM `tabFund Document`")

    frappe.db.commit()
    return {'deleted': count}


@frappe.whitelist()
def fix_file_attachments():
    """
    Repair File records so that fund document files have attached_to_doctype = 'Fund Document'.
    This is needed for Frappe's built-in permission check to grant access to Fund Document role users.
    Matches File records by file_url first, then by file_name (handles S3 URL differences).
    """
    frappe.only_for(["System Manager"])
    docs = frappe.get_all('Fund Document',
        fields=['name', 'file', 'original_filename'],
        filters={'file': ['!=', '']},
        limit_page_length=0
    )
    fixed = 0
    not_found = 0
    for d in docs:
        file_url = d.get('file') or ''
        original_filename = d.get('original_filename') or ''
        if not file_url:
            continue

        # Try exact file_url match
        file_rec_name = frappe.db.get_value('File', {'file_url': file_url}, 'name')

        # Fallback: match by original_filename (handles S3 where file_url format differs)
        if not file_rec_name and original_filename:
            file_rec_name = frappe.db.get_value('File', {'file_name': original_filename}, 'name')

        # Fallback: match by URL basename
        if not file_rec_name:
            basename = file_url.rsplit('/', 1)[-1]
            if basename:
                file_rec_name = frappe.db.get_value('File', {'file_name': basename}, 'name')

        if not file_rec_name:
            not_found += 1
            continue

        current = frappe.db.get_value('File', file_rec_name,
            ['attached_to_doctype', 'attached_to_name'], as_dict=True)
        if (current.get('attached_to_doctype') != 'Fund Document' or
                current.get('attached_to_name') != d['name']):
            frappe.db.set_value('File', file_rec_name, {
                'attached_to_doctype': 'Fund Document',
                'attached_to_name': d['name']
            })
            fixed += 1

    frappe.db.commit()
    return {'fixed': fixed, 'not_found': not_found, 'total': len(docs)}


@frappe.whitelist()
def get_all_fund_documents():
    docs = frappe.get_all('Fund Document',
        fields=['name', 'current_fund_status', 'asset_head', 'sub_head', 'file_reference',
                'fund_name', 'financial_year', 'month', 'calendar_year',
                'quarter', 'category', 'file', 'original_filename', 'file_extension',
                'parseable', 'source', 'email_log', 'modified', 'creation'],
        limit_page_length=0,
        order_by='modified desc'
    )

    # asset_head and sub_head now store text directly — no ID resolution needed
    el_ids = list({d['email_log'] for d in docs if d.get('email_log')})
    el_map = {}
    if el_ids:
        for row in frappe.get_all('Email Log', filters={'name': ['in', el_ids]},
                                  fields=['name', 'sender_email', 'sender_name']):
            el_map[row['name']] = row.get('sender_email') or row.get('sender_name') or ''

    for d in docs:
        d['asset_head_name'] = d.get('asset_head') or ''
        d['sub_head_name']   = d.get('sub_head') or ''
        d['sender_email']    = el_map.get(d.get('email_log') or '', '')

    return docs


# ─── Files with no extension ─────────────────────────────────────────────────
# Some documents (mostly email attachments named without ".pdf") have no file
# extension on the record or on the stored file, so they can't be previewed.
# The content is checked to find the real type, then the user verifies and fixes
# them one by one or in bulk from the dashboard.

_NO_EXT_CONDITION = (
    "IFNULL(fd.file, '') != '' "
    "AND IFNULL(fd.file_extension, '') = '' "
    "AND fd.file NOT REGEXP '\\\\.[A-Za-z0-9]{1,5}$'"
)


def _require_fix_permission():
    if "System Manager" not in frappe.get_roles():
        frappe.throw("Only a System Manager can fix file extensions.", frappe.PermissionError)


def _file_doc_for_url(file_url):
    names = frappe.get_all("File", filters={"file_url": file_url}, pluck="name", limit=1)
    return frappe.get_doc("File", names[0]) if names else None


def _detect_file_type(file_doc):
    """Return the real extension from the file's content ('' if unknown)."""
    import zipfile

    try:
        path = file_doc.get_full_path()
    except Exception:
        return ""
    if not path or not os.path.exists(path):
        return ""
    with open(path, "rb") as fh:
        head = fh.read(2048)

    if b"%PDF" in head[:1024]:
        return "pdf"
    if head.startswith(b"\x89PNG"):
        return "png"
    if head.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if head.startswith(b"GIF8"):
        return "gif"
    if head.startswith(b"RIFF") and head[8:12] == b"WEBP":
        return "webp"
    if head.startswith(b"PK"):
        try:
            with zipfile.ZipFile(path) as z:
                names = z.namelist()
            if any(n.startswith("xl/") for n in names):
                return "xlsx"
            if any(n.startswith("word/") for n in names):
                return "docx"
            if any(n.startswith("ppt/") for n in names):
                return "pptx"
            return "zip"
        except Exception:
            return ""
    if head.startswith(b"\xd0\xcf\x11\xe0"):
        # Old Office format (xls/doc/msg) — can't tell which reliably
        return ""
    return ""


@frappe.whitelist()
def get_no_extension_documents(page=1, page_length=20, search=""):
    """Paginated list of Fund Documents whose file has no extension, with the
    type detected from the file's content."""
    _require_fix_permission()
    page, page_length = max(cint(page), 1), min(max(cint(page_length), 1), 100)

    cond = _NO_EXT_CONDITION
    params = {}
    if search:
        cond += " AND (fd.original_filename LIKE %(q)s OR fd.fund_name LIKE %(q)s)"
        params["q"] = f"%{search}%"

    total = frappe.db.sql(f"SELECT COUNT(*) FROM `tabFund Document` fd WHERE {cond}", params)[0][0]
    rows = frappe.db.sql(f"""
        SELECT fd.name, fd.original_filename, fd.file, fd.fund_name, fd.financial_year,
               fd.quarter, fd.month, fd.category, fd.source, fd.parseable
        FROM `tabFund Document` fd
        WHERE {cond}
        ORDER BY fd.modified DESC
        LIMIT %(limit)s OFFSET %(offset)s
    """, {**params, "limit": page_length, "offset": (page - 1) * page_length}, as_dict=True)

    for r in rows:
        f = _file_doc_for_url(r.file)
        r.detected = _detect_file_type(f) if f else ""
        r.file_missing = not f
    return {"total": total, "page": page, "page_length": page_length, "rows": rows}


def _fix_one_extension(name, ext=None):
    doc = frappe.db.get_value("Fund Document", name,
        ["name", "file", "original_filename", "file_extension"], as_dict=True)
    if not doc or not doc.file:
        return {"name": name, "ok": False, "error": "No file attached"}

    f = _file_doc_for_url(doc.file)
    if not f:
        return {"name": name, "ok": False, "error": "File record not found"}

    detected = _detect_file_type(f)
    ext = (ext or detected or "").lower().lstrip(".")
    if not ext:
        return {"name": name, "ok": False, "error": "Could not detect the file type"}
    if not re.fullmatch(r"[a-z0-9]{1,5}", ext):
        return {"name": name, "ok": False, "error": f"Invalid extension '{ext}'"}

    old_path = f.get_full_path()
    if not os.path.exists(old_path):
        return {"name": name, "ok": False, "error": "File missing on disk"}

    folder = os.path.dirname(old_path)
    base = os.path.basename(old_path)
    disk_name = f"{base}.{ext}"
    counter = 2
    while os.path.exists(os.path.join(folder, disk_name)):
        disk_name = f"{base}_{counter}.{ext}"
        counter += 1

    new_url = doc.file.rsplit("/", 1)[0] + "/" + disk_name
    # Other File records pointing at the same stored file (Frappe de-duplicates
    # identical uploads) must follow the rename, or they'd point at nothing.
    for other in frappe.get_all("File", filters={"file_url": doc.file}, pluck="name"):
        frappe.db.set_value("File", other, {"file_url": new_url, "file_name": disk_name})

    new_filename = (doc.original_filename or base).rstrip(".") + f".{ext}"
    # Every Fund Document sharing this stored file gets the new URL
    for fd_name in frappe.get_all("Fund Document", filters={"file": doc.file}, pluck="name"):
        update = {"file": new_url}
        if fd_name == name:
            update.update({"original_filename": new_filename, "file_extension": ext})
        frappe.db.set_value("Fund Document", fd_name, update)

    # Rename on disk last: if it fails, the caller rolls back the DB changes above
    os.rename(old_path, os.path.join(folder, disk_name))
    return {"name": name, "ok": True, "ext": ext, "new_filename": new_filename}


@frappe.whitelist()
def fix_document_extensions(items):
    """Add the correct extension to the files of the given Fund Documents.
    items: [{"name": ..., "ext": ...}] — ext is the type the user verified;
    when blank, the type detected from the content is used."""
    _require_fix_permission()
    import json
    if isinstance(items, str):
        items = json.loads(items)

    results = []
    for item in items:
        name = item.get("name") if isinstance(item, dict) else item
        ext = item.get("ext") if isinstance(item, dict) else None
        try:
            results.append(_fix_one_extension(name, ext))
            frappe.db.commit()
        except Exception as e:
            frappe.db.rollback()
            frappe.log_error(frappe.get_traceback(), f"Fix extension failed: {name}")
            results.append({"name": name, "ok": False, "error": str(e)})
    return {
        "fixed": sum(1 for r in results if r["ok"]),
        "failed": [r for r in results if not r["ok"]],
        "results": results,
    }
