import frappe
import re
import os
from frappe.utils import cint

MONTH_TO_QUARTER = {
    'Apr': 'Q1', 'May': 'Q1', 'Jun': 'Q1',
    'Jul': 'Q2', 'Aug': 'Q2', 'Sep': 'Q2',
    'Oct': 'Q3', 'Nov': 'Q3', 'Dec': 'Q3',
    'Jan': 'Q4', 'Feb': 'Q4', 'Mar': 'Q4',
}

# New format: {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}_{quarter}_{month}_{category}_{file_reference}
# FY may appear as FY2526 or bare 2526; sub_head may contain hyphens; month is case-insensitive 3-letter
NEW_PATTERN = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})_(Q\d)_([A-Za-z]{3})_([^_]+)_([^_]+)(?:\.[a-zA-Z]+)?$',
    re.IGNORECASE
)

# New format — month before quarter:
# {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}_{month}_{cal_year_2digit}_{quarter}_{category}_{file_reference}
NEW_PATTERN_MONTH_FIRST = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d)_([^_]+)_([^_]+)(?:\.[a-zA-Z]+)?$',
    re.IGNORECASE
)

# New format — quarter missing (double underscore):
# {status}_{asset_head_shortcode}_{sub_head}_{fund_name}_{FY}_{month}_{cal_year_2digit}__{category}_{file_reference}
NEW_PATTERN_NO_QTR = re.compile(
    r'^([^_]+)_([^_]+)_([^_]+)_(.+?)_(FY\d{4}|\d{4})_([A-Za-z]{3})_(\d{2})__([^_]+)_([^_]+)(?:\.[a-zA-Z]+)?$',
    re.IGNORECASE
)

# Legacy patterns (fund_name first, then FY)
PATTERNS = [
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)_([A-Z0-9]+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)([A-Z]+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})__([A-Z0-9]+)(?:_([A-Z0-9]+))?(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(?:\.[a-zA-Z]+)?$'),
]


def _get_mapping_display(ah_id, asset_token, sub_token):
    """Return a human-readable error message for an invalid mapping combination."""
    mappings = _get_all_mappings()
    ah_name  = next((m['asset_name'] for m in mappings if m['asset_head'] == ah_id), asset_token)
    return (
        f"Asset Head '{ah_name}' / Sub Head '{sub_token}' combination not found "
        f"in Asset Head Sub Head master table."
    )


def _validate_asset_sub_head(asset_head_id, sub_head_id):
    """
    Return True if the combination exists in Asset Head Sub Head mapping.
    Converts IDs to strings before comparison to handle int/str type differences
    between Frappe's db.sql return types and incoming JSON string values.
    """
    if not asset_head_id or not sub_head_id:
        return True   # partial fill — skip

    ah_str = str(asset_head_id).strip()
    sh_str = str(sub_head_id).strip()

    mappings = _get_all_mappings()
    for m in mappings:
        m_ah = m.get('asset_head_id')
        m_sh = m.get('sub_head_id')
        if m_ah is not None and m_sh is not None:
            if str(m_ah).strip() == ah_str and str(m_sh).strip() == sh_str:
                return True
    return False


# ── Cached mapping table ───────────────────────────────────────────────────────
_MAPPING_CACHE = None

def _get_all_mappings():
    """
    Return the full Asset Head Sub Head mapping.
    The mapping table stores asset_head as the asset_name (e.g. "Equity", "Non-Equity")
    and sub_head as name1 (e.g. "AIF – VD (Venture Debt)"), NOT autoincrement IDs.
    We join on display name fields and also resolve the autoincrement IDs for saving.
    Cached per-call (reset at the start of each whitelist function).
    """
    global _MAPPING_CACHE
    if _MAPPING_CACHE is not None:
        return _MAPPING_CACHE

    rows = frappe.db.sql("""
        SELECT
            ash.asset_head  AS asset_name,
            ash.sub_head    AS sub_name1,
            ah.name         AS asset_head_id,
            ah.shortcode    AS shortcode,
            sh.name         AS sub_head_id
        FROM `tabAsset Head Sub Head` ash
        LEFT JOIN `tabAsset Head` ah ON ah.asset_name = ash.asset_head
        LEFT JOIN `tabSub Head`   sh ON sh.name1      = ash.sub_head
    """, as_dict=True)

    _MAPPING_CACHE = rows or []
    return _MAPPING_CACHE


def _find_mapping_by_tokens(asset_token, sub_token):
    """
    Look up the Asset Head Sub Head mapping table using the filename tokens:
      asset_token — the shortcode (EQ, NEQ) or asset name (Equity, NonEquity)
      sub_token   — the sub head part (AIF-VD, MF, AIF-PM …)

    Resolution uses the combined mapping table as a single source of truth:
      1. Match asset_head by shortcode stored in the mapping (e.g. EQ → Equity)
      2. If no shortcode match, match by normalised asset_name (NonEquity → Non-Equity)
      3. Match sub_head by normalised name1 (AIF-VD → AIF – VD (Venture Debt))

    Returns (asset_head_id, sub_head_id, is_valid)
      is_valid = True  if the combination was found in the mapping table
      is_valid = False if neither token could be matched at all
      is_valid = None  if asset matched but sub didn't (invalid combo)
    """
    if not asset_token or not sub_token:
        return None, None, False

    asset_norm = _strip_separators(asset_token)
    sub_norm   = _normalize(sub_token)

    mappings = _get_all_mappings()

    # Find all rows where the asset token matches (by shortcode or display name)
    matched_asset_names = set()
    for m in mappings:
        sc = _strip_separators(m.get('shortcode') or '')
        an = _strip_separators(m.get('asset_name') or '')
        if sc == asset_norm or an == asset_norm:
            matched_asset_names.add(m.get('asset_name') or '')

    if not matched_asset_names:
        return None, None, False   # asset head token not found in mapping at all

    # Among matching asset heads, find one whose sub head also matches
    for m in mappings:
        if (m.get('asset_name') or '') not in matched_asset_names:
            continue
        if _normalize(m.get('sub_name1') or '') == sub_norm:
            # Return the autoincrement IDs for saving in Fund Document
            return m.get('asset_head_id'), m.get('sub_head_id'), True

    # Asset head matched but sub_head not mapped to it → invalid combination
    # Return asset_head_id of first matched row for error reporting
    first_match = next((m for m in mappings if (m.get('asset_name') or '') in matched_asset_names), {})
    return first_match.get('asset_head_id'), None, None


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
    """Return all Asset Head records with id, name and shortcode."""
    rows = frappe.get_all('Asset Head',
        fields=['name', 'asset_name', 'shortcode'],
        order_by='asset_name asc'
    )
    return [{'id': r['name'], 'label': r['asset_name'], 'shortcode': r['shortcode'] or ''} for r in rows]


@frappe.whitelist()
def get_valid_sub_heads(asset_head_id):
    """
    Return Sub Head records that are valid for the given Asset Head.
    Uses the mapping cache (which joins on display names) so it works correctly
    regardless of whether the mapping stores IDs or display names.
    """
    if not asset_head_id:
        return []

    asset_head_id = str(asset_head_id)
    mappings = _get_all_mappings()

    # Filter mapping rows where the asset_head_id matches the resolved autoincrement ID
    seen_sh_ids = set()
    result = []
    for m in mappings:
        if str(m.get('asset_head_id') or '') != asset_head_id:
            continue
        sh_id    = m.get('sub_head_id')
        sh_label = m.get('sub_name1') or ''
        if sh_id and sh_id not in seen_sh_ids:
            seen_sh_ids.add(sh_id)
            result.append({'id': str(sh_id), 'label': sh_label})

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


def _resolve_asset_head(token):
    """
    Return Asset Head name (ID) for a given token.
    Resolution order:
      1. Exact shortcode match          (EQ, NEQ, AC, KM …)
      2. Exact asset_name match         (case-insensitive)
      3. Separator-stripped name match  ('NonEquity' == 'Non-Equity')
    Partial substring matching is intentionally omitted to prevent
    'NonEquity' from resolving to 'Equity'.
    """
    if not token:
        return None

    token = token.strip()

    # 1. Exact shortcode
    result = frappe.db.get_value('Asset Head', {'shortcode': token}, 'name')
    if result:
        return result

    all_heads = frappe.get_all('Asset Head', fields=['name', 'asset_name', 'shortcode'])

    # 2. Exact asset_name (case-insensitive)
    token_lower = token.lower()
    for h in all_heads:
        if (h.get('asset_name') or '').strip().lower() == token_lower:
            return h['name']

    # 3. Separator-stripped match: 'NonEquity' → 'nonequity' == 'non-equity' stripped
    token_stripped = _strip_separators(token)
    for h in all_heads:
        if _strip_separators(h.get('asset_name') or '') == token_stripped:
            return h['name']

    return None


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


def _resolve_sub_head(name_val):
    """Return Sub Head name (ID) matching name1, with fuzzy dash/space/parenthesis normalisation."""
    if not name_val:
        return None
    # Exact match first
    result = frappe.db.get_value('Sub Head', {'name1': name_val}, 'name')
    if result:
        return result
    # Fuzzy: normalise both sides and compare
    target = _normalize(name_val)
    all_sh = frappe.get_all('Sub Head', fields=['name', 'name1'])
    for sh in all_sh:
        if _normalize(sh['name1']) == target:
            return sh['name']
    return None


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
        month    = month.capitalize()
        quarter  = quarter.upper() if quarter else MONTH_TO_QUARTER.get(month, '')
        category = category.upper()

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
            # Found in mapping → store resolved IDs for direct use in save
            result['_resolved_asset_head_id'] = ah_id
            result['_resolved_sub_head_id']   = sh_id
        elif is_valid is None:
            # Asset head matched but sub_head not valid for this asset head
            ah_name = frappe.db.get_value('Asset Head', ah_id, 'asset_name') or asset_token
            result['invalid_combination']     = True
            result['invalid_combination_msg'] = (
                f"'{ah_name}' (Asset Head) has no Sub Head '{sub_token}' in the "
                f"Asset Head Sub Head mapping. Please check the mapping."
            )
        elif is_valid is False and (asset_token or sub_token):
            # Neither token matched anything in the mapping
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

    # Try legacy patterns
    for i, pattern in enumerate(PATTERNS):
        m = pattern.match(name)
        if m:
            groups = m.groups()
            fund = groups[0].strip()
            fy = groups[1]
            month = groups[2].capitalize()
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

    # Pre-load (and reset) mapping cache once for the whole batch
    global _MAPPING_CACHE
    _MAPPING_CACHE = None
    _get_all_mappings()

    for f in filenames:
        parsed = parse_filename(f)
        if parsed['category']:
            categories_found.add(parsed['category'])

        # For fallback-parsed files (parseable=0), also try mapping-table resolution
        # so Status/Asset Head/Sub Head display in the review table
        if not parsed.get('_resolved_asset_head_id') and not parsed.get('invalid_combination'):
            shortcode = parsed.get('asset_head_shortcode', '').strip()
            sh_name   = parsed.get('sub_head_name', '').strip()
            if shortcode and sh_name:
                ah_id, sh_id, is_valid = _find_mapping_by_tokens(shortcode, sh_name)
                if is_valid is True:
                    parsed['_resolved_asset_head_id'] = ah_id
                    parsed['_resolved_sub_head_id']   = sh_id
                elif is_valid is None:
                    ah_name = frappe.db.get_value('Asset Head', ah_id, 'asset_name') or shortcode
                    parsed['invalid_combination']     = True
                    parsed['invalid_combination_msg'] = (
                        f"'{ah_name}' (Asset Head) has no Sub Head '{sh_name}' in the "
                        f"Asset Head Sub Head mapping."
                    )
                elif is_valid is False:
                    parsed['invalid_combination']     = True
                    parsed['invalid_combination_msg'] = (
                        f"No mapping found for Asset Head '{shortcode}' / Sub Head '{sh_name}'."
                    )

        results.append(parsed)

    for code in categories_found:
        if not frappe.db.exists('Fund Document Category', code):
            doc = frappe.new_doc('Fund Document Category')
            doc.category_code = code
            doc.category_name = ''
            doc.insert(ignore_permissions=True)
    frappe.db.commit()

    return {
        'files': results,
        'categories_found': sorted(list(categories_found)),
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
    """
    import json
    if isinstance(records, str):
        records = json.loads(records)

    duplicates = []

    for rec in records:
        original_filename = rec.get('original_filename', '')
        fund_name     = (rec.get('fund_name') or '').strip()
        financial_year = (rec.get('financial_year') or '').strip()
        month         = (rec.get('month') or '').capitalize().strip()

        # Must have at least fund_name + FY + month to attempt a meaningful check
        if not fund_name or not financial_year or not month:
            continue

        # Auto-derive quarter from month if not provided
        quarter = (rec.get('quarter') or MONTH_TO_QUARTER.get(month, '')).strip()

        # Resolve asset_head and sub_head IDs via the Asset Head Sub Head mapping table
        asset_head_id = rec.get('_resolved_asset_head_id') or rec.get('asset_head', '') or None
        sub_head_id   = rec.get('_resolved_sub_head_id')   or rec.get('sub_head', '')   or None
        if not asset_head_id or not sub_head_id:
            shortcode = rec.get('asset_head_shortcode', '').strip()
            sub_name  = rec.get('sub_head_name', '').strip()
            if shortcode and sub_name:
                ah_id_m, sh_id_m, is_valid_m = _find_mapping_by_tokens(shortcode, sub_name)
                if is_valid_m is True:
                    asset_head_id = ah_id_m
                    sub_head_id   = sh_id_m
        status = (
            _resolve_current_fund_status(rec.get('current_fund_status', ''))
            or None
        )
        category  = (rec.get('category') or '').strip() or None
        file_ref  = (rec.get('file_reference') or '').strip() or None

        # A record without file_reference is incomplete (legacy/needs-review format).
        # It cannot be a definitive duplicate of a complete new-format record.
        # Only run the duplicate check when the incoming file has a file_reference.
        if not file_ref:
            continue

        # Build filters using all available fields for an exact combination match
        filters = {
            'fund_name':      fund_name,
            'financial_year': financial_year,
            'month':          month,
            'file_reference': file_ref,
        }
        if quarter:       filters['quarter']             = quarter
        if category:      filters['category']            = category
        if asset_head_id: filters['asset_head']          = asset_head_id
        if sub_head_id:   filters['sub_head']            = sub_head_id
        if status:        filters['current_fund_status'] = status

        existing = frappe.get_all('Fund Document', filters=filters, pluck='name', limit=1)
        if existing:
            duplicates.append(original_filename)

    return duplicates


@frappe.whitelist()
def save_fund_documents(records):
    import json
    if isinstance(records, str):
        records = json.loads(records)

    saved = 0
    errors = []

    for i, r in enumerate(records):
        try:
            file_ref = r.get('file_reference', '').strip()

            # Resolve status
            status_id = _resolve_current_fund_status(r.get('current_fund_status', '')) or None

            # Use pre-resolved IDs from parse phase (already validated against mapping table)
            asset_head_id = r.get('_resolved_asset_head_id') or r.get('asset_head', '') or None
            sub_head_id   = r.get('_resolved_sub_head_id')   or r.get('sub_head', '')   or None

            # If IDs are still missing, look up via mapping table now
            if not asset_head_id or not sub_head_id:
                shortcode = r.get('asset_head_shortcode', '').strip()
                sub_name  = r.get('sub_head_name', '').strip()
                if shortcode and sub_name:
                    _MAPPING_CACHE_local = None   # ensure fresh load
                    global _MAPPING_CACHE
                    _MAPPING_CACHE = None
                    ah_id_m, sh_id_m, is_valid_m = _find_mapping_by_tokens(shortcode, sub_name)
                    if is_valid_m is True:
                        asset_head_id = ah_id_m
                        sub_head_id   = sh_id_m
                    elif not r.get('skip_combination_check'):
                        errors.append({'file': r.get('original_filename'),
                                       'error': f"No mapping found for Asset Head '{shortcode}' / Sub Head '{sub_name}' in Asset Head Sub Head master."})
                        continue
            # Note: if pre-resolved IDs exist, the combination was already validated during
            # parse_filenames — no need to re-validate here to avoid double-query overhead.

            doc = frappe.new_doc('Fund Document')
            doc.current_fund_status = status_id
            doc.asset_head          = asset_head_id
            doc.sub_head            = sub_head_id
            doc.file_reference      = r.get('file_reference', '')
            doc.fund_name           = r.get('fund_name', '')
            doc.financial_year      = r.get('financial_year', '')
            doc.month               = r.get('month', '')
            doc.calendar_year       = cint(r.get('calendar_year', 0))
            doc.quarter             = r.get('quarter', '')
            doc.category            = r.get('category', '') or None
            doc.file                = r.get('file_url', '')
            doc.original_filename   = r.get('original_filename', '')
            doc.file_extension      = r.get('file_extension', '')
            doc.parseable           = cint(r.get('parseable', 0))
            doc.notes               = r.get('notes', '')
            doc.insert(ignore_permissions=True)
            saved += 1
            if (i + 1) % 100 == 0:
                frappe.db.commit()
        except Exception as e:
            errors.append({'file': r.get('original_filename'), 'error': str(e)})

    frappe.db.commit()
    return {'saved': saved, 'errors': errors}


@frappe.whitelist()
def bulk_update_documents(records):
    import json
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
                ah_name = frappe.db.get_value('Asset Head', new_ah, 'asset_name') or new_ah or ''
                sh_name = frappe.db.get_value('Sub Head',   new_sh, 'name1')      or new_sh or ''
                errors.append({'name': r.get('name'), 'error': f"Invalid combination: Asset Head '{ah_name}' does not map to Sub Head '{sh_name}'. Update the Asset Head Sub Head mapping first, or choose a valid combination."})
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
            if (doc.fund_name and doc.financial_year and doc.month and doc.category
                    and doc.current_fund_status and doc.asset_head and doc.sub_head and doc.file_reference):
                doc.parseable = 1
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
    """Rename the physical file using the new format:
    {status}_{asset_head_short}_{sub_head}_{fund_name}_{FY}_{quarter}_{month}_{category}_{file_reference}.{ext}
    """
    frappe.db.commit()
    frappe.clear_document_cache("Fund Document", name)
    doc = frappe.get_doc("Fund Document", name)

    if not doc.file or not doc.fund_name or not doc.financial_year or not doc.month:
        return {"error": f"Missing required fields: file={doc.file} fund={doc.fund_name} fy={doc.financial_year} month={doc.month}"}

    quarter    = doc.quarter or ''
    category   = doc.category or ''
    file_ref   = doc.file_reference or ''
    status     = doc.current_fund_status or ''

    # Resolve asset head shortcode
    asset_short = ''
    if doc.asset_head:
        asset_short = frappe.db.get_value('Asset Head', doc.asset_head, 'shortcode') or ''

    # Resolve sub head display name and sanitize for filesystem use
    sub_name = ''
    if doc.sub_head:
        raw = frappe.db.get_value('Sub Head', doc.sub_head, 'name1') or ''
        # Replace en/em dashes with hyphens, collapse spaces to hyphens, strip non-safe chars
        import re as _re
        sub_name = raw.replace('–', '-').replace('—', '-')
        sub_name = _re.sub(r'\s+', '-', sub_name)
        sub_name = _re.sub(r'[^A-Za-z0-9\-_\(\)]', '', sub_name)

    # All 5 new-format fields must be present to use new format
    if status and asset_short and sub_name and category and file_ref:
        new_name = (
            f"{status}_{asset_short}_{sub_name}_{doc.fund_name}_"
            f"{doc.financial_year}_{quarter}_{doc.month}_{category}_{file_ref}.{doc.file_extension}"
        )
    else:
        # Legacy format — consistent without trailing separators
        cal_year = str(doc.calendar_year)[-2:] if doc.calendar_year else '00'
        parts = [doc.fund_name, doc.financial_year, doc.month, cal_year]
        if quarter:   parts.append(quarter)
        if category:  parts.append(category)
        new_name = '_'.join(parts) + f".{doc.file_extension}"

    try:
        file_doc = frappe.get_all('File', filters={'file_url': doc.file}, limit=1)
        if file_doc:
            # Physical file record exists — rename on disk and update URL
            f = frappe.get_doc('File', file_doc[0].name)
            old_path = f.get_full_path()
            new_path = os.path.join(os.path.dirname(old_path), new_name)

            if os.path.exists(old_path):
                if os.path.exists(new_path) and old_path != new_path:
                    base, ext = new_name.rsplit('.', 1)
                    counter = 2
                    while os.path.exists(os.path.join(os.path.dirname(old_path), f"{base}_{counter}.{ext}")):
                        counter += 1
                    new_name = f"{base}_{counter}.{ext}"
                    new_path = os.path.join(os.path.dirname(old_path), new_name)
                os.rename(old_path, new_path)

            new_url = doc.file.rsplit('/', 1)[0] + '/' + new_name
            f.file_name = new_name
            f.file_url  = new_url
            f.save(ignore_permissions=True)

            doc.file              = new_url
            doc.original_filename = new_name
            doc.save(ignore_permissions=True)
            frappe.db.commit()
            return {'renamed': new_name, 'file_url': new_url}
        else:
            # No File doctype record (e.g. email attachment stored differently).
            # Update metadata and mark the document name — physical file stays as-is.
            doc.original_filename = new_name
            doc.save(ignore_permissions=True)
            frappe.db.commit()
            return {'renamed': new_name, 'file_url': doc.file or ''}
    except Exception as e:
        return {'error': str(e)}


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
def get_all_fund_documents():
    docs = frappe.get_all('Fund Document',
        fields=['name', 'current_fund_status', 'asset_head', 'sub_head', 'file_reference',
                'fund_name', 'financial_year', 'month', 'calendar_year',
                'quarter', 'category', 'file', 'original_filename', 'file_extension',
                'parseable', 'source', 'email_log', 'modified', 'creation'],
        limit_page_length=0,
        order_by='modified desc'
    )

    # Resolve display names for Asset Head and Sub Head (batch lookups)
    ah_ids = list({d['asset_head'] for d in docs if d.get('asset_head')})
    sh_ids = list({d['sub_head']   for d in docs if d.get('sub_head')})

    ah_map = {}
    if ah_ids:
        for row in frappe.get_all('Asset Head', filters={'name': ['in', ah_ids]},
                                  fields=['name', 'asset_name']):
            ah_map[str(row['name'])] = row['asset_name'] or str(row['name'])

    sh_map = {}
    if sh_ids:
        for row in frappe.get_all('Sub Head', filters={'name': ['in', sh_ids]},
                                  fields=['name', 'name1']):
            sh_map[str(row['name'])] = row['name1'] or str(row['name'])

    # Batch resolve sender_email from linked Email Log (only for email-sourced docs)
    el_ids = list({d['email_log'] for d in docs if d.get('email_log')})
    el_map = {}
    if el_ids:
        for row in frappe.get_all('Email Log', filters={'name': ['in', el_ids]},
                                  fields=['name', 'sender_email', 'sender_name']):
            el_map[row['name']] = row.get('sender_email') or row.get('sender_name') or ''

    for d in docs:
        d['asset_head_name'] = ah_map.get(str(d.get('asset_head') or ''), d.get('asset_head') or '')
        d['sub_head_name']   = sh_map.get(str(d.get('sub_head')   or ''), d.get('sub_head')   or '')
        d['sender_email']    = el_map.get(d.get('email_log') or '', '')

    return docs
