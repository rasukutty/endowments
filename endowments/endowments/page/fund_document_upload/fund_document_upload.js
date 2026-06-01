frappe.pages['fund-document-upload'].on_page_load = function(wrapper) {

$('<style>').text(`
  .fdu-wrap { padding: 20px; max-width: 1100px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

  .fdu-dropzone {
    border: 2px dashed #2980b9; border-radius: 10px;
    background: #f0f7ff; padding: 40px; text-align: center;
    cursor: pointer; margin-bottom: 20px; transition: .2s;
  }
  .fdu-dropzone:hover, .fdu-dropzone.dragover { background: #dbeeff; border-color: #1a3a5c; }
  .fdu-dropzone-icon { font-size: 40px; margin-bottom: 10px; }
  .fdu-dropzone-text { color: #555; font-size: 14px; }
  .fdu-file-input { display: none; }

  .fdu-btn { padding: 9px 24px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; margin: 0 6px 0 0; transition: .15s; }
  .fdu-btn-primary { background: #2980b9; color: #fff; }
  .fdu-btn-primary:hover { background: #1a3a5c; }
  .fdu-btn-secondary { background: #fff; color: #2980b9; border: 1px solid #2980b9; }
  .fdu-btn-success { background: #27ae60; color: #fff; }
  .fdu-btn-success:hover { background: #1e8449; }
  .fdu-btn-warn { background: #e67e22; color: #fff; }

  .fdu-section {
    background: #fff; border: 1px solid #dce3eb; border-radius: 10px;
    padding: 20px; margin-bottom: 20px; display: none;
  }
  .fdu-section-title { font-size: 15px; font-weight: 700; margin-bottom: 4px; }
  .fdu-section-sub { font-size: 12px; color: #7f8c8d; margin-bottom: 14px; }

  .fdu-cat-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .fdu-cat-table th { background: #eaf2fb; color: #1a3a5c; font-weight: 700; padding: 8px 12px; text-align: left; }
  .fdu-cat-table td { padding: 6px 8px; border-bottom: 1px solid #f0f4f8; }
  .fdu-cat-table input { width: 100%; border: 1px solid #dce3eb; border-radius: 4px; padding: 5px 8px; font-size: 13px; }

  .fdu-summary-bar {
    display: flex; gap: 16px; margin-bottom: 14px; flex-wrap: wrap;
  }
  .fdu-stat { background: #f0f4f8; border-radius: 8px; padding: 10px 16px; font-size: 13px; }
  .fdu-stat strong { font-size: 20px; display: block; }
  .fdu-stat.ok strong { color: #27ae60; }
  .fdu-stat.bad strong { color: #e74c3c; }

  .fdu-progress { display: none; margin-bottom: 20px; }
  .fdu-progress-bar-wrap { background: #eee; border-radius: 10px; height: 10px; margin-top: 8px; }
  .fdu-progress-bar { background: #2980b9; height: 10px; border-radius: 10px; transition: width .3s; }
  .fdu-progress-text { font-size: 13px; color: #555; }

  .fdu-scroll { max-height: 320px; overflow-y: auto; border: 1px solid #eee; border-radius: 6px; }
  table.fdu-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.fdu-tbl th { background: #1a3a5c; color: #fff; padding: 8px 10px; text-align: left; position: sticky; top: 0; white-space: nowrap; }
  table.fdu-tbl td { padding: 6px 10px; border-bottom: 1px solid #f0f4f8; white-space: nowrap; }
  table.fdu-tbl tr.valid-row { background: #f0fff4; }
  table.fdu-tbl tr.invalid-row { background: #fff5f5; }
  .fdu-badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  .fdu-badge-ok { background: #d5f5e3; color: #1e8449; }
  .fdu-badge-bad { background: #fde8e8; color: #c0392b; }

  .fdu-actions { display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap; }
`).appendTo('head');

const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Document Upload',
    single_column: true
});

page.add_action_item('View Dashboard', () => {
    frappe.set_route('fund-document-dashboard');
});

page.main.html(`
<div class="fdu-wrap">

  <div class="fdu-dropzone" id="fdu-dropzone">
    <div class="fdu-dropzone-icon">📁</div>
    <div class="fdu-dropzone-text">
      <strong>Click to select files</strong> or drag and drop here<br>
      <span style="font-size:12px;color:#999">PDF, XLSX, DOCX, PPTX supported · Quarter auto-assigned from month</span>
    </div>
    <input type="file" id="fdu-file-input" class="fdu-file-input" multiple
      accept=".pdf,.xlsx,.xls,.docx,.pptx,.csv,.msg,.zip,.xlsm">
  </div>

  <div class="fdu-progress" id="fdu-progress">
    <div class="fdu-progress-text" id="fdu-progress-text">Uploading...</div>
    <div class="fdu-progress-bar-wrap">
      <div class="fdu-progress-bar" id="fdu-progress-bar" style="width:0%"></div>
    </div>
  </div>

  <!-- CATEGORY SETUP -->
  <div class="fdu-section" id="fdu-cat-section">
    <div class="fdu-section-title" style="color:#1a3a5c">📋 New Category Codes Found</div>
    <div class="fdu-section-sub">Add English names for these codes (optional but recommended).</div>
    <table class="fdu-cat-table">
      <thead><tr><th>Code</th><th>English Name</th></tr></thead>
      <tbody id="fdu-cat-tbody"></tbody>
    </table>
    <div class="fdu-actions">
      <button class="fdu-btn fdu-btn-primary" id="btn-save-cats">Save & Continue →</button>
    </div>
  </div>

  <!-- PREVIEW: VALID + INVALID -->
  <div class="fdu-section" id="fdu-preview-section">
    <div class="fdu-section-title" style="color:#1a3a5c">Preview</div>
    <div class="fdu-summary-bar" id="fdu-summary-bar"></div>

    <!-- VALID FILES -->
    <div id="valid-block">
      <div style="font-weight:700;color:#27ae60;margin-bottom:6px" id="valid-title"></div>
      <div class="fdu-scroll">
        <table class="fdu-tbl">
          <thead>
            <tr><th>Filename</th><th>Fund Name</th><th>FY</th><th>Month</th><th>Cal Year</th><th>Quarter</th><th>Category</th></tr>
          </thead>
          <tbody id="fdu-valid-tbody"></tbody>
        </table>
      </div>
    </div>

    <!-- INVALID FILES -->
    <div id="invalid-block" style="margin-top:16px;display:none">
      <div style="font-weight:700;color:#e74c3c;margin-bottom:6px" id="invalid-title"></div>
      <div class="fdu-scroll">
        <table class="fdu-tbl">
          <thead>
            <tr><th>Filename</th><th>Reason</th><th>Fund Name</th><th>FY</th><th>Month</th><th>Category</th></tr>
          </thead>
          <tbody id="fdu-invalid-tbody"></tbody>
        </table>
      </div>
    </div>

    <div class="fdu-actions">
      <button class="fdu-btn fdu-btn-success" id="btn-import">⬆ Import Valid Files</button>
      <button class="fdu-btn fdu-btn-warn" id="btn-download-rejects" style="display:none">⬇ Download Rejection List</button>
      <button class="fdu-btn fdu-btn-secondary" id="btn-reset">✕ Start Over</button>
    </div>
  </div>

</div>
`);

// ── STATE ────────────────────────────────────────────────────────────────────
let selectedFiles = [];
let validFiles = [];
let invalidFiles = [];
let categoriesFound = [];

const MONTH_TO_QUARTER = {
    'Apr': 'Q1', 'May': 'Q1', 'Jun': 'Q1',
    'Jul': 'Q2', 'Aug': 'Q2', 'Sep': 'Q2',
    'Oct': 'Q3', 'Nov': 'Q3', 'Dec': 'Q3',
    'Jan': 'Q4', 'Feb': 'Q4', 'Mar': 'Q4',
};

// ── FILE SELECTION ───────────────────────────────────────────────────────────
$('#fdu-dropzone').on('click', function(e) {
    if (e.target.id !== 'fdu-file-input') document.getElementById('fdu-file-input').click();
});

$('#fdu-file-input').on('change', function() {
    selectedFiles = Array.from(this.files);
    if (selectedFiles.length) parseAndValidate();
});

const dz = document.getElementById('fdu-dropzone');
dz.addEventListener('dragover', e => { e.preventDefault(); $(dz).addClass('dragover'); });
dz.addEventListener('dragleave', () => $(dz).removeClass('dragover'));
dz.addEventListener('drop', e => {
    e.preventDefault(); $(dz).removeClass('dragover');
    selectedFiles = Array.from(e.dataTransfer.files);
    if (selectedFiles.length) parseAndValidate();
});

// ── PARSE & VALIDATE ─────────────────────────────────────────────────────────
function parseAndValidate() {
    const filenames = selectedFiles.map(f => f.name);

    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.parse_filenames',
        args: { filenames: JSON.stringify(filenames), assign_quarter: 1 },
        callback: r => {
            const results = r.message.files;
            categoriesFound = r.message.categories_found;

            validFiles = [];
            invalidFiles = [];

            // Check for duplicates already in DB
            const filenames = results.map(r => r.original_filename);
            frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.check_duplicate_filenames',
                args: { filenames: JSON.stringify(filenames) },
                callback: dr => {
                    const existingSet = new Set(dr.message || []);

                    results.forEach((parsed, i) => {
                        const file = selectedFiles[i];
                        const reasons = [];
                        if (existingSet.has(parsed.original_filename)) reasons.push('Duplicate — already imported');
                        else {
                            if (!parsed.fund_name) reasons.push('Missing fund name');
                            if (!parsed.financial_year) reasons.push('Missing financial year');
                            if (!parsed.month) reasons.push('Missing month');
                            if (!parsed.category) reasons.push('Missing category');
                        }

                        if (reasons.length === 0) {
                            validFiles.push({ ...parsed, file });
                        } else {
                            invalidFiles.push({ ...parsed, file, reasons: reasons.join(', ') });
                        }
                    });

                    if (categoriesFound.length) {
                        showCategorySetup();
                    } else {
                        showPreview();
                    }
                }
            });
        }
    });
}

// ── CATEGORY SETUP ───────────────────────────────────────────────────────────
function showCategorySetup() {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
        callback: r => {
            const existing = {};
            (r.message || []).forEach(c => existing[c.category_code] = c.category_name);

            const newCodes = categoriesFound.filter(c => !existing[c] || !existing[c].trim());
            if (!newCodes.length) { showPreview(); return; }

            const tbody = $('#fdu-cat-tbody');
            tbody.empty();
            newCodes.forEach(code => {
                tbody.append(`<tr>
                    <td><strong>${code}</strong></td>
                    <td><input type="text" data-code="${code}" placeholder="e.g. Statement of Account" value="${existing[code] || ''}"></td>
                </tr>`);
            });
            $('#fdu-cat-section').show();
        }
    });
}

$('#btn-save-cats').on('click', () => {
    const promises = [];
    $('#fdu-cat-tbody input').each(function() {
        const val = $(this).val().trim();
        if (val) promises.push(frappe.db.set_value('Fund Document Category', $(this).data('code'), 'category_name', val));
    });
    Promise.all(promises).then(() => { $('#fdu-cat-section').hide(); showPreview(); });
});

// ── PREVIEW ──────────────────────────────────────────────────────────────────
function showPreview() {
    // Summary bar
    $('#fdu-summary-bar').html(`
        <div class="fdu-stat ok"><strong>${validFiles.length}</strong>Fully parsed</div>
        <div class="fdu-stat bad"><strong>${invalidFiles.filter(f=>!f.reasons.includes('Duplicate')).length}</strong>Missing fields (will import)</div>
        <div class="fdu-stat warn"><strong>${invalidFiles.filter(f=>f.reasons.includes('Duplicate')).length}</strong>Duplicates (skipped)</div>
        <div class="fdu-stat"><strong>${selectedFiles.length}</strong>Total selected</div>
    `);

    // Valid table
    $('#valid-title').text(`✅ ${validFiles.length} files ready to import`);
    const vtbody = $('#fdu-valid-tbody');
    vtbody.empty();
    validFiles.forEach(f => {
        vtbody.append(`<tr class="valid-row">
            <td title="${f.original_filename}">${f.original_filename}</td>
            <td>${f.fund_name}</td>
            <td>${f.financial_year}</td>
            <td>${f.month}</td>
            <td>${f.calendar_year || ''}</td>
            <td>${f.quarter || ''}</td>
            <td>${f.category}</td>
        </tr>`);
    });

    // Invalid table
    if (invalidFiles.length) {
        $('#invalid-title').text(`⚠ ${invalidFiles.filter(f=>!f.reasons.includes('Duplicate')).length} files with missing fields (will still import) + ${invalidFiles.filter(f=>f.reasons.includes('Duplicate')).length} duplicates (skipped)`);
        const itbody = $('#fdu-invalid-tbody');
        itbody.empty();
        invalidFiles.forEach(f => {
            itbody.append(`<tr class="invalid-row">
                <td title="${f.original_filename}">${f.original_filename}</td>
                <td style="color:#e74c3c">${f.reasons}</td>
                <td>${f.fund_name || '—'}</td>
                <td>${f.financial_year || '—'}</td>
                <td>${f.month || '—'}</td>
                <td>${f.category || '—'}</td>
            </tr>`);
        });
        $('#invalid-block').show();
        $('#btn-download-rejects').show();
    } else {
        $('#invalid-block').hide();
        $('#btn-download-rejects').hide();
    }

    $('#fdu-preview-section').show();
}

// ── IMPORT ───────────────────────────────────────────────────────────────────
$('#btn-import').on('click', async () => {
    const allFilesToUpload = [...validFiles, ...invalidFiles.filter(f => !f.reasons.includes('Duplicate'))];
    if (!allFilesToUpload.length) { frappe.msgprint('No files to import.'); return; }
    $('#btn-import').prop('disabled', true).text('Uploading...');
    $('#fdu-progress').show();

    const records = new Array(allFilesToUpload.length);
    const total = allFilesToUpload.length;
    const BATCH_SIZE = 5;
    let completed = 0;

    // Upload in parallel batches of 5
    for (let batchStart = 0; batchStart < total; batchStart += BATCH_SIZE) {
        const batch = allFilesToUpload.slice(batchStart, batchStart + BATCH_SIZE);
        
        await Promise.all(batch.map(async (item, batchIdx) => {
            const globalIdx = batchStart + batchIdx;
            try {
                const fd = new FormData();
                fd.append('file', item.file, item.file.name);
                fd.append('is_private', '1');

                const resp = await fetch('/api/method/upload_file', {
                    method: 'POST',
                    headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token },
                    body: fd
                });
                const result = await resp.json();
                const fileUrl = result.message?.file_url || result.message?.file_name || '';
                records[globalIdx] = { ...item, file_url: fileUrl, file: undefined, parseable: (item.reasons ? 0 : 1) };
            } catch(e) {
                records[globalIdx] = { ...item, file_url: '', file: undefined };
            }
            completed++;
            setProgress(Math.round((completed / total) * 85), `Uploaded ${completed} of ${total}...`);
        }));
    }

    setProgress(90, 'Saving records...');

    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.save_fund_documents',
        args: { records: JSON.stringify(records) },
        callback: r => {
            setProgress(100, 'Done!');
            setTimeout(() => $('#fdu-progress').hide(), 1000);
            const saved = r.message.saved;
            const errors = r.message.errors || [];
            frappe.msgprint({
                title: 'Import Complete',
                message: `✅ ${saved} records saved.${errors.length ? ' ⚠ ' + errors.length + ' errors.' : ''}`,
                indicator: errors.length ? 'orange' : 'green'
            });
            $('#btn-import').prop('disabled', false).text('⬆ Import Valid Files');
            $('#fdu-preview-section').hide();
            $('#fdu-dropzone').show();
            reset();
        }
    });
});

// ── DOWNLOAD REJECTS ─────────────────────────────────────────────────────────
$('#btn-download-rejects').on('click', () => {
    const cols = ['original_filename', 'reasons', 'fund_name', 'financial_year', 'month', 'calendar_year', 'quarter', 'category'];
    const csv = [cols.join(','), ...invalidFiles.map(f => cols.map(c => `"${(f[c] || '').toString().replace(/"/g, '""')}"`).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'rejected_files.csv';
    a.click();
});

// ── HELPERS ──────────────────────────────────────────────────────────────────
function setProgress(pct, text) {
    $('#fdu-progress-bar').css('width', pct + '%');
    $('#fdu-progress-text').text(text);
}

function reset() {
    selectedFiles = []; validFiles = []; invalidFiles = []; categoriesFound = [];
    $('#fdu-file-input').val('');
}

$('#btn-reset').on('click', () => {
    reset();
    $('#fdu-cat-section, #fdu-preview-section').hide();
});

};
