/* ==========================================================
   Grace Office — Vanilla JS Controller for PHP Backend
   Preserves 100% of features: Login (with eye toggle),
   Dashboard (Bar/Grouped Bar/Pie charts), Word, Excel,
   PowerPoint, Notes, Ask AI, DB Tools, Version History,
   Per-module Style Customizer, Change Password + Save Prompt,
   Print/PDF (A4 + B&W default), and native .docx/.xlsx/.pptx exports.
   ========================================================== */
(function () {
  'use strict';

  const STORAGE_DARK = 'grace_php_dark';
  const STORAGE_STYLE = 'grace_php_appearance_v1';
  const STORAGE_NOTES_CACHE = 'grace_php_notes_cache';
  const STORAGE_SAVED_LOGINS = 'grace_php_saved_logins';

  const EYE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  const TRASH_SVG = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
  const TRASH_SM_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

  const MODULES = [
    { id: 'docs', label: 'Word', short: 'W', ext: '.docx', defaultAccent: '#0b5ed7' },
    { id: 'sheets', label: 'Excel', short: 'X', ext: '.xlsx', defaultAccent: '#0284c7' },
    { id: 'slides', label: 'PowerPoint', short: 'P', ext: '.pptx', defaultAccent: '#1d4ed8' },
    { id: 'notes', label: 'Notes', short: 'N', ext: 'PDF', defaultAccent: '#0284c7' },
  ];

  const ICONS = {
    home: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    word: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    excel: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
    ppt: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
    notes: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8Z"/><path d="M15 3v5h6"/></svg>',
    db: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    settings: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    help: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    bell: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    users: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    chart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    folder: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
    shield: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    bolt: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    cap: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
  };

  const FONT_OPTIONS = [
    { id: 'segoe', label: 'Modern Sans (Segoe/Inter)', value: "'Segoe UI', Inter, system-ui, sans-serif" },
    { id: 'arial', label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
    { id: 'calibri', label: 'Calibri', value: "Calibri, 'Gill Sans', sans-serif" },
    { id: 'verdana', label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
    { id: 'georgia', label: 'Georgia (Serif)', value: 'Georgia, Cambria, serif' },
    { id: 'times', label: 'Times New Roman', value: "'Times New Roman', Times, serif" },
    { id: 'trebuchet', label: 'Trebuchet MS', value: "'Trebuchet MS', Helvetica, sans-serif" },
    { id: 'mono', label: 'Courier / Monospace', value: "'Courier New', Consolas, monospace" },
  ];

  const COLOR_SWATCHES = ['#0b5ed7', '#7c3aed', '#1e1635', '#2563eb', '#059669', '#0f766e', '#d97706', '#dc2626', '#db2777'];
  const BG_SWATCHES = ['#ffffff', '#faf7ff', '#fffbeb', '#eff6ff', '#f0fdf4', '#fff1f2'];

  const DEFAULT_APPEARANCE = {
    docs: { fontFamily: FONT_OPTIONS[0].value, fontSize: 15, textColor: '#0f1f44', accentColor: '#0b5ed7', bgColor: '#ffffff' },
    sheets: { fontFamily: FONT_OPTIONS[1].value, fontSize: 13, textColor: '#0f1f44', accentColor: '#0284c7', bgColor: '#ffffff' },
    slides: { fontFamily: FONT_OPTIONS[6].value, fontSize: 16, textColor: '#0f1f44', accentColor: '#1d4ed8', bgColor: '#ffffff' },
    notes: { fontFamily: FONT_OPTIONS[0].value, fontSize: 14, textColor: '#0f1f44', accentColor: '#0284c7', bgColor: '#ffffff' },
  };

  const TEMPLATES = {
    docs: [
      { id: 'report', name: 'Executive Report', content: { html: '<h1>Monthly Executive Report</h1><p><strong>Prepared by:</strong> [Your Name] | <strong>Date:</strong> December 2026</p><h2>1. Executive Summary</h2><p>Summarize key outcomes or click <strong>Insert Nov Sales</strong> above.</p><table><tr><th>Metric</th><th>Current</th><th>Target</th><th>Status</th></tr><tr><td>Revenue</td><td>TBD</td><td>$120,000</td><td>Pending</td></tr></table>' } },
      { id: 'letter', name: 'Official Letter', content: { html: '<p><strong>Grace Office Organization</strong><br>42 Innovation Campus, Block A</p><p>Date: December 23, 2026</p><p><strong>Subject:</strong> Official Notice</p><p>Dear Recipient,</p><p>Write your message here.</p><p>Sincerely,<br><strong>[Your Name]</strong></p>' } },
      { id: 'invoice', name: 'Client Invoice', content: { html: '<h1>INVOICE #INV-2026-1299</h1><p><strong>Bill To:</strong> [Client Name] | <strong>Terms:</strong> Net 30</p><table><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr><tr><td>Grace Office Pro</td><td>20</td><td>$500</td><td>$10,000</td></tr><tr><th colspan="3">TOTAL DUE</th><th>$10,000</th></tr></table>' } },
      { id: 'minutes', name: 'Meeting Minutes', content: { html: '<h1>Meeting Minutes</h1><p><strong>Meeting:</strong> Weekly Sync | <strong>Date:</strong> 2026-12-23</p><h2>Decisions</h2><ol><li>Approved Q1 2027 schedule.</li></ol><h2>Action Items</h2><ul><li>Review Q4 report before Friday.</li></ul>' } },
    ],
    sheets: [
      { id: 'budget', name: 'Budget Sheet', content: { columns: ['Department', 'Category', 'Allocated ($)', 'Spent ($)', 'Remaining ($)', 'Status'], rows: [['Sales', 'Events', '45000', '38200', '=C2-D2', 'On Track'], ['Engineering', 'Cloud', '110000', '118500', '=C3-D3', 'Over Budget'], ['Operations', 'Safety', '52000', '44100', '=C4-D4', 'On Track'], ['TOTAL', '', '=SUM(C2:C4)', '=SUM(D2:D4)', '=SUM(E2:E4)', 'Summary']] } },
      { id: 'sales', name: 'Sales Tracker', content: { columns: ['Date', 'Product', 'Region', 'Client', 'Units', 'Revenue ($)'], rows: [['2026-11-02', 'Enterprise Suite', 'North', 'Apex University', '6', '36000'], ['2026-11-05', 'Grace Office Pro', 'West', 'Western State', '45', '22500'], ['TOTAL', '', '', '', '=SUM(E2:E3)', '=SUM(F2:F3)']] } },
      { id: 'expense', name: 'Expense Log', content: { columns: ['Date', 'Vendor', 'Category', 'Department', 'Amount ($)', 'Receipt'], rows: [['2026-12-01', 'CloudHost', 'Infrastructure', 'Engineering', '4200', 'Approved'], ['2026-12-04', 'OfficeMart', 'Supplies', 'Support', '380', 'Approved'], ['TOTAL', '', '', '', '=SUM(E2:E3)', '']] } },
      { id: 'inventory', name: 'Inventory Count', content: { columns: ['SKU', 'Item', 'Category', 'Qty', 'Reorder', 'Location'], rows: [['EQ-103', 'Network Switch 24-Port', 'IT Hardware', '3', '4', 'Server Rack 302'], ['SF-202', 'CO2 Fire Extinguisher', 'Safety', '4', '6', 'Corridor Cabinets']] } },
    ],
    slides: [
      { id: 'pitch', name: 'Pitch Deck', content: { theme: 'purple', slides: [{ id: 'p1', title: 'Grace Office Pitch Deck', subtitle: 'Safe Tool-Calling Office Suite', bullets: ['Unified Word, Excel, PowerPoint & Notes', 'Real dataset queries only', 'Role-based security'], footer: 'Grace Office' }, { id: 'p2', title: 'Key Highlights', subtitle: 'Q4 2026', bullets: ['11 safe read-only PHP query tools', 'A4 Black & White PDF printing'], footer: 'Highlights' }] } },
      { id: 'monthly', name: 'Monthly Review', content: { theme: 'purple', slides: [{ id: 'm1', title: 'Monthly Review', subtitle: 'December 2026 Briefing', bullets: ['Click Build Sales Deck or Build Budget Deck above'], footer: 'Leadership' }] } },
      { id: 'onboarding', name: 'Staff Onboarding', content: { theme: 'blue', slides: [{ id: 'o1', title: 'Welcome to Grace Office', subtitle: 'Day-1 Guide', bullets: ['Use Word, Excel, PowerPoint & Notes', 'Click Notes anytime for your pinned checklists'], footer: 'Grace Office' }] } },
    ],
    notes: [
      { id: 'checklist', name: 'Daily Checklist', content: { category: 'general', priority: 'NORMAL', pinned: false, dueDate: '', summary: 'Quick daily tasks and important reminders to track.', items: [{ id: 't1', text: 'Review incoming office emails', done: false }, { id: 't2', text: 'Update pending files and reports', done: false }, { id: 't3', text: 'Confirm tomorrow schedule', done: false }], notes: '' } },
      { id: 'important', name: 'Important Note', content: { category: 'important', priority: 'HIGH', pinned: true, dueDate: '', summary: 'Key details, decisions, or reference points to keep handy.', items: [{ id: 'im1', text: 'Add action item to verify', done: false }], notes: 'Write your important details here...' } },
      { id: 'meeting', name: 'Meeting Action List', content: { category: 'meeting', priority: 'NORMAL', pinned: false, dueDate: '', summary: 'Follow-ups captured during a staff or department meeting.', items: [{ id: 'mt1', text: 'Share summary with attendees', done: false }, { id: 'mt2', text: 'Follow up on assigned tasks', done: false }], notes: 'Attendees & date:' } },
      { id: 'reminders', name: 'Task Reminders', content: { category: 'admin', priority: 'NORMAL', pinned: false, dueDate: '', summary: 'Deadlines, submissions, and follow-up reminders.', items: [{ id: 'rm1', text: 'Submit monthly attendance log', done: false }, { id: 'rm2', text: 'Check stationery & toner stock', done: false }], notes: '' } },
    ],
  };

  const state = {
    user: (window.GRACE_BOOT && window.GRACE_BOOT.user) || null,
    dark: localStorage.getItem(STORAGE_DARK) === 'true',
    appearance: loadAppearance(),
    activeModule: null, // null = Dashboard/Settings, or 'docs'|'sheets'|'slides'|'notes'
    dashView: 'dashboard', // 'dashboard' | 'settings'
    dashData: null,
    allFiles: [],
    files: [],
    activeFile: null,
    draftTitle: '',
    draftContent: null,
    dirty: false,
    saveState: 'saved', // 'saved' | 'saving' | 'unsaved' | 'error'
    search: '',
    fileFilter: 'all',
    sidebarOpen: true,
    sidebarTab: 'files', // 'files' | 'style'
    mobileNav: false,
    aiOpen: false,
    aiMsgs: [],
    activeWordPage: 0,
    activeSheetIdx: 0,
    selectedCell: { r: 0, c: 0 },
    editingCell: null,
    sheetInsights: null,
    activeSlide: 0,
    noteReadiness: null,
    showScenarios: false,
    notesBundle: readJson(STORAGE_NOTES_CACHE, null),
    settingsMod: 'docs',
    pwForm: { current: '', next: '', confirm: '', saveOnDevice: true },
    modal: null, // 'quick_notes' | 'print' | 'versions' | 'db_tools' | 'draft_deck' | 'save_pw_confirm'
    versions: [],
    dbTools: [],
    dbResult: null,
    dbError: '',
    printOpts: { paperSize: 'a4', orientation: 'portrait', colorMode: 'bw' },
    chartMode: 'line', // 'line' | 'bar'
    distTab: 'depts', // 'depts' | 'files'
    loginEmail: 'principal@office.org',
    loginPass: 'principal123',
    loginShowPw: false,
    loginError: '',
    toast: '',
  };

  function roleCaps() {
    return (state.user && state.user.roleCaps) || (state.dashData && state.dashData.roleCaps) || {
      label: (state.user && state.user.role) || 'Staffs',
      modules: ['docs', 'sheets', 'notes'],
      canViewFinance: false, canViewBudgets: false, canViewPayroll: false, canViewInvoices: false,
      canViewSales: false, canViewAuditLogs: false, canResetDemo: false, canAccessDbTools: false, canDeleteAnyFile: false,
    };
  }
  function roleLabel() { return roleCaps().label || ((state.user && state.user.role) || 'Staffs'); }
  function canUseModule(modId) { return (roleCaps().modules || []).includes(modId); }
  function ensureNoteItems(content) {
    if (!content || typeof content !== 'object') content = {};
    if (!Array.isArray(content.items)) {
      if (Array.isArray(content.steps)) {
        content.items = content.steps.map((s, i) => ({ id: 'it_' + Date.now() + '_' + i, text: String(s), done: false }));
      } else {
        content.items = [];
      }
    }
    return content.items;
  }

  function readJson(k, fb) {
    try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; }
  }
  function loadAppearance() {
    const saved = readJson(STORAGE_STYLE, null);
    const out = JSON.parse(JSON.stringify(DEFAULT_APPEARANCE));
    if (saved && typeof saved === 'object') {
      Object.keys(out).forEach((k) => { if (saved[k]) Object.assign(out[k], saved[k]); });
    }
    return out;
  }
  function saveAppearance() {
    localStorage.setItem(STORAGE_STYLE, JSON.stringify(state.appearance));
  }
  function applyDark() { document.body.classList.toggle('dark', state.dark); }
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function modLabel(id) { return (MODULES.find((m) => m.id === id) || {}).label || id; }
  function modAccent(id) { return (state.appearance[id] && state.appearance[id].accentColor) || '#0b5ed7'; }
  function toast(msg) {
    state.toast = msg;
    renderToast();
    clearTimeout(window.__gToast);
    window.__gToast = setTimeout(() => { state.toast = ''; renderToast(); }, 2800);
  }
  function renderToast() {
    let el = document.getElementById('grace-toast');
    if (!state.toast) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'grace-toast'; el.className = 'toast no-print'; document.body.appendChild(el); }
    el.textContent = state.toast;
  }

  async function api(action, opts = {}) {
    const qs = opts.query ? '&' + new URLSearchParams(opts.query).toString() : '';
    const res = await fetch(`api.php?action=${encodeURIComponent(action)}${qs}`, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function colLetter(idx) {
    let s = '', n = idx;
    while (n >= 0) { s = String.fromCharCode((n % 26) + 65) + s; n = Math.floor(n / 26) - 1; }
    return s;
  }

  function evalCell(raw, rows, depth = 0) {
    const str = String(raw ?? '').trim();
    if (!str.startsWith('=') || depth > 5) return str;
    const expr = str.slice(1).trim().toUpperCase();
    const colIdx = (ltr) => { let n = 0; for (let i = 0; i < ltr.length; i++) n = n * 26 + (ltr.charCodeAt(i) - 64); return n - 1; };
    const cellNum = (ref) => {
      const m = ref.match(/^([A-Z]+)(\d+)$/);
      if (!m) return 0;
      const c = colIdx(m[1]), r = Number(m[2]) - 2;
      if (r < 0 || r >= rows.length || c < 0) return 0;
      const v = String(evalCell(rows[r][c], rows, depth + 1)).replace(/[$,]/g, '').trim();
      const num = Number(v);
      return Number.isFinite(num) ? num : 0;
    };
    const rangeNums = (rng) => {
      const m = rng.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
      if (!m) return [];
      const out = [];
      for (let r = Number(m[2]); r <= Number(m[4]); r++) {
        for (let c = colIdx(m[1]); c <= colIdx(m[3]); c++) out.push(cellNum(colLetter(c) + r));
      }
      return out;
    };
    const fm = expr.match(/^(SUM|AVG|AVERAGE|MIN|MAX|COUNT)\(([A-Z]+\d+:[A-Z]+\d+)\)$/);
    if (fm) {
      const nums = rangeNums(fm[2]);
      if (!nums.length) return '0';
      if (fm[1] === 'SUM') return nums.reduce((a, b) => a + b, 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
      if (fm[1] === 'AVG' || fm[1] === 'AVERAGE') return (nums.reduce((a, b) => a + b, 0) / nums.length).toLocaleString('en-US', { maximumFractionDigits: 2 });
      if (fm[1] === 'MIN') return Math.min(...nums).toLocaleString('en-US');
      if (fm[1] === 'MAX') return Math.max(...nums).toLocaleString('en-US');
      return String(nums.length);
    }
    const rep = expr.replace(/\b([A-Z]+\d+)\b/g, (r) => String(cellNum(r)));
    if (/^[0-9+\-*/().\s]+$/.test(rep)) {
      try {
        const res = Function('"use strict";return (' + rep + ')')();
        if (Number.isFinite(res)) return res.toLocaleString('en-US', { maximumFractionDigits: 2 });
      } catch { return '#ERR'; }
    }
    return '#FORMULA';
  }

  function dataSetToHtml(ds) {
    if (!ds || !ds.rows || !ds.rows.length) return '<p><em>No data found.</em></p>';
    const cols = Object.keys(ds.rows[0]);
    const head = cols.map((c) => `<th>${esc(c.replace(/_/g, ' ').toUpperCase())}</th>`).join('');
    const body = ds.rows.map((r) => '<tr>' + cols.map((c) => `<td>${esc(r[c])}</td>`).join('') + '</tr>').join('');
    return `<h2>${esc(ds.tool.replace(/^get_/, '').replace(/_/g, ' ').toUpperCase())} REPORT</h2><p><em>Verified from ${esc(ds.tool)} (${ds.rows.length} row(s))</em></p><table><tr>${head}</tr>${body}</table>`;
  }

  function dataSetToSheet(ds) {
    const cols = Object.keys(ds.rows[0] || { Message: '' });
    const rows = (ds.rows || []).map((r) => cols.map((c) => String(r[c] ?? '')));
    const sumCols = cols.map((c, i) => ({ c, i })).filter((x) => /^(units|revenue|amount|allocated|spent|remaining|base_salary|bonus|total_comp|quantity|headcount)$/i.test(x.c));
    if (sumCols.length && rows.length > 1) {
      const tr = cols.map(() => '');
      tr[0] = 'TOTAL';
      sumCols.forEach(({ i }) => { const l = colLetter(i); tr[i] = `=SUM(${l}2:${l}${rows.length + 1})`; });
      rows.push(tr);
    }
    return { columns: cols.map((c) => c.replace(/_/g, ' ')), rows };
  }

  function dataSetToSlides(ds) {
    const title = ds.tool.replace(/^get_/, '').replace(/_/g, ' ').toUpperCase() + ' Report';
    const rows = ds.rows || [];
    const cols = rows.length ? Object.keys(rows[0]) : [];
    const kpi = Object.entries(ds.summary || {}).filter(([, v]) => typeof v !== 'object').slice(0, 3).map(([k, v]) => ({ label: k.replace(/_/g, ' '), value: String(v) }));
    const bullets = rows.slice(0, 5).map((r) => cols.slice(0, 4).map((c) => `${c}: ${r[c]}`).join(' • '));
    return { theme: 'purple', slides: [{ id: 'ai1', title, subtitle: `${ds.tool} (${rows.length} verified rows)`, kpi, bullets, footer: 'Grace Office AI' }] };
  }

  function mdToHtml(md) {
    const lines = String(md || '').split('\n');
    let out = '', tbl = [];
    const flushTbl = () => {
      if (tbl.length < 2) { tbl = []; return; }
      const hd = tbl[0].split('|').map((c) => c.trim()).filter(Boolean);
      const bd = tbl.slice(2).map((r) => r.split('|').map((c) => c.trim()).filter(Boolean)).filter((r) => r.length);
      out += `<div class="table-wrap" style="margin:6px 0;"><table style="width:100%;border-collapse:collapse;font-size:10.5px;"><thead><tr>${hd.map((h) => `<th style="border:1px solid var(--border-strong);padding:4px 6px;background:var(--blue-soft);text-align:left;">${esc(h)}</th>`).join('')}</tr></thead><tbody>${bd.map((r) => `<tr>${r.map((c) => `<td style="border:1px solid var(--border);padding:3px 6px;">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      tbl = [];
    };
    const fmt = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code class="mono" style="background:var(--blue-soft);padding:0 3px;border-radius:3px;">$1</code>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
    lines.forEach((raw) => {
      const l = raw.trim();
      if (l.startsWith('|') && l.endsWith('|')) { tbl.push(l); return; }
      if (tbl.length) flushTbl();
      if (!l) out += '<div style="height:5px;"></div>';
      else if (l.startsWith('### ')) out += `<div style="font-weight:800;margin-top:4px;">${esc(l.slice(4))}</div>`;
      else if (l.startsWith('- ')) out += `<div style="display:flex;gap:5px;"><span style="color:var(--blue);font-weight:800;">•</span><span>${fmt(l.slice(2))}</span></div>`;
      else out += `<p style="margin:2px 0;">${fmt(l)}</p>`;
    });
    if (tbl.length) flushTbl();
    return out;
  }

  let autoSaveTimer = null;
  let autoSaveInFlight = false;
  let pendingResave = false;

  function ensureWordPages(content) {
    if (!content || typeof content !== 'object') content = {};
    if (!Array.isArray(content.pages)) {
      content.pages = [{ id: 'pg_' + Date.now(), title: 'Page 1', html: content.html || '' }];
    }
    return content.pages;
  }
  function syncWordContent(content) {
    const pages = ensureWordPages(content);
    if (pages.length) {
      const idx = Math.max(0, Math.min(state.activeWordPage, pages.length - 1));
      const we = document.getElementById('word-editor');
      if (we && state.activeModule === 'docs') pages[idx].html = we.innerHTML;
    }
    content.html = pages.map((p) => p.html || '').join('<hr class="page-break"/>');
    return pages;
  }
  function ensureExcelSheets(content) {
    if (!content || typeof content !== 'object') content = {};
    if (!Array.isArray(content.sheets)) {
      content.sheets = [{
        id: 'sh_' + Date.now(),
        title: 'Sheet 1',
        columns: Array.isArray(content.columns) ? content.columns : ['Col A'],
        rows: Array.isArray(content.rows) ? content.rows : [['']],
      }];
    }
    return content.sheets;
  }
  function syncExcelContent(content) {
    const sheets = ensureExcelSheets(content);
    if (sheets.length) {
      const idx = Math.max(0, Math.min(state.activeSheetIdx, sheets.length - 1));
      content.columns = sheets[idx].columns;
      content.rows = sheets[idx].rows;
    } else {
      content.columns = [];
      content.rows = [];
    }
    return sheets;
  }
  function activeExcelSheet() {
    const sheets = ensureExcelSheets(state.draftContent);
    if (!sheets.length) return null;
    const idx = Math.max(0, Math.min(state.activeSheetIdx, sheets.length - 1));
    state.activeSheetIdx = idx;
    return sheets[idx];
  }
  function reorderArray(arr, fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= arr.length || toIdx >= arr.length) return false;
    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);
    return true;
  }
  function saveStatusLabel() {
    if (state.saveState === 'saving') return 'Saving...';
    if (state.saveState === 'unsaved') return 'Unsaved';
    if (state.saveState === 'error') return 'Save error';
    return 'Auto-saved';
  }
  function updateSaveBadge() {
    const el = document.getElementById('save-status');
    if (!el) return;
    el.className = 'save-status ' + state.saveState;
    el.textContent = saveStatusLabel();
  }
  function scheduleAutoSave() {
    if (!state.activeFile) return;
    state.dirty = true;
    state.saveState = 'unsaved';
    updateSaveBadge();
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      saveCurrentFile('Auto-saved', { silent: true });
    }, 800);
  }
  async function flushAutoSave() {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    if (!state.activeFile) return;
    if (state.activeModule === 'docs' && state.draftContent) syncWordContent(state.draftContent);
    if (state.activeModule === 'sheets' && state.draftContent) syncExcelContent(state.draftContent);
    if (state.dirty) {
      await saveCurrentFile('Auto-saved', { silent: true });
    }
  }
  function bindDragList(selector, onDropReorder) {
    let dragFrom = -1;
    const items = document.querySelectorAll(selector);
    items.forEach((el) => {
      el.addEventListener('dragstart', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || (e.target.closest && e.target.closest('button[data-del-file], button[data-del-page], button[data-del-sheet], button[data-del-item], [data-del-slide]')))) {
          e.preventDefault();
          return;
        }
        dragFrom = Number(el.dataset.dragIdx);
        el.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', String(dragFrom)); } catch {}
        }
      });
      el.addEventListener('dragend', () => {
        el.classList.remove('dragging');
        items.forEach((x) => x.classList.remove('drag-over'));
        dragFrom = -1;
      });
      el.addEventListener('dragover', (e) => {
        if (dragFrom === -1) return;
        const toIdx = Number(el.dataset.dragIdx);
        if (toIdx === dragFrom) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => {
        el.classList.remove('drag-over');
      });
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        el.classList.remove('drag-over');
        const toIdx = Number(el.dataset.dragIdx);
        const fromIdx = dragFrom !== -1 ? dragFrom : Number((e.dataTransfer && e.dataTransfer.getData('text/plain')) || -1);
        dragFrom = -1;
        if (!Number.isFinite(fromIdx) || fromIdx < 0 || fromIdx === toIdx) return;
        onDropReorder(fromIdx, toIdx);
      });
    });
  }

  function triggerPhpExport(format, opts = {}) {
    if (!state.activeFile) return;
    let payloadContent = JSON.parse(JSON.stringify(state.draftContent || {}));
    if (state.activeModule === 'docs') {
      syncWordContent(payloadContent);
    } else if (state.activeModule === 'sheets') {
      const sheets = ensureExcelSheets(payloadContent);
      payloadContent.sheets = sheets.map((sh) => ({
        title: sh.title || 'Sheet',
        columns: sh.columns || [],
        rows: sh.rows || [],
        evalRows: (sh.rows || []).map((r) => r.map((c) => evalCell(c, sh.rows))),
      }));
      if (payloadContent.sheets.length) {
        const act = payloadContent.sheets[Math.max(0, Math.min(state.activeSheetIdx, payloadContent.sheets.length - 1))];
        payloadContent.columns = act.columns;
        payloadContent.rows = act.rows;
        payloadContent.evalRows = act.evalRows;
      } else {
        payloadContent.columns = [];
        payloadContent.rows = [];
        payloadContent.evalRows = [];
      }
    }
    const payload = {
      format,
      module: state.activeModule,
      title: state.draftTitle || 'grace-office-file',
      content: payloadContent,
      paperSize: opts.paperSize || 'a4',
      orientation: opts.orientation || (state.activeModule === 'slides' ? 'landscape' : 'portrait'),
      colorMode: opts.colorMode || 'bw',
      accentColor: modAccent(state.activeModule),
    };
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'export.php';
    form.style.display = 'none';
    const inp = document.createElement('input');
    inp.type = 'hidden';
    inp.name = 'payload';
    inp.value = JSON.stringify(payload);
    form.appendChild(inp);
    document.body.appendChild(form);
    form.submit();
    form.remove();
    toast(`Downloading ${format.toUpperCase()} (${payload.paperSize.toUpperCase()}, ${payload.colorMode === 'bw' ? 'B&W' : 'Color'})...`);
  }

  // Clear stale saved logins from old role names if needed
  async function bootstrapWorkspace() {
    if (!state.user) return;
    try {
      const [allRes, dashRes, notesRes] = await Promise.all([
        api('files_list'),
        api('dashboard'),
        api('notes_bundle'),
      ]);
      state.allFiles = allRes.files || [];
      state.dashData = dashRes;
      state.notesBundle = notesRes;
      localStorage.setItem(STORAGE_NOTES_CACHE, JSON.stringify(notesRes));
      if (!state.aiMsgs.length) {
        state.aiMsgs = [{ role: 'ai', text: `Hi **${state.user.name.split(' ')[0]}**! I only query the college dataset through **10 safe read-only PHP functions** enforced for your **${roleLabel()}** designation.\n\nIf 0 rows match, I reply **"No data found"** instead of guessing.`, toolCalls: [], dataSets: [] }];
      }
    } catch (err) {
      if (err.status === 401) { state.user = null; }
      else toast(err.message);
    }
    render();
  }

  async function openModule(modId, targetFile = null) {
    if (!canUseModule(modId)) {
      toast(`Restricted: ${roleLabel()} does not have access to ${modLabel(modId)}.`);
      return;
    }
    if (state.activeFile && state.dirty) await flushAutoSave();
    state.activeModule = modId;
    state.search = '';
    state.sheetInsights = null;
    state.noteReadiness = null;
    state.showScenarios = false;
    state.mobileNav = false;
    const res = await api('files_list', { query: { module: modId } });
    state.files = res.files || [];
    const pick = targetFile ? state.files.find((f) => f.id === targetFile.id) || targetFile : state.files[0];
    if (pick) {
      const d = await api('file_get', { query: { id: pick.id } });
      state.activeFile = d.file;
      state.draftTitle = d.file.title;
      state.draftContent = JSON.parse(JSON.stringify(d.file.content || {}));
      if (modId === 'docs') ensureWordPages(state.draftContent);
      if (modId === 'sheets') ensureExcelSheets(state.draftContent);
      if (modId === 'notes') ensureNoteItems(state.draftContent);
      state.dirty = false;
      state.saveState = 'saved';
      state.activeSlide = 0;
      state.activeWordPage = 0;
      state.activeSheetIdx = 0;
      state.selectedCell = { r: 0, c: 0 };
      state.editingCell = null;
    } else {
      state.activeFile = null;
      state.draftTitle = '';
      state.draftContent = null;
      state.saveState = 'saved';
    }
    render();
  }

  async function saveCurrentFile(note = 'Saved changes', opts = {}) {
    const silent = !!opts.silent;
    if (!state.activeFile) return;
    if (autoSaveInFlight) {
      pendingResave = true;
      return;
    }
    if (state.activeModule === 'docs' && state.draftContent) syncWordContent(state.draftContent);
    if (state.activeModule === 'sheets' && state.draftContent) syncExcelContent(state.draftContent);
    const fileId = state.activeFile.id;
    const mod = state.activeModule;
    const snapTitle = state.draftTitle;
    const snapContent = JSON.parse(JSON.stringify(state.draftContent));
    autoSaveInFlight = true;
    state.dirty = false;
    state.saveState = 'saving';
    updateSaveBadge();
    try {
      const res = await api('file_update', {
        method: 'POST',
        body: { id: fileId, title: snapTitle, content: snapContent, visibility: (state.activeFile && state.activeFile.visibility) || 'org', note, silent },
      });
      if (state.activeFile && state.activeFile.id === fileId) {
        state.activeFile = res.file;
        if (!state.dirty) {
          state.saveState = 'saved';
          updateSaveBadge();
        }
      }
      const patchList = (list) => list.map((f) => f.id === fileId ? { ...f, title: res.file.title, updated_at: res.file.updated_at } : f);
      state.files = patchList(state.files);
      state.allFiles = patchList(state.allFiles);
      const rowTitle = document.querySelector(`[data-pick-file="${fileId}"] .file-row-title`);
      if (rowTitle) rowTitle.textContent = res.file.title;
      if (!silent) {
        state.dashData = await api('dashboard');
        toast('Saved to PHP datastore.');
        render();
      }
    } catch (err) {
      state.dirty = true;
      state.saveState = 'error';
      updateSaveBadge();
      if (!silent) toast('Save error: ' + err.message);
    } finally {
      autoSaveInFlight = false;
      if (pendingResave && state.activeFile && state.activeFile.id === fileId && state.activeModule === mod) {
        pendingResave = false;
        saveCurrentFile('Auto-saved', { silent: true });
      }
    }
  }

  async function createFromTemplate(modId, tpl) {
    if (state.activeFile && state.dirty) await flushAutoSave();
    const label = `${tpl.name} - ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    const initContent = JSON.parse(JSON.stringify(tpl.content));
    if (modId === 'docs') ensureWordPages(initContent);
    if (modId === 'sheets') ensureExcelSheets(initContent);
    if (modId === 'notes') ensureNoteItems(initContent);
    const res = await api('file_create', {
      method: 'POST',
      body: { title: label, module: modId, template_type: tpl.id, content: initContent },
    });
    state.activeModule = modId;
    state.activeFile = res.file;
    state.draftTitle = res.file.title;
    state.draftContent = JSON.parse(JSON.stringify(res.file.content));
    if (modId === 'docs') ensureWordPages(state.draftContent);
    if (modId === 'sheets') ensureExcelSheets(state.draftContent);
    state.dirty = false;
    state.saveState = 'saved';
    state.activeSlide = 0;
    state.activeWordPage = 0;
    state.activeSheetIdx = 0;
    state.selectedCell = { r: 0, c: 0 };
    state.editingCell = null;
    state.files = (await api('files_list', { query: { module: modId } })).files || [];
    state.allFiles = (await api('files_list')).files || [];
    state.dashData = await api('dashboard');
    toast(`Created "${res.file.title}"`);
    render();
  }

  function renderPieSvg(items, centerLabel, clickable = false) {
    const active = items.filter((d) => Number(d.value) > 0);
    const total = active.reduce((s, d) => s + Number(d.value), 0);
    const r = 60, c = 2 * Math.PI * r;
    let offset = 0;
    const arcs = active.map((d) => {
      const len = total ? (Number(d.value) / total) * c : 0;
      const svg = `<circle cx="84" cy="84" r="${r}" fill="none" stroke="${d.color}" stroke-width="26" stroke-dasharray="${len} ${c}" stroke-dashoffset="${-offset}" ${clickable ? `data-pie-open="${esc(d.id)}" style="cursor:pointer;"` : ''}><title>${esc(d.label)}: ${d.value}</title></circle>`;
      offset += len;
      return svg;
    }).join('');
    const legend = items.map((d) => {
      const pct = total ? Math.round((Number(d.value) / total) * 100) : 0;
      return `<button type="button" class="legend-row" ${clickable ? `data-pie-open="${esc(d.id)}"` : ''}>
        <span style="display:flex;align-items:center;gap:7px;"><span class="dot" style="background:${d.color}"></span><strong>${esc(d.label)}</strong></span>
        <span class="tabular"><strong>${d.value}</strong> <span style="color:var(--text-subtle);font-size:10.5px;">${pct}%</span></span>
      </button>`;
    }).join('');
    return `<div class="pie-wrap">
      <div class="pie-svg-box">
        <svg viewBox="0 0 168 168" width="168" height="168" style="transform:rotate(-90deg);">
          <circle cx="84" cy="84" r="${r}" fill="none" stroke="rgba(109,40,217,0.12)" stroke-width="26"/>
          ${arcs}
        </svg>
        <div class="pie-center"><strong>${total}</strong><span>${esc(centerLabel)}</span></div>
      </div>
      <div class="pie-legend">${legend}</div>
    </div>`;
  }

  function renderBars(data, prefix = '') {
    const max = Math.max(1, ...data.map((d) => Number(d.value)));
    return `<div class="chart-tip" id="bar-tip">Hover a bar for exact values</div>
      <div class="bar-stage">${data.map((d) => {
        const pct = Math.max(6, Math.round((Number(d.value) / max) * 100));
        const short = d.value >= 1000 ? `${prefix}${(d.value / 1000).toFixed(d.value % 1000 === 0 ? 0 : 1)}k` : `${prefix}${d.value}`;
        return `<div class="bar-col" data-tip="${esc(d.label + ': ' + prefix + Number(d.value).toLocaleString() + (d.sub ? ' (' + d.sub + ')' : ''))}">
          <span class="bar-val tabular">${short}</span>
          <div class="bar-fill" style="height:${pct}%;"></div>
        </div>`;
      }).join('')}</div>
      <div class="bar-labels">${data.map((d) => `<span>${esc(d.label)}</span>`).join('')}</div>`;
  }

  function renderGroupedBars(data) {
    const max = Math.max(1, ...data.flatMap((d) => [Number(d.primary), Number(d.secondary)]));
    return `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
        <div style="font-size:11px;font-weight:700;display:flex;gap:12px;color:var(--text-muted);">
          <span><span class="dot" style="background:#d8b4fe;border-radius:3px;"></span> Allocated</span>
          <span><span class="dot" style="background:#0b5ed7;border-radius:3px;"></span> Spent</span>
          <span><span class="dot" style="background:#dc2626;border-radius:3px;"></span> Over Budget</span>
        </div>
        <span class="chart-tip" id="gbar-tip" style="margin:0;">Hover bars</span>
      </div>
      <div class="bar-stage">${data.map((d) => {
        const p = Math.max(5, Math.round((d.primary / max) * 100));
        const s = Math.max(5, Math.round((d.secondary / max) * 100));
        const over = d.secondary > d.primary;
        return `<div class="gbar-pair" data-gtip="${esc(d.label + ': Allocated $' + d.primary.toLocaleString() + ' / Spent $' + d.secondary.toLocaleString())}">
          <div class="gbar" style="height:${p}%;background:#d8b4fe;"></div>
          <div class="gbar" style="height:${s}%;background:${over ? '#dc2626' : '#0b5ed7'};"></div>
        </div>`;
      }).join('')}</div>
      <div class="bar-labels">${data.map((d) => `<span>${esc(d.label.slice(0, 6))}</span>`).join('')}</div>`;
  }

  // ==================== RENDERERS ====================
  function renderLogin() {
    const saved = readJson(STORAGE_SAVED_LOGINS, []);
    const savedHtml = saved.length
      ? `<div style="margin-top:14px;"><div class="label">Saved Passwords on This Device</div>${saved.map((s, idx) => `<button type="button" class="demo-acc-btn" data-saved-idx="${idx}"><div><div style="display:flex;align-items:center;gap:8px;"><span class="badge">Saved</span><span class="mono" style="font-size:12px;">${esc(s.email)}</span></div><div style="font-size:11px;color:var(--text-muted);margin-top:2px;">Updated password saved locally</div></div><span>&rarr;</span></button>`).join('')}</div>`
      : '';

    return `<div class="login-shell">
      <div class="login-hero">
        <div class="hero-brand">
          <div class="brand-mark brand-mark-glass">G</div>
          <div><div style="font-size:20px;font-weight:800;">Grace Office</div><div style="font-size:12px;color:#dbeafe;">PHP Smart Office Suite</div></div>
        </div>
        <div class="hero-body">
          <h1>Word, Excel, PowerPoint &amp; Notes &mdash; powered by safe PHP queries.</h1>
          <p>Our AI assistant never guesses numbers. Every request routes through pre-written, role-checked PHP functions and replies <em>&ldquo;No data found&rdquo;</em> when empty.</p>
          <div class="hero-feature"><div><strong>Strict Tool-Calling Pipeline</strong><span>AI only calls 11 approved read-only functions &mdash; never raw SQL.</span></div></div>
          <div class="hero-feature"><div><strong>6 Designation Roles &amp; Restrictions</strong><span>Principal, AO, HOD, Office, Advisor &amp; Staffs each see only authorized data.</span></div></div>
          <div class="hero-feature"><div><strong>Important Notes &amp; Checklists</strong><span>Interactive checkable tasks, pinning, drag reorder &amp; A4 B&amp;W PDF export.</span></div></div>
        </div>
        <div class="hero-foot">Pure PHP &bull; Deep Navy &amp; Crisp Blue UI &bull; Exports .docx, .xlsx, .pptx &amp; A4 PDF</div>
      </div>
      <div class="login-main">
        <div class="login-card-wrap">
          <div>
            <h2 style="margin:0;font-size:24px;font-weight:800;">Sign in to Grace Office</h2>
            <p style="margin:4px 0 0;color:var(--text-muted);font-size:13px;">Sign in or pick a demo role below to explore RBAC protections.</p>
          </div>
          <form id="login-form" class="login-card" autocomplete="on">
            ${state.loginError ? `<div class="alert-err">${esc(state.loginError)}</div>` : ''}
            <div style="margin-bottom:13px;">
              <label class="label" for="lg-email">Work Email</label>
              <input id="lg-email" name="username" autocomplete="username" type="email" class="input" required value="${esc(state.loginEmail)}" placeholder="you@office.org" />
            </div>
            <div style="margin-bottom:14px;">
              <label class="label" for="lg-pass">Password</label>
              <div class="pw-wrap">
                <input id="lg-pass" name="password" autocomplete="current-password" type="${state.loginShowPw ? 'text' : 'password'}" class="input" required value="${esc(state.loginPass)}" placeholder="••••••••" />
                <button type="button" class="pw-eye" id="lg-eye" aria-label="${state.loginShowPw ? 'Hide password' : 'Show password'}" title="${state.loginShowPw ? 'Hide password' : 'Show password'}">${state.loginShowPw ? EYE_OFF_SVG : EYE_SVG}</button>
              </div>
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;padding:10px;font-size:13.5px;">Sign In &rarr;</button>
          </form>

          <div class="label">Quick Demo Login (6 Designations)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="demo-acc-btn" style="margin:0;" data-demo="principal@office.org|principal123"><div><span class="badge badge-principal">Principal</span><div class="mono" style="font-size:10.5px;margin-top:3px;">principal@office.org</div><div style="font-size:10px;color:var(--text-muted);">Full access + Audit Logs</div></div></button>
            <button type="button" class="demo-acc-btn" style="margin:0;" data-demo="ao@office.org|ao123"><div><span class="badge badge-ao">AO</span><div class="mono" style="font-size:10.5px;margin-top:3px;">ao@office.org</div><div style="font-size:10px;color:var(--text-muted);">Finance, Payroll, No Audit</div></div></button>
            <button type="button" class="demo-acc-btn" style="margin:0;" data-demo="hod@office.org|hod123"><div><span class="badge badge-hod">HOD</span><div class="mono" style="font-size:10.5px;margin-top:3px;">hod@office.org</div><div style="font-size:10px;color:var(--text-muted);">Own Dept Budget &amp; Dir.</div></div></button>
            <button type="button" class="demo-acc-btn" style="margin:0;" data-demo="office@office.org|office123"><div><span class="badge badge-office">Office</span><div class="mono" style="font-size:10.5px;margin-top:3px;">office@office.org</div><div style="font-size:10px;color:var(--text-muted);">Invoices, Stock &amp; Dir.</div></div></button>
            <button type="button" class="demo-acc-btn" style="margin:0;" data-demo="advisor@office.org|advisor123"><div><span class="badge badge-advisor">Advisor</span><div class="mono" style="font-size:10.5px;margin-top:3px;">advisor@office.org</div><div style="font-size:10px;color:var(--text-muted);">Directory (no email/cost)</div></div></button>
            <button type="button" class="demo-acc-btn" style="margin:0;" data-demo="staffs@office.org|staffs123"><div><span class="badge badge-staffs">Staffs</span><div class="mono" style="font-size:10.5px;margin-top:3px;">staffs@office.org</div><div style="font-size:10px;color:var(--text-muted);">Word, Excel &amp; Notes only</div></div></button>
          </div>
          ${savedHtml}
        </div>
      </div>
    </div>`;
  }

  function renderAreaLineChart(data, prefix = '') {
    const W = 540, H = 195, padL = 44, padR = 16, padT = 18, padB = 28;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const vals = data.map((d) => Number(d.value || 0));
    const maxV = Math.max(10, Math.ceil(Math.max(...vals, 1) * 1.18 / 100) * 100);
    const pts = data.map((d, i) => {
      const x = padL + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
      const y = padT + plotH - (Number(d.value || 0) / maxV) * plotH;
      return { x, y, ...d };
    });
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${padT + plotH} L ${pts[0].x.toFixed(1)} ${padT + plotH} Z`;
    const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = padT + plotH - t * plotH;
      const lbl = t * maxV;
      const lblTxt = lbl >= 1000 ? `${prefix}${(lbl / 1000).toFixed(0)}k` : `${prefix}${Math.round(lbl)}`;
      return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3"/><text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--text-subtle)">${lblTxt}</text>`;
    }).join('');
    const secondPts = pts.map((p) => ({ x: p.x, y: padT + plotH - ((p.value * 0.72) / maxV) * plotH }));
    const secLine = secondPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const secArea = `${secLine} L ${secondPts[secondPts.length - 1].x.toFixed(1)} ${padT + plotH} L ${secondPts[0].x.toFixed(1)} ${padT + plotH} Z`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;max-height:205px;">
      <defs>
        <linearGradient id="gBlue1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1c7eff" stop-opacity="0.26"/><stop offset="100%" stop-color="#1c7eff" stop-opacity="0.02"/></linearGradient>
        <linearGradient id="gBlue2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0.02"/></linearGradient>
      </defs>
      ${grid}
      <path d="${areaPath}" fill="url(#gBlue1)"/>
      <path d="${secArea}" fill="url(#gBlue2)"/>
      <path d="${linePath}" fill="none" stroke="#0b5ed7" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="${secLine}" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#0b5ed7" stroke="#fff" stroke-width="2"><title>${esc(p.label + ': ' + prefix + Number(p.value).toLocaleString())}</title></circle><text x="${p.x}" y="${H - 8}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--text-muted)">${esc(p.label)}</text>`).join('')}
      ${secondPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.5" fill="#38bdf8" stroke="#fff" stroke-width="1.5"/>`).join('')}
    </svg>`;
  }

  function renderDashSidebar() {
    const iconMap = { docs: ICONS.word, sheets: ICONS.excel, slides: ICONS.ppt, notes: ICONS.notes };
    const modItems = MODULES.filter((m) => canUseModule(m.id)).map((m) => {
      const count = state.allFiles.filter((f) => f.module === m.id).length;
      return `<button class="nav-item" data-open-mod="${m.id}">
        ${iconMap[m.id] || ICONS.word}
        <span>${m.label}</span>
        <span class="nav-count tabular">${count}</span>
      </button>`;
    }).join('');
    return `<div class="sidebar-brand-box">
        <div>${ICONS.cap}</div>
        <div class="sidebar-brand-title">Grace Office</div>
        <div class="sidebar-brand-sub">Manage &bull; Organize &bull; Grow</div>
      </div>
      <div class="sidebar-nav">
        <button class="nav-item ${state.dashView === 'dashboard' ? 'active' : ''}" data-dash-view="dashboard">${ICONS.home}<span>Dashboard</span></button>
        ${modItems}
        ${roleCaps().canAccessDbTools ? `<button class="nav-item" id="btn-open-db">${ICONS.db}<span>DB Tools</span></button>` : ''}
        <button class="nav-item ${state.dashView === 'settings' ? 'active' : ''}" data-dash-view="settings">${ICONS.settings}<span>Settings</span></button>
        <button class="nav-item" id="btn-open-help">${ICONS.help}<span>Help &amp; Support</span></button>
      </div>
      <div class="sidebar-art">
        <svg viewBox="0 0 180 68" width="140" opacity="0.28" fill="none" stroke="#9ec0f8" stroke-width="1.5">
          <rect x="42" y="28" width="96" height="36"/><path d="M36 28L90 6l54 22"/><rect x="80" y="42" width="20" height="22"/><rect x="52" y="36" width="12" height="10"/><rect x="116" y="36" width="12" height="10"/><line x1="18" y1="64" x2="162" y2="64"/>
        </svg>
        <div class="sidebar-tagline">Smart Office<br>Better Tomorrow</div>
      </div>`;
  }

  function renderDashboardView() {
    const d = state.dashData;
    if (!d) return '<div class="dash-main"><p>Loading dashboard...</p></div>';
    const q = state.search.trim().toLowerCase();
    const recent = state.allFiles
      .filter((f) => state.fileFilter === 'all' || f.module === state.fileFilter)
      .filter((f) => !q || f.title.toLowerCase().includes(q) || modLabel(f.module).toLowerCase().includes(q))
      .slice(0, 4);

    const bluePalette = ['#06358c', '#0b5ed7', '#1c85ff', '#38bdf8', '#7dd3fc', '#bae6fd'];
    const distSource = state.distTab === 'files'
      ? d.filesPie.map((x, i) => ({ ...x, color: bluePalette[i % bluePalette.length] }))
      : d.departmentPie.slice(0, 4).map((x, i) => ({ ...x, color: bluePalette[i % bluePalette.length] }));

    const notifs = ((state.notesBundle && state.notesBundle.notices) || d.notices || []).slice(0, 4).map((nt, i) => {
      const col = i === 0 ? '#0b5ed7' : i === 1 ? '#10b981' : i === 2 ? '#f59e0b' : '#38bdf8';
      const sym = i === 0 ? 'i' : i === 1 ? '✓' : i === 2 ? '•' : 'i';
      return `<div class="notif-item">
        <span class="notif-dot" style="background:${col};">${sym}</span>
        <div class="notif-body"><div class="notif-title">${esc(nt.title)}</div><div class="notif-desc">${esc(nt.department)} &bull; ${esc(nt.author)}</div></div>
        <span class="notif-time">${esc(String(nt.posted_date || '').slice(5))}</span>
      </div>`;
    }).join('');

    const overviewSeries = d.canViewFinance ? d.salesBars : d.inventoryBars;
    const overviewPrefix = d.canViewFinance ? '$' : '';

    return `<div class="dash-main"><div class="dash-inner">
      <div class="dash-heading-row">
        <div class="dash-heading-left">
          <span class="heading-bar"></span>
          <div>
            <h1 class="dash-title">Dashboard</h1>
            <p class="dash-subtitle">Welcome back, ${esc(state.user.name.split(' ')[0])}! Here&rsquo;s what&rsquo;s happening at Grace Office today.</p>
          </div>
        </div>
        <div class="date-pill">${ICONS.calendar}<span>Wed, Dec 23, 2026</span></div>
      </div>

      <!-- 4 Alternating KPI Cards (Blue / White / Blue / White — Reference Layout!) -->
      <div class="kpi-grid">
        <div class="kpi-card kpi-blue">
          <div class="kpi-icon-box">${ICONS.folder}</div>
          <div class="kpi-body"><div class="kpi-val tabular">${d.totalFiles}</div><div class="kpi-lbl">Total Workspace Files</div></div>
          <span class="kpi-trend">&uarr; 4 Apps</span>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon-box">${ICONS.users}</div>
          <div class="kpi-body"><div class="kpi-val tabular">${d.totalHeadcount}</div><div class="kpi-lbl">Team Members</div></div>
          <span class="kpi-trend">&uarr; 6 Depts</span>
        </div>
        <div class="kpi-card kpi-blue">
          <div class="kpi-icon-box">${ICONS.chart}</div>
          <div class="kpi-body">
            <div class="kpi-val tabular">${d.canViewFinance ? '$' + Number(d.novRevenue).toLocaleString() : d.lowStockCount}</div>
            <div class="kpi-lbl">${d.canViewFinance ? 'Nov 2026 Revenue' : 'Low Stock Items'}</div>
          </div>
          <span class="kpi-trend">${d.canViewFinance ? '&uarr; +' + d.revenueGrowth + '%' : 'RBAC Safe'}</span>
        </div>
        <div class="kpi-card">
          <div class="kpi-icon-box">${ICONS.shield}</div>
          <div class="kpi-body">
            <div class="kpi-val tabular">${d.canViewBudgets ? d.budgetPct + '%' : (d.pinnedNotesCount ?? 0)}</div>
            <div class="kpi-lbl">${d.canViewBudgets ? (state.user.role === 'hod' ? 'Dept Budget Used' : 'Q4 Budget Used') : 'Pinned Notes'}</div>
          </div>
          <span class="kpi-trend">${d.canViewBudgets ? 'Tracked' : 'Quick Access'}</span>
        </div>
      </div>

      <!-- Middle 3-Column Bento Row -->
      <div class="bento-mid">
        <div class="card">
          <div class="card-head">
            <div class="card-title-row"><span style="color:var(--blue);">${ICONS.chart}</span><h3 class="card-title">${d.canViewFinance ? 'Revenue & Office Overview' : 'Inventory Overview'}</h3></div>
            <div class="range-tabs">
              <button class="range-tab ${state.chartMode === 'line' ? 'active' : ''}" data-chart-mode="line">Line</button>
              <button class="range-tab ${state.chartMode === 'bar' ? 'active' : ''}" data-chart-mode="bar">Bar</button>
            </div>
          </div>
          <div style="display:flex;justify-content:center;gap:18px;font-size:11.5px;font-weight:600;color:var(--text-muted);margin-bottom:4px;">
            <span><span class="dot" style="background:#0b5ed7;"></span> ${d.canViewFinance ? 'Actual Revenue' : 'Stock Qty'}</span>
            <span><span class="dot" style="background:#38bdf8;"></span> ${d.canViewFinance ? 'Target Baseline' : 'Reorder Line'}</span>
          </div>
          ${state.chartMode === 'line' ? renderAreaLineChart(overviewSeries, overviewPrefix) : renderBars(overviewSeries, overviewPrefix)}
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-title-row"><span style="color:var(--blue);">${ICONS.bolt}</span><h3 class="card-title">Quick Actions</h3></div>
          </div>
          <div class="qa-grid">
            ${canUseModule('docs') ? `<button class="qa-tile" data-quick-new="docs"><span class="qa-icon">${ICONS.word}</span><strong>New Word</strong></button>` : ''}
            ${canUseModule('sheets') ? `<button class="qa-tile" data-quick-new="sheets"><span class="qa-icon">${ICONS.excel}</span><strong>New Excel</strong></button>` : ''}
            ${canUseModule('slides') ? `<button class="qa-tile" data-quick-new="slides"><span class="qa-icon">${ICONS.ppt}</span><strong>New PPT</strong></button>` : ''}
            ${canUseModule('notes') ? `<button class="qa-tile" data-quick-new="notes"><span class="qa-icon">${ICONS.notes}</span><strong>New Note</strong></button>` : ''}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-title-row"><span style="color:var(--blue);">${ICONS.bell}</span><h3 class="card-title">Notifications</h3></div>
            <button class="card-link" id="btn-notif-all">View All &rarr;</button>
          </div>
          <div>${notifs || '<p class="card-sub">No recent alerts.</p>'}</div>
        </div>
      </div>

      <!-- Bottom 3-Column Bento Row -->
      <div class="bento-bot">
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">${state.distTab === 'files' ? 'Module Distribution' : 'Department Distribution'}</h3>
            <div class="range-tabs">
              <button class="range-tab ${state.distTab === 'depts' ? 'active' : ''}" data-dist-tab="depts">Depts</button>
              <button class="range-tab ${state.distTab === 'files' ? 'active' : ''}" data-dist-tab="files">Files</button>
            </div>
          </div>
          ${renderPieSvg(distSource, 'Total', state.distTab === 'files')}
        </div>

        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Recent Files &amp; Activities</h3>
            <button class="card-link" data-open-mod="docs">Open All &rarr;</button>
          </div>
          <div class="timeline">
            ${recent.map((f) => `<div class="tl-item" data-open-file="${f.id}|${f.module}">
              <span class="tl-text">${esc(modLabel(f.module))}: ${esc(f.title)}</span>
              <span class="tl-time">${esc(String(f.updated_at).slice(5, 16))}</span>
            </div>`).join('')}
          </div>
        </div>

        <div class="promo-card">
          <div style="position:relative;z-index:1;">
            <h3>Building a<br>Smarter Office</h3>
            <p>Safe AI queries. Real data.<br>Brighter tomorrow.</p>
            <button class="promo-btn" id="btn-promo-ai">Ask AI &rarr;</button>
          </div>
          <svg viewBox="0 0 96 96" width="90" height="90" style="flex-shrink:0;opacity:0.95;" fill="none">
            <path d="M12 58 L48 42 L84 58 L48 74 Z" fill="#60a5fa" stroke="#ffffff" stroke-width="1.5"/>
            <path d="M12 46 L48 30 L84 46 L48 62 Z" fill="#2563eb" stroke="#ffffff" stroke-width="1.5"/>
            <path d="M48 12 L80 26 L48 40 L16 26 Z" fill="#041940" stroke="#93c5fd" stroke-width="1.5"/>
            <line x1="72" y1="30" x2="72" y2="48" stroke="#fbbf24" stroke-width="2.5"/>
          </svg>
        </div>
      </div>
    </div></div>`;
  }

  function renderSettingsView() {
    const caps = roleCaps();
    const matrix = (state.dashData && state.dashData.roleMatrix) || {};
    const roleOrder = ['principal', 'ao', 'hod', 'office', 'advisor', 'staffs'].filter((k) => matrix[k]);
    const yesNo = (ok) => ok ? '<span class="perm-yes">✓</span>' : '<span class="perm-no">—</span>';

    return `<div class="dash-main"><div class="dash-inner" style="max-width:980px;">
      <!-- CHANGE PASSWORD CARD (updates real PHP login credentials & asks to save!) -->
      <div class="card" style="border-top:4px solid var(--blue);">
        <h3 class="card-title">Change Password &amp; Login Credentials</h3>
        <p class="card-sub">Update the login password for <strong>${esc(state.user.email)}</strong>. You will be asked to confirm saving your new password before updating credentials.</p>
        <form id="pw-form" autocomplete="on">
          <input type="text" name="username" autocomplete="username" value="${esc(state.user.email)}" style="display:none;" readonly />
          <div class="settings-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;">
            <div>
              <label class="label" for="pw-cur">Current Password</label>
              <div class="pw-wrap">
                <input id="pw-cur" type="password" class="input" autocomplete="current-password" value="${esc(state.pwForm.current)}" required placeholder="Current password" />
                <button type="button" class="pw-eye" data-toggle-pw="pw-cur">${EYE_SVG}</button>
              </div>
            </div>
            <div>
              <label class="label" for="pw-new">New Password</label>
              <div class="pw-wrap">
                <input id="pw-new" type="password" class="input" autocomplete="new-password" value="${esc(state.pwForm.next)}" required placeholder="Min. 4 characters" />
                <button type="button" class="pw-eye" data-toggle-pw="pw-new">${EYE_SVG}</button>
              </div>
            </div>
            <div>
              <label class="label" for="pw-cfm">Confirm New Password</label>
              <div class="pw-wrap">
                <input id="pw-cfm" type="password" class="input" autocomplete="new-password" value="${esc(state.pwForm.confirm)}" required placeholder="Re-enter password" />
                <button type="button" class="pw-eye" data-toggle-pw="pw-cfm">${EYE_SVG}</button>
              </div>
            </div>
          </div>
          <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <label style="display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--text-muted);cursor:pointer;">
              <input type="checkbox" id="pw-save-dev" ${state.pwForm.saveOnDevice ? 'checked' : ''} />
              Offer to save updated credentials on this device
            </label>
            <button type="submit" class="btn btn-primary">Change Password</button>
          </div>
        </form>
      </div>

      <div class="settings-grid">
        <div class="card">
          <h3 class="card-title">Account &amp; Designation Access</h3>
          <p style="font-size:12.5px;margin:8px 0 0;line-height:1.65;">
            <strong>Name:</strong> ${esc(state.user.name)}<br>
            <strong>Email:</strong> ${esc(state.user.email)}<br>
            <strong>Designation:</strong> <span class="badge badge-${esc(state.user.role)}">${esc(caps.label || state.user.role)}</span> (${esc(state.user.department)})<br>
            <strong>Access:</strong> ${esc(caps.summary || '')}
          </p>
        </div>
        <div class="card" style="border-color:${caps.canResetDemo ? '#fecaca' : 'var(--border)'};">
          <h3 class="card-title" style="color:${caps.canResetDemo ? 'var(--danger)' : 'var(--text)'};">Reset Demo Workspace</h3>
          <p class="card-sub">${caps.canResetDemo ? 'Restores starter Word, Excel, PowerPoint & Notes files (keeps changed passwords).' : 'Restricted to Principal and Administrative Officer (AO) designations.'}</p>
          <button class="btn btn-danger btn-sm" id="btn-reset-demo" ${caps.canResetDemo ? '' : 'disabled'}>Reset Demo Data</button>
        </div>
      </div>

      ${roleOrder.length ? `<div class="card">
        <h3 class="card-title" style="margin-bottom:4px;">Designation Restrictions Matrix</h3>
        <p class="card-sub" style="margin-top:0;">Enforced server-side on all API routes, files, modules, and safe AI queries.</p>
        <div class="table-wrap">
          <table class="data-table role-matrix">
            <thead>
              <tr>
                <th>Designation</th>
                <th>Word/Excel/Notes</th>
                <th>PowerPoint</th>
                <th>Budgets</th>
                <th>Invoices</th>
                <th>Sales</th>
                <th>Payroll</th>
                <th>DB Tools</th>
                <th>Audit Logs</th>
                <th>Reset</th>
              </tr>
            </thead>
            <tbody>
              ${roleOrder.map((k) => {
                const rc = matrix[k];
                const isMe = k === state.user.role;
                return `<tr style="${isMe ? 'background:var(--blue-soft);font-weight:700;' : ''}">
                  <td><span class="badge badge-${esc(k)}">${esc(k.toUpperCase())}</span> ${isMe ? '(You)' : ''}</td>
                  <td>${yesNo(rc.modules.includes('docs') && rc.modules.includes('sheets') && rc.modules.includes('notes'))}</td>
                  <td>${yesNo(rc.modules.includes('slides'))}</td>
                  <td>${k === 'hod' ? '<span class="perm-yes" title="Own department only">Dept</span>' : yesNo(rc.canViewBudgets)}</td>
                  <td>${yesNo(rc.canViewInvoices)}</td>
                  <td>${yesNo(rc.canViewSales)}</td>
                  <td>${yesNo(rc.canViewPayroll)}</td>
                  <td>${yesNo(rc.canAccessDbTools)}</td>
                  <td>${yesNo(rc.canViewAuditLogs)}</td>
                  <td>${yesNo(rc.canResetDemo)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}
    </div></div>`;
  }

  function renderDashboardShell() {
    const initials = (state.user.name || 'U').split(' ').map((n) => n[0]).join('').slice(0, 2);
    const notifCount = ((state.notesBundle && state.notesBundle.notices) || []).length;
    return `<div class="shell">
      <aside class="sidebar desktop-sb no-print">${renderDashSidebar()}</aside>
      ${state.mobileNav ? `<div class="mob-drawer-bg no-print" id="mob-bg"><aside class="sidebar">${renderDashSidebar()}</aside></div>` : ''}
      <div class="shell-body" style="flex-direction:column;">
        <header class="topbar no-print">
          <div class="topbar-group" style="flex:1;">
            <button class="btn btn-icon mob-only" id="btn-mob-nav">&#9776;</button>
            <div class="pill-search">
              ${ICONS.search}
              <input id="dash-search" placeholder="Search anything... (e.g. Word, Excel, Notes)" value="${esc(state.search)}" />
            </div>
          </div>
          <div class="topbar-group">
            <button class="bell-btn" id="btn-quick-notes" title="Notifications & Notes">${ICONS.bell}<span class="bell-badge">${notifCount}</span></button>
            <button class="btn btn-icon" id="btn-toggle-dark" title="Toggle Dark Mode">${state.dark ? '☀' : '☾'}</button>
            <div class="profile-pill">
              <div class="avatar">${esc(initials)}</div>
              <div style="line-height:1.15;padding-right:4px;">
                <div style="font-size:12px;font-weight:800;">${esc(state.user.name.split(' ')[0])}</div>
                <div style="font-size:10px;color:var(--text-subtle);">${esc(roleLabel())}</div>
              </div>
              <button class="btn btn-sm" id="btn-logout" style="padding:3px 8px;border-radius:999px;">Exit</button>
            </div>
          </div>
        </header>
        ${state.dashView === 'settings' ? renderSettingsView() : renderDashboardView()}
      </div>
    </div>`;
  }

  function renderModuleEditor() {
    const mod = state.activeModule;
    const st = state.appearance[mod] || DEFAULT_APPEARANCE.docs;
    const accent = st.accentColor || '#0b5ed7';
    const customBg = st.bgColor && !(state.dark && st.bgColor.toLowerCase() === '#ffffff') ? st.bgColor : '';
    const customTxt = st.textColor && !(state.dark && (st.textColor.toLowerCase() === '#1e1635' || st.textColor.toLowerCase() === '#0f1f44')) ? st.textColor : '';

    if (!state.activeFile) {
      return `<div class="editor-scroll" style="display:flex;align-items:center;justify-content:center;"><div style="text-align:center;"><h3>Create a new ${modLabel(mod)} file</h3><div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px;">${(TEMPLATES[mod] || []).map((t) => `<button class="btn btn-primary" data-tpl="${t.id}">+ ${esc(t.name)}</button>`).join('')}</div></div></div>`;
    }

    if (mod === 'docs') {
      const pages = ensureWordPages(state.draftContent);
      const hasPage = pages.length > 0;
      const pIdx = hasPage ? Math.max(0, Math.min(state.activeWordPage, pages.length - 1)) : 0;
      state.activeWordPage = pIdx;
      const curPage = hasPage ? pages[pIdx] : null;
      return `<div class="ai-bar no-print">
          <span class="ai-bar-label">✦ Word AI</span>
          <button class="btn btn-sm btn-pill" data-word-ai="polish" ${!hasPage ? 'disabled' : ''}>Polish</button>
          <button class="btn btn-sm btn-pill" data-word-ai="summarize" ${!hasPage ? 'disabled' : ''}>Summarize</button>
          <button class="btn btn-sm btn-pill" data-word-ai="actions" ${!hasPage ? 'disabled' : ''}>Action Items</button>
          <button class="btn btn-sm btn-pill" data-word-ai="memo" ${!hasPage ? 'disabled' : ''}>Format Memo</button>
          <button class="btn btn-sm btn-pill" data-word-ai="sales" ${!hasPage ? 'disabled' : ''}>Insert Nov Sales</button>
        </div>
        <div class="toolbar no-print">
          <button class="btn btn-sm" data-cmd="undo" ${!hasPage ? 'disabled' : ''}>Undo</button>
          <button class="btn btn-sm" data-cmd="redo" ${!hasPage ? 'disabled' : ''}>Redo</button>
          <span class="divider-v"></span>
          <button class="btn btn-sm" data-cmd="h1" ${!hasPage ? 'disabled' : ''}>H1</button>
          <button class="btn btn-sm" data-cmd="h2" ${!hasPage ? 'disabled' : ''}>H2</button>
          <span class="divider-v"></span>
          <button class="btn btn-sm" data-cmd="bold" ${!hasPage ? 'disabled' : ''}><strong>B</strong></button>
          <button class="btn btn-sm" data-cmd="italic" ${!hasPage ? 'disabled' : ''}><em>I</em></button>
          <button class="btn btn-sm" data-cmd="underline" ${!hasPage ? 'disabled' : ''}><u>U</u></button>
          <span class="divider-v"></span>
          <button class="btn btn-sm" data-cmd="justifyLeft" ${!hasPage ? 'disabled' : ''}>Left</button>
          <button class="btn btn-sm" data-cmd="justifyCenter" ${!hasPage ? 'disabled' : ''}>Center</button>
          <button class="btn btn-sm" data-cmd="justifyRight" ${!hasPage ? 'disabled' : ''}>Right</button>
          <span class="divider-v"></span>
          <button class="btn btn-sm" data-cmd="insertUnorderedList" ${!hasPage ? 'disabled' : ''}>&bull; List</button>
          <button class="btn btn-sm" data-cmd="insertOrderedList" ${!hasPage ? 'disabled' : ''}>1. List</button>
          <button class="btn btn-sm" data-cmd="table" ${!hasPage ? 'disabled' : ''}>+ Table</button>
          ${hasPage ? `<button class="btn btn-sm" id="wp-clear-page" style="margin-left:auto;color:var(--danger);border-color:#fca5a5;">${TRASH_SM_SVG} Clear Page</button>` : ''}
        </div>
        <div class="page-tabs no-print">
          ${pages.map((pg, pi) => `<div class="page-tab ${pi === pIdx ? 'active' : ''}" draggable="true" data-word-page="${pi}" data-drag-idx="${pi}" title="Drag to reorder • Double-click to rename">
            <span class="tab-grip">⋮⋮</span>
            <span>${esc(pg.title || 'Page ' + (pi + 1))}</span>
            <button type="button" class="tab-del" data-del-page="${pi}" title="Delete page" aria-label="Delete page">${TRASH_SM_SVG}</button>
          </div>`).join('')}
          <button type="button" class="page-tab-add" id="wp-add-page">+ Add Page</button>
          ${hasPage ? `<button type="button" class="btn btn-sm" id="wp-del-all-pages" style="color:var(--danger);border-color:#fca5a5;">${TRASH_SM_SVG} Delete All</button>` : ''}
          <span class="word-page-hint">Drag tabs to reorder • Double-click to rename</span>
        </div>
        <div class="editor-scroll">
          ${hasPage
            ? `<div id="word-editor" contenteditable="true" class="word-paper" style="font-family:${esc(st.fontFamily)};font-size:${st.fontSize}px;border-top-color:${esc(accent)};${customBg ? `background:${esc(customBg)};` : ''}${customTxt ? `color:${esc(customTxt)};` : ''}">${curPage.html || ''}</div>`
            : `<div class="card" style="max-width:500px;margin:60px auto;text-align:center;padding:34px;"><h3>No pages left</h3><p class="card-sub">All pages were deleted. Click below to add a fresh page.</p><button class="btn btn-primary" id="wp-add-page-empty">+ Add Page</button></div>`}
        </div>`;
    }

    if (mod === 'sheets') {
      const sheets = ensureExcelSheets(state.draftContent);
      const hasSheet = sheets.length > 0;
      const sIdx = hasSheet ? Math.max(0, Math.min(state.activeSheetIdx, sheets.length - 1)) : 0;
      state.activeSheetIdx = sIdx;
      const curSheet = hasSheet ? sheets[sIdx] : null;
      const cols = (curSheet && Array.isArray(curSheet.columns)) ? curSheet.columns : [];
      const rows = (curSheet && Array.isArray(curSheet.rows)) ? curSheet.rows : [];
      if (rows.length && state.selectedCell.r >= rows.length) state.selectedCell.r = Math.max(0, rows.length - 1);
      if (cols.length && state.selectedCell.c >= cols.length) state.selectedCell.c = Math.max(0, cols.length - 1);
      const hasCell = hasSheet && rows.length > 0 && cols.length > 0;
      const selRef = hasCell ? (colLetter(state.selectedCell.c) + (state.selectedCell.r + 2)) : '—';
      const selRaw = hasCell ? ((rows[state.selectedCell.r] && rows[state.selectedCell.r][state.selectedCell.c]) || '') : '';
      return `<div class="ai-bar no-print">
          <span class="ai-bar-label">✦ Excel AI</span>
          <button class="btn btn-sm btn-pill" data-sheet-ai="total" ${!hasCell ? 'disabled' : ''}>Auto-Total</button>
          <button class="btn btn-sm btn-pill" data-sheet-ai="insights" ${!hasCell ? 'disabled' : ''}>Insights</button>
          <button class="btn btn-sm btn-pill" data-sheet-ai="budget" ${!hasSheet ? 'disabled' : ''}>Load Q4 Budget</button>
          <button class="btn btn-sm btn-pill" data-sheet-ai="sales" ${!hasSheet ? 'disabled' : ''}>Load Nov Sales</button>
          <button class="btn btn-sm btn-pill" data-sheet-ai="clean" ${!hasCell ? 'disabled' : ''}>Clean Grid</button>
        </div>
        ${state.sheetInsights ? `<div class="alert-ok no-print" style="margin:10px 18px 0;display:flex;justify-content:space-between;gap:10px;"><div><strong>Instant Insights:</strong><br>${state.sheetInsights.map((x) => '• ' + esc(x)).join('<br>')}</div><button class="btn btn-sm" id="close-insights">×</button></div>` : ''}
        <div class="toolbar no-print">
          <button class="btn btn-sm" id="sh-add-row" ${!hasSheet ? 'disabled' : ''}>+ Row</button>
          <button class="btn btn-sm" id="sh-add-col" ${!hasSheet ? 'disabled' : ''}>+ Column</button>
          ${hasSheet && (rows.length || cols.length) ? `<button class="btn btn-sm" id="sh-clear-all" style="color:var(--danger);border-color:#fca5a5;">${TRASH_SM_SVG} Clear Sheet</button>` : ''}
          <span class="divider-v"></span>
          <span class="badge" style="background:${esc(accent)};color:#fff;border:none;">${selRef}</span>
          <input id="sh-formula" class="input mono" style="flex:1;min-width:180px;padding:5px 9px;" value="${esc(selRaw)}" placeholder="Value or =SUM(C2:C8) / =C2-D2" ${!hasCell ? 'disabled' : ''} />
        </div>
        <div class="sheet-outer-scroll">
          ${hasSheet ? `<div class="sheet-card with-tabs" style="font-family:${esc(st.fontFamily)};border-top-color:${esc(accent)};${customBg ? `background:${esc(customBg)};` : ''}">
            ${cols.length ? `<table class="sheet-grid" style="font-size:${st.fontSize}px;">
              <thead>
                <tr><th class="idx-col">#</th>${cols.map((_, ci) => `<th class="letter-row"><div class="letter-hdr-inner"><span>${colLetter(ci)}</span><button type="button" class="del-box-btn del-box-btn-sm no-print" data-del-col="${ci}" title="Delete column" aria-label="Delete column">${TRASH_SM_SVG}</button></div></th>`).join('')}<th class="idx-col"></th></tr>
                <tr><td class="idx-col">1</td>${cols.map((c, ci) => `<th><input class="hdr-input" data-hdr="${ci}" value="${esc(c)}" /></th>`).join('')}<td class="idx-col"></td></tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map((row, ri) => {
                  const isTot = String(row[0] || '').toUpperCase() === 'TOTAL';
                  return `<tr class="${isTot ? 'total-row' : ''}"><td class="idx-col">${ri + 2}</td>${cols.map((_, ci) => {
                    const raw = row[ci] ?? '';
                    const isF = String(raw).startsWith('=');
                    const disp = isF ? evalCell(raw, rows) : raw;
                    const sel = state.selectedCell.r === ri && state.selectedCell.c === ci;
                    const ed = state.editingCell && state.editingCell.r === ri && state.editingCell.c === ci;
                    return `<td>${ed ? `<input id="sh-edit-inp" class="hdr-input mono" data-ec="${ri}|${ci}" value="${esc(raw)}" />` : `<div class="cell-disp ${sel ? 'selected' : ''} ${isF ? 'formula' : ''}" data-sel="${ri}|${ci}" style="${!isF && customTxt ? `color:${esc(customTxt)};` : ''}">${esc(disp)}</div>`}</td>`;
                  }).join('')}<td class="idx-col" style="padding:3px;"><button type="button" class="del-box-btn del-box-btn-sm no-print" data-del-row="${ri}" title="Delete row" aria-label="Delete row">${TRASH_SM_SVG}</button></td></tr>`;
                }).join('') : `<tr><td colspan="${cols.length + 2}" style="text-align:center;padding:24px;color:var(--text-subtle);">All rows deleted. Click <strong>+ Row</strong> above to add one.</td></tr>`}
              </tbody>
            </table>` : `<div style="text-align:center;padding:34px;color:var(--text-subtle);">All columns deleted. Click <strong>+ Column</strong> above to add one.</div>`}
          </div>` : `<div class="card" style="text-align:center;padding:34px;margin-bottom:8px;"><h3>No sheets left</h3><p class="card-sub">All sheets were deleted. Click below to add a new sheet.</p><button class="btn btn-primary" id="sh-add-sheet-empty">+ Add Sheet</button></div>`}
          <div class="page-tabs page-tabs-bottom no-print">
            ${sheets.map((sh, si) => `<div class="page-tab ${si === sIdx ? 'active' : ''}" draggable="true" data-sheet-idx="${si}" data-drag-idx="${si}" title="Drag to reorder • Double-click to rename">
              <span class="tab-grip">⋮⋮</span>
              <span>${esc(sh.title || 'Sheet ' + (si + 1))}</span>
              <button type="button" class="tab-del" data-del-sheet="${si}" title="Delete sheet" aria-label="Delete sheet">${TRASH_SM_SVG}</button>
            </div>`).join('')}
            <button type="button" class="page-tab-add" id="sh-add-sheet">+ Add Sheet</button>
            ${hasSheet ? `<button type="button" class="btn btn-sm" id="sh-del-all-sheets" style="color:var(--danger);border-color:#fca5a5;">${TRASH_SM_SVG} Delete All</button>` : ''}
            <span class="word-page-hint">Drag tabs to reorder • Double-click to rename</span>
          </div>
          <div style="font-size:11.5px;color:var(--text-subtle);margin-top:8px;">Double-click any cell or use the formula bar above. Horizontal scrollbar sits directly under the sheet.</div>
        </div>`;
    }

    if (mod === 'slides') {
      const slides = Array.isArray(state.draftContent.slides) ? state.draftContent.slides : (state.draftContent.slides = [{ id: 's1', title: 'Untitled', subtitle: '', bullets: ['Point 1'], footer: 'Grace Office' }]);
      const hasSlide = slides.length > 0;
      const idx = hasSlide ? Math.max(0, Math.min(state.activeSlide, slides.length - 1)) : 0;
      const s = hasSlide ? slides[idx] : null;
      return `<div class="ai-bar no-print">
          <span class="ai-bar-label">✦ PowerPoint AI</span>
          <button class="btn btn-sm btn-pill" data-ppt-ai="draft">Draft from Outline</button>
          <button class="btn btn-sm btn-pill" data-ppt-ai="sales">Build Sales Deck</button>
          <button class="btn btn-sm btn-pill" data-ppt-ai="budget">Build Budget Deck</button>
          <button class="btn btn-sm btn-pill" data-ppt-ai="action" ${!hasSlide ? 'disabled' : ''}>Action Plan Slide</button>
          <button class="btn btn-sm btn-pill" data-ppt-ai="summary" ${!hasSlide ? 'disabled' : ''}>Summary Slide</button>
        </div>
        <div class="toolbar no-print">
          <button class="btn btn-primary btn-sm" id="sl-add">+ Add Slide</button>
          <button class="btn btn-sm" id="sl-dup" ${!hasSlide ? 'disabled' : ''}>Duplicate</button>
          <button class="btn btn-sm" id="sl-up" ${!hasSlide || idx === 0 ? 'disabled' : ''}>↑</button>
          <button class="btn btn-sm" id="sl-down" ${!hasSlide || idx === slides.length - 1 ? 'disabled' : ''}>↓</button>
          ${hasSlide ? `<button class="btn btn-sm" id="sl-del-all" style="color:var(--danger);border-color:#fca5a5;">${TRASH_SM_SVG} Delete All</button>` : ''}
          <span style="margin-left:auto;font-size:12px;font-weight:700;color:var(--text-muted);">Slide ${hasSlide ? (idx + 1) : 0} / ${slides.length}</span>
        </div>
        <div class="slides-body">
          <div class="slide-strip no-print">${slides.map((sl, i) => `<button class="slide-thumb ${i === idx ? 'active' : ''}" draggable="true" data-slide-idx="${i}" data-drag-idx="${i}" title="Drag to reorder slide"><div class="slide-thumb-bar" style="background:${esc(accent)};"></div><div class="slide-thumb-body"><div style="display:flex;align-items:center;justify-content:space-between;font-size:10px;color:var(--text-subtle);font-weight:700;"><span>${i + 1}</span><span class="drag-grip" style="padding:0;">⋮⋮</span></div><div style="font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px;">${esc(sl.title || 'Untitled')}</div><div style="display:flex;justify-content:flex-end;"><span role="button" tabindex="0" class="del-box-btn del-box-btn-sm" data-del-slide="${i}" title="Delete slide" aria-label="Delete slide">${TRASH_SM_SVG}</span></div></div></button>`).join('')}</div>
          <div class="slide-stage-wrap">
            ${hasSlide ? `<div class="slide-canvas" style="font-family:${esc(st.fontFamily)};${customBg ? `background:${esc(customBg)};` : ''}">
              <div class="slide-top-bar" style="background:${esc(accent)};"></div>
              <div class="slide-inner">
                <input id="sl-title" class="slide-title-inp" style="color:${esc(accent)};" value="${esc(s.title || '')}" placeholder="Slide Title" />
                <input id="sl-sub" class="input" style="border-color:transparent;background:transparent;padding-left:0;font-size:15px;color:var(--text-muted);" value="${esc(s.subtitle || '')}" placeholder="Subtitle..." />
                ${Array.isArray(s.kpi) && s.kpi.length ? `<div class="slide-kpi-row">${s.kpi.slice(0, 3).map((k) => `<div class="slide-kpi"><strong style="color:${esc(accent)};">${esc(k.value)}</strong><span>${esc(k.label)}</span></div>`).join('')}</div>` : ''}
                <div style="flex:1;display:flex;flex-direction:column;gap:8px;margin-top:6px;">
                  ${(s.bullets || []).map((b, bi) => `<div style="display:flex;align-items:center;gap:8px;"><span class="dot" style="background:${esc(accent)};"></span><input data-bullet="${bi}" class="input" style="border-color:transparent;background:transparent;padding:3px 4px;font-size:${st.fontSize}px;${customTxt ? `color:${esc(customTxt)};` : ''}" value="${esc(b)}" /><button type="button" class="del-box-btn no-print" data-del-bullet="${bi}" title="Delete bullet" aria-label="Delete bullet">${TRASH_SVG}</button></div>`).join('')}
                  <button class="btn btn-soft btn-sm no-print" id="sl-add-bullet" style="align-self:flex-start;">+ Add bullet</button>
                </div>
                <div style="display:flex;justify-content:space-between;border-top:1px solid var(--border);padding-top:8px;font-size:11px;color:var(--text-subtle);">
                  <input id="sl-footer" style="border:none;background:transparent;outline:none;width:60%;color:var(--text-subtle);" value="${esc(s.footer || '')}" placeholder="Footer" />
                  <span>${idx + 1} / ${slides.length}</span>
                </div>
              </div>
            </div>` : `<div class="card" style="max-width:500px;margin:auto;text-align:center;padding:34px;"><h3>No slides left</h3><p class="card-sub">All slides were deleted. Click below to add a slide.</p><button class="btn btn-primary" id="sl-add-empty">+ Add Slide</button></div>`}
          </div>
        </div>`;
    }

    // Important Notes & Interactive Checklists module
    const c = state.draftContent || {};
    const items = ensureNoteItems(c);
    const doneCount = items.filter((it) => it && it.done).length;
    const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;
    const cat = c.category || 'general';
    const prio = c.priority || 'NORMAL';
    const isPinned = !!c.pinned;
    const fileVis = (state.activeFile && state.activeFile.visibility) || 'org';
    const canEditVis = (state.activeFile && (Number(state.activeFile.owner_id) === Number(state.user.id) || roleCaps().canDeleteAnyFile));
    const pinnedNotes = ((state.notesBundle && state.notesBundle.notes) || []).filter((n) => n.content && n.content.pinned).slice(0, 5);
    const contacts = ((state.notesBundle && state.notesBundle.contacts) || []).slice(0, 5);

    return `<div class="ai-bar no-print">
        <span class="ai-bar-label">✦ Notes AI</span>
        <button class="btn btn-sm btn-pill" data-note-ai="extract">Extract Tasks from Notes</button>
        <button class="btn btn-sm btn-pill" data-note-ai="sort_pending">Pending First</button>
        <button class="btn btn-sm btn-pill" data-note-ai="check_all">Check All</button>
        <button class="btn btn-sm btn-pill" data-note-ai="uncheck_all">Uncheck All</button>
        <button class="btn btn-sm btn-pill" data-note-ai="clear_done">Clear Completed</button>
      </div>
      <div class="editor-scroll" style="font-family:${esc(st.fontFamily)};font-size:${st.fontSize}px;${customTxt ? `color:${esc(customTxt)};` : ''}">
        <div class="notes-grid">
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="card" style="border-left:5px solid ${esc(accent)};${customBg ? `background:${esc(customBg)};` : ''}">
              <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:center;">
                <select id="nt-cat" class="select" style="width:auto;padding:4px 9px;font-size:11.5px;font-weight:700;">
                  ${['general', 'important', 'academic', 'admin', 'meeting', 'personal'].map((k) => `<option value="${k}" ${cat === k ? 'selected' : ''}>${k.toUpperCase()}</option>`).join('')}
                </select>
                <select id="nt-prio" class="select" style="width:auto;padding:4px 9px;font-size:11.5px;font-weight:700;">
                  ${['LOW', 'NORMAL', 'HIGH', 'URGENT'].map((k) => `<option value="${k}" ${prio === k ? 'selected' : ''}>${k}</option>`).join('')}
                </select>
                <input id="nt-due" type="date" class="input" style="width:auto;padding:4px 8px;font-size:11.5px;" value="${esc(c.dueDate || '')}" title="Optional due date" />
                ${canEditVis ? `<select id="nt-vis" class="select" style="width:auto;padding:4px 9px;font-size:11.5px;font-weight:700;" title="Who can view this note">
                  <option value="private" ${fileVis === 'private' ? 'selected' : ''}>Private (Only Me)</option>
                  <option value="department" ${fileVis === 'department' ? 'selected' : ''}>Department</option>
                  <option value="org" ${fileVis === 'org' ? 'selected' : ''}>Shared (All)</option>
                </select>` : ''}
                <button type="button" id="nt-pin" class="pin-toggle ${isPinned ? 'active' : ''}" style="margin-left:auto;">${isPinned ? '★ Pinned' : '☆ Pin Note'}</button>
              </div>
              <textarea id="nt-summary" class="textarea" rows="2" placeholder="Short summary of this important note...">${esc(c.summary || '')}</textarea>
            </div>

            <div class="card" style="${customBg ? `background:${esc(customBg)};` : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px;flex-wrap:wrap;">
                <h3 class="card-title">Interactive Checklist</h3>
                <div style="display:flex;align-items:center;gap:7px;">
                  <span id="nt-progress-label" class="badge ${items.length && doneCount === items.length ? 'badge-green' : ''}">${doneCount} / ${items.length} done (${pct}%)</span>
                  ${items.length ? `<button type="button" class="btn btn-sm no-print" id="nt-del-all-items" style="color:var(--danger);border-color:#fca5a5;">${TRASH_SM_SVG} Delete All</button>` : ''}
                </div>
              </div>
              <div class="check-progress-wrap"><div id="nt-progress-bar" class="check-progress-bar" style="width:${pct}%;"></div></div>
              <div class="check-add-row no-print">
                <input id="nt-new-item" class="input" placeholder="Add a new checklist task and press Enter..." />
                <button type="button" class="btn btn-primary btn-sm" id="nt-add-item">+ Add</button>
              </div>
              <div id="nt-items-list">
                ${items.length ? items.map((it, si) => `<div class="check-item ${it.done ? 'done' : ''}" draggable="true" data-check-row="${si}" data-drag-idx="${si}" title="Drag to reorder">
                  <span class="drag-grip no-print" style="padding:0;">⋮⋮</span>
                  <input type="checkbox" data-check-toggle="${si}" ${it.done ? 'checked' : ''} />
                  <input class="check-text" data-check-text="${si}" value="${esc(it.text || '')}" placeholder="Task item..." />
                  <button type="button" class="del-box-btn no-print" data-del-item="${si}" title="Delete item" aria-label="Delete item">${TRASH_SVG}</button>
                </div>`).join('') : '<p style="color:var(--text-subtle);font-size:12.5px;margin:8px 0;">No checklist items yet. Add one above!</p>'}
              </div>
              <div style="margin-top:14px;">
                <label class="label">Notes &amp; Additional Details</label>
                <textarea id="nt-notes" class="textarea" rows="4" placeholder="Important details, references, or reminders...">${esc(c.notes || '')}</textarea>
              </div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:14px;">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3 class="card-title">Pinned Notes</h3><span class="badge">${pinnedNotes.length}</span></div>
              ${pinnedNotes.length ? pinnedNotes.map((pn) => {
                const pItems = (pn.content && Array.isArray(pn.content.items)) ? pn.content.items : [];
                const pd = pItems.filter((x) => x.done).length;
                return `<div class="contact-card" style="cursor:pointer;${state.activeFile && pn.id === state.activeFile.id ? 'border-color:var(--blue);' : ''}" data-open-note="${pn.id}">
                  <div style="display:flex;justify-content:space-between;gap:6px;"><strong>★ ${esc(pn.title)}</strong><span class="badge">${pd}/${pItems.length}</span></div>
                  <div style="color:var(--text-muted);font-size:11px;margin-top:3px;">${esc((pn.content && pn.content.summary) || 'Open note')}</div>
                </div>`;
              }).join('') : '<p class="card-sub">Pin any note to keep it handy here and in Quick Access.</p>'}
            </div>
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><h3 class="card-title">Office Directory</h3><span class="badge">DB</span></div>
              ${contacts.map((ct) => `<div class="contact-card" style="padding:8px 10px;">
                <div style="display:flex;justify-content:space-between;"><strong>${esc(ct.name)}</strong><span style="font-size:10px;color:var(--text-subtle);text-transform:uppercase;">${esc(ct.category)}</span></div>
                <div style="color:var(--text-muted);font-size:11px;">${esc(ct.role)}</div>
                <a href="tel:${esc(ct.phone)}" style="font-weight:700;font-size:12px;">${esc(ct.phone)}</a>
              </div>`).join('')}
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderWorkspaceShell() {
    const mod = state.activeModule;
    const st = state.appearance[mod] || DEFAULT_APPEARANCE.docs;
    const accent = st.accentColor || '#0b5ed7';
    const tpls = TEMPLATES[mod] || [];
    const expExt = mod === 'docs' ? '.docx' : mod === 'sheets' ? '.xlsx' : mod === 'slides' ? '.pptx' : 'PDF';
    const caps = roleCaps();
    const samplePrompts = caps.canViewFinance
      ? ['Make a sales report for November', 'Show Q4 budget summary', 'Show overdue invoices', 'Show sales for January 2025']
      : (caps.canViewBudgets
        ? ['Show Q4 budget summary', 'Show low stock inventory items', 'Show department headcount', 'Show office contacts']
        : ['Show office contacts', 'Show low stock inventory items', 'Show department headcount', 'Show announcements']);

    return `<div class="shell shell-col">
      <header class="topbar no-print">
        <div class="topbar-group" style="flex:1;">
          <button class="btn btn-sm" id="btn-back-dash">&larr; Dashboard</button>
          <button class="btn btn-icon btn-sm" id="btn-tog-sb" title="Toggle panel">&#9776;</button>
          <span class="nav-chip" style="background:${esc(accent)};">${(MODULES.find((m) => m.id === mod) || {}).short}</span>
          <strong style="font-size:13.5px;">${modLabel(mod)}</strong>
          <input id="doc-title" class="title-input" value="${esc(state.draftTitle)}" placeholder="Untitled" />
          <span id="save-status" class="save-status ${state.saveState}">${saveStatusLabel()}</span>
        </div>
        <div class="topbar-group">
          <button class="btn btn-primary btn-sm" id="btn-save">Save</button>
          <button class="btn btn-sm" id="btn-versions">History</button>
          <button class="btn btn-sm" id="btn-open-print">Print / PDF</button>
          ${mod !== 'notes' ? `<button class="btn btn-sm" id="btn-export-native">${expExt}</button>` : ''}
          ${caps.canAccessDbTools ? '<button class="btn btn-sm" id="btn-open-db">DB</button>' : ''}
          <button class="btn btn-icon btn-sm" id="btn-toggle-dark">${state.dark ? '☀' : '☾'}</button>
          <button class="btn btn-sm ${state.aiOpen ? 'btn-soft' : ''}" id="btn-toggle-ai">✦ Ask AI</button>
          ${mod !== 'notes' ? '<button class="btn btn-soft btn-sm" id="btn-quick-notes">Notes</button>' : ''}
        </div>
      </header>

      <div class="shell-body">
        ${state.sidebarOpen ? `<aside class="app-drawer no-print">
          <div style="padding:10px;border-bottom:1px solid var(--border);">
            <div class="seg-tabs">
              <button class="seg-tab ${state.sidebarTab === 'files' ? 'active' : ''}" data-sb-tab="files">${modLabel(mod)}</button>
              <button class="seg-tab ${state.sidebarTab === 'style' ? 'active' : ''}" data-sb-tab="style">Style</button>
            </div>
          </div>
          ${state.sidebarTab === 'style' ? `<div style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;"><strong style="font-size:12.5px;">${modLabel(mod)} Style</strong><button class="btn btn-sm" id="sb-reset-style">Reset</button></div>
            <div><label class="label">Font Family</label><select id="sb-font" class="select">${FONT_OPTIONS.map((f) => `<option value="${esc(f.value)}" ${st.fontFamily === f.value ? 'selected' : ''}>${esc(f.label)}</option>`).join('')}</select></div>
            <div><label class="label">Font Size (${st.fontSize}px)</label><input id="sb-size" type="range" min="11" max="24" value="${st.fontSize}" style="width:100%;accent-color:${esc(accent)};" /></div>
            <div><label class="label">Text Color</label><div class="swatch-row">${COLOR_SWATCHES.map((c) => `<button class="swatch ${st.textColor === c ? 'active' : ''}" data-sb-txt="${c}" style="background:${c};"></button>`).join('')}</div></div>
            <div><label class="label">Accent Color</label><div class="swatch-row">${COLOR_SWATCHES.map((c) => `<button class="swatch ${st.accentColor === c ? 'active' : ''}" data-sb-acc="${c}" style="background:${c};"></button>`).join('')}</div></div>
            <div><label class="label">Page Tint</label><div class="swatch-row">${BG_SWATCHES.map((c) => `<button class="swatch swatch-sq ${st.bgColor === c ? 'active' : ''}" data-sb-bg="${c}" style="background:${c};"></button>`).join('')}</div></div>
            <div style="padding:10px;border:1px solid ${esc(accent)};border-radius:10px;font-family:${esc(st.fontFamily)};font-size:${st.fontSize}px;color:${esc(st.textColor)};background:${esc(st.bgColor)};"><div style="font-size:10px;font-weight:800;color:${esc(accent)};">${modLabel(mod)} PREVIEW</div>Aa Bb Cc 123</div>
          </div>` : `<div style="padding:10px;border-bottom:1px solid var(--border);">
            <div class="label">New ${modLabel(mod)}</div>
            ${tpls.map((t) => `<button class="nav-item" style="padding:6px 8px;font-size:12px;" data-tpl="${t.id}">+ ${esc(t.name)}</button>`).join('')}
          </div>
          <div style="flex:1;min-height:0;overflow-y:auto;padding:10px;">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;gap:6px;">
              <div class="label" style="margin:0;">Saved (${state.files.length})</div>
              ${state.files.some((f) => f.canDelete !== false) ? `<button type="button" class="btn btn-sm" id="btn-del-all-files" style="color:var(--danger);border-color:#fca5a5;padding:3px 7px;font-size:10.5px;">${TRASH_SM_SVG} Delete All</button>` : ''}
            </div>
            ${state.files.map((f, fi) => `<div class="file-row ${state.activeFile && f.id === state.activeFile.id ? 'active' : ''}" draggable="true" data-pick-file="${f.id}" data-drag-idx="${fi}" title="Drag to reorder">
              <span class="drag-grip">⋮⋮</span>
              <div style="min-width:0;flex:1;"><div class="file-row-title" style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(f.title)}</div><div style="font-size:10px;color:var(--text-subtle);">${esc(f.template_type)} • ${esc(f.owner_name)}${f.visibility === 'private' ? ' • Private' : ''}</div></div>
              ${f.canDelete !== false ? `<button type="button" class="del-box-btn del-box-btn-sm" data-del-file="${f.id}" title="Delete file" aria-label="Delete file">${TRASH_SM_SVG}</button>` : ''}
            </div>`).join('')}
          </div>`}
        </aside>` : ''}

        <main class="editor-main">${renderModuleEditor()}</main>

        ${state.aiOpen ? `<aside class="ai-drawer no-print">
          <div class="sidebar-head" style="height:50px;justify-content:space-between;">
            <div style="font-weight:800;font-size:13.5px;color:var(--blue);">✦ Ask AI (Safe PHP Tools)</div>
            <button class="btn btn-sm" id="btn-close-ai">×</button>
          </div>
          <div class="ai-msgs" id="ai-msgs">
            ${state.aiMsgs.map((m, mi) => m.role === 'user' ? `<div class="msg-user">${esc(m.text)}</div>` : `<div class="msg-ai">
              ${(m.toolCalls || []).map((tc) => `<div class="tool-pill ${tc.denied ? 'denied' : tc.empty ? 'empty' : ''}">${esc(tc.tool)}(${Object.keys(tc.params || {}).length ? esc(JSON.stringify(tc.params)) : ''}) → ${tc.denied ? 'DENIED' : tc.rowCount + ' row(s)'}</div>`).join('')}
              <div>${mdToHtml(m.text)}</div>
              ${(m.dataSets && m.dataSets.length) ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px;padding-top:6px;border-top:1px solid var(--border);"><button class="btn btn-sm" data-ai-to="docs|${mi}">Send to Word</button><button class="btn btn-sm" data-ai-to="sheets|${mi}">Create Excel</button>${canUseModule('slides') ? `<button class="btn btn-sm" data-ai-to="slides|${mi}">Create PPT</button>` : ''}</div>` : ''}
            </div>`).join('')}
          </div>
          <div style="padding:8px 10px;border-top:1px solid var(--border);display:flex;gap:5px;flex-wrap:wrap;">
            ${samplePrompts.map((p) => `<button class="btn btn-sm btn-pill" style="font-size:10px;" data-ai-chip="${esc(p)}">${esc(p)}</button>`).join('')}
          </div>
          <form id="ai-form" style="padding:10px;border-top:1px solid var(--border);display:flex;gap:6px;">
            <input id="ai-input" class="input" placeholder="Ask sales, budget, inventory, contacts..." />
            <button type="submit" class="btn btn-primary btn-sm">Send</button>
          </form>
        </aside>` : ''}
      </div>
    </div>`;
  }

  function renderModals() {
    if (!state.modal) return '';
    if (state.modal === 'save_pw_confirm') {
      return `<div class="modal-backdrop no-print"><div class="modal">
        <div class="modal-head"><span>Save New Password?</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body">
          <p style="margin-top:0;">Do you want to save and update the login password for <strong>${esc(state.user.email)}</strong>?</p>
          <p style="font-size:12px;color:var(--text-muted);">Your new password will be hashed securely with PHP <code>password_hash()</code> and used on your next sign-in.${state.pwForm.saveOnDevice ? ' It will also be saved in your device\'s quick-login list.' : ''}</p>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">
            <button class="btn" data-close-modal="1">Cancel</button>
            <button class="btn btn-primary" id="confirm-save-pw">Yes, Save Password</button>
          </div>
        </div>
      </div></div>`;
    }
    if (state.modal === 'print') {
      const o = state.printOpts;
      return `<div class="modal-backdrop no-print"><div class="modal">
        <div class="modal-head"><span>Print &amp; Download PDF</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <button class="btn" id="pr-bw" style="padding:12px;flex-direction:column;border-width:2px;${o.colorMode === 'bw' ? 'border-color:#000;background:#f3f4f6;color:#000;' : ''}"><strong>Black &amp; White</strong><span style="font-size:10.5px;font-weight:400;">Default • White page, black text</span></button>
            <button class="btn" id="pr-col" style="padding:12px;flex-direction:column;border-width:2px;${o.colorMode === 'color' ? 'border-color:var(--blue);background:var(--blue-soft);' : ''}"><strong>Color</strong><span style="font-size:10.5px;font-weight:400;">White page with blue accents</span></button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div><label class="label">Paper Size</label><select id="pr-size" class="select"><option value="a4" ${o.paperSize === 'a4' ? 'selected' : ''}>A4 (Default)</option><option value="letter" ${o.paperSize === 'letter' ? 'selected' : ''}>Letter</option><option value="legal" ${o.paperSize === 'legal' ? 'selected' : ''}>Legal</option></select></div>
            <div><label class="label">Orientation</label><select id="pr-orient" class="select"><option value="portrait" ${o.orientation === 'portrait' ? 'selected' : ''}>Portrait</option><option value="landscape" ${o.orientation === 'landscape' ? 'selected' : ''}>Landscape</option></select></div>
          </div>
          <div style="background:#ffffff;color:#000000;border:1px solid #000;border-radius:10px;padding:10px 12px;font-size:12px;">
            <strong style="color:${o.colorMode === 'color' ? '#0b5ed7' : '#000'};">Preview (${o.paperSize.toUpperCase()} • ${o.orientation})</strong><br>
            Pure white background &amp; pure black text in BOTH Dark Mode &amp; Light Mode.
          </div>
          <div style="display:flex;gap:10px;">
            <button class="btn btn-primary" id="pr-download" style="flex:1;">Download PDF (${o.paperSize.toUpperCase()})</button>
            <button class="btn" id="pr-now" style="flex:1;">Print Now</button>
          </div>
        </div>
      </div></div>`;
    }
    if (state.modal === 'quick_notes') {
      const notesList = (state.notesBundle && state.notesBundle.notes) || [];
      return `<div class="modal-backdrop no-print"><div class="modal modal-lg">
        <div class="modal-head" style="background:linear-gradient(90deg, #0b5ed7, #1c7eff);color:#fff;"><span>Important Notes &amp; Checklists</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span style="font-size:12px;color:var(--text-muted);">Check off items directly here or open a note to edit full details.</span>
            <button class="btn btn-primary btn-sm" id="qn-new-checklist">+ New Checklist</button>
          </div>
          ${notesList.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
            ${notesList.map((n) => {
              const items = (n.content && Array.isArray(n.content.items)) ? n.content.items : [];
              const done = items.filter((x) => x.done).length;
              return `<div class="card" style="padding:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
                  <strong style="font-size:13px;">${n.content && n.content.pinned ? '★ ' : ''}${esc(n.title)}</strong>
                  <span class="badge">${done}/${items.length}</span>
                </div>
                ${items.slice(0, 4).map((it, idx) => `<label style="display:flex;align-items:center;gap:7px;font-size:12px;margin:4px 0;cursor:pointer;${it.done ? 'text-decoration:line-through;color:var(--text-subtle);' : ''}">
                  <input type="checkbox" data-qn-toggle="${n.id}|${idx}" ${it.done ? 'checked' : ''} style="accent-color:var(--blue);" />
                  <span>${esc(it.text || '')}</span>
                </label>`).join('')}
                <button class="btn btn-soft btn-sm" style="margin-top:8px;width:100%;" data-open-note="${n.id}">Open Full Note &rarr;</button>
              </div>`;
            }).join('')}
          </div>` : '<p style="color:var(--text-subtle);font-size:13px;">No notes yet. Click "+ New Checklist" to create your first important note!</p>'}
        </div>
      </div></div>`;
    }
    if (state.modal === 'versions') {
      return `<div class="modal-backdrop no-print"><div class="modal">
        <div class="modal-head"><span>Version History</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body">${state.versions.length ? state.versions.map((v, i) => `<div class="file-row" style="border-color:var(--border);"><div><strong>v${v.version_number}</strong> ${esc(v.note)} ${i === 0 ? '<span class="badge badge-green">Latest</span>' : ''}<div style="font-size:11px;color:var(--text-subtle);">${esc(v.saved_by)} • ${esc(v.created_at)}</div></div>${i > 0 ? `<button class="btn btn-sm" data-restore="${v.id}">Restore</button>` : ''}</div>`).join('') : '<p style="color:var(--text-subtle);">No versions yet.</p>'}</div>
      </div></div>`;
    }
    if (state.modal === 'db_tools') {
      return `<div class="modal-backdrop no-print"><div class="modal modal-lg">
        <div class="modal-head"><span>Safe PHP Database Tool Registry (Role: ${esc(state.user.role)})</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body" style="display:grid;grid-template-columns:2fr 3fr;gap:14px;">
          <div style="max-height:58vh;overflow-y:auto;">${state.dbTools.map((t) => `<div style="border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:8px;"><div style="display:flex;justify-content:space-between;align-items:center;"><strong class="mono" style="font-size:11.5px;">${esc(t.name)}()</strong><span class="badge ${t.accessible ? 'badge-green' : 'badge-red'}">${t.accessible ? 'Allowed' : esc(t.allowedRoles.join('/'))}</span></div><div style="font-size:11px;color:var(--text-muted);margin:4px 0;">${esc(t.description)}</div><button class="btn btn-soft btn-sm" data-run-tool="${esc(t.name)}">Test Query</button></div>`).join('')}</div>
          <div style="border:1px solid var(--border);border-radius:10px;padding:10px;max-height:58vh;overflow:auto;">
            ${state.dbError ? `<div class="alert-err">${esc(state.dbError)}</div>` : ''}
            ${state.dbResult ? `<div class="mono" style="font-weight:700;color:var(--blue);margin-bottom:8px;">${esc(state.dbResult.tool)}() → ${state.dbResult.rowCount} row(s)</div>${state.dbResult.rows.length ? `<div class="table-wrap"><table class="data-table"><thead><tr>${Object.keys(state.dbResult.rows[0]).map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${state.dbResult.rows.map((r) => `<tr>${Object.values(r).map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p>No data found.</p>'}` : '<p style="color:var(--text-subtle);font-size:12px;">Click "Test Query" on any tool to inspect live data and RBAC enforcement.</p>'}
          </div>
        </div>
      </div></div>`;
    }
    if (state.modal === 'draft_deck') {
      return `<div class="modal-backdrop no-print"><div class="modal">
        <div class="modal-head"><span>Draft PowerPoint from Outline</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body" style="display:flex;flex-direction:column;gap:10px;">
          <div><label class="label">Topic</label><input id="dd-topic" class="input" placeholder="e.g., Q1 2027 Campus Plan" /></div>
          <div><label class="label">Bullet Points (one per line)</label><textarea id="dd-notes" class="textarea" rows="5" placeholder="Upgrade Wi-Fi&#10;Prepare semester schedule&#10;Coordinate faculty briefing"></textarea></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;"><button class="btn" data-close-modal="1">Cancel</button><button class="btn btn-primary" id="dd-build">Generate Slides</button></div>
        </div>
      </div></div>`;
    }
    if (state.modal === 'help_support') {
      return `<div class="modal-backdrop no-print"><div class="modal">
        <div class="modal-head"><span>Help &amp; Support — Grace Office</span><button class="btn btn-sm" data-close-modal="1">×</button></div>
        <div class="modal-body" style="font-size:13px;line-height:1.55;">
          <p><strong>Modules:</strong> Open <strong>Word</strong>, <strong>Excel</strong>, <strong>PowerPoint</strong>, or <strong>Notes</strong> from the deep-blue left sidebar or Quick Actions tiles.</p>
          <p><strong>Change Password:</strong> Go to <strong>Settings &rarr; Change Password</strong> to securely update your login password (hashed with PHP <code>password_hash()</code>).</p>
          <p><strong>Print / PDF:</strong> Click <strong>Print / PDF</strong> inside any module. Default output is <strong>A4 Black &amp; White</strong> (pure white page, pure black text) in both Light &amp; Dark mode.</p>
          <p><strong>Safe AI:</strong> Ask AI calls only 11 pre-written read-only PHP functions and returns <em>"No data found"</em> when empty.</p>
        </div>
      </div></div>`;
    }
    return '';
  }

  function render() {
    applyDark();
    const root = document.getElementById('app');
    if (!state.user) root.innerHTML = renderLogin();
    else if (!state.activeModule) root.innerHTML = renderDashboardShell() + renderModals();
    else root.innerHTML = renderWorkspaceShell() + renderModals();
    bindEvents();
  }

  function bindEvents() {
    // LOGIN
    const lgForm = document.getElementById('login-form');
    if (lgForm) {
      document.getElementById('lg-email').oninput = (e) => { state.loginEmail = e.target.value; };
      document.getElementById('lg-pass').oninput = (e) => { state.loginPass = e.target.value; };
      document.getElementById('lg-eye').onclick = () => { state.loginShowPw = !state.loginShowPw; render(); };
      lgForm.onsubmit = async (e) => {
        e.preventDefault();
        state.loginError = '';
        try {
          const res = await api('login', { method: 'POST', body: { email: state.loginEmail, password: state.loginPass } });
          state.user = res.user;
          state.activeModule = null;
          state.dashView = 'dashboard';
          await bootstrapWorkspace();
        } catch (err) {
          state.loginError = err.message;
          render();
        }
      };
      document.querySelectorAll('[data-demo]').forEach((b) => {
        b.onclick = async () => {
          const [em, pw] = b.dataset.demo.split('|');
          state.loginEmail = em; state.loginPass = pw; state.loginError = '';
          try {
            const res = await api('login', { method: 'POST', body: { email: em, password: pw } });
            state.user = res.user; state.activeModule = null; state.dashView = 'dashboard';
            await bootstrapWorkspace();
          } catch (err) { state.loginError = err.message; render(); }
        };
      });
      document.querySelectorAll('[data-saved-idx]').forEach((b) => {
        b.onclick = async () => {
          const list = readJson(STORAGE_SAVED_LOGINS, []);
          const item = list[Number(b.dataset.savedIdx)];
          if (!item) return;
          state.loginEmail = item.email; state.loginPass = item.password;
          try {
            const res = await api('login', { method: 'POST', body: { email: item.email, password: item.password } });
            state.user = res.user; state.activeModule = null; state.dashView = 'dashboard';
            await bootstrapWorkspace();
          } catch (err) { state.loginError = err.message; render(); }
        };
      });
      return;
    }

    // GLOBAL BUTTONS
    const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    on('btn-logout', async () => { await flushAutoSave(); await api('logout'); state.user = null; state.activeModule = null; state.activeFile = null; render(); });
    on('btn-toggle-dark', () => { state.dark = !state.dark; localStorage.setItem(STORAGE_DARK, String(state.dark)); render(); });
    on('btn-quick-notes', () => { state.modal = 'quick_notes'; render(); });
    on('btn-open-db', async () => {
      try {
        const ov = await api('data_overview');
        state.dbTools = ov.tools || []; state.dbResult = null; state.dbError = ''; state.modal = 'db_tools'; render();
      } catch (err) { toast(err.message); }
    });
    on('btn-open-help', () => { state.modal = 'help_support'; state.mobileNav = false; render(); });
    on('btn-notif-all', () => { state.modal = 'quick_notes'; render(); });
    on('btn-promo-ai', async () => { await openModule('docs'); state.aiOpen = true; render(); });
    document.querySelectorAll('[data-chart-mode]').forEach((b) => { b.onclick = () => { state.chartMode = b.dataset.chartMode; render(); }; });
    document.querySelectorAll('[data-dist-tab]').forEach((b) => { b.onclick = () => { state.distTab = b.dataset.distTab; render(); }; });
    on('btn-mob-nav', () => { state.mobileNav = true; render(); });
    on('mob-bg', (e) => { if (e.target.id === 'mob-bg') { state.mobileNav = false; render(); } });
    document.querySelectorAll('[data-close-modal]').forEach((b) => { b.onclick = () => { state.modal = null; render(); }; });
    document.querySelectorAll('[data-dash-view]').forEach((b) => { b.onclick = () => { state.dashView = b.dataset.dashView; state.mobileNav = false; render(); }; });
    document.querySelectorAll('[data-open-mod]').forEach((b) => { b.onclick = () => openModule(b.dataset.openMod); });
    document.querySelectorAll('[data-pie-open]').forEach((b) => { b.onclick = () => openModule(b.dataset.pieOpen); });
    document.querySelectorAll('[data-quick-new]').forEach((b) => { b.onclick = () => { const m = b.dataset.quickNew; createFromTemplate(m, TEMPLATES[m][0]); }; });
    document.querySelectorAll('[data-file-filter]').forEach((b) => { b.onclick = () => { state.fileFilter = b.dataset.fileFilter; render(); }; });
    document.querySelectorAll('[data-open-file]').forEach((r) => { r.onclick = () => { const [id, mod] = r.dataset.openFile.split('|'); openModule(mod, { id: Number(id) }); }; });
    const dSearch = document.getElementById('dash-search');
    if (dSearch) dSearch.oninput = (e) => { state.search = e.target.value; render(); const x = document.getElementById('dash-search'); if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } };

    // Chart hover tooltips
    document.querySelectorAll('[data-tip]').forEach((el) => {
      el.onmouseenter = () => { const t = document.getElementById('bar-tip'); if (t) t.textContent = el.dataset.tip; };
    });
    document.querySelectorAll('[data-gtip]').forEach((el) => {
      el.onmouseenter = () => { const t = document.getElementById('gbar-tip'); if (t) t.textContent = el.dataset.gtip; };
    });

    // SETTINGS & CHANGE PASSWORD
    on('btn-reset-demo', async () => {
      if (!confirm('Reset starter demo files? (Changed passwords are kept.)')) return;
      try {
        await api('reset_demo', { method: 'POST' });
        await bootstrapWorkspace();
        toast('Demo workspace reset.');
      } catch (err) { toast(err.message); }
    });

    const pwForm = document.getElementById('pw-form');
    if (pwForm) {
      document.getElementById('pw-cur').oninput = (e) => { state.pwForm.current = e.target.value; };
      document.getElementById('pw-new').oninput = (e) => { state.pwForm.next = e.target.value; };
      document.getElementById('pw-cfm').oninput = (e) => { state.pwForm.confirm = e.target.value; };
      document.getElementById('pw-save-dev').onchange = (e) => { state.pwForm.saveOnDevice = e.target.checked; };
      document.querySelectorAll('[data-toggle-pw]').forEach((b) => {
        b.onclick = () => {
          const inp = document.getElementById(b.dataset.togglePw);
          if (!inp) return;
          inp.type = inp.type === 'password' ? 'text' : 'password';
          b.innerHTML = inp.type === 'password' ? EYE_SVG : EYE_OFF_SVG;
        };
      });
      pwForm.onsubmit = (e) => {
        e.preventDefault();
        if (state.pwForm.next.length < 4) return toast('New password must be at least 4 characters.');
        if (state.pwForm.next !== state.pwForm.confirm) return toast('New passwords do not match.');
        state.modal = 'save_pw_confirm';
        render();
      };
    }

    on('confirm-save-pw', async () => {
      try {
        const res = await api('change_password', {
          method: 'POST',
          body: {
            current_password: state.pwForm.current,
            new_password: state.pwForm.next,
            confirm_password: state.pwForm.confirm,
          },
        });
        if (state.pwForm.saveOnDevice) {
          const saved = readJson(STORAGE_SAVED_LOGINS, []).filter((x) => x.email !== res.email);
          saved.unshift({ email: res.email, password: state.pwForm.next });
          localStorage.setItem(STORAGE_SAVED_LOGINS, JSON.stringify(saved.slice(0, 5)));
        }
        state.pwForm = { current: '', next: '', confirm: '', saveOnDevice: true };
        state.modal = null;
        render();
        toast(res.message || 'Password updated & saved!');
      } catch (err) {
        state.modal = null;
        render();
        toast(err.message);
      }
    });

    // MODALS
    on('pr-bw', () => { state.printOpts.colorMode = 'bw'; render(); });
    on('pr-col', () => { state.printOpts.colorMode = 'color'; render(); });
    const ps = document.getElementById('pr-size'); if (ps) ps.onchange = (e) => { state.printOpts.paperSize = e.target.value; render(); };
    const po = document.getElementById('pr-orient'); if (po) po.onchange = (e) => { state.printOpts.orientation = e.target.value; render(); };
    on('pr-download', () => { triggerPhpExport('pdf', state.printOpts); state.modal = null; render(); });
    on('pr-now', () => {
      const o = state.printOpts;
      document.documentElement.setAttribute('data-print-mode', o.colorMode);
      let sEl = document.getElementById('grace-dyn-page');
      if (!sEl) { sEl = document.createElement('style'); sEl.id = 'grace-dyn-page'; document.head.appendChild(sEl); }
      sEl.textContent = `@media print { @page { size: ${o.paperSize === 'a4' ? 'A4' : o.paperSize} ${o.orientation}; margin: 12mm; } }`;
      state.modal = null; render();
      setTimeout(() => window.print(), 80);
    });

    on('qn-new-checklist', async () => { state.modal = null; await createFromTemplate('notes', TEMPLATES.notes[0]); });
    document.querySelectorAll('[data-open-note]').forEach((b) => { b.onclick = () => { state.modal = null; openModule('notes', { id: Number(b.dataset.openNote) }); }; });
    document.querySelectorAll('[data-qn-toggle]').forEach((chk) => {
      chk.onchange = async () => {
        const [nidStr, idxStr] = chk.dataset.qnToggle.split('|');
        const nid = Number(nidStr), idx = Number(idxStr);
        const list = (state.notesBundle && state.notesBundle.notes) || [];
        const target = list.find((x) => Number(x.id) === nid);
        if (!target || !target.content || !Array.isArray(target.content.items) || !target.content.items[idx]) return;
        target.content.items[idx].done = chk.checked;
        if (state.activeFile && Number(state.activeFile.id) === nid && state.draftContent && Array.isArray(state.draftContent.items) && state.draftContent.items[idx]) {
          state.draftContent.items[idx].done = chk.checked;
        }
        try {
          await api('file_update', { method: 'POST', body: { id: nid, content: target.content, note: 'Checklist updated', silent: true } });
          localStorage.setItem(STORAGE_NOTES_CACHE, JSON.stringify(state.notesBundle));
          render();
        } catch (err) { toast(err.message); }
      };
    });
    document.querySelectorAll('[data-restore]').forEach((b) => {
      b.onclick = async () => {
        const res = await api('version_restore', { method: 'POST', body: { file_id: state.activeFile.id, version_id: Number(b.dataset.restore) } });
        state.activeFile = res.file; state.draftContent = JSON.parse(JSON.stringify(res.file.content || {}));
        if (state.activeModule === 'docs') ensureWordPages(state.draftContent);
        if (state.activeModule === 'sheets') ensureExcelSheets(state.draftContent);
        state.activeWordPage = 0; state.activeSheetIdx = 0; state.activeSlide = 0;
        state.dirty = false; state.saveState = 'saved'; state.modal = null;
        toast('Restored version.'); render();
      };
    });
    document.querySelectorAll('[data-run-tool]').forEach((b) => {
      b.onclick = async () => {
        state.dbError = ''; state.dbResult = null;
        try { state.dbResult = await api('data_query', { method: 'POST', body: { tool: b.dataset.runTool, params: {} } }); }
        catch (err) { state.dbError = err.message; }
        render();
      };
    });

    // WORKSPACE CONTROLS
    if (!state.activeModule) return;
    on('btn-back-dash', async () => { await flushAutoSave(); state.activeModule = null; state.activeFile = null; state.aiOpen = false; await bootstrapWorkspace(); });
    on('btn-tog-sb', () => { state.sidebarOpen = !state.sidebarOpen; render(); });
    on('btn-save', () => saveCurrentFile('Saved changes'));
    on('btn-open-print', async () => { await flushAutoSave(); state.printOpts = { paperSize: 'a4', orientation: state.activeModule === 'slides' ? 'landscape' : 'portrait', colorMode: 'bw' }; state.modal = 'print'; render(); });
    on('btn-export-native', async () => { await flushAutoSave(); triggerPhpExport(state.activeModule === 'docs' ? 'docx' : state.activeModule === 'sheets' ? 'xlsx' : 'pptx'); });
    on('btn-versions', async () => { if (!state.activeFile) return; await flushAutoSave(); state.versions = (await api('file_versions', { query: { id: state.activeFile.id } })).versions || []; state.modal = 'versions'; render(); });
    on('btn-toggle-ai', () => { state.aiOpen = !state.aiOpen; render(); });
    on('btn-close-ai', () => { state.aiOpen = false; render(); });

    const docTitle = document.getElementById('doc-title');
    if (docTitle) docTitle.oninput = (e) => { state.draftTitle = e.target.value; scheduleAutoSave(); };
    document.querySelectorAll('[data-sb-tab]').forEach((b) => { b.onclick = () => { state.sidebarTab = b.dataset.sbTab; render(); }; });
    document.querySelectorAll('[data-tpl]').forEach((b) => { b.onclick = () => { const tpl = (TEMPLATES[state.activeModule] || []).find((t) => t.id === b.dataset.tpl); if (tpl) createFromTemplate(state.activeModule, tpl); }; });
    document.querySelectorAll('[data-pick-file]').forEach((r) => { r.onclick = () => openModule(state.activeModule, { id: Number(r.dataset.pickFile) }); });
    document.querySelectorAll('[data-del-file]').forEach((b) => {
      b.onclick = async (e) => {
        e.stopPropagation();
        if (!confirm('Delete this file?')) return;
        const delId = Number(b.dataset.delFile);
        if (state.activeFile && state.activeFile.id === delId) { clearTimeout(autoSaveTimer); state.dirty = false; }
        try {
          await api('file_delete', { method: 'POST', body: { id: delId } });
          await openModule(state.activeModule);
          toast('File deleted.');
        } catch (err) { toast(err.message); }
      };
    });
    on('btn-del-all-files', async () => {
      if (!confirm(`Delete all deletable ${modLabel(state.activeModule)} files?`)) return;
      clearTimeout(autoSaveTimer); state.dirty = false;
      try {
        const res = await api('files_delete_all', { method: 'POST', body: { module: state.activeModule } });
        await openModule(state.activeModule);
        toast(`Deleted ${res.deletedCount} file(s).`);
      } catch (err) { toast(err.message); }
    });
    // Drag-and-drop reorder saved files
    bindDragList('.file-row[data-drag-idx]', async (fromIdx, toIdx) => {
      if (!reorderArray(state.files, fromIdx, toIdx)) return;
      const orderedIds = state.files.map((f) => f.id);
      const others = state.allFiles.filter((f) => f.module !== state.activeModule);
      state.allFiles = [...state.files, ...others];
      render();
      try {
        await api('files_reorder', { method: 'POST', body: { module: state.activeModule, ordered_ids: orderedIds } });
        toast('File order saved.');
      } catch (err) {
        toast('Reorder error: ' + err.message);
      }
    });

    // Style tab controls
    const sbF = document.getElementById('sb-font'); if (sbF) sbF.onchange = (e) => { state.appearance[state.activeModule].fontFamily = e.target.value; saveAppearance(); render(); };
    const sbS = document.getElementById('sb-size'); if (sbS) sbS.oninput = (e) => { state.appearance[state.activeModule].fontSize = Number(e.target.value); saveAppearance(); render(); };
    document.querySelectorAll('[data-sb-txt]').forEach((b) => { b.onclick = () => { state.appearance[state.activeModule].textColor = b.dataset.sbTxt; saveAppearance(); render(); }; });
    document.querySelectorAll('[data-sb-acc]').forEach((b) => { b.onclick = () => { state.appearance[state.activeModule].accentColor = b.dataset.sbAcc; saveAppearance(); render(); }; });
    document.querySelectorAll('[data-sb-bg]').forEach((b) => { b.onclick = () => { state.appearance[state.activeModule].bgColor = b.dataset.sbBg; saveAppearance(); render(); }; });
    on('sb-reset-style', () => { state.appearance[state.activeModule] = { ...DEFAULT_APPEARANCE[state.activeModule] }; saveAppearance(); render(); });

    // WORD EVENTS (multi-page + drag-and-drop reorder + delete all + autosave)
    if (state.activeModule === 'docs' && state.draftContent) {
      const pages = ensureWordPages(state.draftContent);
      const addWordPage = () => {
        syncWordContent(state.draftContent);
        pages.push({ id: 'pg_' + Date.now(), title: 'Page ' + (pages.length + 1), html: '<h2>New Page</h2><p>Start writing here...</p>' });
        state.activeWordPage = pages.length - 1;
        syncWordContent(state.draftContent);
        scheduleAutoSave();
        render();
      };
      on('wp-add-page', addWordPage);
      on('wp-add-page-empty', addWordPage);
      on('wp-clear-page', () => {
        if (!pages.length) return;
        const pIdx = Math.max(0, Math.min(state.activeWordPage, pages.length - 1));
        pages[pIdx].html = '';
        syncWordContent(state.draftContent);
        scheduleAutoSave(); render(); toast('Page cleared.');
      });
      on('wp-del-all-pages', () => {
        if (!confirm('Delete all pages in this document?')) return;
        state.draftContent.pages = [];
        state.draftContent.html = '';
        state.activeWordPage = 0;
        scheduleAutoSave(); render(); toast('All pages deleted.');
      });
      document.querySelectorAll('[data-word-page]').forEach((tab) => {
        tab.onclick = (e) => {
          if (e.target && e.target.closest && e.target.closest('[data-del-page]')) return;
          syncWordContent(state.draftContent);
          state.activeWordPage = Number(tab.dataset.wordPage);
          render();
        };
        tab.ondblclick = () => {
          const idx = Number(tab.dataset.wordPage);
          const nextName = prompt('Rename page:', pages[idx].title || ('Page ' + (idx + 1)));
          if (nextName && nextName.trim()) {
            pages[idx].title = nextName.trim().slice(0, 40);
            scheduleAutoSave();
            render();
          }
        };
      });
      document.querySelectorAll('[data-del-page]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          syncWordContent(state.draftContent);
          const di = Number(b.dataset.delPage);
          pages.splice(di, 1);
          state.activeWordPage = pages.length ? Math.min(state.activeWordPage, pages.length - 1) : 0;
          state.draftContent.html = pages.map((p) => p.html || '').join('<hr class="page-break"/>');
          scheduleAutoSave();
          render();
        };
      });
      const we = document.getElementById('word-editor');
      if (we && pages.length) {
        const pIdx = Math.max(0, Math.min(state.activeWordPage, pages.length - 1));
        we.oninput = () => {
          pages[pIdx].html = we.innerHTML;
          state.draftContent.html = pages.map((p) => p.html || '').join('<hr class="page-break"/>');
          scheduleAutoSave();
        };
        bindDragList('.page-tab[data-word-page]', (fromIdx, toIdx) => {
          syncWordContent(state.draftContent);
          const curObj = pages[pIdx];
          if (!reorderArray(pages, fromIdx, toIdx)) return;
          state.activeWordPage = Math.max(0, pages.indexOf(curObj));
          syncWordContent(state.draftContent);
          scheduleAutoSave();
          render();
          toast('Pages reordered.');
        });
        document.querySelectorAll('[data-cmd]').forEach((b) => {
          b.onclick = () => {
            const cmd = b.dataset.cmd;
            we.focus();
            if (cmd === 'h1' || cmd === 'h2') document.execCommand('formatBlock', false, cmd);
            else if (cmd === 'table') document.execCommand('insertHTML', false, '<table><tr><th>Header 1</th><th>Header 2</th><th>Header 3</th></tr><tr><td>Cell</td><td>Cell</td><td>Cell</td></tr></table>');
            else document.execCommand(cmd, false, null);
            pages[pIdx].html = we.innerHTML;
            state.draftContent.html = pages.map((p) => p.html || '').join('<hr class="page-break"/>');
            scheduleAutoSave();
          };
        });
        document.querySelectorAll('[data-word-ai]').forEach((b) => {
          b.onclick = async () => {
            const act = b.dataset.wordAi;
            syncWordContent(state.draftContent);
            if (act === 'sales') {
              try {
                const res = await api('data_query', { method: 'POST', body: { tool: 'get_sales', params: { month: '2026-11' } } });
                pages[pIdx].html += '<hr/>' + dataSetToHtml(res);
                syncWordContent(state.draftContent); scheduleAutoSave(); render(); toast(`Inserted ${res.rowCount} Nov 2026 sales rows.`);
              } catch (err) { toast(err.message); }
            } else if (act === 'memo') {
              pages[pIdx].html = `<h1>MEMORANDUM</h1><p><strong>TO:</strong> All Teams<br><strong>FROM:</strong> ${esc(state.user.name)}<br><strong>DATE:</strong> December 23, 2026<br><strong>SUBJECT:</strong> ${esc(state.draftTitle)}</p><hr/>${pages[pIdx].html}`;
              syncWordContent(state.draftContent); scheduleAutoSave(); render(); toast('Formatted as memo.');
            } else if (act === 'actions') {
              const txt = we.innerText || '';
              const items = txt.split(/[\n.!?]+/).map((s) => s.trim()).filter((s) => /\b(review|approve|reorder|finalize|complete|update|schedule|send|check)\b/i.test(s)).slice(0, 5);
              const rowsHtml = (items.length ? items : ['Review document takeaways']).map((m) => `<tr><td>${esc(m)}</td><td>Assign</td><td>TBD</td><td>Open</td></tr>`).join('');
              pages[pIdx].html += `<hr/><h2>AI Action Items</h2><table><tr><th>Item</th><th>Owner</th><th>Due</th><th>Status</th></tr>${rowsHtml}</table>`;
              syncWordContent(state.draftContent); scheduleAutoSave(); render(); toast('Action items added.');
            } else {
              const res = await api('ai_transform', { method: 'POST', body: { text: we.innerText || '', action: act === 'summarize' ? 'summarize' : 'rewrite' } });
              pages[pIdx].html += `<hr/><h2>AI ${act === 'summarize' ? 'Summary' : 'Polished Text'}</h2>${mdToHtml(res.result)}`;
              syncWordContent(state.draftContent); scheduleAutoSave(); render(); toast('Updated document.');
            }
          };
        });
      }
    }

    // EXCEL EVENTS (multi-sheet + drag-and-drop reorder + delete all + autosave)
    if (state.activeModule === 'sheets' && state.draftContent) {
      const sheets = ensureExcelSheets(state.draftContent);
      const addExcelSheet = () => {
        sheets.push({
          id: 'sh_' + Date.now(),
          title: 'Sheet ' + (sheets.length + 1),
          columns: ['Item', 'Category', 'Amount', 'Notes'],
          rows: [['', '', '', ''], ['', '', '', '']],
        });
        state.activeSheetIdx = sheets.length - 1;
        state.selectedCell = { r: 0, c: 0 };
        state.editingCell = null;
        syncExcelContent(state.draftContent);
        scheduleAutoSave();
        render();
      };
      on('sh-add-sheet', addExcelSheet);
      on('sh-add-sheet-empty', addExcelSheet);
      on('sh-del-all-sheets', () => {
        if (!confirm('Delete all sheets in this workbook?')) return;
        state.draftContent.sheets = [];
        state.activeSheetIdx = 0;
        state.selectedCell = { r: 0, c: 0 };
        state.editingCell = null;
        syncExcelContent(state.draftContent);
        scheduleAutoSave(); render(); toast('All sheets deleted.');
      });
      document.querySelectorAll('[data-sheet-idx]').forEach((tab) => {
        tab.onclick = (e) => {
          if (e.target && e.target.closest && e.target.closest('[data-del-sheet]')) return;
          state.activeSheetIdx = Number(tab.dataset.sheetIdx);
          state.selectedCell = { r: 0, c: 0 };
          state.editingCell = null;
          syncExcelContent(state.draftContent);
          render();
        };
        tab.ondblclick = () => {
          const idx = Number(tab.dataset.sheetIdx);
          const nextName = prompt('Rename sheet:', sheets[idx].title || ('Sheet ' + (idx + 1)));
          if (nextName && nextName.trim()) {
            sheets[idx].title = nextName.trim().slice(0, 31);
            scheduleAutoSave();
            render();
          }
        };
      });
      document.querySelectorAll('[data-del-sheet]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          sheets.splice(Number(b.dataset.delSheet), 1);
          state.activeSheetIdx = sheets.length ? Math.min(state.activeSheetIdx, sheets.length - 1) : 0;
          state.selectedCell = { r: 0, c: 0 };
          state.editingCell = null;
          syncExcelContent(state.draftContent);
          scheduleAutoSave();
          render();
        };
      });
      const sIdx = sheets.length ? Math.max(0, Math.min(state.activeSheetIdx, sheets.length - 1)) : 0;
      const curSheet = sheets.length ? sheets[sIdx] : null;
      if (curSheet) {
        on('sh-add-row', () => {
          if (!curSheet.columns.length) curSheet.columns.push('Col A');
          curSheet.rows.push(curSheet.columns.map(() => ''));
          syncExcelContent(state.draftContent); scheduleAutoSave(); render();
        });
        on('sh-add-col', () => {
          curSheet.columns.push('Col ' + colLetter(curSheet.columns.length));
          curSheet.rows.forEach((r) => r.push(''));
          syncExcelContent(state.draftContent); scheduleAutoSave(); render();
        });
        on('sh-clear-all', () => {
          if (!confirm('Clear all rows & columns on this sheet?')) return;
          curSheet.rows = [];
          curSheet.columns = [];
          state.selectedCell = { r: 0, c: 0 };
          state.editingCell = null;
          syncExcelContent(state.draftContent); scheduleAutoSave(); render(); toast('Sheet cleared.');
        });
        bindDragList('.page-tab[data-sheet-idx]', (fromIdx, toIdx) => {
          const curObj = sheets[sIdx];
          if (!reorderArray(sheets, fromIdx, toIdx)) return;
          state.activeSheetIdx = Math.max(0, sheets.indexOf(curObj));
          syncExcelContent(state.draftContent);
          scheduleAutoSave();
          render();
          toast('Sheets reordered.');
        });
        on('close-insights', () => { state.sheetInsights = null; render(); });
        const shF = document.getElementById('sh-formula');
        if (shF && curSheet.rows.length && curSheet.columns.length) shF.oninput = (e) => {
          curSheet.rows[state.selectedCell.r][state.selectedCell.c] = e.target.value;
          document.querySelectorAll('.cell-disp[data-sel]').forEach((el) => {
            const [rr, cc] = el.dataset.sel.split('|').map(Number);
            const rawVal = (curSheet.rows[rr] && curSheet.rows[rr][cc]) ?? '';
            const isF = String(rawVal).startsWith('=');
            el.textContent = isF ? evalCell(rawVal, curSheet.rows) : rawVal;
            el.classList.toggle('formula', isF);
          });
          syncExcelContent(state.draftContent);
          scheduleAutoSave();
        };
        document.querySelectorAll('[data-hdr]').forEach((inp) => { inp.oninput = (e) => { curSheet.columns[Number(inp.dataset.hdr)] = e.target.value; syncExcelContent(state.draftContent); scheduleAutoSave(); }; });
        document.querySelectorAll('[data-del-row]').forEach((b) => { b.onclick = () => { curSheet.rows.splice(Number(b.dataset.delRow), 1); if (state.selectedCell.r >= curSheet.rows.length) state.selectedCell.r = Math.max(0, curSheet.rows.length - 1); syncExcelContent(state.draftContent); scheduleAutoSave(); render(); }; });
        document.querySelectorAll('[data-del-col]').forEach((b) => { b.onclick = () => { const ci = Number(b.dataset.delCol); curSheet.columns.splice(ci, 1); curSheet.rows.forEach((r) => r.splice(ci, 1)); if (state.selectedCell.c >= curSheet.columns.length) state.selectedCell.c = Math.max(0, curSheet.columns.length - 1); syncExcelContent(state.draftContent); scheduleAutoSave(); render(); }; });
        document.querySelectorAll('[data-sel]').forEach((el) => {
          el.onclick = () => { const [r, c] = el.dataset.sel.split('|').map(Number); state.selectedCell = { r, c }; render(); };
          el.ondblclick = () => { const [r, c] = el.dataset.sel.split('|').map(Number); state.selectedCell = { r, c }; state.editingCell = { r, c }; render(); const inp = document.getElementById('sh-edit-inp'); if (inp) inp.focus(); };
        });
        const ec = document.getElementById('sh-edit-inp');
        if (ec) {
          ec.onblur = () => { const [r, c] = ec.dataset.ec.split('|').map(Number); curSheet.rows[r][c] = ec.value; state.editingCell = null; syncExcelContent(state.draftContent); scheduleAutoSave(); render(); };
          ec.onkeydown = (e) => { if (e.key === 'Enter' || e.key === 'Escape') ec.blur(); };
        }
        document.querySelectorAll('[data-sheet-ai]').forEach((b) => {
          b.onclick = async () => {
            const act = b.dataset.sheetAi;
            if (act === 'total') {
              const dataRows = curSheet.rows.filter((r) => String(r[0] || '').toUpperCase() !== 'TOTAL');
              const tr = curSheet.columns.map(() => ''); tr[0] = 'TOTAL';
              curSheet.columns.forEach((cn, ci) => {
                if (ci === 0 || /year|sku|id|date|month/i.test(cn)) return;
                const nums = dataRows.map((r) => Number(String(evalCell(r[ci], dataRows)).replace(/[$,]/g, ''))).filter((n) => !Number.isNaN(n) && n !== 0);
                if (nums.length >= Math.max(1, Math.floor(dataRows.length * 0.5))) tr[ci] = `=SUM(${colLetter(ci)}2:${colLetter(ci)}${dataRows.length + 1})`;
              });
              curSheet.rows = [...dataRows, tr]; syncExcelContent(state.draftContent); scheduleAutoSave(); toast('Auto-Total formulas added.'); render();
            } else if (act === 'clean') {
              curSheet.columns = curSheet.columns.map((c) => String(c).trim());
              curSheet.rows = curSheet.rows.map((r) => r.map((x) => String(x).trim())).filter((r) => r.some((x) => x !== ''));
              syncExcelContent(state.draftContent); scheduleAutoSave(); toast('Grid cleaned.'); render();
            } else if (act === 'insights') {
              const dr = curSheet.rows.filter((r) => String(r[0] || '').toUpperCase() !== 'TOTAL');
              const out = [`${dr.length} data row(s) across ${curSheet.columns.length} columns.`];
              const over = dr.filter((r) => r.some((x) => /over budget|overdue/i.test(String(x))));
              if (over.length) out.push(`Flagged Over Budget/Overdue: ${over.map((r) => r[0]).join(', ')}`);
              state.sheetInsights = out; render();
            } else {
              try {
                const tool = act === 'budget' ? 'get_budget' : 'get_sales';
                const params = act === 'budget' ? { quarter: 'Q4' } : { month: '2026-11' };
                const res = await api('data_query', { method: 'POST', body: { tool, params } });
                const loaded = dataSetToSheet(res);
                curSheet.columns = loaded.columns;
                curSheet.rows = loaded.rows;
                curSheet.title = act === 'budget' ? 'Q4 Budget' : 'Nov Sales';
                syncExcelContent(state.draftContent); scheduleAutoSave(); toast(`Loaded ${res.rowCount} verified rows.`); render();
              } catch (err) { toast(err.message); }
            }
          };
        });
      }
    }

    // POWERPOINT EVENTS (drag-and-drop reorder + delete all + autosave)
    const slides = state.draftContent && state.draftContent.slides;
    if (state.activeModule === 'slides' && Array.isArray(slides)) {
      const addSlide = () => { slides.push({ id: 's' + Date.now(), title: 'Slide ' + (slides.length + 1), subtitle: 'Subtitle', bullets: ['Point 1'], footer: 'Grace Office' }); state.activeSlide = slides.length - 1; scheduleAutoSave(); render(); };
      on('sl-add', addSlide);
      on('sl-add-empty', addSlide);
      on('sl-del-all', () => {
        if (!confirm('Delete all slides in this deck?')) return;
        state.draftContent.slides = [];
        state.activeSlide = 0;
        scheduleAutoSave(); render(); toast('All slides deleted.');
      });
      if (slides.length) {
        const idx = Math.max(0, Math.min(state.activeSlide, slides.length - 1));
        on('sl-dup', () => { slides.splice(idx + 1, 0, JSON.parse(JSON.stringify(slides[idx]))); state.activeSlide = idx + 1; scheduleAutoSave(); render(); });
        on('sl-up', () => { if (idx > 0) { [slides[idx - 1], slides[idx]] = [slides[idx], slides[idx - 1]]; state.activeSlide = idx - 1; scheduleAutoSave(); render(); } });
        on('sl-down', () => { if (idx < slides.length - 1) { [slides[idx + 1], slides[idx]] = [slides[idx], slides[idx + 1]]; state.activeSlide = idx + 1; scheduleAutoSave(); render(); } });
        document.querySelectorAll('[data-slide-idx]').forEach((b) => { b.onclick = () => { state.activeSlide = Number(b.dataset.slideIdx); render(); }; });
        document.querySelectorAll('[data-del-slide]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); slides.splice(Number(b.dataset.delSlide), 1); state.activeSlide = slides.length ? Math.min(state.activeSlide, slides.length - 1) : 0; scheduleAutoSave(); render(); }; });
        bindDragList('.slide-thumb[data-drag-idx]', (fromIdx, toIdx) => {
          const curObj = slides[idx];
          if (!reorderArray(slides, fromIdx, toIdx)) return;
          state.activeSlide = Math.max(0, slides.indexOf(curObj));
          scheduleAutoSave();
          render();
          toast('Slides reordered.');
        });
        const stInp = document.getElementById('sl-title'); if (stInp) stInp.oninput = (e) => { slides[idx].title = e.target.value; scheduleAutoSave(); };
        const ssInp = document.getElementById('sl-sub'); if (ssInp) ssInp.oninput = (e) => { slides[idx].subtitle = e.target.value; scheduleAutoSave(); };
        const sfInp = document.getElementById('sl-footer'); if (sfInp) sfInp.oninput = (e) => { slides[idx].footer = e.target.value; scheduleAutoSave(); };
        document.querySelectorAll('[data-bullet]').forEach((inp) => { inp.oninput = (e) => { slides[idx].bullets[Number(inp.dataset.bullet)] = e.target.value; scheduleAutoSave(); }; });
        document.querySelectorAll('[data-del-bullet]').forEach((b) => { b.onclick = () => { slides[idx].bullets.splice(Number(b.dataset.delBullet), 1); scheduleAutoSave(); render(); }; });
        on('sl-add-bullet', () => { slides[idx].bullets = slides[idx].bullets || []; slides[idx].bullets.push('New bullet point'); scheduleAutoSave(); render(); });
      }
      document.querySelectorAll('[data-ppt-ai]').forEach((b) => {
        b.onclick = async () => {
          const act = b.dataset.pptAi;
          const idx = slides.length ? Math.max(0, Math.min(state.activeSlide, slides.length - 1)) : 0;
          if (act === 'draft') { state.modal = 'draft_deck'; render(); }
          else if (act === 'action') { slides.splice(idx + 1, 0, { id: 'a' + Date.now(), title: 'Action Plan', subtitle: 'Next Steps', bullets: ['Assign owners', 'Set deadlines', 'Verify figures'], footer: 'Grace Office' }); state.activeSlide = Math.min(idx + 1, slides.length - 1); scheduleAutoSave(); render(); }
          else if (act === 'summary') { slides.push({ id: 'sum' + Date.now(), title: 'Executive Summary', subtitle: `Overview of ${slides.length} slide(s)`, bullets: slides.slice(0, 5).map((x) => x.title), footer: 'Auto Summary' }); state.activeSlide = slides.length - 1; scheduleAutoSave(); render(); }
          else {
            try {
              const res = await api('data_query', { method: 'POST', body: { tool: act === 'sales' ? 'get_sales' : 'get_budget', params: act === 'sales' ? { month: '2026-11' } : { quarter: 'Q4' } } });
              state.draftContent = dataSetToSlides(res); state.activeSlide = 0; scheduleAutoSave(); toast('Deck generated from real data.'); render();
            } catch (err) { toast(err.message); }
          }
        };
      });
    }
    on('dd-build', () => {
      const topic = document.getElementById('dd-topic').value.trim() || 'Presentation';
      const lines = document.getElementById('dd-notes').value.split(/\n+/).map((x) => x.trim()).filter(Boolean);
      const built = [{ id: 'd1', title: topic, subtitle: 'Generated from Outline', bullets: lines.slice(0, 4).length ? lines.slice(0, 4) : ['Add bullet points'], footer: 'Grace Office' }];
      if (lines.length > 4) built.push({ id: 'd2', title: topic + ' - Part 2', subtitle: 'Continued', bullets: lines.slice(4, 10), footer: 'Grace Office' });
      state.draftContent.slides = built; state.activeSlide = 0; scheduleAutoSave(); state.modal = null; toast('Drafted slides!'); render();
    });

    // IMPORTANT NOTES & CHECKLIST EVENTS (interactive, drag-and-drop, autosave)
    if (state.activeModule === 'notes' && state.draftContent) {
      const nc = state.draftContent;
      const items = ensureNoteItems(nc);
      const updateNoteProgressDom = () => {
        const dc = items.filter((it) => it && it.done).length;
        const pc = items.length ? Math.round((dc / items.length) * 100) : 0;
        const lbl = document.getElementById('nt-progress-label');
        const bar = document.getElementById('nt-progress-bar');
        if (lbl) { lbl.textContent = `${dc} / ${items.length} done (${pc}%)`; lbl.className = 'badge ' + (items.length && dc === items.length ? 'badge-green' : ''); }
        if (bar) bar.style.width = pc + '%';
      };
      const syncBundleNote = () => {
        if (!state.notesBundle || !state.activeFile) return;
        const list = state.notesBundle.notes || [];
        const ix = list.findIndex((x) => Number(x.id) === Number(state.activeFile.id));
        const copy = { ...state.activeFile, title: state.draftTitle, content: JSON.parse(JSON.stringify(nc)) };
        if (ix >= 0) list[ix] = copy;
        else list.unshift(copy);
        state.notesBundle.notes = list;
        localStorage.setItem(STORAGE_NOTES_CACHE, JSON.stringify(state.notesBundle));
      };
      const bindV = (id, k) => { const el = document.getElementById(id); if (el) el.oninput = (e) => { nc[k] = e.target.value; syncBundleNote(); scheduleAutoSave(); }; };
      bindV('nt-cat', 'category'); bindV('nt-prio', 'priority'); bindV('nt-due', 'dueDate'); bindV('nt-summary', 'summary'); bindV('nt-notes', 'notes');

      const visSel = document.getElementById('nt-vis');
      if (visSel) visSel.onchange = (e) => { if (state.activeFile) { state.activeFile.visibility = e.target.value; scheduleAutoSave(); toast('Note visibility updated to ' + e.target.value + '.'); } };
      on('nt-pin', () => { nc.pinned = !nc.pinned; syncBundleNote(); scheduleAutoSave(); toast(nc.pinned ? 'Pinned to Quick Notes!' : 'Unpinned note.'); render(); });

      const addItem = () => {
        const inp = document.getElementById('nt-new-item');
        const txt = (inp && inp.value.trim()) || '';
        if (!txt) return;
        items.push({ id: 'it_' + Date.now(), text: txt, done: false });
        syncBundleNote(); scheduleAutoSave(); render();
        const nextInp = document.getElementById('nt-new-item'); if (nextInp) nextInp.focus();
      };
      on('nt-add-item', addItem);
      const newInp = document.getElementById('nt-new-item');
      if (newInp) newInp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } };

      document.querySelectorAll('[data-check-toggle]').forEach((chk) => {
        chk.onchange = () => {
          const idx = Number(chk.dataset.checkToggle);
          if (!items[idx]) return;
          items[idx].done = chk.checked;
          const row = chk.closest('.check-item');
          if (row) row.classList.toggle('done', chk.checked);
          updateNoteProgressDom();
          syncBundleNote();
          scheduleAutoSave();
        };
      });
      document.querySelectorAll('[data-check-text]').forEach((inp) => {
        inp.oninput = (e) => {
          const idx = Number(inp.dataset.checkText);
          if (!items[idx]) return;
          items[idx].text = e.target.value;
          syncBundleNote();
          scheduleAutoSave();
        };
      });
      on('nt-del-all-items', () => {
        if (!confirm('Delete all checklist items in this note?')) return;
        nc.items = [];
        syncBundleNote(); scheduleAutoSave(); render(); toast('All checklist items deleted.');
      });
      document.querySelectorAll('[data-del-item]').forEach((b) => {
        b.onclick = () => {
          items.splice(Number(b.dataset.delItem), 1);
          syncBundleNote(); scheduleAutoSave(); render();
        };
      });
      bindDragList('.check-item[data-drag-idx]', (fromIdx, toIdx) => {
        if (!reorderArray(items, fromIdx, toIdx)) return;
        syncBundleNote(); scheduleAutoSave(); render(); toast('Checklist reordered.');
      });
      document.querySelectorAll('[data-note-ai]').forEach((b) => {
        b.onclick = () => {
          const act = b.dataset.noteAi;
          if (act === 'extract') {
            const raw = (nc.notes || '').split(/\n+/).map((x) => x.replace(/^[-*•\d.)\[\]x ]+/i, '').trim()).filter((x) => x.length >= 3);
            if (!raw.length) return toast('Write lines in Notes & Details first.');
            raw.slice(0, 12).forEach((t, i) => items.push({ id: 'ex_' + Date.now() + '_' + i, text: t, done: false }));
            syncBundleNote(); scheduleAutoSave(); toast(`Added ${Math.min(raw.length, 12)} checklist task(s).`); render();
          } else if (act === 'sort_pending') {
            items.sort((a, b) => Number(!!a.done) - Number(!!b.done));
            syncBundleNote(); scheduleAutoSave(); render(); toast('Sorted pending tasks first.');
          } else if (act === 'check_all') {
            items.forEach((it) => { it.done = true; });
            syncBundleNote(); scheduleAutoSave(); render();
          } else if (act === 'uncheck_all') {
            items.forEach((it) => { it.done = false; });
            syncBundleNote(); scheduleAutoSave(); render();
          } else if (act === 'clear_done') {
            const rem = items.filter((it) => !it.done);
            nc.items = rem;
            syncBundleNote(); scheduleAutoSave(); render(); toast('Cleared completed items.');
          }
        };
      });
    }

    // ASK AI DRAWER
    const sendAi = async (prompt) => {
      if (!prompt.trim()) return;
      state.aiMsgs.push({ role: 'user', text: prompt });
      render();
      try {
        const res = await api('ai_ask', { method: 'POST', body: { prompt, module: state.activeModule } });
        state.aiMsgs.push({ role: 'ai', text: res.reply, toolCalls: res.toolCalls || [], dataSets: res.dataSets || [] });
      } catch (err) {
        state.aiMsgs.push({ role: 'ai', text: '**Error:** ' + err.message, toolCalls: [], dataSets: [] });
      }
      render();
      const box = document.getElementById('ai-msgs'); if (box) box.scrollTop = box.scrollHeight;
    };
    const aiForm = document.getElementById('ai-form');
    if (aiForm) aiForm.onsubmit = (e) => { e.preventDefault(); const inp = document.getElementById('ai-input'); sendAi(inp.value); inp.value = ''; };
    document.querySelectorAll('[data-ai-chip]').forEach((b) => { b.onclick = () => sendAi(b.dataset.aiChip); });
    document.querySelectorAll('[data-ai-to]').forEach((b) => {
      b.onclick = async () => {
        const [targetMod, mi] = b.dataset.aiTo.split('|');
        const ds = state.aiMsgs[Number(mi)].dataSets[0];
        if (!ds) return;
        if (targetMod === 'docs') {
          if (state.activeModule === 'docs' && state.activeFile) {
            const pgs = ensureWordPages(state.draftContent);
            const pi = Math.min(state.activeWordPage, pgs.length - 1);
            pgs[pi].html += '<hr/>' + dataSetToHtml(ds);
            syncWordContent(state.draftContent);
            scheduleAutoSave(); render(); toast('Inserted into Word.');
          }
          else { await createFromTemplate('docs', { id: 'report', name: ds.tool + ' Report', content: { html: dataSetToHtml(ds) } }); }
        } else if (targetMod === 'sheets') {
          await createFromTemplate('sheets', { id: 'sales', name: ds.tool + ' Sheet', content: dataSetToSheet(ds) });
        } else {
          await createFromTemplate('slides', { id: 'monthly', name: ds.tool + ' Deck', content: dataSetToSlides(ds) });
        }
      };
    });
  }

  // Flush unsaved edits on page close/refresh
  window.addEventListener('beforeunload', () => {
    if (!state.activeFile || !state.dirty) return;
    if (state.activeModule === 'docs' && state.draftContent) syncWordContent(state.draftContent);
    if (state.activeModule === 'sheets' && state.draftContent) syncExcelContent(state.draftContent);
    try {
      fetch('api.php?action=file_update', {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: state.activeFile.id, title: state.draftTitle, content: state.draftContent, note: 'Auto-saved', silent: true }),
      });
    } catch {}
  });

  // Ctrl+S save shortcut
  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && state.activeModule && state.activeFile) {
      e.preventDefault();
      saveCurrentFile();
    }
  });

  // Boot
  applyDark();
  if (state.user) bootstrapWorkspace();
  else render();
})();
