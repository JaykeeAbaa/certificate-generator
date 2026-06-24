/* ==========================================================================
   DICT E-Certificate Delivery System - Frontend Logic (`public/app.js`)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // --- STATE VARIABLES ---
  let appState = {
    smtpConfigured: false,
    smtpConfig: {},
    participants: [],
    csvHeaders: [],
    evalParticipants: [],
    evalHeaders: [],
    certificatesMap: {},
    certificatesList: [],
    matchedCertificates: {},
    templates: [],
    selectedTemplateId: '',
    sendingQueue: [],
    sendingIndex: 0,
    sendingStatus: 'idle',
    sendingStats: { total: 0, pending: 0, success: 0, failed: 0 },
    activeMode: 'standard',
    analyticsPage: 1,
    analyticsPageSize: 20,
    analyticsFiltered: []
  };

  // --- HTML ELEMENT SELECTORS ---
  // Steps Navigation
  const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
  const panels = document.querySelectorAll('.step-panel');
  const stepTitle = document.getElementById('step-title');
  const stepSubtitle = document.getElementById('step-subtitle');
  
  // SMTP Elements
  const smtpForm = document.getElementById('smtp-form');
  const smtpStatusDot = document.getElementById('smtp-status-dot');
  const btnTestSmtp = document.getElementById('btn-test-smtp');
  const connectionLogs = document.getElementById('connection-logs');
  const connectionConsole = document.getElementById('connection-console');
  const togglePasswordBtn = document.getElementById('toggle-password');
  const smtpPassInput = document.getElementById('smtpPass');

  // CSV Elements
  const csvDropZone = document.getElementById('csv-drop-zone');
  const csvFileInput = document.getElementById('csv-file-input');
  const csvDetails = document.getElementById('csv-details');
  const csvNameLabel = document.getElementById('csv-name');
  const csvSizeLabel = document.getElementById('csv-size');
  const btnRemoveCsv = document.getElementById('btn-remove-csv');
  const csvMappingPanel = document.getElementById('csv-mapping');
  const mapFullnameSelect = document.getElementById('map-fullname');
  const mapEmailSelect = document.getElementById('map-email');
  const mapCertSelect = document.getElementById('map-cert');
  
  // Folder Elements
  const folderDropZone = document.getElementById('folder-drop-zone');
  const folderFileInput = document.getElementById('folder-file-input');
  const folderDetails = document.getElementById('folder-details');
  const folderNameLabel = document.getElementById('folder-name');
  const folderCountLabel = document.getElementById('folder-count');
  const btnRemoveFolder = document.getElementById('btn-remove-folder');

  // Preview Grid & Matching Table
  const previewRecipientsCard = document.getElementById('preview-recipients-card');
  const totalParsedBadge = document.getElementById('total-parsed-badge');
  const parsedHeadersRow = document.getElementById('parsed-csv-headers');
  const parsedRowsBody = document.getElementById('parsed-csv-rows');
  const btnToStep3 = document.getElementById('btn-to-step3');
  const btnToStep4 = document.getElementById('btn-to-step4');
  const btnToStep5 = document.getElementById('btn-to-step5');
  const matchingTableBody = document.getElementById('matching-table-body');
  const statMatchedCount = document.getElementById('stat-matched-count');
  const statUnmatchedCount = document.getElementById('stat-unmatched-count');
  const btnRematch = document.getElementById('btn-rematch');
  
  // Email Designer Elements
  const trainingNameInput = document.getElementById('training-name');
  const emailSubjectInput = document.getElementById('email-subject');
  const emailBodyInput = document.getElementById('email-body');
  const placeholderTags = document.getElementById('placeholder-tags');
  const btnSaveTemplate = document.getElementById('btn-save-template');
  const btnResetTemplate = document.getElementById('btn-reset-template');
  const previewRecipientIndex = document.getElementById('preview-recipient-index');
  const previewFrom = document.getElementById('preview-from');
  const previewTo = document.getElementById('preview-to');
  const previewSubject = document.getElementById('preview-subject');
  const previewAttachmentName = document.getElementById('preview-attachment-name');
  const previewIframe = document.getElementById('preview-iframe');

  // Designer Mode Tab Switcher Selectors
  const modeTabs = document.querySelectorAll('.mode-tab');
  const workspaces = document.querySelectorAll('.designer-workspace');
  
  // Standard Form Selectors
  const stdBodyRich = document.getElementById('std-body-rich');
  const stdFieldTagsContainer = document.getElementById('std-field-tags');
  const stdFontFamily = document.getElementById('std-font-family');
  const stdFontSize = document.getElementById('std-font-size');
  const stdTextColor = document.getElementById('std-text-color');

  // Dispatch Panel Elements
  const progressCircle = document.getElementById('progress-circle');
  const progressPercentageLabel = document.getElementById('progress-percentage-label');
  const dispatchTitle = document.getElementById('dispatch-title');
  const dispatchSubtitle = document.getElementById('dispatch-subtitle');
  const counterTotal = document.getElementById('counter-total');
  const counterPending = document.getElementById('counter-pending');
  const counterSuccess = document.getElementById('counter-success');
  const counterFailed = document.getElementById('counter-failed');
  const throttleDelayInput = document.getElementById('throttle-delay');
  const btnStartSending = document.getElementById('btn-start-sending');
  const btnPauseSending = document.getElementById('btn-pause-sending');
  const btnStopSending = document.getElementById('btn-stop-sending');
  const btnRetryFailures = document.getElementById('btn-retry-failures');
  const terminalLogs = document.getElementById('terminal-logs');
  const btnClearConsole = document.getElementById('btn-clear-console');
  const sendingTableBody = document.getElementById('sending-table-body');

  // Header System Time Clock
  setInterval(() => {
    const now = new Date();
    document.getElementById('current-time').textContent = now.toLocaleTimeString();
  }, 1000);

  // Safe helper to call Lucide icons generator
  function safeCreateIcons() {
    if (typeof lucide !== 'undefined' && lucide.createIcons) {
      try {
        lucide.createIcons();
      } catch (err) {
        console.warn('Lucide icon render error:', err);
      }
    } else {
      console.warn('Lucide library is not loaded. Icons will be ignored.');
    }
  }

  // Initialize Lucide Icons
  safeCreateIcons();

  // --- STEP PANEL NAVIGATION ---
  function initNavigation() {
    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const step = item.getAttribute('data-step');
        switchStep(step);
      });
    });

    const prevButtons = document.querySelectorAll('.btn-prev');
    prevButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-target');
        switchStep(target);
      });
    });

    btnToStep3.addEventListener('click', () => switchStep('3'));
    btnToStep4.addEventListener('click', () => switchStep('4'));
    btnToStep5.addEventListener('click', () => switchStep('5'));
  }

  const stepDetailsMap = {
    '1': { title: 'SMTP Configuration', subtitle: 'Configure your outgoing mail server credentials securely.' },
    '2': { title: 'Import Data & Certificates', subtitle: 'Upload your recipient CSV reference and certificate PDF files.' },
    '3': { title: 'Certificate Matching', subtitle: 'Verify and map certificate files to your participants list.' },
    '4': { title: 'Design Campaign Email', subtitle: 'Draft the template content, subject line, and preview recipient details.' },
    '5': { title: 'Campaign Sending Console', subtitle: 'Launch the smart certificate transmission loop and monitor real-time delivery.' }
  };

  function switchStep(stepNumber) {
    // Basic verification: don't let navigate to sending or previewing if no participants
    if ((stepNumber === '3' || stepNumber === '4' || stepNumber === '5') && appState.participants.length === 0) {
      alert('Please upload a participants CSV file before proceeding.');
      switchStep('2');
      return;
    }

    navItems.forEach(item => {
      if (item.getAttribute('data-step') === stepNumber) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    panels.forEach(panel => {
      panel.classList.remove('active');
    });
    document.getElementById(`panel-${stepNumber}`).classList.add('active');

    // Update Header
    const details = stepDetailsMap[stepNumber];
    if (details) {
      stepTitle.textContent = details.title;
      stepSubtitle.textContent = details.subtitle;
    }

    // Custom Triggers on entering specific steps
    if (stepNumber === '3') {
      runCertificateMatching();
    } else if (stepNumber === '4') {
      populatePreviewSelect();
      updateEmailPreview();
    } else if (stepNumber === '5') {
      initializeDispatchConsole();
    }

    safeCreateIcons();
  }

  // --- STEP 1: SMTP UTILITIES ---
  async function loadSmtpConfig() {
    try {
      const response = await fetch('/api/config');
      if (response.ok) {
        const config = await response.json();
        appState.smtpConfig = config;
        
        document.getElementById('smtpHost').value = config.smtpHost || '';
        document.getElementById('smtpPort').value = config.smtpPort || '';
        document.getElementById('smtpSecure').value = config.smtpSecure || 'tls';
        document.getElementById('smtpUser').value = config.smtpUser || '';
        document.getElementById('fromName').value = config.fromName || '';
        document.getElementById('fromEmail').value = config.fromEmail || '';
        
        if (config.hasPassword) {
          smtpPassInput.value = '********'; // Masked password visual placeholder
          appState.smtpConfigured = true;
          setSmtpStatusUI(true, 'Configured (Saved)');
        } else {
          setSmtpStatusUI(false, 'Not Configured');
        }
      }
    } catch (e) {
      console.error('Failed to load SMTP configuration:', e);
      addConsoleLog('Failed to connect to backend configuration API.', 'error');
    }
  }

  function setSmtpStatusUI(success, text) {
    if (success) {
      smtpStatusDot.className = 'status-indicator success-dot';
      connectionConsole.className = 'connection-status-panel success';
      document.querySelector('#connection-console .status-title').innerHTML = `SMTP Status: <strong>Verified</strong> (${text})`;
    } else {
      smtpStatusDot.className = 'status-indicator danger-dot';
      connectionConsole.className = 'connection-status-panel error';
      document.querySelector('#connection-console .status-title').innerHTML = `SMTP Status: <strong>Disconnected</strong> (${text})`;
    }
  }

  // Toggle SMTP Password Visibility
  togglePasswordBtn.addEventListener('click', () => {
    const isPassword = smtpPassInput.type === 'password';
    smtpPassInput.type = isPassword ? 'text' : 'password';
    const iconName = isPassword ? 'eye-off' : 'eye';
    togglePasswordBtn.innerHTML = `<i data-lucide="${iconName}"></i>`;
    safeCreateIcons();
  });

  // Extract Form Fields
  function getSmtpFormFields() {
    return {
      smtpHost: document.getElementById('smtpHost').value.trim(),
      smtpPort: document.getElementById('smtpPort').value.trim(),
      smtpSecure: document.getElementById('smtpSecure').value,
      smtpUser: document.getElementById('smtpUser').value.trim(),
      smtpPass: smtpPassInput.value,
      fromName: document.getElementById('fromName').value.trim(),
      fromEmail: document.getElementById('fromEmail').value.trim()
    };
  }

  // Test SMTP connection
  btnTestSmtp.addEventListener('click', async () => {
    const testConfig = getSmtpFormFields();
    if (!testConfig.smtpHost || !testConfig.smtpUser || !testConfig.smtpPass) {
      alert('Please fill out Host, Username, and Password fields to run connection test.');
      return;
    }

    btnTestSmtp.disabled = true;
    connectionLogs.textContent = 'Testing SMTP authentication... Please wait...\n';
    connectionConsole.className = 'connection-status-panel idle';
    
    try {
      const response = await fetch('/api/test-smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testConfig)
      });
      const resData = await response.json();
      
      if (response.ok && resData.success) {
        connectionLogs.textContent += `[Success] ${resData.message}\n`;
        connectionLogs.textContent += `SMTP Server Handshake completed.\n`;
        setSmtpStatusUI(true, 'Tested OK');
      } else {
        connectionLogs.textContent += `[Error] ${resData.error || 'SMTP Connection Failed'}\n`;
        setSmtpStatusUI(false, 'Test Failed');
      }
    } catch (err) {
      connectionLogs.textContent += `[System Error] Network request failed: ${err.message}\n`;
      setSmtpStatusUI(false, 'Network Error');
    } finally {
      btnTestSmtp.disabled = false;
    }
  });

  // Save SMTP configuration
  smtpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const config = getSmtpFormFields();
    
    try {
      const response = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config)
      });
      const resData = await response.json();
      
      if (response.ok && resData.success) {
        alert('SMTP configuration saved successfully on backend server!');
        appState.smtpConfigured = true;
        appState.smtpConfig = config;
        setSmtpStatusUI(true, 'Configured & Saved');
        switchStep('2'); // Auto-advance to file upload step
      } else {
        alert(`Error saving configuration: ${resData.error}`);
      }
    } catch (err) {
      alert(`System Error: Failed to contact backend configuration storage. ${err.message}`);
    }
  });


  // --- STEP 2: UPLOAD & CSV PARSING ---
  
  // Set up CSV drop zone clicks
  csvDropZone.addEventListener('click', () => csvFileInput.click());
  csvFileInput.addEventListener('change', (e) => handleCsvFileSelect(e.target.files[0]));

  folderDropZone.addEventListener('click', () => folderFileInput.click());
  folderFileInput.addEventListener('change', (e) => handleFolderSelect(e.target.files));

  // Drag & Drop event bindings
  setupDragAndDrop(csvDropZone, (files) => handleCsvFileSelect(files[0]));
  setupDragAndDrop(folderDropZone, (files) => handleFolderSelect(files));

  function setupDragAndDrop(element, callback) {
    ['dragenter', 'dragover'].forEach(eventName => {
      element.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        element.classList.add('dragover');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      element.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        element.classList.remove('dragover');
      }, false);
    });

    element.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files && files.length > 0) {
        callback(files);
      }
    }, false);
  }

  // Simple and Robust CSV Parser
  function parseCSVText(text) {
    const lines = [];
    let row = [""];
    let insideQuote = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      const nextChar = text[i + 1];

      if (char === '"') {
        if (insideQuote && nextChar === '"') {
          // Double quotes escape representing single quote inside quote
          row[row.length - 1] += '"';
          i++;
        } else {
          // Toggle quote block
          insideQuote = !insideQuote;
        }
      } else if (char === ',' && !insideQuote) {
        // Move to next column
        row.push("");
      } else if ((char === '\r' || char === '\n') && !insideQuote) {
        // Line break
        if (char === '\r' && nextChar === '\n') {
          i++; // Skip LF if CRLF
        }
        lines.push(row);
        row = [""];
      } else {
        row[row.length - 1] += char;
      }
    }
    
    // Add final line if text did not end with a newline
    if (row.length > 1 || row[0] !== "") {
      lines.push(row);
    }
    
    return lines;
  }

  function handleCsvFileSelect(file) {
    if (!file) return;
    if (!file.name.endsWith('.csv')) {
      alert('Please upload a valid CSV file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
      const text = e.target.result;
      const parsedLines = parseCSVText(text);

      if (parsedLines.length < 2) {
        alert('CSV must contain at least a header row and one data row.');
        return;
      }

      // Extract headers and sanitize them
      const rawHeaders = parsedLines[0].map(h => h.trim().toLowerCase());
      appState.csvHeaders = parsedLines[0].map(h => h.trim());

      // Parse data rows into objects
      const rows = [];
      for (let i = 1; i < parsedLines.length; i++) {
        const line = parsedLines[i];
        // Skip empty trailing lines
        if (line.length === 1 && line[0] === "") continue;

        const rowObj = {};
        let isEmpty = true;
        
        for (let j = 0; j < appState.csvHeaders.length; j++) {
          const val = line[j] ? line[j].trim() : '';
          rowObj[appState.csvHeaders[j]] = val;
          if (val !== '') isEmpty = false;
        }
        
        if (!isEmpty) {
          rows.push(rowObj);
        }
      }

      appState.participants = rows;

      // Update UI for CSV uploaded
      csvDropZone.classList.add('hidden');
      csvDetails.classList.remove('hidden');
      csvNameLabel.textContent = file.name;
      csvSizeLabel.textContent = `${(file.size / 1024).toFixed(1)} KB`;
      
      // Auto mapping headers
      csvMappingPanel.classList.remove('hidden');
      populateMappingSelects(appState.csvHeaders);

      // Refresh Standard Form dynamic field tags from CSV headers
      refreshStdFieldTags();

      // Render Preview Table
      renderCsvPreviewTable(appState.csvHeaders, appState.participants.slice(0, 5));
      previewRecipientsCard.classList.remove('hidden');
      totalParsedBadge.textContent = `${appState.participants.length} Rows Found`;
      document.getElementById('nav-step-2').querySelector('.badge').textContent = `${appState.participants.length} Parsed`;

      addConsoleLog(`Parsed CSV file "${file.name}" with ${appState.participants.length} recipients.`, 'system');
      appState.matchedCertificates = {};
      renderAnalytics();
    };
    reader.readAsText(file);
  }

  btnRemoveCsv.addEventListener('click', () => {
    appState.participants = [];
    appState.csvHeaders = [];
    csvFileInput.value = '';
    csvDropZone.classList.remove('hidden');
    csvDetails.classList.add('hidden');
    csvMappingPanel.classList.add('hidden');
    previewRecipientsCard.classList.add('hidden');
    document.getElementById('analytics-dashboard').classList.add('hidden');
    document.getElementById('nav-step-2').querySelector('.badge').textContent = `0 / ${appState.certificatesList.length}`;
  });

  // ── Evaluation CSV Upload ──────────────────────────────────────────────────
  const evalDropZone   = document.getElementById('eval-drop-zone');
  const evalFileInput  = document.getElementById('eval-file-input');
  const evalDetails    = document.getElementById('eval-details');
  const evalNameLabel  = document.getElementById('eval-name');
  const evalSizeLabel  = document.getElementById('eval-size');
  const btnRemoveEval  = document.getElementById('btn-remove-eval');
  const evalHint       = document.getElementById('eval-hint');
  const evalColSummary = document.getElementById('eval-column-summary');
  const evalDetectedCols = document.getElementById('eval-detected-cols');

  function handleEvalFileSelect(file) {
    if (!file || !file.name.endsWith('.csv')) { alert('Please upload a valid CSV file.'); return; }
    const reader = new FileReader();
    reader.onload = function(e) {
      const lines = parseCSVText(e.target.result);
      if (lines.length < 2) { alert('Evaluation CSV must have at least a header and one row.'); return; }
      appState.evalHeaders = lines[0].map(h => h.trim());
      appState.evalParticipants = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (line.length === 1 && line[0] === '') continue;
        const obj = {};
        appState.evalHeaders.forEach((h, j) => { obj[h] = line[j] ? line[j].trim() : ''; });
        appState.evalParticipants.push(obj);
      }
      evalDropZone.classList.add('hidden');
      evalDetails.classList.remove('hidden');
      evalHint.classList.add('hidden');
      evalNameLabel.textContent = file.name;
      evalSizeLabel.textContent = `${(file.size/1024).toFixed(1)} KB`;
      // Show detected columns
      evalColSummary.classList.remove('hidden');
      evalDetectedCols.innerHTML = appState.evalHeaders.map(h =>
        `<span class="eval-chip">${h}</span>`).join('');
      addConsoleLog(`Parsed evaluation CSV "${file.name}" with ${appState.evalParticipants.length} rows.`, 'system');
      renderAnalytics();
    };
    reader.readAsText(file);
  }

  evalDropZone.addEventListener('click', () => evalFileInput.click());
  evalFileInput.addEventListener('change', e => handleEvalFileSelect(e.target.files[0]));
  evalDropZone.addEventListener('dragover', e => { e.preventDefault(); evalDropZone.classList.add('drag-over'); });
  evalDropZone.addEventListener('dragleave', () => evalDropZone.classList.remove('drag-over'));
  evalDropZone.addEventListener('drop', e => {
    e.preventDefault(); evalDropZone.classList.remove('drag-over');
    handleEvalFileSelect(e.dataTransfer.files[0]);
  });
  evalDropZone.querySelector('.browse-link').addEventListener('click', e => { e.stopPropagation(); evalFileInput.click(); });

  btnRemoveEval.addEventListener('click', () => {
    appState.evalParticipants = [];
    appState.evalHeaders = [];
    evalFileInput.value = '';
    evalDropZone.classList.remove('hidden');
    evalDetails.classList.add('hidden');
    evalHint.classList.remove('hidden');
    evalColSummary.classList.add('hidden');
    document.getElementById('eval-tab-btn').classList.add('hidden');
    renderAnalytics();
  });

  // Populate drop-downs for CSV column mappings
  function populateMappingSelects(headers) {
    // Clear selects
    mapFullnameSelect.innerHTML = '';
    mapEmailSelect.innerHTML = '';
    mapCertSelect.innerHTML = '<option value="">-- Match using Name instead --</option>';

    headers.forEach(header => {
      const lowHeader = header.toLowerCase();
      
      const opt1 = new Option(header, header);
      mapFullnameSelect.add(opt1);
      // Auto-matching: check if name contains "name" or "fullname"
      if (lowHeader.includes('fullname') || lowHeader.includes('full name') || lowHeader.includes('name') || lowHeader.includes('participant')) {
        opt1.selected = true;
      }

      const opt2 = new Option(header, header);
      mapEmailSelect.add(opt2);
      // Auto-matching: check if contains "email" or "e-mail"
      if (lowHeader.includes('email') || lowHeader.includes('e-mail') || lowHeader.includes('mail') || lowHeader.includes('address')) {
        opt2.selected = true;
      }

      const opt3 = new Option(header, header);
      mapCertSelect.add(opt3);
      // Auto-matching: check if contains "cert", "file", "pdf"
      if (lowHeader.includes('cert') || lowHeader.includes('file') || lowHeader.includes('pdf') || lowHeader.includes('certificate')) {
        opt3.selected = true;
      }
    });

    // Populate designer tags list
    placeholderTags.innerHTML = '';
    headers.forEach(header => {
      const tagBtn = document.createElement('button');
      tagBtn.type = 'button';
      tagBtn.className = 'tag-btn';
      tagBtn.textContent = `{{${header}}}`;
      tagBtn.setAttribute('data-tag', `{{${header}}}`);
      tagBtn.addEventListener('click', () => insertTextAtCursor(emailBodyInput, `{{${header}}}`));
      placeholderTags.appendChild(tagBtn);
    });

    // Add global training_name tag to designer helper
    const trTagBtn = document.createElement('button');
    trTagBtn.type = 'button';
    trTagBtn.className = 'tag-btn';
    trTagBtn.textContent = `{{training_name}}`;
    trTagBtn.setAttribute('data-tag', `{{training_name}}`);
    trTagBtn.addEventListener('click', () => insertTextAtCursor(emailBodyInput, `{{training_name}}`));
    placeholderTags.appendChild(trTagBtn);
  }

  function renderCsvPreviewTable(headers, rows) {
    parsedHeadersRow.innerHTML = '';
    parsedRowsBody.innerHTML = '';
    headers.forEach(h => {
      const th = document.createElement('th'); th.textContent = h;
      parsedHeadersRow.appendChild(th);
    });
    rows.forEach(row => {
      const tr = document.createElement('tr');
      headers.forEach(h => {
        const td = document.createElement('td'); td.textContent = row[h] || '';
        tr.appendChild(td);
      });
      parsedRowsBody.appendChild(tr);
    });
  }

  // ══════════════════════════════════════════════════════════════
  //  ANALYTICS ENGINE
  // ══════════════════════════════════════════════════════════════

  // Auto-detect column purpose by header keyword
  function detectCol(headers, keywords) {
    return headers.find(h => keywords.some(k => h.toLowerCase().includes(k))) || null;
  }

  // Normalize gender values to Male / Female / Other
  function normalizeGender(val) {
    const v = (val || '').trim().toLowerCase();
    if (/^(m|male|lalaki|men|man)$/.test(v)) return 'Male';
    if (/^(f|female|babae|women|woman|girl|girls|ladies|lady)$/.test(v)) return 'Female';
    return null; // unknown/other
  }

  function countBy(rows, col) {
    const map = {};
    rows.forEach(r => {
      const val = (r[col] || '').trim() || '(blank)';
      map[val] = (map[val] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }

  function isNumericCol(rows, col) {
    const vals = rows.map(r => r[col]).filter(v => v && v.trim() !== '');
    if (vals.length === 0) return false;
    return vals.filter(v => !isNaN(parseFloat(v))).length / vals.length > 0.7;
  }

  function avg(rows, col) {
    const vals = rows.map(r => parseFloat(r[col])).filter(v => !isNaN(v));
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  }

  function makeCSSBar(label, count, total, color = 'var(--accent-blue)', sublabel = '') {
    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';
    const pctNum = parseFloat(pct);
    return `<div class="css-bar-row">
      <div class="css-bar-label">${label}${sublabel ? `<span class="css-bar-sub">${sublabel}</span>` : ''}</div>
      <div class="css-bar-track"><div class="css-bar-fill" style="width:${pctNum}%;background:${color};"></div></div>
      <div class="css-bar-value">${count} <span class="css-bar-pct">${pct}%</span></div>
    </div>`;
  }

  // ── Duplicate Detection ────────────────────────────────────────
  function detectDuplicates(rows, headers) {
    const emailCol  = detectCol(headers, ['email']);
    const phoneCol  = detectCol(headers, ['phone','mobile','contact','number','tel','cp']);

    // Detect name parts: try composite first (last+first+middle), fallback to fullname
    const lastCol   = detectCol(headers, ['lastname','last name','surname','apellido']);
    const firstCol  = detectCol(headers, ['firstname','first name','given','givenname','fname']);
    const midCol    = detectCol(headers, ['middlename','middle name','middle','mi ']);
    const fullCol   = detectCol(headers, ['fullname','full name','name','participant']);

    // Build composite name key for a row
    function compositeNameKey(row) {
      if (lastCol || firstCol) {
        // Use individual parts — normalize each piece
        const last  = (lastCol  ? row[lastCol]  || '' : '').trim().toLowerCase();
        const first = (firstCol ? row[firstCol] || '' : '').trim().toLowerCase();
        const mid   = (midCol   ? row[midCol]   || '' : '').trim().toLowerCase();
        const key   = [last, first, mid].filter(Boolean).join('|');
        return key || null;
      } else if (fullCol) {
        const val = (row[fullCol] || '').trim().toLowerCase();
        return val || null;
      }
      return null;
    }

    // Display label for a row (best human-readable name)
    function displayName(row) {
      if (lastCol || firstCol) {
        const last  = lastCol  ? (row[lastCol]  || '') : '';
        const first = firstCol ? (row[firstCol] || '') : '';
        const mid   = midCol   ? (row[midCol]   || '') : '';
        return [last, first, mid].filter(Boolean).join(', ');
      } else if (fullCol) {
        return row[fullCol] || '';
      }
      return '';
    }

    const emailSeen = {};
    const phoneSeen = {};
    const nameSeen  = {};
    const dupIndexes  = new Set(); // ALL rows involved in any duplication (originals + extras)
    const extraIndexes = new Set(); // Only the redundant copies (2nd, 3rd occurrence)
    const dupReasons  = {};
    const nameLabels  = {};

    const addReason = (i, reason) => {
      if (!dupReasons[i]) dupReasons[i] = new Set();
      dupReasons[i].add(reason);
    };

    rows.forEach((row, i) => {
      nameLabels[i] = displayName(row);

      const email   = emailCol ? (row[emailCol] || '').trim().toLowerCase() : null;
      const phone   = phoneCol ? (row[phoneCol] || '').trim().replace(/\D/g, '') : null;
      const nameKey = compositeNameKey(row);

      if (email && email !== '') {
        if (emailSeen[email] !== undefined) {
          // i is the extra copy; emailSeen[email] is the original
          dupIndexes.add(i); dupIndexes.add(emailSeen[email]);
          extraIndexes.add(i); // only the extra
          addReason(i, `Duplicate email: ${row[emailCol]}`);
          addReason(emailSeen[email], `Duplicate email: ${row[emailCol]}`);
        } else { emailSeen[email] = i; }
      }

      if (phone && phone.length >= 7) {
        if (phoneSeen[phone] !== undefined) {
          dupIndexes.add(i); dupIndexes.add(phoneSeen[phone]);
          extraIndexes.add(i);
          addReason(i, `Duplicate phone: ${row[phoneCol]}`);
          addReason(phoneSeen[phone], `Duplicate phone: ${row[phoneCol]}`);
        } else { phoneSeen[phone] = i; }
      }

      if (nameKey) {
        if (nameSeen[nameKey] !== undefined) {
          dupIndexes.add(i); dupIndexes.add(nameSeen[nameKey]);
          extraIndexes.add(i);
          const nameDisplay = nameLabels[i] || nameKey;
          addReason(i, `Duplicate name: ${nameDisplay}`);
          addReason(nameSeen[nameKey], `Duplicate name: ${nameDisplay}`);
        } else { nameSeen[nameKey] = i; }
      }
    });

    return { dupIndexes, extraIndexes, dupReasons, nameLabels };
  }

  function renderAnalytics() {
    const rows = appState.participants;
    const headers = appState.csvHeaders;
    const dashboard = document.getElementById('analytics-dashboard');

    if (rows.length === 0) { dashboard.classList.add('hidden'); return; }
    dashboard.classList.remove('hidden');

    // Update subtitle
    const hasEval = appState.evalParticipants.length > 0;
    document.getElementById('analytics-subtitle').textContent =
      `${rows.length} attendance records${hasEval ? ` · ${appState.evalParticipants.length} evaluation responses` : ''}`;

    // Show/hide eval tab
    const evalTabBtn = document.getElementById('eval-tab-btn');
    evalTabBtn.classList.toggle('hidden', !hasEval);

    // ── Tab switching ──────────────────────────────────────────
    document.querySelectorAll('.analytics-tab').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.analytics-tab').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.analytics-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
        if (btn.dataset.tab === 'datatable') renderDataTable();
      };
    });

    renderOverview(rows, headers, hasEval);
    renderDemographics(rows, headers);
    renderDataTable();
    if (hasEval) renderEvalInsights();

    // Export report button
    document.getElementById('btn-export-analytics').onclick = () => exportReport(rows, headers);
  }

  // ── Overview Tab ───────────────────────────────────────────────
  function renderOverview(rows, headers, hasEval) {
    const genderCol   = detectCol(headers, ['gender', 'sex']);
    const locationCol = detectCol(headers, ['region', 'province', 'location', 'city', 'municipality']);
    const officeCol   = detectCol(headers, ['office', 'organization', 'org', 'agency', 'department', 'dept', 'company']);

    // Run duplicate detection FIRST so we can filter to unique rows for all counts
    const dupResult   = detectDuplicates(rows, headers);
    const { dupIndexes, extraIndexes, dupReasons, nameLabels } = dupResult;
    const dupCount    = dupIndexes.size;   // all rows involved (for highlighting)
    const extraCount  = extraIndexes.size; // redundant copies to remove
    // uniqueCount: total minus only the extra copies (each group counts as 1 person)
    const uniqueCount = rows.length - extraCount;
    appState._dupIndexes   = dupIndexes;
    appState._extraIndexes = extraIndexes;
    appState._dupReasons   = dupReasons;
    appState._nameLabels   = nameLabels;

    // Build unique-participants-only row set (excludes all extra/redundant copies)
    const uniqueRows = rows.filter((_, i) => !extraIndexes.has(i));

    // Gender count from unique participants only
    let uMale = 0, uFemale = 0, uGenderOther = 0;
    if (genderCol) {
      uniqueRows.forEach(r => {
        const g = normalizeGender(r[genderCol]);
        if (g === 'Male') uMale++;
        else if (g === 'Female') uFemale++;
        else if ((r[genderCol] || '').trim()) uGenderOther++;
      });
    }

    // Stat cards — all counts based on unique participants only
    const cards = [
      { icon: 'users',      label: 'Total Rows',          value: rows.length,  color: '#3b82f6' },
      { icon: 'user-check', label: 'Unique Participants', value: uniqueCount,  color: '#10b981' },
    ];
    if (genderCol) {
      cards.push({ icon: 'users-2', label: 'Male / Female', value: `${uMale} / ${uFemale}`, color: '#8b5cf6',
        sub: uGenderOther > 0 ? `+${uGenderOther} unspecified` : 'unique participants' });
    }
    if (officeCol) {
      const uniqueOrgs = new Set(uniqueRows.map(r => (r[officeCol]||'').trim()).filter(Boolean));
      cards.push({ icon: 'building-2', label: 'Organizations', value: uniqueOrgs.size, color: '#06b6d4',
        sub: 'from unique participants' });
    }
    if (locationCol) {
      const uniqueLocs = new Set(uniqueRows.map(r => (r[locationCol]||'').trim()).filter(Boolean));
      cards.push({ icon: 'map-pin', label: 'Locations/Regions', value: uniqueLocs.size, color: '#f59e0b',
        sub: 'from unique participants' });
    }
    if (extraCount > 0) {
      cards.push({ icon: 'copy', label: 'Redundant Copies', value: extraCount, color: '#ef4444', warn: true,
        sub: `${dupIndexes.size} rows flagged` });
    }
    if (hasEval) {
      const matchPct = ((appState.evalParticipants.length / rows.length) * 100).toFixed(1);
      cards.push({ icon: 'clipboard-check', label: 'Eval Response Rate', value: `${matchPct}%`, color: '#7c3aed' });
    }

    document.getElementById('stat-cards-row').innerHTML = cards.map(c => `
      <div class="stat-card${c.warn ? ' stat-card-warn' : ''}">
        <div class="stat-card-icon" style="background:${c.color}18;color:${c.color};">
          <i data-lucide="${c.icon}"></i>
        </div>
        <div class="stat-card-body">
          <div class="stat-card-value" style="color:${c.warn ? c.color : ''}">${c.value}</div>
          <div class="stat-card-label">${c.label}${c.sub ? `<br><span class="stat-sub">${c.sub}</span>` : ''}</div>
        </div>
      </div>`).join('');
    lucide.createIcons();

    // Duplicate alert block
    const cbEl = document.getElementById('completeness-bars');
    let dupHtml = '';
    if (extraCount > 0) {
      const emailCol = detectCol(headers, ['email']);
      // Show both originals and extras so user sees all involved rows
      const dupList = [...dupIndexes].slice(0, 25).map(i => {
        const r = rows[i];
        const label   = nameLabels[i] || (emailCol && r[emailCol] ? r[emailCol] : `Row ${i + 1}`);
        const reasons = dupReasons[i] ? [...dupReasons[i]].join(' · ') : '';
        const isExtra = extraIndexes.has(i);
        return `<div class="dup-row${isExtra ? ' dup-row-extra' : ''}">
          <span class="dup-index">Row ${i + 1}</span>
          <span class="dup-badge-tiny">${isExtra ? '⚠ EXTRA' : '✓ ORIG'}</span>
          <span class="dup-name" title="${label}">${label || '—'}</span>
          <span class="dup-reason" title="${reasons}">${reasons}</span>
        </div>`;
      }).join('');
      dupHtml = `<div class="dup-alert">
        <div class="dup-alert-header"><i data-lucide="alert-triangle"></i>
          ${dupIndexes.size} rows flagged &nbsp;·&nbsp;
          ${extraCount} redundant cop${extraCount > 1 ? 'ies' : 'y'} to remove &nbsp;·&nbsp;
          ${uniqueCount} unique participant${uniqueCount !== 1 ? 's' : ''}
        </div>
        <div class="dup-list-header"><span>Row</span><span></span><span>Name</span><span>Reason</span></div>
        <div class="dup-list">${dupList}${dupIndexes.size > 25 ? `<div class="dup-more">…and ${dupIndexes.size - 25} more — switch to Data Table</div>` : ''}</div>
      </div>`;
    }

    cbEl.innerHTML = dupHtml;
    lucide.createIcons();
  }

  // ── Demographics Tab ───────────────────────────────────────────
  function renderDemographics(rows, headers) {
    const grid = document.getElementById('demographics-grid');
    const sections = [];

    const demoGroups = [
      { label: 'Gender Distribution',    keys: ['gender','sex'],                          color: '#8b5cf6' },
      { label: 'Office / Organization',  keys: ['office','organization','org','agency','department','company'], color: '#3b82f6', top: 8 },
      { label: 'Region / Location',      keys: ['region','province','location','city','municipality','address'], color: '#10b981', top: 8 },
      { label: 'Educational Attainment', keys: ['education','attainment','degree','course'], color: '#f59e0b', top: 6 },
      { label: 'Status / Classification',keys: ['status','classification','type','category'], color: '#06b6d4', top: 6 },
    ];

    demoGroups.forEach(({ label, keys, color, top }) => {
      const col = detectCol(headers, keys);
      if (!col) return;
      let entries = countBy(rows, col);
      if (top) entries = entries.slice(0, top);
      const total = rows.length;
      const bars = entries.map(([k, v]) => makeCSSBar(k, v, total, color)).join('');
      sections.push(`<div class="demo-section">
        <h4 class="analytics-section-title"><i data-lucide="bar-chart-2"></i> ${label}</h4>
        ${bars}
      </div>`);
    });

    if (sections.length === 0) {
      grid.innerHTML = `<div class="analytics-empty"><i data-lucide="search-x"></i><p>No demographic columns detected.<br><span class="subtext">Add columns like: gender, office, region, status.</span></p></div>`;
    } else {
      grid.innerHTML = sections.join('');
      lucide.createIcons();
    }
  }

  // ── Data Table Tab ───────────────────────────────────────
  function renderDataTable() {
    const searchEl   = document.getElementById('analytics-search');
    const showDupEl  = document.getElementById('dup-filter-btn');
    const thead      = document.getElementById('analytics-table-head');
    const tbody      = document.getElementById('analytics-table-body');
    const pager      = document.getElementById('datatable-pagination');
    const headers    = appState.csvHeaders;
    const allRows    = appState.participants;
    const dupIndexes = appState._dupIndexes || new Set();
    const dupReasons = appState._dupReasons || {};
    const showDupsOnly = showDupEl && showDupEl.classList.contains('active');

    const query = (searchEl.value || '').toLowerCase();
    let filtered = query
      ? allRows.filter(r => headers.some(h => (r[h] || '').toLowerCase().includes(query)))
      : allRows;
    if (showDupsOnly) filtered = filtered.filter((_, i) => dupIndexes.has(i));
    appState.analyticsFiltered = filtered;

    const total = filtered.length;
    const size  = appState.analyticsPageSize;
    const page  = Math.min(appState.analyticsPage, Math.ceil(total / size) || 1);
    appState.analyticsPage = page;
    const start    = (page - 1) * size;
    const pageRows = filtered.slice(start, start + size);

    // Map filtered rows back to original indexes for dup highlight
    const filteredIndexes = [];
    let fi = 0;
    allRows.forEach((_, origI) => {
      if (!query || headers.some(h => (allRows[origI][h] || '').toLowerCase().includes(query))) {
        if (!showDupsOnly || dupIndexes.has(origI)) filteredIndexes.push(origI);
      }
    });

    // Header — sticky
    thead.innerHTML = `<th class="col-num">#</th><th class="col-flag"></th>` +
      headers.map(h => `<th>${h}</th>`).join('');

    // Rows — single line, duplicates highlighted
    tbody.innerHTML = pageRows.length === 0
      ? `<tr><td colspan="${headers.length + 2}" class="text-center text-muted">No matching records found.</td></tr>`
      : pageRows.map((row, i) => {
          const origIndex = filteredIndexes[start + i] ?? (start + i);
          const isDup = dupIndexes.has(origIndex);
          const reasons = isDup && dupReasons[origIndex] ? [...dupReasons[origIndex]].join('; ') : '';
          const dupBadge = isDup ? `<span class="dup-badge" title="${reasons}">⚠ DUP</span>` : '';
          return `<tr class="${isDup ? 'dup-row-highlight' : ''}">
            <td class="col-num">${start + i + 1}</td>
            <td class="col-flag">${dupBadge}</td>
            ${headers.map(h => `<td class="nowrap">${row[h] || ''}</td>`).join('')}
          </tr>`;
        }).join('');

    // Pagination
    const totalPages = Math.ceil(total / size) || 1;
    let pagerHtml = `<span class="pager-info">${total} record${total !== 1 ? 's' : ''}${dupIndexes.size > 0 ? ` · <span style="color:#ef4444;font-weight:600">${dupIndexes.size} duplicates</span>` : ''} · Page ${page}/${totalPages}</span>`;
    pagerHtml += `<div class="pager-btns">`;
    pagerHtml += `<button class="pager-btn" ${page <= 1 ? 'disabled' : ''} onclick="(()=>{window._aPage=${page-1};window._aRefresh()})()">‹ Prev</button>`;
    pagerHtml += `<button class="pager-btn" ${page >= totalPages ? 'disabled' : ''} onclick="(()=>{window._aPage=${page+1};window._aRefresh()})()">Next ›</button>`;
    pagerHtml += `</div>`;
    pager.innerHTML = pagerHtml;

    // Expose refresh to inline handlers
    window._aRefresh = () => { appState.analyticsPage = window._aPage; renderDataTable(); };

    // Search listener (rebind cleanly)
    searchEl.oninput = () => { appState.analyticsPage = 1; renderDataTable(); };

    // Export CSV button
    document.getElementById('btn-export-csv').onclick = () => exportFilteredCSV();

    if (showDupEl) {
      showDupEl.onclick = () => {
        showDupEl.classList.toggle('active');
        appState.analyticsPage = 1;
        renderDataTable();
      };
    }
  }

  // ── Evaluation Insights Tab ────────────────────────────────────
  function renderEvalInsights() {
    const rows = appState.evalParticipants;
    const headers = appState.evalHeaders;
    const container = document.getElementById('eval-insights-content');

    const numericCols = headers.filter(h => isNumericCol(rows, h));
    const textCols = headers.filter(h => !isNumericCol(rows, h));

    let html = '';

    // Rating averages
    if (numericCols.length > 0) {
      html += `<div class="analytics-section"><h4 class="analytics-section-title"><i data-lucide="star"></i> Average Ratings per Question</h4>`;
      const maxScore = Math.max(...numericCols.map(h => Math.max(...rows.map(r => parseFloat(r[h]) || 0))));
      const scale = maxScore > 0 ? maxScore : 5;
      numericCols.forEach(h => {
        const a = avg(rows, h);
        const color = a >= scale * 0.8 ? '#10b981' : a >= scale * 0.5 ? '#f59e0b' : '#ef4444';
        html += `<div class="css-bar-row">
          <div class="css-bar-label" title="${h}">${h.length > 50 ? h.substring(0, 50) + '…' : h}</div>
          <div class="css-bar-track"><div class="css-bar-fill" style="width:${(a/scale)*100}%;background:${color};"></div></div>
          <div class="css-bar-value">${a.toFixed(2)} <span class="css-bar-pct">/ ${scale}</span></div>
        </div>`;
      });
      // Overall average
      const overallAvg = numericCols.reduce((s, h) => s + avg(rows, h), 0) / numericCols.length;
      html += `<div class="eval-overall"><span>Overall Average Score</span><strong>${overallAvg.toFixed(2)} / ${scale}</strong></div>`;
      html += `</div>`;
    }

    // Response distribution for categorical
    const catCols = textCols.filter(h => {
      const unique = new Set(rows.map(r => r[h]).filter(Boolean));
      return unique.size >= 2 && unique.size <= 10;
    }).slice(0, 4);

    if (catCols.length > 0) {
      html += `<div class="analytics-section"><h4 class="analytics-section-title"><i data-lucide="bar-chart-2"></i> Response Distribution</h4>`;
      const colors = ['#3b82f6','#8b5cf6','#10b981','#f59e0b'];
      catCols.forEach((h, ci) => {
        html += `<div class="demo-section"><h5 style="font-size:13px;color:var(--color-text-secondary);margin:0 0 8px;">${h}</h5>`;
        countBy(rows, h).forEach(([k, v]) => {
          html += makeCSSBar(k, v, rows.length, colors[ci % colors.length]);
        });
        html += `</div>`;
      });
      html += `</div>`;
    }

    // Summary stats card
    html += `<div class="stat-cards-row" style="margin-top:16px;">
      <div class="stat-card"><div class="stat-card-icon" style="background:#3b82f618;color:#3b82f6;"><i data-lucide="clipboard-list"></i></div>
        <div class="stat-card-body"><div class="stat-card-value">${rows.length}</div><div class="stat-card-label">Total Responses</div></div></div>
      <div class="stat-card"><div class="stat-card-icon" style="background:#10b98118;color:#10b981;"><i data-lucide="hash"></i></div>
        <div class="stat-card-body"><div class="stat-card-value">${numericCols.length}</div><div class="stat-card-label">Rating Questions</div></div></div>
      <div class="stat-card"><div class="stat-card-icon" style="background:#8b5cf618;color:#8b5cf6;"><i data-lucide="list"></i></div>
        <div class="stat-card-body"><div class="stat-card-value">${textCols.length}</div><div class="stat-card-label">Text / Category Fields</div></div></div>
    </div>`;

    container.innerHTML = html || `<div class="analytics-empty"><i data-lucide="alert-circle"></i><p>Could not detect rating columns in evaluation CSV.</p></div>`;
    lucide.createIcons();
  }

  // ── Export Helpers ─────────────────────────────────────────────
  function exportFilteredCSV() {
    const rows = appState.analyticsFiltered.length ? appState.analyticsFiltered : appState.participants;
    const headers = appState.csvHeaders;
    const lines = [headers.join(',')];
    rows.forEach(r => lines.push(headers.map(h => `"${(r[h] || '').replace(/"/g, '""')}"`).join(',')));
    downloadText(lines.join('\n'), 'filtered_data.csv', 'text/csv');
  }

  function exportReport(rows, headers) {
    const lines = [`DICT Analytics Report`, `Generated: ${new Date().toLocaleString()}`, `Total Records: ${rows.length}`, '', '=== DATA ===', headers.join(',')];
    rows.forEach(r => lines.push(headers.map(h => `"${(r[h] || '').replace(/"/g, '""')}"`).join(',')));
    downloadText(lines.join('\n'), 'analytics_report.csv', 'text/csv');
  }

  function downloadText(content, filename, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  }


  // Folder Upload Parser
  function handleFolderSelect(files) {
    if (!files || files.length === 0) return;

    appState.certificatesMap = {};
    appState.certificatesList = [];

    let pdfCount = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Only import PDF files for certificate mapping
      if (file.name.toLowerCase().endsWith('.pdf')) {
        appState.certificatesMap[file.name] = file;
        appState.certificatesList.push(file.name);
        pdfCount++;
      }
    }

    if (pdfCount === 0) {
      alert('No PDF files found in the uploaded directory. Please upload a folder containing certificate PDF files.');
      folderDropZone.classList.remove('hidden');
      folderDetails.classList.add('hidden');
      return;
    }

    // Sort filenames alphabetically
    appState.certificatesList.sort();

    folderDropZone.classList.add('hidden');
    folderDetails.classList.remove('hidden');
    folderNameLabel.textContent = files[0].webkitRelativePath.split('/')[0] || 'Certificates Directory';
    folderCountLabel.textContent = `${pdfCount} PDF files imported successfully`;

    document.getElementById('nav-step-2').querySelector('.badge').textContent = `${appState.participants.length} / ${pdfCount}`;

    addConsoleLog(`Imported folder containing ${pdfCount} certificate PDFs. Ready for name mapping.`, 'system');
  }

  btnRemoveFolder.addEventListener('click', () => {
    appState.certificatesMap = {};
    appState.certificatesList = [];
    folderFileInput.value = '';
    folderDropZone.classList.remove('hidden');
    folderDetails.classList.add('hidden');
    document.getElementById('nav-step-2').querySelector('.badge').textContent = `${appState.participants.length} / 0`;
  });


  // --- STEP 3: SMART CERTIFICATE MATCHING ---
  btnRematch.addEventListener('click', () => {
    runCertificateMatching(true);
  });

  function runCertificateMatching(force = false) {
    if (appState.participants.length === 0) return;
    
    // Skip if already matched and not forcing rematching
    if (Object.keys(appState.matchedCertificates).length > 0 && !force) {
      renderMatchingTable();
      return;
    }

    const nameCol = mapFullnameSelect.value;
    const certCol = mapCertSelect.value;
    
    let matchedCount = 0;
    let unmatchedCount = 0;

    appState.participants.forEach((participant, index) => {
      const pName = participant[nameCol] || '';
      
      // Option A: If CSV contains a certificate column value, try to find that specific file
      if (certCol && participant[certCol]) {
        let certFilename = participant[certCol].trim();
        // Append .pdf extension if missing in CSV
        if (!certFilename.toLowerCase().endsWith('.pdf')) {
          certFilename += '.pdf';
        }
        
        // Find case-insensitive exact file
        const matchedKey = appState.certificatesList.find(f => f.toLowerCase() === certFilename.toLowerCase());
        if (matchedKey) {
          appState.matchedCertificates[index] = matchedKey;
          matchedCount++;
          return;
        }
      }

      // Option B: Fuzzy string matching based on Full Name
      const bestMatch = fuzzyMatchName(pName, appState.certificatesList);
      if (bestMatch) {
        appState.matchedCertificates[index] = bestMatch;
        matchedCount++;
      } else {
        appState.matchedCertificates[index] = '';
        unmatchedCount++;
      }
    });

    renderMatchingTable();

    // Update Nav Badge
    const total = appState.participants.length;
    const rate = total > 0 ? Math.round((matchedCount / total) * 100) : 0;
    const badge = document.getElementById('match-badge');
    badge.textContent = `${rate}%`;
    if (rate === 100) {
      badge.className = 'badge success';
    } else if (rate > 50) {
      badge.className = 'badge warning';
    } else {
      badge.className = 'badge danger';
    }
  }

  // Name Fuzzy Matcher Engine
  function fuzzyMatchName(fullname, filesList) {
    if (!fullname || filesList.length === 0) return null;

    // Clean name: remove special chars, normalize, split to lowercase tokens
    const cleanStr = (str) => str.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") // remove accents
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const normalizedName = cleanStr(fullname);
    const nameTokens = normalizedName.split(' ').filter(t => t.length > 1);

    if (nameTokens.length === 0) return null;

    let bestFile = null;
    let highestScore = 0;

    for (let i = 0; i < filesList.length; i++) {
      const filename = filesList[i];
      const nameWithoutExt = filename.substring(0, filename.lastIndexOf('.')) || filename;
      const normalizedFile = cleanStr(nameWithoutExt);

      // 1. Exact Match (Score = 100)
      if (normalizedFile === normalizedName) {
        return filename;
      }

      // 2. Substring Match (Score = 90)
      if (normalizedFile.includes(normalizedName) || normalizedName.includes(normalizedFile)) {
        highestScore = 90;
        bestFile = filename;
        continue;
      }

      // 3. Token-based word matches
      const fileTokens = normalizedFile.split(' ');
      let matches = 0;
      
      nameTokens.forEach(token => {
        if (fileTokens.includes(token)) {
          matches++;
        }
      });

      if (matches > 0) {
        // Calculate score based on matched tokens percentage
        const tokenMatchScore = Math.round((matches / nameTokens.length) * 80);
        if (tokenMatchScore > highestScore) {
          highestScore = tokenMatchScore;
          bestFile = filename;
        }
      }
    }

    // Return the matched filename only if score is high enough (threshold 40%)
    return highestScore >= 40 ? bestFile : null;
  }

  function renderMatchingTable() {
    matchingTableBody.innerHTML = '';
    
    const nameCol = mapFullnameSelect.value;
    const emailCol = mapEmailSelect.value;
    
    let matchedTotal = 0;
    let unmatchedTotal = 0;

    appState.participants.forEach((p, index) => {
      const pName = p[nameCol] || 'Unknown Participant';
      const pEmail = p[emailCol] || 'No Email Address';
      const matchedFile = appState.matchedCertificates[index] || '';

      const tr = document.createElement('tr');
      
      // Index column
      const tdIdx = document.createElement('td');
      tdIdx.textContent = index + 1;
      tr.appendChild(tdIdx);

      // Name column
      const tdName = document.createElement('td');
      tdName.textContent = pName;
      tdName.style.fontWeight = '600';
      tr.appendChild(tdName);

      // Email column
      const tdEmail = document.createElement('td');
      tdEmail.textContent = pEmail;
      tr.appendChild(tdEmail);

      // File matched column (custom selector)
      const tdFile = document.createElement('td');
      const select = document.createElement('select');
      select.className = 'cert-select-dropdown';
      
      // First option (None / Empty)
      const optNone = new Option('-- No certificate matched --', '');
      select.add(optNone);
      
      appState.certificatesList.forEach(file => {
        const opt = new Option(file, file);
        select.add(opt);
        if (file === matchedFile) {
          opt.selected = true;
        }
      });
      
      select.addEventListener('change', (e) => {
        const newFile = e.target.value;
        appState.matchedCertificates[index] = newFile;
        // Update stats and badge dynamically
        updateMatchRowStatus(newFile, statusBadge, tdStatus);
      });
      
      tdFile.appendChild(select);
      tr.appendChild(tdFile);

      // Status Badge column
      const tdStatus = document.createElement('td');
      const statusBadge = document.createElement('span');
      tdStatus.appendChild(statusBadge);
      tr.appendChild(tdStatus);

      // Helper to update specific row UI status
      function updateMatchRowStatus(filename, badgeEl, cellEl) {
        if (filename) {
          badgeEl.className = 'badge-status success';
          badgeEl.innerHTML = '<i data-lucide="check-circle-2" class="mini-icon"></i> Matched';
          cellEl.parentNode.style.backgroundColor = 'transparent';
          matchedTotal++;
        } else {
          badgeEl.className = 'badge-status danger';
          badgeEl.innerHTML = '<i data-lucide="x-circle" class="mini-icon"></i> Unmatched';
          // Highlight unmatched rows slightly
          cellEl.parentNode.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
          unmatchedTotal++;
        }
        safeCreateIcons();
      }

      updateMatchRowStatus(matchedFile, statusBadge, tdStatus);

      // Manual Match Action column
      const tdAction = document.createElement('td');
      const btnView = document.createElement('button');
      btnView.type = 'button';
      btnView.className = 'btn btn-sm btn-secondary';
      btnView.innerHTML = '<i data-lucide="eye"></i> Preview';
      btnView.addEventListener('click', () => {
        // Go to Step 4 and pre-select this participant
        previewRecipientIndex.value = index;
        switchStep('4');
      });
      tdAction.appendChild(btnView);
      tr.appendChild(tdAction);

      tr.id = `match-row-${index}`;
      matchingTableBody.appendChild(tr);
    });

    // Recalculate stats sums accurately
    let finalMatched = 0;
    let finalUnmatched = 0;
    appState.participants.forEach((_, idx) => {
      if (appState.matchedCertificates[idx]) finalMatched++;
      else finalUnmatched++;
    });

    statMatchedCount.textContent = finalMatched;
    statUnmatchedCount.textContent = finalUnmatched;
    safeCreateIcons();
  }


  // --- STEP 4: EMAIL TEMPLATE DESIGNER & PREVIEW ---
  
  // --- STEP 4: EMAIL TEMPLATE DESIGNER & PREVIEW ---

  // Initialize all designer mode switch tabs and forms
  function initDesignerModes() {
    // Mode Switcher Tab Click Listeners
    modeTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const mode = tab.getAttribute('data-mode');
        appState.activeMode = mode;

        // Switch active tab UI
        modeTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // Switch active workspace UI
        workspaces.forEach(ws => ws.classList.remove('active'));
        document.getElementById(`workspace-${mode}`).classList.add('active');

        // Compile or render based on active mode
        if (mode === 'standard') {
          compileStandardHTML();
        } else if (mode === 'html') {
          updateEmailPreview();
        }
      });
    });

    // Standard Form change listeners
    [stdBodyRich, trainingNameInput].forEach(input => {
      if (input) input.addEventListener('input', () => {
        if (appState.activeMode === 'standard') compileStandardHTML();
      });
    });

    // Initialize Default Values for Standard Form
    stdBodyRich.innerHTML = 'Dear {{fullname}},<br><br>Congratulations! We are pleased to inform you that your Certificate of Completion for the training <strong>{{training_name}}</strong> is now ready.<br><br>We highly appreciate your active participation and commitment to enhancing your digital skills during this training session. Your certificate is attached to this email as a PDF file.<br><br>Best regards,<br><strong>DICT Project Development Team</strong><br>DICT Caraga Regional Office';

    // Rich Text Editor Toolbar Logic — formatting commands
    document.querySelectorAll('.rich-toolbar .tool-btn[data-command]').forEach(btn => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const toolbar = btn.closest('.rich-toolbar');
        const editor = document.getElementById(toolbar.getAttribute('data-editor'));
        if (editor) editor.focus();
        document.execCommand(btn.getAttribute('data-command'), false, null);
        if (editor) editor.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    // Tag insertion buttons (delegated — works for dynamically added ones too)
    document.querySelector('.rich-toolbar').addEventListener('click', (e) => {
      const btn = e.target.closest('.tool-tag-btn');
      if (!btn) return;
      e.preventDefault();
      const tag = btn.getAttribute('data-tag');
      insertTagIntoEditor(stdBodyRich, tag);
    });
    document.querySelector('.rich-toolbar').addEventListener('mousedown', (e) => {
      if (e.target.closest('.tool-tag-btn')) e.preventDefault();
    });

    // Font Family select
    stdFontFamily.addEventListener('mousedown', (e) => e.stopPropagation());
    stdFontFamily.addEventListener('change', () => {
      stdBodyRich.focus();
      document.execCommand('fontName', false, stdFontFamily.value);
      stdBodyRich.dispatchEvent(new Event('input', { bubbles: true }));
    });

    // Font Size select
    stdFontSize.addEventListener('mousedown', (e) => e.stopPropagation());
    stdFontSize.addEventListener('change', () => {
      stdBodyRich.focus();
      document.execCommand('fontSize', false, stdFontSize.value);
      stdBodyRich.dispatchEvent(new Event('input', { bubbles: true }));
    });

    // Text Color picker
    stdTextColor.addEventListener('input', () => {
      stdBodyRich.focus();
      document.execCommand('foreColor', false, stdTextColor.value);
      stdBodyRich.dispatchEvent(new Event('input', { bubbles: true }));
    });

    // Run initial compile
    compileStandardHTML();

    // Wire CTA button inserter popover
    initInsertButtonPopover();
  }

    // Called after CSV is parsed — rebuild dynamic field tag buttons from CSV headers
  function refreshStdFieldTags() {
    if (!stdFieldTagsContainer) return;
    // Always start with training_name
    let html = '<button type="button" class="tool-btn tool-tag-btn" data-tag="{{training_name}}">training_name</button>';
    appState.csvHeaders.forEach(header => {
      const tag = `{{${header}}}`;
      html += `<button type="button" class="tool-btn tool-tag-btn" data-tag="${tag}">${header}</button>`;
    });
    stdFieldTagsContainer.innerHTML = html;
  }

  // CTA Button Inserter Popover
  function initInsertButtonPopover() {
    const trigger   = document.getElementById('btn-insert-cta');
    const popover   = document.getElementById('insert-btn-popover');
    const closeBtn  = document.getElementById('ibp-close');
    const insertBtn = document.getElementById('ibp-insert');
    const labelIn   = document.getElementById('ibp-label');
    const urlIn     = document.getElementById('ibp-url');
    const customColor = document.getElementById('ibp-custom-color');

    let selectedColor = '#0056b3';
    let selectedAlign = 'left';
    let savedRange    = null;

    // Toggle popover open/close
    trigger.addEventListener('mousedown', (e) => {
      e.preventDefault();
      // Save cursor position before popover steals focus
      const sel = window.getSelection();
      if (sel && sel.rangeCount) savedRange = sel.getRangeAt(0).cloneRange();
      popover.classList.toggle('hidden');
      if (!popover.classList.contains('hidden')) labelIn.focus();
    });

    // Close button
    closeBtn.addEventListener('click', () => popover.classList.add('hidden'));

    // Close on outside click
    document.addEventListener('mousedown', (e) => {
      if (!popover.contains(e.target) && e.target !== trigger) {
        popover.classList.add('hidden');
      }
    });

    // Color swatches
    popover.querySelectorAll('.ibp-color-swatch').forEach(swatch => {
      swatch.addEventListener('click', () => {
        popover.querySelectorAll('.ibp-color-swatch').forEach(s => s.classList.remove('active'));
        swatch.classList.add('active');
        selectedColor = swatch.getAttribute('data-color');
        customColor.value = selectedColor;
      });
    });

    // Custom color picker
    customColor.addEventListener('input', () => {
      selectedColor = customColor.value;
      popover.querySelectorAll('.ibp-color-swatch').forEach(s => s.classList.remove('active'));
    });

    // Alignment buttons
    popover.querySelectorAll('.ibp-align-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        popover.querySelectorAll('.ibp-align-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedAlign = btn.getAttribute('data-align');
      });
    });

    // Insert the button HTML
    insertBtn.addEventListener('click', () => {
      const label = labelIn.value.trim() || 'Click Here';
      const url   = urlIn.value.trim()   || '#';

      const alignStyle = selectedAlign === 'center'
        ? 'margin: 0 auto;'
        : selectedAlign === 'right'
          ? 'margin-left: auto;'
          : 'margin-left: 0;';

      const btnHtml =
        `<div style="display:block; text-align:${selectedAlign}; margin: 18px 0;">` +
        `<a href="${url}" target="_blank" ` +
        `style="display:inline-block; background-color:${selectedColor}; color:#ffffff; ` +
        `text-decoration:none; padding:12px 28px; border-radius:5px; ` +
        `font-weight:600; font-size:14px; font-family:'Segoe UI',sans-serif; ` +
        `letter-spacing:0.3px; cursor:pointer;">${label}</a></div>`;

      // Restore saved cursor inside editor, then insert
      stdBodyRich.focus();
      const sel = window.getSelection();
      if (savedRange) {
        const container = savedRange.startContainer.nodeType === 3
          ? savedRange.startContainer.parentNode
          : savedRange.startContainer;
        if (container.closest('[contenteditable="true\"]') === stdBodyRich) {
          sel.removeAllRanges();
          sel.addRange(savedRange);
        }
      }
      document.execCommand('insertHTML', false, btnHtml);
      stdBodyRich.dispatchEvent(new Event('input', { bubbles: true }));

      // Reset & close
      labelIn.value = '';
      urlIn.value   = '';
      popover.classList.add('hidden');
      savedRange = null;
    });

    // Allow Enter key to insert
    [labelIn, urlIn].forEach(inp => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); insertBtn.click(); }
      });
    });
  }

  function insertTagIntoEditor(editor, tag) {
    editor.focus();
    const sel = window.getSelection();
    if (sel.getRangeAt && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      const container = range.startContainer.nodeType === 3 ? range.startContainer.parentNode : range.startContainer;
      if (container.closest('[contenteditable="true"]') === editor) {
        range.deleteContents();
        const textNode = document.createTextNode(tag);
        range.insertNode(textNode);
        range.setStartAfter(textNode);
        range.setEndAfter(textNode);
        sel.removeAllRanges();
        sel.addRange(range);
        editor.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    
    // Fallback if not inside range or range is lost
    const textNode = document.createTextNode(tag);
    editor.appendChild(textNode);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Compiler 1: Standard Form to HTML (no container, bare content)
  function compileStandardHTML() {
    const body = stdBodyRich.innerHTML.trim();

    const htmlLayout = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.7;
      color: #333333;
      margin: 0;
      padding: 0;
    }
    p { margin: 0 0 14px 0; }
    @media only screen and (max-width: 640px) {
      body { font-size: 14px; }
    }
  </style>
</head>
<body>
  ${body}
</body>
</html>`;

    emailBodyInput.value = htmlLayout;
    updateEmailPreview();
  }

  // Cache and load templates from backend JSON
  async function loadTemplates() {
    try {
      const response = await fetch('/api/templates');
      if (response.ok) {
        const templates = await response.json();
        appState.templates = templates;
        populateTemplatesWorkspaceGrid(templates);
      }
    } catch (e) {
      console.error('Failed to load email templates:', e);
    }
  }

  // Populate the templates workspace grid selection list
  function populateTemplatesWorkspaceGrid(templates) {
    const grid = document.querySelector('.template-selection-grid');
    if (!grid) return;
    grid.innerHTML = '';

    templates.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tmpl-card';
      card.setAttribute('data-template-id', t.id);

      // Choose icon color based on ID
      let colorClass = 'blue';
      let iconName = 'award';
      if (t.id === 'modern-minimalist') {
        colorClass = 'charcoal';
        iconName = 'minimize-2';
      } else if (t.id === 'classic-congrats') {
        colorClass = 'gold';
        iconName = 'star';
      }

      card.innerHTML = `
        <div class="tmpl-card-icon ${colorClass}"><i data-lucide="${iconName}"></i></div>
        <div class="tmpl-card-info">
          <h4>${t.name}</h4>
          <p>${t.id === 'dict-blue' ? 'Official DICT blue banner corporate styling.' : t.id === 'modern-minimalist' ? 'Minimalist layouts, serif fonts, slate styling.' : 'Elegant congratulatory serif header.'}</p>
        </div>
        <button type="button" class="btn btn-sm btn-secondary btn-apply-tmpl">Apply</button>
      `;

      // Apply button listener
      card.querySelector('.btn-apply-tmpl').addEventListener('click', (e) => {
        e.stopPropagation();
        applyTemplate(t.id);
      });

      // Clicking card selects it too
      card.addEventListener('click', () => {
        document.querySelectorAll('.tmpl-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
      });

      grid.appendChild(card);
    });
    safeCreateIcons();
  }

  function applyTemplate(templateId) {
    const tmpl = appState.templates.find(t => t.id === templateId);
    if (tmpl) {
      appState.selectedTemplateId = templateId;
      emailSubjectInput.value = tmpl.subject || '';
      emailBodyInput.value = tmpl.body || '';

      // Force switch to Raw HTML workspace so they can edit it
      appState.activeMode = 'html';
      modeTabs.forEach(t => {
        if (t.getAttribute('data-mode') === 'html') t.classList.add('active');
        else t.classList.remove('active');
      });
      workspaces.forEach(ws => {
        if (ws.id === 'workspace-html') ws.classList.add('active');
        else ws.classList.remove('active');
      });

      updateEmailPreview();
      addConsoleLog(`Applied template "${tmpl.name}". Switched to Raw HTML mode.`, 'system');
      alert(`Applied "${tmpl.name}" template successfully!`);
    }
  }

  // Insert helper placeholders at textarea cursor
  function insertTextAtCursor(inputEl, textToInsert) {
    const startPos = inputEl.selectionStart;
    const endPos = inputEl.selectionEnd;
    const originalText = inputEl.value;

    inputEl.value = originalText.substring(0, startPos) + textToInsert + originalText.substring(endPos);
    inputEl.focus();
    // Move cursor to end of inserted tag
    inputEl.selectionStart = inputEl.selectionEnd = startPos + textToInsert.length;
    
    // Trigger compilation depending on active mode, or just preview
    if (appState.activeMode === 'standard') compileStandardHTML();
    else updateEmailPreview();
  }

  // Setup inputs real-time rendering on keyup/change
  emailSubjectInput.addEventListener('input', updateEmailPreview);
  emailBodyInput.addEventListener('input', updateEmailPreview);
  trainingNameInput.addEventListener('input', updateEmailPreview);
  previewRecipientIndex.addEventListener('change', updateEmailPreview);

  function populatePreviewSelect() {
    previewRecipientIndex.innerHTML = '';
    const nameCol = mapFullnameSelect.value;
    
    appState.participants.forEach((p, index) => {
      const name = p[nameCol] || `Participant ${index + 1}`;
      const opt = new Option(name, index);
      previewRecipientIndex.add(opt);
    });
  }

  // Email Placeholder Replacement Engine
  function compileTemplate(textTemplate, participantData, trainingName) {
    let output = textTemplate;
    
    // Replace custom column values
    Object.keys(participantData).forEach(header => {
      const val = participantData[header] || '';
      // Create a global regex for replacing all {{header}}
      const regex = new RegExp(`{{\\s*${header}\\s*}}`, 'gi');
      output = output.replace(regex, val);
    });

    // Replace global training name tag
    const trRegex = new RegExp(`{{\\s*training_name\\s*}}`, 'gi');
    output = output.replace(trRegex, trainingName);

    return output;
  }

  function updateEmailPreview() {
    if (appState.participants.length === 0) return;

    const pIndex = parseInt(previewRecipientIndex.value, 10) || 0;
    const pData = appState.participants[pIndex];
    if (!pData) return;

    const nameCol = mapFullnameSelect.value;
    const emailCol = mapEmailSelect.value;
    const trainingName = trainingNameInput.value.trim();

    // From Header Visual representation
    const senderName = document.getElementById('fromName').value || 'DICT Office';
    const senderEmail = document.getElementById('fromEmail').value || 'training@dict.gov.ph';
    previewFrom.textContent = `${senderName} <${senderEmail}>`;

    // To Header
    const recName = pData[nameCol] || 'Participant';
    const recEmail = pData[emailCol] || 'recipient@domain.com';
    previewTo.textContent = `${recName} <${recEmail}>`;

    // Rendered Subject
    const subjectTmpl = emailSubjectInput.value;
    const renderedSubject = compileTemplate(subjectTmpl, pData, trainingName);
    previewSubject.textContent = renderedSubject;

    // Attachment
    const matchedFile = appState.matchedCertificates[pIndex] || 'No certificate matched';
    previewAttachmentName.textContent = matchedFile;

    // Rendered Body HTML in Iframe container (for stylesheet isolation)
    const bodyTmpl = emailBodyInput.value;
    const renderedHtml = compileTemplate(bodyTmpl, pData, trainingName);

    // Set inside iframe safely
    const iframeDoc = previewIframe.contentDocument || previewIframe.contentWindow.document;
    iframeDoc.open();
    iframeDoc.write(renderedHtml);
    iframeDoc.close();
  }

  // Save current template alterations back to database
  btnSaveTemplate.addEventListener('click', async () => {
    const tmplId = appState.selectedTemplateId || 'dict-blue';
    const tmpl = appState.templates.find(t => t.id === tmplId);
    
    if (tmpl) {
      tmpl.subject = emailSubjectInput.value;
      tmpl.body = emailBodyInput.value;

      try {
        const response = await fetch('/api/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(appState.templates)
        });
        const res = await response.json();
        if (response.ok && res.success) {
          alert('Template changes saved successfully on the server!');
        } else {
          alert(`Failed to save template: ${res.error}`);
        }
      } catch (err) {
        alert(`System Error: Failed to save template. ${err.message}`);
      }
    }
  });

  // Reset Template back to default original State
  btnResetTemplate.addEventListener('click', () => {
    if (confirm('Are you sure you want to discard your edits and reload default template text?')) {
      loadTemplates();
    }
  });


  // --- STEP 5: CAMPAIGN SENDING PROCESS & LOOP ---
  
  function addConsoleLog(message, type = 'system') {
    const timestamp = new Date().toLocaleTimeString();
    const logLine = document.createElement('div');
    logLine.className = `log-line ${type}-line`;
    logLine.textContent = `[${timestamp}] ${message}`;
    
    terminalLogs.appendChild(logLine);
    // Auto-scroll console window to bottom
    terminalLogs.scrollTop = terminalLogs.scrollHeight;
  }

  btnClearConsole.addEventListener('click', () => {
    terminalLogs.innerHTML = '';
  });

  function initializeDispatchConsole() {
    if (appState.participants.length === 0) return;

    // Load initial stats
    appState.sendingStats.total = appState.participants.length;
    appState.sendingStats.pending = appState.participants.length;
    appState.sendingStats.success = 0;
    appState.sendingStats.failed = 0;

    // Rebuild queue
    appState.sendingQueue = appState.participants.map((p, idx) => ({
      index: idx,
      recipientData: p,
      status: 'pending', // 'pending', 'sending', 'success', 'failed'
      errorDetails: ''
    }));

    appState.sendingIndex = 0;
    appState.sendingStatus = 'idle';

    updateDispatchStatsUI();
    renderTransmissionTable();
  }

  // Draw circle SVG progress representation
  function setProgressCircle(percent) {
    const radius = progressCircle.r.baseVal.value;
    const circumference = radius * 2 * Math.PI;
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    
    const offset = circumference - (percent / 100) * circumference;
    progressCircle.style.strokeDashoffset = offset;
  }

  function updateDispatchStatsUI() {
    const total = appState.sendingStats.total;
    const success = appState.sendingStats.success;
    const failed = appState.sendingStats.failed;
    const pending = appState.sendingStats.pending;
    
    counterTotal.textContent = total;
    counterPending.textContent = pending;
    counterSuccess.textContent = success;
    counterFailed.textContent = failed;

    // Calculate percent
    const dispatched = total - pending;
    const percent = total > 0 ? Math.round((dispatched / total) * 100) : 0;
    progressPercentageLabel.textContent = `${percent}%`;
    setProgressCircle(percent);

    // Update Action Buttons Visibility states
    if (appState.sendingStatus === 'sending') {
      btnStartSending.classList.add('hidden');
      btnPauseSending.classList.remove('hidden');
      btnStopSending.classList.remove('hidden');
      btnRetryFailures.classList.add('hidden');
      throttleDelayInput.disabled = true;
      dispatchTitle.textContent = 'Transmitting Campaign...';
      dispatchSubtitle.textContent = `Processing email ${dispatched + 1} of ${total}.`;
    } else if (appState.sendingStatus === 'paused') {
      btnStartSending.classList.remove('hidden');
      btnStartSending.innerHTML = '<i data-lucide="play-circle"></i> Resume Campaign';
      btnPauseSending.classList.add('hidden');
      btnStopSending.classList.remove('hidden');
      btnRetryFailures.classList.add('hidden');
      throttleDelayInput.disabled = false;
      dispatchTitle.textContent = 'Campaign Paused';
      dispatchSubtitle.textContent = `Completed ${dispatched} of ${total} emails.`;
    } else { // 'idle' / finished
      btnStartSending.classList.remove('hidden');
      btnStartSending.innerHTML = '<i data-lucide="play-circle"></i> Start Sending Process';
      btnPauseSending.classList.add('hidden');
      btnStopSending.classList.add('hidden');
      throttleDelayInput.disabled = false;

      if (dispatched === total && total > 0) {
        dispatchTitle.textContent = 'Campaign Completed';
        dispatchSubtitle.textContent = `Successful delivery: ${success}, Failures: ${failed}`;
        if (failed > 0) {
          btnRetryFailures.classList.remove('hidden');
        }
      } else {
        dispatchTitle.textContent = 'Ready to Send';
        dispatchSubtitle.textContent = `All certificates mapped. Trigger run below.`;
      }
    }
    safeCreateIcons();
  }

  function renderTransmissionTable() {
    sendingTableBody.innerHTML = '';
    const nameCol = mapFullnameSelect.value;
    const emailCol = mapEmailSelect.value;

    appState.sendingQueue.forEach(item => {
      const p = item.recipientData;
      const index = item.index;
      const matchedFile = appState.matchedCertificates[index] || 'No file matched';
      
      const tr = document.createElement('tr');
      tr.id = `trans-row-${index}`;

      const tdIdx = document.createElement('td');
      tdIdx.textContent = index + 1;
      tr.appendChild(tdIdx);

      const tdName = document.createElement('td');
      tdName.textContent = p[nameCol] || 'Unknown';
      tdName.style.fontWeight = '600';
      tr.appendChild(tdName);

      const tdEmail = document.createElement('td');
      tdEmail.textContent = p[emailCol] || 'Unknown';
      tr.appendChild(tdEmail);

      const tdFile = document.createElement('td');
      tdFile.textContent = matchedFile;
      tdFile.className = 'text-muted';
      tr.appendChild(tdFile);

      // Status Badge
      const tdStatus = document.createElement('td');
      const badge = document.createElement('span');
      badge.id = `trans-badge-${index}`;
      updateRowStatusUI(item.status, badge, tr);
      tdStatus.appendChild(badge);
      tr.appendChild(tdStatus);

      // Message Ref / Error Cell
      const tdRef = document.createElement('td');
      tdRef.id = `trans-ref-${index}`;
      tdRef.textContent = item.errorDetails || 'Pending...';
      tr.appendChild(tdRef);

      sendingTableBody.appendChild(tr);
    });
    safeCreateIcons();
  }

  function updateRowStatusUI(status, badgeEl, rowEl) {
    if (status === 'pending') {
      badgeEl.className = 'badge-status info';
      badgeEl.innerHTML = '<i data-lucide="clock" class="mini-icon"></i> Queue';
      rowEl.style.backgroundColor = 'transparent';
    } else if (status === 'sending') {
      badgeEl.className = 'badge-status warning';
      badgeEl.innerHTML = '<i data-lucide="send" class="mini-icon"></i> Sending';
      rowEl.style.backgroundColor = 'rgba(245, 158, 11, 0.04)';
    } else if (status === 'success') {
      badgeEl.className = 'badge-status success';
      badgeEl.innerHTML = '<i data-lucide="check-check" class="mini-icon"></i> Sent';
      rowEl.style.backgroundColor = 'rgba(16, 185, 129, 0.02)';
    } else if (status === 'failed') {
      badgeEl.className = 'badge-status danger';
      badgeEl.innerHTML = '<i data-lucide="alert-triangle" class="mini-icon"></i> Failed';
      rowEl.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
    }
  }

  // Start sending campaign loop
  btnStartSending.addEventListener('click', () => {
    if (!appState.smtpConfigured) {
      alert('Please configure your SMTP Mail Server settings in Step 1 first.');
      switchStep('1');
      return;
    }
    
    appState.sendingStatus = 'sending';
    updateDispatchStatsUI();
    runSendingLoop();
  });

  btnPauseSending.addEventListener('click', () => {
    appState.sendingStatus = 'paused';
    addConsoleLog('Campaign dispatch paused by user.', 'warning');
    updateDispatchStatsUI();
  });

  btnStopSending.addEventListener('click', () => {
    if (confirm('Are you sure you want to stop sending remaining certificates? This will terminate the campaign.')) {
      appState.sendingStatus = 'aborted';
      addConsoleLog('Campaign transmission aborted by user.', 'error');
      updateDispatchStatsUI();
    }
  });

  // Re-run loop only for failed items
  btnRetryFailures.addEventListener('click', () => {
    if (confirm('Do you want to re-run delivery for all failed certificate emails in the queue?')) {
      appState.sendingQueue.forEach(item => {
        if (item.status === 'failed') {
          item.status = 'pending';
          item.errorDetails = 'Queued for retry...';
          
          // Reset row UI
          const row = document.getElementById(`trans-row-${item.index}`);
          const badge = document.getElementById(`trans-badge-${item.index}`);
          const refCell = document.getElementById(`trans-ref-${item.index}`);
          updateRowStatusUI('pending', badge, row);
          refCell.textContent = 'Queued for retry...';
        }
      });

      // Recalculate stats counters
      appState.sendingStats.pending = appState.sendingQueue.filter(i => i.status === 'pending').length;
      appState.sendingStats.failed = appState.sendingQueue.filter(i => i.status === 'failed').length;
      
      appState.sendingStatus = 'sending';
      updateDispatchStatsUI();
      runSendingLoop();
    }
  });

  // Helper Delay Timer
  const delay = ms => new Promise(res => setTimeout(res, ms));

  // Primary sending iterator engine
  async function runSendingLoop() {
    const nameCol = mapFullnameSelect.value;
    const emailCol = mapEmailSelect.value;
    const trainingName = trainingNameInput.value.trim();

    while (appState.sendingStatus === 'sending') {
      // Find next pending item
      const itemIndex = appState.sendingQueue.findIndex(i => i.status === 'pending');
      
      if (itemIndex === -1) {
        // Queue empty, sending finished!
        appState.sendingStatus = 'idle';
        addConsoleLog('E-Certificate Campaign completed successfully! Check transmission table.', 'success');
        updateDispatchStatsUI();
        break;
      }

      const item = appState.sendingQueue[itemIndex];
      const p = item.recipientData;
      const index = item.index;

      const pName = p[nameCol] || 'Unknown';
      const pEmail = p[emailCol] || '';
      const matchedFilename = appState.matchedCertificates[index] || '';

      // Update item status in state and row UI
      item.status = 'sending';
      const rowEl = document.getElementById(`trans-row-${index}`);
      const badgeEl = document.getElementById(`trans-badge-${index}`);
      const refEl = document.getElementById(`trans-ref-${index}`);
      updateRowStatusUI('sending', badgeEl, rowEl);
      refEl.textContent = 'Establishing server handshake...';

      addConsoleLog(`Processing certificate for: ${pName} (${pEmail})`, 'system');

      // Check if certificate file is uploaded in browser memory
      const certificateFile = appState.certificatesMap[matchedFilename];

      if (!pEmail) {
        item.status = 'failed';
        item.errorDetails = 'Missing email address in CSV.';
        updateRowStatusUI('failed', badgeEl, rowEl);
        refEl.textContent = item.errorDetails;
        appState.sendingStats.pending--;
        appState.sendingStats.failed++;
        updateDispatchStatsUI();
        addConsoleLog(`Failed sending to ${pName}: Missing email address.`, 'error');
        continue;
      }

      if (!certificateFile) {
        item.status = 'failed';
        item.errorDetails = matchedFilename 
          ? `Matched file "${matchedFilename}" not found in browser memory.`
          : 'No certificate file matched or uploaded for this participant.';
        updateRowStatusUI('failed', badgeEl, rowEl);
        refEl.textContent = item.errorDetails;
        appState.sendingStats.pending--;
        appState.sendingStats.failed++;
        updateDispatchStatsUI();
        addConsoleLog(`Failed sending to ${pName}: Certificate file missing.`, 'error');
        continue;
      }

      // Compile Subject and Body
      const subjectTmpl = emailSubjectInput.value;
      const bodyTmpl = emailBodyInput.value;

      const renderedSubject = compileTemplate(subjectTmpl, p, trainingName);
      const renderedHtml = compileTemplate(bodyTmpl, p, trainingName);

      // Construct FormData for multipart send payload
      const formData = new FormData();
      formData.append('to', pEmail);
      formData.append('subject', renderedSubject);
      formData.append('html', renderedHtml);
      formData.append('file', certificateFile); // File object stored in map
      
      // Pass the SMTP config explicitly (safeguards session state)
      formData.append('smtpConfig', JSON.stringify(appState.smtpConfig));

      try {
        const response = await fetch('/api/send-email', {
          method: 'POST',
          body: formData
        });
        const resData = await response.json();

        if (response.ok && resData.success) {
          // Success
          item.status = 'success';
          item.errorDetails = `Delivery OK (MsgId: ${resData.messageId})`;
          updateRowStatusUI('success', badgeEl, rowEl);
          refEl.textContent = item.errorDetails;
          appState.sendingStats.pending--;
          appState.sendingStats.success++;
          addConsoleLog(`Delivered successfully to ${pEmail}`, 'success');
        } else {
          // Failed
          item.status = 'failed';
          item.errorDetails = resData.error || 'Server rejected email send request.';
          updateRowStatusUI('failed', badgeEl, rowEl);
          refEl.textContent = item.errorDetails;
          appState.sendingStats.pending--;
          appState.sendingStats.failed++;
          addConsoleLog(`Failed delivering to ${pEmail}: ${item.errorDetails}`, 'error');
        }
      } catch (err) {
        item.status = 'failed';
        item.errorDetails = `Network error: ${err.message}`;
        updateRowStatusUI('failed', badgeEl, rowEl);
        refEl.textContent = item.errorDetails;
        appState.sendingStats.pending--;
        appState.sendingStats.failed++;
        addConsoleLog(`Network connection error to ${pEmail}: ${err.message}`, 'error');
      }

      updateDispatchStatsUI();

      // Apply send interval delay between emails (0 = no delay, max 3s)
      const hasPending = appState.sendingQueue.some(i => i.status === 'pending');
      if (hasPending && appState.sendingStatus === 'sending') {
        const raw = parseInt(throttleDelayInput.value, 10);
        const seconds = Math.min(Math.max(isNaN(raw) ? 1 : raw, 0), 3);
        if (seconds > 0) {
          addConsoleLog(`Waiting ${seconds}s before next send...`, 'warning');
          await delay(seconds * 1000);
        }
      }
    }
  }


  // --- APP STARTUP INITIALIZATION ---
  async function initApp() {
    initNavigation();
    initDesignerModes();
    await loadTemplates();
    await loadSmtpConfig();
  }

  initApp();
});
