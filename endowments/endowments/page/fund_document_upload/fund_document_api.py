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

PATTERNS = [
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)_([A-Z0-9]+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(Q\d+)([A-Z]+)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})__([A-Z0-9]*)(?:\.[a-zA-Z]+)?$'),
    re.compile(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})_([A-Za-z]{3})_(\d{2})_(?:\.[a-zA-Z]+)?$'),
]

def parse_filename(filename):
    name = filename
    ext = ''
    if '.' in name:
        parts = name.rsplit('.', 1)
        name = parts[0]
        ext = parts[1].lower()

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

            if i == 0:
                quarter = groups[4]
                category = groups[5]
            elif i == 1:
                quarter = groups[4]
            elif i == 2:
                quarter = groups[4]
                category = groups[5]
            elif i == 3:
                category = groups[4] if groups[4] else ''
            # i == 4: no category, quarter from month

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

    # Best-effort: try to extract fund name and FY even if full parse fails
    import re as _re
    fund_name = ''
    financial_year = ''
    m = _re.match(r'^(?:\d+[\s\-\.]*)?(.+?)_(FY\d{4})', name)
    if m:
        fund_name = m.group(1).strip()
        financial_year = m.group(2)

    return {
        'fund_name': fund_name,
        'financial_year': financial_year,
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
    import json
    if isinstance(filenames, str):
        filenames = json.loads(filenames)

    results = []
    categories_found = set()

    for f in filenames:
        parsed = parse_filename(f)
        if parsed['category']:
            categories_found.add(parsed['category'])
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
def save_fund_documents(records):
    import json
    if isinstance(records, str):
        records = json.loads(records)

    saved = 0
    errors = []

    for i, r in enumerate(records):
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
            frappe.log_error(f'bulk_update: {r}', 'BulkUpdate')
            doc = frappe.get_doc('Fund Document', r['name'])
            doc.fund_name = r.get('fund_name', doc.fund_name)
            doc.financial_year = r.get('financial_year', doc.financial_year)
            doc.month = r.get('month', doc.month)
            doc.calendar_year = cint(r.get('calendar_year', doc.calendar_year))
            doc.quarter = r.get('quarter', doc.quarter)
            doc.category = r.get('category', doc.category) or None
            doc.notes = r.get('notes', doc.notes)
            # Mark parseable if all required fields filled
            if doc.fund_name and doc.financial_year and doc.month and doc.category:
                doc.parseable = 1
            doc.save(ignore_permissions=True)
            updated += 1
        except Exception as e:
            errors.append({'name': r.get('name'), 'error': str(e)})

    frappe.db.commit()
    return {'updated': updated, 'errors': errors}


@frappe.whitelist()
def get_unparseable_documents():
    return frappe.get_all('Fund Document',
        filters={'parseable': 0},
        fields=['name', 'fund_name', 'financial_year', 'month',
                'calendar_year', 'quarter', 'category',
                'original_filename', 'file_extension', 'file', 'notes'],
        order_by='original_filename asc'
    )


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
    """Rename the physical file to match current metadata fields."""
    frappe.db.commit()
    frappe.clear_document_cache("Fund Document", name)
    doc = frappe.get_doc("Fund Document", name)
    if not doc.file or not doc.fund_name or not doc.financial_year or not doc.month:
        return {"error": f"Missing: file={doc.file} fund={doc.fund_name} fy={doc.financial_year} month={doc.month}"}
    # Build new filename
    quarter = doc.quarter or ''
    category = doc.category or ''
    cal_year = str(doc.calendar_year)[-2:] if doc.calendar_year else '00'

    if quarter and category:
        new_name = f"{doc.fund_name}_{doc.financial_year}_{doc.month}_{cal_year}_{quarter}_{category}.{doc.file_extension}"
    elif quarter:
        new_name = f"{doc.fund_name}_{doc.financial_year}_{doc.month}_{cal_year}_{quarter}.{doc.file_extension}"
    else:
        new_name = f"{doc.fund_name}_{doc.financial_year}_{doc.month}_{cal_year}_.{doc.file_extension}"

    # Rename file in Frappe
    try:
        file_doc = frappe.get_all('File', filters={'file_url': doc.file}, limit=1)
        if file_doc:
            f = frappe.get_doc('File', file_doc[0].name)
            old_path = f.get_full_path()
            new_path = os.path.join(os.path.dirname(old_path), new_name)

            if os.path.exists(old_path):
                # Avoid overwriting existing file — append suffix if needed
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
            f.file_url = new_url
            f.save(ignore_permissions=True)

            doc.file = new_url
            doc.original_filename = new_name
            doc.save(ignore_permissions=True)
            frappe.db.commit()
            return {'renamed': new_name, 'file_url': new_url}
    except Exception as e:
        return {'error': str(e)}

    return {'error': 'File not found in storage'}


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
    return frappe.get_all('Fund Document',
        fields=['name', 'fund_name', 'financial_year', 'month', 'calendar_year',
                'quarter', 'category', 'file', 'original_filename', 'file_extension', 'parseable'],
        limit_page_length=0,
        order_by='financial_year desc, fund_name asc'
    )
