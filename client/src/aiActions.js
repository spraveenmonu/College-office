/**
 * SHARED IN-MODULE AI TIME-SAVER HELPERS
 * -----------------------------------------------------------
 * Fast, deterministic, zero-hallucination helpers for all 4 apps:
 * Word, Sheets, PowerPoint, and Notes.
 * Any database data ALWAYS comes from apiRequest('/api/data/query').
 */
import { apiRequest } from './api.js';
import { evaluateSheetCell } from './formatters.js';

export async function querySafeTool(tool, params = {}) {
  return apiRequest('/api/data/query', {
    method: 'POST',
    body: JSON.stringify({ tool, params }),
  });
}

// ===========================================================
// 1. WORD AI HELPERS
// ===========================================================
function stripHtml(html) {
  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.innerText || tmp.textContent || '').trim();
  }
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function extractActionItemsHtml(html) {
  const plain = stripHtml(html);
  const sentences = plain
    .split(/[\n.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  const actionVerb = /\b(review|follow|finalize|prepare|send|approve|reorder|complete|update|check|schedule|verify|submit|call|confirm|replace|fix|share|build|create|test|deploy)\b/i;
  const matches = sentences.filter((s) => actionVerb.test(s)).slice(0, 6);

  const rows =
    matches.length > 0
      ? matches.map((m) => `<tr><td>${m}</td><td><em>Assign owner</em></td><td><em>Set date</em></td><td>Open</td></tr>`).join('')
      : `<tr><td>Review key takeaways above</td><td><em>Assign owner</em></td><td><em>Set date</em></td><td>Open</td></tr>`;

  return `<h2>AI Action Items</h2>
<table>
  <tr><th>Action Item</th><th>Owner</th><th>Due Date</th><th>Status</th></tr>
  ${rows}
</table>`;
}

export function formatAsMemoHtml(title, html, userName = 'Grace Office Team') {
  const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const body = html && html.trim() ? html : '<p>Enter your memo message here.</p>';
  return `<h1>MEMORANDUM</h1>
<p><strong>TO:</strong> All Concerned Teams<br><strong>FROM:</strong> ${userName}<br><strong>DATE:</strong> ${today}<br><strong>SUBJECT:</strong> ${title || 'Official Update'}</p>
<hr/>
${body}
<p><br><em>Regards,</em><br><strong>${userName}</strong><br>Grace Office</p>`;
}

export function polishPlainText(text) {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/\bvery\s+/gi, '')
    .replace(/\bbasically\s+/gi, '')
    .replace(/\bkind of\s+/gi, '')
    .replace(/\bsort of\s+/gi, '')
    .replace(/\bin order to\b/gi, 'to')
    .replace(/\bdue to the fact that\b/gi, 'because')
    .replace(/\bat this point in time\b/gi, 'now')
    .trim();
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : ''))
    .filter(Boolean);
  return sentences.join(' ');
}

export function summarizeToBullets(text) {
  const sentences = String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
  if (sentences.length === 0) return ['No text found to summarize yet.'];
  return sentences.slice(0, 5);
}

// ===========================================================
// 2. SHEETS AI HELPERS
// ===========================================================
function colLetter(idx) {
  let s = '';
  let n = idx;
  while (n >= 0) {
    s = String.fromCharCode((n % 26) + 65) + s;
    n = Math.floor(n / 26) - 1;
  }
  return s;
}

function parseNumber(val) {
  const cleaned = String(val ?? '').replace(/[$,%\s,]/g, '').trim();
  if (cleaned === '') return NaN;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function autoAddTotalRow(columns, rows) {
  // Remove existing TOTAL row if present so running twice stays idempotent
  const dataRows = rows.filter((r) => String(r[0] || '').trim().toUpperCase() !== 'TOTAL');
  if (dataRows.length === 0) return { columns, rows };

  const totalRow = columns.map(() => '');
  totalRow[0] = 'TOTAL';
  let addedCount = 0;

  columns.forEach((colName, cIdx) => {
    if (cIdx === 0) return;
    // Skip year / ID / SKU-like columns
    if (/year|sku|id|date|month|phone|ext|zip/i.test(String(colName))) return;
    const nums = dataRows.map((r) => parseNumber(evaluateSheetCell(r[cIdx], dataRows))).filter((n) => !Number.isNaN(n));
    if (nums.length >= Math.max(1, Math.floor(dataRows.length * 0.6))) {
      const letter = colLetter(cIdx);
      totalRow[cIdx] = `=SUM(${letter}2:${letter}${dataRows.length + 1})`;
      addedCount++;
    }
  });

  return { columns, rows: [...dataRows, totalRow], addedCount };
}

export function cleanSheetGrid(columns, rows) {
  const cleanCols = columns.map((c) => String(c ?? '').trim());
  const cleanRows = rows
    .map((r) => r.map((cell) => String(cell ?? '').trim()))
    .filter((r) => r.some((cell) => cell !== ''));
  return {
    columns: cleanCols,
    rows: cleanRows.length > 0 ? cleanRows : [cleanCols.map(() => '')],
    removedRows: rows.length - cleanRows.length,
  };
}

export function analyzeSheetInsights(columns, rows) {
  const dataRows = rows.filter((r) => String(r[0] || '').trim().toUpperCase() !== 'TOTAL');
  const insights = [];
  if (dataRows.length === 0) return ['Add at least one data row to generate insights.'];

  insights.push(`Analyzed ${dataRows.length} data row(s) across ${columns.length} column(s).`);

  columns.forEach((col, cIdx) => {
    if (cIdx === 0 || /year|sku|id|date|month|phone|ext/i.test(String(col))) return;
    const pairs = dataRows
      .map((r) => ({ label: String(r[0] || 'Row'), val: parseNumber(evaluateSheetCell(r[cIdx], dataRows)) }))
      .filter((p) => !Number.isNaN(p.val));
    if (pairs.length >= 2) {
      const sum = pairs.reduce((s, p) => s + p.val, 0);
      const avg = sum / pairs.length;
      const top = pairs.reduce((best, p) => (p.val > best.val ? p : best), pairs[0]);
      const negatives = pairs.filter((p) => p.val < 0);
      insights.push(
        `${col}: Total ${sum.toLocaleString('en-US', { maximumFractionDigits: 2 })} • Avg ${avg.toLocaleString('en-US', { maximumFractionDigits: 1 })} • Highest: ${top.label} (${top.val.toLocaleString('en-US')})`,
      );
      if (negatives.length > 0) {
        insights.push(`Alert in ${col}: ${negatives.length} negative item(s) (${negatives.map((n) => n.label).join(', ')}).`);
      }
    }
  });

  const overBudgetRows = dataRows.filter((r) => r.some((cell) => /over budget|overdue/i.test(String(cell))));
  if (overBudgetRows.length > 0) {
    insights.push(`Attention: ${overBudgetRows.length} row(s) flagged Over Budget / Overdue (${overBudgetRows.map((r) => r[0]).join(', ')}).`);
  }

  return insights.slice(0, 6);
}

// ===========================================================
// 3. POWERPOINT AI HELPERS
// ===========================================================
export function draftDeckFromOutline(topic, rawNotes = '') {
  const cleanTopic = String(topic || 'Project Presentation').trim();
  const lines = String(rawNotes || '')
    .split(/[\n•\-]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2);

  if (lines.length === 0) {
    return [
      {
        id: `ai-${Date.now()}-1`,
        title: cleanTopic,
        subtitle: 'Generated Outline • Grace Office',
        bullets: ['Background & context', 'Key objectives', 'Expected impact'],
        footer: 'Grace Office Presentation',
      },
      {
        id: `ai-${Date.now()}-2`,
        title: 'Key Highlights',
        subtitle: 'Core Discussion Points',
        bullets: ['Highlight 1 — replace with verified metric', 'Highlight 2 — major milestone', 'Highlight 3 — risk or opportunity'],
        footer: cleanTopic,
      },
      {
        id: `ai-${Date.now()}-3`,
        title: 'Next Steps & Owners',
        subtitle: 'Action Plan',
        bullets: ['Confirm owners and deadlines', 'Review progress next week', 'Share final report with leadership'],
        footer: cleanTopic,
      },
    ];
  }

  const slides = [
    {
      id: `ai-${Date.now()}-1`,
      title: cleanTopic,
      subtitle: `${lines.length} key point(s) structured into a deck`,
      bullets: lines.slice(0, 3),
      footer: 'Generated by Grace Office AI',
    },
  ];

  // Chunk remaining lines into clean slides (4 bullets per slide)
  for (let i = 0; i < lines.length; i += 4) {
    const chunk = lines.slice(i, i + 4);
    const part = Math.floor(i / 4) + 1;
    slides.push({
      id: `ai-${Date.now()}-s${part}`,
      title: `${cleanTopic} — Part ${part}`,
      subtitle: `Key Points (${i + 1}–${i + chunk.length})`,
      bullets: chunk,
      footer: cleanTopic,
    });
  }

  slides.push({
    id: `ai-${Date.now()}-end`,
    title: 'Summary & Next Steps',
    subtitle: 'Wrap-Up',
    bullets: ['Confirm action owners', 'Verify figures against organization records', 'Schedule follow-up review'],
    footer: cleanTopic,
  });

  return slides;
}

export function buildSummarySlide(slides = []) {
  return {
    id: `sum-${Date.now()}`,
    title: 'Executive Summary',
    subtitle: `Overview of ${slides.length} slide(s)`,
    bullets: slides
      .slice(0, 6)
      .map((s) => `${s.title}${s.bullets?.[0] ? ` — ${s.bullets[0]}` : ''}`),
    footer: 'Auto-Generated Summary • Grace Office',
  };
}

// ===========================================================
// 4. NOTES AI HELPERS
// ===========================================================
export const NOTE_SCENARIOS = [
  {
    id: 'power_cut',
    label: 'Power Cut / UPS',
    category: 'it_outage',
    severity: 'HIGH',
    summary: 'Immediate steps during a campus electrical outage or generator switchover.',
    assemblyPoint: 'Facilities Control Desk — Block A Ground Floor',
    steps: [
      'Stay calm and check if emergency corridor lights are active.',
      'Save open work and safely shut down non-essential lab computers.',
      'Verify backup UPS status in Server Room 302 (do not overload outlets).',
      'Contact Campus Security / Facilities for generator ETA updates.',
      'Unplug sensitive hardware before power restoration to prevent surges.',
    ],
    equipmentLocations: 'Emergency flashlights at Reception & all Floor Marshal desks.',
    notes: 'Update restoration time once power stabilizes.',
  },
  {
    id: 'data_breach',
    label: 'Phishing / Cyber Alert',
    category: 'it_outage',
    severity: 'CRITICAL',
    summary: 'Rapid containment steps for suspected ransomware, phishing, or account compromise.',
    assemblyPoint: 'IT War Room — Block B, Floor 3',
    steps: [
      'Disconnect affected device from Wi-Fi and unplug Ethernet immediately.',
      'Do NOT delete suspicious emails or restart infected machines.',
      'Call IT Incident Commander & NOC Helpdesk immediately.',
      'Force password reset on impacted accounts from a clean device.',
      'Log exact time, sender address, and affected user in incident register.',
    ],
    equipmentLocations: 'Offline recovery drive locked in Server Room 302 Cabinet C.',
    notes: 'Notify leadership within 30 minutes if sensitive data may be exposed.',
  },
  {
    id: 'event_setup',
    label: 'Event / Drill Setup',
    category: 'evacuation',
    severity: 'INFO',
    summary: 'Quick coordination checklist for campus events, inspections, or safety drills.',
    assemblyPoint: 'Main Hall / North Lawn Assembly Point',
    steps: [
      'Confirm headcount roster, floor marshals, and schedule 48 hours ahead.',
      'Test PA announcements, walkie-talkies, and projector/AV gear.',
      'Verify exit doors are unlocked and hallways are obstruction-free.',
      'Assign check-in lead for visitors and mobility assistance buddies.',
      'Hold a 5-minute debrief and record lessons learned right after.',
    ],
    equipmentLocations: 'Hi-Vis vests, megaphones & clipboard binders at Gate 1 Security.',
    notes: 'Share summary note with Operations team after completion.',
  },
  {
    id: 'visitor_injury',
    label: 'Visitor First Aid',
    category: 'medical',
    severity: 'HIGH',
    summary: 'Fast response guide when a guest or student requires first aid on campus.',
    assemblyPoint: 'Health Bay, Room 108 (Ground Floor, Block A)',
    steps: [
      'Check area safety and stay calmly with the injured person.',
      'Call On-Site Medical Officer (Ext. 9120) or Ambulance (108 / 112) if severe.',
      'Bring First Aid Trauma Kit from the nearest floor lobby.',
      'Send a colleague to Main Gate 1 to guide emergency responders inside.',
      'Record time, symptoms, and emergency family contact details.',
    ],
    equipmentLocations: 'Trauma Kits on all lobbies; AED at Reception & Block B Lobby.',
    notes: 'Complete incident log once person is safely cleared.',
  },
];

export function condenseSteps(steps = []) {
  const clean = steps.map((s) => String(s || '').trim()).filter(Boolean);
  if (clean.length <= 3) return clean;
  // Keep first (most urgent), middle/key pivot, and final wrap-up step
  return [clean[0], clean[Math.floor(clean.length / 2)], clean[clean.length - 1]];
}

export function checkNoteReadiness(fileTitle, content = {}, contacts = []) {
  const checks = [
    { label: 'Clear title', ok: Boolean(fileTitle && fileTitle.trim().length >= 4) },
    { label: 'Summary written', ok: Boolean(content.summary && content.summary.trim().length >= 15) },
    { label: 'Location / assembly point', ok: Boolean(content.assemblyPoint && content.assemblyPoint.trim().length >= 5) },
    { label: 'At least 3 action steps', ok: Array.isArray(content.steps) && content.steps.filter((s) => s.trim()).length >= 3 },
    { label: 'Equipment / resource details', ok: Boolean(content.equipmentLocations && content.equipmentLocations.trim().length >= 8) },
    { label: 'Matching verified contact', ok: contacts.some((c) => c.category === content.category) },
  ];
  const passed = checks.filter((c) => c.ok).length;
  return { score: Math.round((passed / checks.length) * 100), passed, total: checks.length, checks };
}
