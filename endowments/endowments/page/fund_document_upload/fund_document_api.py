import frappe
import re
from frappe.utils import cint

MONTH_TO_QUARTER = {
    'Apr': 'Q1', 'May': 'Q1', 'Jun': 'Q1',
    'Jul': 'Q2', 'Aug': 'Q2', 'Sep': 'Q2',
    'Oct': 'Q3', 'Nov': 'Q3', 'Dec': 'Q3',
    'Jan': 'Q4', 'Feb': 'Q4', 'Mar': 'Q4',
}

PATTERNS = [
    # Standard: FundName_FY_Mon_YY_Q1_CAT
    re.compile(r'^(?:\d+\s*-?\s*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)_([A-Z0-9]+)(?:\.[a-zA-Z]+)?$'),
    # Standard no category: FundName_FY_Mon_YY_Q1
    re.compile(r'^(?:\d+\s*-?\s*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)(?:\.[a-zA-Z]+)?$'),
    # Category stuck to quarter: Q4DDP
    re.compile(r'^(?:\d+\s*-?\s*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)([A-Z]+)(?:\.[a-zA-Z]+)?$'),
    # Monthly no quarter: FundName_FY_Mon_YY__CAT
    re.compile(r'^(?:\d+\s*-?\s*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})__([A-Z0-9]*)(?:\.[a-zA-Z]+)?$'),
    # Monthly no quarter no category: FundName_FY_Mon_YY_
    re.compile(r'^(?:\d+\s*-?\s*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(?:\.[a-zA-Z]+)?$'),
]

def parse_filename(filename, assign_quarter=True):
    name = filename
    # Remove extension
    ext = ''
    if '.' in name:
        parts = name.rsplit('.', 1)
        name = parts[0]
        ext = parts[1].lower()

    for i, pattern in enumerate(PATTERNS):
        m = pattern.match(filename.rsplit('.', 1)[0] if '.' in filename else filename)
        if not m:
            m = pattern.match(name)
        if m:
            groups = m.groups()
            fund = groups[0].strip()
            fy = groups[1]
            month = groups[2].capitalize()
            cal_year = '20' + groups[3]
            quarter = ''
            category = ''

            if i == 0:  # standard with cat
                quarter = groups[4]
                category = groups[5]
            elif i == 1:  # standard no cat
                quarter = groups[4]
            elif i == 2:  # stuck cat
                quarter = groups[4]
                category = groups[5]
            elif i == 3:  # monthly with cat
                category = groups[4] if groups[4] else ''
                if assign_quarter:
                    quarter = MONTH_TO_QUARTER.get(month, '')
            elif i == 4:  # monthly no cat
                if assign_quarter:
                    quarter = MONTH_TO_QUARTER.get(month, '')

            return {
                'fund_name': fund,
                'financial_year': fy,
                'month': month,
                'calendar_year': cint(cal_year),
                'quarter': quarter,
                'category': category,
                'file_extension': ext,
                'parseable': 1,
                'original_filename': filename,
            }

    return {
        'fund_name': '',
        'financial_year': '',
        'month': '',
        'calendar_year': 0,
        'quarter': '',
        'category': '',
        'file_extension': ext,
        'parseable': 0,
        'original_filename': filename,
    }


@frappe.whitelist()
def parse_filenames(filenames, assign_quarter=True):
    """Parse a list of filenames and return parsed metadata."""
    import json
    if isinstance(filenames, str):
        filenames = json.loads(filenames)
    assign_quarter = frappe.utils.cint(assign_quarter)

    results = []
    categories_found = set()

    for f in filenames:
        parsed = parse_filename(f, assign_quarter)
        if parsed['category']:
            categories_found.add(parsed['category'])
        results.append(parsed)

    # Auto-create missing categories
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
def save_fund_documents(records):
    """Bulk save Fund Document records with uploaded file URLs."""
    import json
    if isinstance(records, str):
        records = json.loads(records)

    saved = 0
    errors = []

    for r in records:
        try:
            doc = frappe.new_doc('Fund Document')
            doc.fund_name = r.get('fund_name', '')
            doc.financial_year = r.get('financial_year', '')
            doc.month = r.get('month', '')
            doc.calendar_year = cint(r.get('calendar_year', 0))
            doc.quarter = r.get('quarter', '')
            doc.category = r.get('category', '') or None
            doc.file = r.get('file_url', '')
            doc.original_filename = r.get('original_filename', '')
            doc.file_extension = r.get('file_extension', '')
            doc.parseable = cint(r.get('parseable', 0))
            doc.notes = r.get('notes', '')
            doc.insert(ignore_permissions=True)
            saved += 1
        except Exception as e:
            errors.append({'file': r.get('original_filename'), 'error': str(e)})

    frappe.db.commit()
    return {'saved': saved, 'errors': errors}


@frappe.whitelist()
def bulk_update_documents(records):
    """Bulk update unparseable Fund Document records from inline edit table."""
    import json
    if isinstance(records, str):
        records = json.loads(records)

    updated = 0
    errors = []

    for r in records:
        try:
            doc = frappe.get_doc('Fund Document', r['name'])
            doc.fund_name = r.get('fund_name', doc.fund_name)
            doc.financial_year = r.get('financial_year', doc.financial_year)
            doc.month = r.get('month', doc.month)
            doc.calendar_year = cint(r.get('calendar_year', doc.calendar_year))
            doc.quarter = r.get('quarter', doc.quarter)
            doc.category = r.get('category', doc.category) or None
            doc.notes = r.get('notes', doc.notes)
            doc.parseable = 1
            doc.save(ignore_permissions=True)
            updated += 1
        except Exception as e:
            errors.append({'name': r.get('name'), 'error': str(e)})

    frappe.db.commit()
    return {'updated': updated, 'errors': errors}


@frappe.whitelist()
def get_unparseable_documents():
    """Get all unparseable Fund Documents for inline editing."""
    docs = frappe.get_all('Fund Document',
        filters={'parseable': 0},
        fields=['name', 'fund_name', 'financial_year', 'month',
                'calendar_year', 'quarter', 'category',
                'original_filename', 'file_extension', 'notes'],
        order_by='original_filename asc'
    )
    return docs


@frappe.whitelist()
def get_categories():
    """Get all Fund Document Categories."""
    return frappe.get_all('Fund Document Category',
        fields=['category_code', 'category_name'],
        order_by='category_code asc'
    )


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
def check_duplicate_filenames(filenames):
    import json
    if isinstance(filenames, str):
        filenames = json.loads(filenames)
    existing = frappe.get_all('Fund Document',
        filters={'original_filename': ['in', filenames]},
        pluck='original_filename'
    )
    return existing
