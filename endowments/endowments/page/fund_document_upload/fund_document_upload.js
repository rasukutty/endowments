frappe.pages['fund-document-upload'].on_page_load = function(wrapper) {

// ── STYLES ──────────────────────────────────────────────────────────────────
$('<style>').text(`
  .fdu-wrap { padding: 20px; max-width: 1200px; }
  .fdu-header { font-size: 22px; font-weight: 700; color: #1a3a5c; margin-bottom: 20px; }

  /* UPLOAD ZONE */
  .fdu-dropzone {
    border: 2px dashed #2980b9; border-radius: 10px;
    background: #f0f7ff; padding: 40px; text-align: center;
    cursor: pointer; margin-bottom: 20px; transition: .2s;
  }
  .fdu-dropzone:hover, .fdu-dropzone.dragover { background: #dbeeff; border-color: #1a3a5c; }
  .fdu-dropzone-icon { font-size: 40px; color: #2980b9; margin-bottom: 10px; }
  .fdu-dropzone-text { color: #555; font-size: 14px; }
  .fdu-file-input { display: none; }

  /* QUARTER DIALOG */
  .fdu-dialog {
    position: fixed; inset: 0; background: rgba(0,0,0,.5);
    display: flex; align-items: center; justify-content: center; z-index: 9999;
  }
  .fdu-dialog-box {
    background: #fff; border-radius: 10px; padding: 30px;
    max-width: 480px; width: 90%; text-align: center;
  }
  .fdu-dialog-title { font-size: 18px; font-weight: 700; color: #1a3a5c; margin-bottom: 12px; }
  .fdu-dialog-body { color: #555; font-size: 14px; margin-bottom: 24px; line-height: 1.6; }
  .fdu-btn { padding: 9px 24px; border-radius: 6px; font-size: 14px; font-weight: 600; cursor: pointer; border: none; margin: 0 6px; }
  .fdu-btn-primary { background: #2980b9; color: #fff; }
  .fdu-btn-primary:hover { background: #1a3a5c; }
  .fdu-btn-secondary { background: #fff; color: #2980b9; border: 1px solid #2980b9; }
  .fdu-btn-secondary:hover { background: #f0f7ff; }
  .fdu-btn-success { background: #27ae60; color: #fff; }
  .fdu-btn-success:hover { background: #1e8449; }
  .fdu-btn-danger { background: #e74c3c; color: #fff; }

  /* CATEGORY SETUP */
  .fdu-cat-section {
    background: #fff; border: 1px solid #dce3eb; border-radius: 10px;
    padding: 20px; margin-bottom: 20px; display: none;
  }
  .fdu-cat-title { font-size: 16px; font-weight: 700; color: #1a3a5c; margin-bottom: 12px; }
  .fdu-cat-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .fdu-cat-table th { background: #eaf2fb; color: #1a3a5c; font-weight: 700; padding: 8px 12px; text-align: left; }
  .fdu-cat-table td { padding: 6px 8px; border-bottom: 1px solid #f0f4f8; }
  .fdu-cat-table input { width: 100%; border: 1px solid #dce3eb; border-radius: 4px; padding: 5px 8px; font-size: 13px; }

  /* PREVIEW TABLE */
  .fdu-preview-section {
    background: #fff; border: 1px solid #dce3eb; border-radius: 10px;
    padding: 20px; margin-bottom: 20px; display: none;
  }
  .fdu-preview-title { font-size: 16px; font-weight: 700; color: #1a3a5c; margin-bottom: 4px; }
  .fdu-preview-sub { font-size: 12px; color: #7f8c8d; margin-bottom: 12px; }
  .fdu-preview-scroll { max-height: 350px; overflow-y: auto; border: 1px solid #eee; border-radius: 6px; }
  table.fdu-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.fdu-tbl th { background: #1a3a5c; color: #fff; padding: 8px 10px; text-align: left; white-space: nowrap; position: sticky; top: 0; }
  table.fdu-tbl td { padding: 6px 10px; border-bottom: 1px solid #f0f4f8; white-space: nowrap; }
  table.fdu-tbl tr.parsed { background: #f0fff4; }
  table.fdu-tbl tr.unparsed { background: #fff8f0; }
  .fdu-badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  .fdu-badge-ok { background: #d5f5e3; color: #1e8449; }
  .fdu-badge-warn { background: #fdebd0; color: #d35400; }

  /* INLINE EDIT TABLE */
  .fdu-edit-section {
    background: #fff; border: 1px solid #f0b429; border-radius: 10px;
    padding: 20px; margin-bottom: 20px; display: none;
  }
  .fdu-edit-title { font-size: 16px; font-weight: 700; color: #d35400; margin-bottom: 4px; }
  .fdu-edit-sub { font-size: 12px; color: #7f8c8d; margin-bottom: 12px; }
  .fdu-edit-scroll { max-height: 400px; overflow: auto; border: 1px solid #eee; border-radius: 6px; }
  table.fdu-edit-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.fdu-edit-tbl th { background: #f0b429; color: #fff; padding: 8px 10px; text-align: left; white-space: nowrap; position: sticky; top: 0; }
  table.fdu-edit-tbl td { padding: 4px 6px; border-bottom: 1px solid #f0f4f8; }
  table.fdu-edit-tbl input, table.fdu-edit-tbl select {
    width: 100%; border: 1px solid #dce3eb; border-radius: 4px;
    padding: 4px 6px; font-size: 12px; background: #fff;
  }
  table.fdu-edit-tbl input:focus, table.fdu-edit-tbl select:focus {
    outline: none; border-color: #2980b9;
  }
  .fdu-filename-cell { max-width: 200px; overflow: hidden; text-overflow: ellipsis; color: #7f8c8d; font-size: 11px; }

  /* PROGRESS */
  .fdu-progress { display: none; margin-bottom: 20px; }
  .fdu-progress-bar-wrap { background: #eee; border-radius: 10px; height: 10px; margin-top: 8px; }
  .fdu-progress-bar { background: #2980b9; height: 10px; border-radius: 10px; transition: width .3s; }
  .fdu-progress-text { font-size: 13px; color: #555; }

  .fdu-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px; }
  .fdu-summary { background: #f0f7ff; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; font-size: 13px; color: #1a3a5c; }
`).appendTo('head');

// ── PAGE ────────────────────────────────────────────────────────────────────
const page = frappe.ui.make_app_page({
    parent: wrapper,
    title: 'Fund Document Upload',
    single_column: true
});

page.main.html(`
<div class="fdu-wrap">

  <!-- DROP ZONE -->
  <div class="fdu-dropzone" id="fdu-dropzone">
    <div class="fdu-dropzone-icon">📁</div>
    <div class="fdu-dropzone-text">
      <strong>Click to select files</strong> or drag and drop here<br>
      <span style="font-size:12px;color:#999">PDF, XLSX, DOCX, PPTX, MSG supported</span>
    </div>
    <input type="file" id="fdu-file-input" class="fdu-file-input" multiple
      accept=".pdf,.xlsx,.xls,.docx,.pptx,.csv,.msg,.zip,.xlsm">
  </div>

  <!-- PROGRESS -->
  <div class="fdu-progress" id="fdu-progress">
    <div class="fdu-progress-text" id="fdu-progress-text">Uploading...</div>
    <div class="fdu-progress-bar-wrap">
      <div class="fdu-progress-bar" id="fdu-progress-bar" style="width:0%"></div>
    </div>
  </div>

  <!-- CATEGORY SETUP -->
  <div class="fdu-cat-section" id="fdu-cat-section">
    <div class="fdu-cat-title">📋 Category Codes Found — Add English Names</div>
    <p style="font-size:13px;color:#555;margin-bottom:12px">
      These category codes were detected in the filenames. Add a human-readable name for each (optional but recommended).
    </p>
    <table class="fdu-cat-table">
      <thead><tr><th>Code</th><th>English Name</th></tr></thead>
      <tbody id="fdu-cat-tbody"></tbody>
    </table>
    <div style="margin-top:12px">
      <button class="fdu-btn fdu-btn-primary" id="btn-save-cats">Save Categories & Continue →</button>
    </div>
  </div>

  <!-- PREVIEW -->
  <div class="fdu-preview-section" id="fdu-preview-section">
    <div class="fdu-preview-title">Preview — Files to Import</div>
    <div class="fdu-preview-sub" id="fdu-preview-sub"></div>
    <div class="fdu-preview-scroll">
      <table class="fdu-tbl">
        <thead>
          <tr>
            <th>Status</th>
            <th>Filename</th>
            <th>Fund Name</th>
            <th>FY</th>
            <th>Month</th>
            <th>Cal Year</th>
            <th>Quarter</th>
            <th>Category</th>
          </tr>
        </thead>
        <tbody id="fdu-preview-tbody"></tbody>
      </table>
    </div>
    <div class="fdu-actions" style="margin-top:16px">
      <button class="fdu-btn fdu-btn-success" id="btn-import">⬆ Import All Files</button>
      <button class="fdu-btn fdu-btn-secondary" id="btn-reset">✕ Start Over</button>
    </div>
  </div>

  <!-- INLINE EDIT FOR UNPARSEABLE -->
  <div class="fdu-edit-section" id="fdu-edit-section">
    <div class="fdu-edit-title">⚠ Files Needing Manual Review</div>
    <div class="fdu-edit-sub" id="fdu-edit-sub">Fill in the missing details below. Tab through cells to navigate.</div>
    <div class="fdu-edit-scroll">
      <table class="fdu-edit-tbl">
        <thead>
          <tr>
            <th>Original Filename</th>
            <th>Fund Name</th>
            <th>Financial Year</th>
            <th>Month</th>
            <th>Cal Year</th>
            <th>Quarter</th>
            <th>Category</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody id="fdu-edit-tbody"></tbody>
      </table>
    </div>
    <div class="fdu-actions" style="margin-top:16px">
      <button class="fdu-btn fdu-btn-success" id="btn-save-edits">💾 Save All</button>
    </div>
  </div>

  <!-- QUARTER DIALOG -->
  <div class="fdu-dialog" id="fdu-qtr-dialog" style="display:none">
    <div class="fdu-dialog-box">
      <div class="fdu-dialog-title">Assign Quarter from Month?</div>
      <div class="fdu-dialog-body">
        Some files have a month but no quarter.<br><br>
        Indian FY convention:<br>
        Apr–Jun = <strong>Q1</strong> &nbsp;|&nbsp; Jul–Sep = <strong>Q2</strong><br>
        Oct–Dec = <strong>Q3</strong> &nbsp;|&nbsp; Jan–Mar = <strong>Q4</strong><br><br>
        Should the quarter be auto-assigned based on month?
      </div>
      <button class="fdu-btn fdu-btn-primary" id="btn-qtr-yes">Yes, auto-assign</button>
      <button class="fdu-btn fdu-btn-secondary" id="btn-qtr-no">No, leave blank</button>
    </div>
  </div>

</div>
`);

// ── STATE ───────────────────────────────────────────────────────────────────
let selectedFiles = [];
let parsedData = [];
let categoriesFound = [];
let assignQuarter = true;
let docNames = []; // names of created Fund Document records

// ── HELPERS ─────────────────────────────────────────────────────────────────
function setProgress(pct, text) {
    $('#fdu-progress').show();
    $('#fdu-progress-bar').css('width', pct + '%');
    $('#fdu-progress-text').text(text);
}

function hideProgress() { $('#fdu-progress').hide(); }

function reset() {
    selectedFiles = [];
    parsedData = [];
    categoriesFound = [];
    docNames = [];
    $('#fdu-cat-section, #fdu-preview-section, #fdu-edit-section').hide();
    $('#fdu-dropzone').show();
    hideProgress();
    $('#fdu-file-input').val('');
}

// ── FILE SELECTION ───────────────────────────────────────────────────────────
$('#fdu-dropzone').on('click', function(e) { if (e.target.id !== 'fdu-file-input') document.getElementById('fdu-file-input').click(); });

$('#fdu-file-input').on('change', function() {
    selectedFiles = Array.from(this.files);
    if (!selectedFiles.length) return;
    showQuarterDialog();
});

// Drag and drop
const dropzone = document.getElementById('fdu-dropzone');
dropzone.addEventListener('dragover', e => { e.preventDefault(); $(dropzone).addClass('dragover'); });
dropzone.addEventListener('dragleave', () => $(dropzone).removeClass('dragover'));
dropzone.addEventListener('drop', e => {
    e.preventDefault();
    $(dropzone).removeClass('dragover');
    selectedFiles = Array.from(e.dataTransfer.files);
    if (selectedFiles.length) showQuarterDialog();
});

// ── QUARTER DIALOG ───────────────────────────────────────────────────────────
function showQuarterDialog() {
    $('#fdu-qtr-dialog').show();
}

$('#btn-qtr-yes').on('click', () => { assignQuarter = true; $('#fdu-qtr-dialog').hide(); parseFiles(); });
$('#btn-qtr-no').on('click', () => { assignQuarter = false; $('#fdu-qtr-dialog').hide(); parseFiles(); });

// ── PARSE FILES ──────────────────────────────────────────────────────────────
function parseFiles() {
    const filenames = selectedFiles.map(f => f.name);
    setProgress(10, `Parsing ${filenames.length} filenames...`);

    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.parse_filenames',
        args: { filenames: JSON.stringify(filenames), assign_quarter: assignQuarter ? 1 : 0 },
        callback: r => {
            hideProgress();
            parsedData = r.message.files;
            categoriesFound = r.message.categories_found;
            showCategorySetup();
        }
    });
}

// ── CATEGORY SETUP ───────────────────────────────────────────────────────────
function showCategorySetup() {
    if (!categoriesFound.length) {
        showPreview();
        return;
    }

    const tbody = $('#fdu-cat-tbody');
    tbody.empty();

    // Get existing category names
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
        callback: r => {
            const existing = {};
            (r.message || []).forEach(c => existing[c.category_code] = c.category_name);

            categoriesFound.forEach(code => {
                tbody.append(`
                    <tr>
                        <td><strong>${code}</strong></td>
                        <td><input type="text" data-code="${code}" placeholder="e.g. Statement of Account"
                            value="${existing[code] || ''}"></td>
                    </tr>
                `);
            });

            $('#fdu-cat-section').show();
        }
    });
}

$('#btn-save-cats').on('click', () => {
    const updates = [];
    $('#fdu-cat-tbody input').each(function() {
        updates.push({ code: $(this).data('code'), name: $(this).val() });
    });

    // Save category names via frappe.db calls
    const promises = updates.map(u =>
        frappe.db.set_value('Fund Document Category', u.code, 'category_name', u.name)
    );

    Promise.all(promises).then(() => {
        $('#fdu-cat-section').hide();
        showPreview();
    });
});

// ── PREVIEW ──────────────────────────────────────────────────────────────────
function showPreview() {
    const tbody = $('#fdu-preview-tbody');
    tbody.empty();

    const parsed = parsedData.filter(f => f.parseable);
    const unparsed = parsedData.filter(f => !f.parseable);

    $('#fdu-preview-sub').text(
        `${parsedData.length} files selected — ✅ ${parsed.length} auto-parsed, ⚠ ${unparsed.length} need manual review`
    );

    parsedData.forEach(f => {
        const cls = f.parseable ? 'parsed' : 'unparsed';
        const badge = f.parseable
            ? '<span class="fdu-badge fdu-badge-ok">✅ Parsed</span>'
            : '<span class="fdu-badge fdu-badge-warn">⚠ Manual</span>';
        tbody.append(`
            <tr class="${cls}">
                <td>${badge}</td>
                <td title="${f.original_filename}" style="max-width:200px;overflow:hidden;text-overflow:ellipsis">${f.original_filename}</td>
                <td>${f.fund_name || '—'}</td>
                <td>${f.financial_year || '—'}</td>
                <td>${f.month || '—'}</td>
                <td>${f.calendar_year || '—'}</td>
                <td>${f.quarter || '—'}</td>
                <td>${f.category || '—'}</td>
            </tr>
        `);
    });

    $('#fdu-preview-section').show();
}

// ── IMPORT ───────────────────────────────────────────────────────────────────
$('#btn-import').on('click', async () => {
    $('#btn-import').prop('disabled', true).text('Uploading...');
    setProgress(0, 'Starting upload...');

    const records = [];
    const total = selectedFiles.length;

    for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const meta = parsedData[i];
        setProgress(Math.round((i / total) * 80), `Uploading ${i + 1} of ${total}: ${file.name}`);

        try {
            // Upload file to Frappe
            const fd = new FormData();
            fd.append('file', file, file.name);
            fd.append('is_private', '1');
            

            const resp = await fetch('/api/method/upload_file', {
                method: 'POST',
                headers: { 'X-Frappe-CSRF-Token': frappe.csrf_token },
                body: fd
            });
            const result = await resp.json();
            console.log("Upload response:", JSON.stringify(result)); const fileUrl = result.message?.file_url || result.message?.file_name || "";

            records.push({ ...meta, file_url: fileUrl });
        } catch(e) {
            records.push({ ...meta, file_url: '' });
        }
    }

    setProgress(85, 'Saving records...');

    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.save_fund_documents',
        args: { records: JSON.stringify(records) },
        callback: r => {
            setProgress(100, 'Done!');
            setTimeout(hideProgress, 1000);

            const saved = r.message.saved;
            const errors = r.message.errors;

            frappe.msgprint({
                title: 'Import Complete',
                message: `✅ ${saved} records saved successfully.${errors.length ? `<br>⚠ ${errors.length} errors.` : ''}`,
                indicator: errors.length ? 'orange' : 'green'
            });

            $('#btn-import').prop('disabled', false).text('⬆ Import All Files');
            $('#fdu-preview-section').hide();
            loadUnparseableForEdit();
        }
    });
});

// ── INLINE EDIT FOR UNPARSEABLE ──────────────────────────────────────────────
function loadUnparseableForEdit() {
    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_unparseable_documents',
        callback: r => {
            const docs = r.message || [];
            if (!docs.length) return;

            frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
                callback: cr => {
                    const cats = cr.message || [];
                    renderEditTable(docs, cats);
                }
            });
        }
    });
}

function renderEditTable(docs, cats) {
    const catOptions = cats.map(c =>
        `<option value="${c.category_code}">${c.category_code}${c.category_name ? ' — ' + c.category_name : ''}</option>`
    ).join('');

    const monthOptions = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
        .map(m => `<option value="${m}">${m}</option>`).join('');
    const qtrOptions = ['','Q1','Q2','Q3','Q4'].map(q => `<option value="${q}">${q}</option>`).join('');

    const tbody = $('#fdu-edit-tbody');
    tbody.empty();

    docs.forEach(d => {
        tbody.append(`
            <tr data-name="${d.name}">
                <td class="fdu-filename-cell" title="${d.original_filename}">${d.original_filename}</td>
                <td><input type="text" name="fund_name" value="${d.fund_name || ''}" placeholder="Fund Name"></td>
                <td><input type="text" name="financial_year" value="${d.financial_year || ''}" placeholder="FY2324"></td>
                <td>
                    <select name="month">
                        ${monthOptions}
                    </select>
                </td>
                <td><input type="number" name="calendar_year" value="${d.calendar_year || ''}" placeholder="2023" style="width:70px"></td>
                <td>
                    <select name="quarter">
                        ${qtrOptions}
                    </select>
                </td>
                <td>
                    <select name="category">
                        <option value=""></option>
                        ${catOptions}
                    </select>
                </td>
                <td><input type="text" name="notes" value="${d.notes || ''}" placeholder="Notes"></td>
            </tr>
        `);

        // Set select values after appending
        const row = tbody.find(`tr[data-name="${d.name}"]`);
        row.find('select[name="month"]').val(d.month || '');
        row.find('select[name="quarter"]').val(d.quarter || '');
        row.find('select[name="category"]').val(d.category || '');
    });

    $('#fdu-edit-sub').text(`${docs.length} files need manual review. Fill in the details below.`);
    $('#fdu-edit-section').show();

    // Tab navigation between cells
    $('#fdu-edit-tbody input, #fdu-edit-tbody select').on('keydown', function(e) {
        if (e.key === 'Tab') {
            e.preventDefault();
            const inputs = $('#fdu-edit-tbody input, #fdu-edit-tbody select').toArray();
            const idx = inputs.indexOf(this);
            const next = inputs[idx + (e.shiftKey ? -1 : 1)];
            if (next) $(next).focus();
        }
    });
}

$('#btn-save-edits').on('click', () => {
    const records = [];
    $('#fdu-edit-tbody tr').each(function() {
        const row = $(this);
        records.push({
            name: row.data('name'),
            fund_name: row.find('[name="fund_name"]').val(),
            financial_year: row.find('[name="financial_year"]').val(),
            month: row.find('[name="month"]').val(),
            calendar_year: row.find('[name="calendar_year"]').val(),
            quarter: row.find('[name="quarter"]').val(),
            category: row.find('[name="category"]').val(),
            notes: row.find('[name="notes"]').val(),
        });
    });

    frappe.call({
        method: 'endowments.endowments.page.fund_document_upload.fund_document_api.bulk_update_documents',
        args: { records: JSON.stringify(records) },
        callback: r => {
            frappe.msgprint({
                title: 'Saved',
                message: `✅ ${r.message.updated} records updated.`,
                indicator: 'green'
            });
            $('#fdu-edit-section').hide();
        }
    });
});

// ── RESET ────────────────────────────────────────────────────────────────────
$('#btn-reset').on('click', reset);

// ── INIT: load existing unparseable ─────────────────────────────────────────
frappe.call({
    method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_unparseable_documents',
    callback: r => {
        if (r.message && r.message.length) {
            frappe.call({
                method: 'endowments.endowments.page.fund_document_upload.fund_document_api.get_categories',
                callback: cr => renderEditTable(r.message, cr.message || [])
            });
        }
    }
});

};
