/**
 * STANDALONE IN-BROWSER BACKEND
 * -----------------------------------------------------------
 * Runs all auth, RBAC, file CRUD, version history, audit logs,
 * and safe AI tool-calling functions directly in the browser
 * against hardcoded data (persisting changes in localStorage).
 */
import {
  SEED_USERS,
  SEED_DEPARTMENTS,
  SEED_SALES,
  SEED_BUDGETS,
  SEED_PAYROLL,
  SEED_EMPLOYEES,
  SEED_INVENTORY,
  SEED_INVOICES,
  SEED_EMERGENCY_CONTACTS,
  SEED_INCIDENTS,
  SEED_ANNOUNCEMENTS,
  createSeedFiles,
} from './mockData.js';

const FILES_KEY = 'grace_office_standalone_files_v1';
const VERSIONS_KEY = 'grace_office_standalone_versions_v1';
const AUDIT_KEY = 'grace_office_standalone_audit_v1';
const NEXT_ID_KEY = 'grace_office_standalone_nextid_v1';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

function nowStamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function initStore() {
  let files = readJson(FILES_KEY, null);
  let versions = readJson(VERSIONS_KEY, null);
  if (!files || !Array.isArray(files) || files.length === 0) {
    files = createSeedFiles();
    versions = files.map((f) => ({
      id: f.id * 100 + 1,
      file_id: f.id,
      version_number: 1,
      content: f.content,
      saved_by: f.owner_name,
      note: f.module === 'emergency' ? 'Approved emergency playbook' : 'Initial starter file',
      created_at: f.created_at,
    }));
    writeJson(FILES_KEY, files);
    writeJson(VERSIONS_KEY, versions);
    writeJson(NEXT_ID_KEY, 100);
  }
  return {
    files,
    versions: versions || [],
    audits: readJson(AUDIT_KEY, []),
  };
}

function nextId() {
  const n = Number(readJson(NEXT_ID_KEY, 100)) + 1;
  writeJson(NEXT_ID_KEY, n);
  return n;
}

function logAudit({ user, action, toolName = null, params = {}, status, rowCount = 0 }) {
  const audits = readJson(AUDIT_KEY, []);
  audits.unshift({
    id: nextId(),
    user_id: user?.id || null,
    user_email: user?.email || 'unknown',
    user_role: user?.role || 'unknown',
    action,
    tool_name: toolName,
    params_json: JSON.stringify(params || {}),
    status,
    row_count: rowCount,
    created_at: nowStamp(),
  });
  writeJson(AUDIT_KEY, audits.slice(0, 100));
}

function fmtCurrency(n) {
  return '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function hasRole(role, allowedRoles) {
  return allowedRoles.includes(role);
}

function normalizeMonth(input) {
  if (!input) return null;
  const raw = String(input).trim().toLowerCase();
  if (/^\d{4}-\d{2}$/.test(raw)) return raw;
  const months = {
    january: '01', jan: '01',
    february: '02', feb: '02',
    march: '03', mar: '03',
    april: '04', apr: '04',
    may: '05',
    june: '06', jun: '06',
    july: '07', jul: '07',
    august: '08', aug: '08',
    september: '09', sep: '09', sept: '09',
    october: '10', oct: '10',
    november: '11', nov: '11',
    december: '12', dec: '12',
  };
  const yearMatch = raw.match(/(20\d{2})/);
  const year = yearMatch ? yearMatch[1] : '2026';
  for (const [name, num] of Object.entries(months)) {
    if (raw.includes(name)) return `${year}-${num}`;
  }
  return null;
}

const TOOLS = [
  {
    name: 'get_sales',
    description: 'Retrieve real sales transaction records and totals. Filter by month (YYYY-MM) or region. Manager & Admin only.',
    allowedRoles: ['manager', 'admin'],
    execute(params = {}) {
      const m = params.month ? normalizeMonth(params.month) || String(params.month).trim() : null;
      const r = params.region ? String(params.region).trim().toLowerCase() : null;
      const data = SEED_SALES.filter((s) => (!m || s.month === m) && (!r || s.region.toLowerCase() === r))
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(({ department, ...rest }) => rest);
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found in sales dataset.' };
      const totalRevenue = data.reduce((sum, x) => sum + x.revenue, 0);
      const totalUnits = data.reduce((sum, x) => sum + x.units, 0);
      const byRegion = {};
      data.forEach((x) => {
        byRegion[x.region] = (byRegion[x.region] || 0) + x.revenue;
      });
      return {
        rows: data,
        summary: {
          transactions: data.length,
          total_units: totalUnits,
          total_revenue: totalRevenue,
          average_deal: Math.round(totalRevenue / data.length),
          top_region: Object.entries(byRegion).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
          filter_month: m || 'All available',
        },
      };
    },
  },
  {
    name: 'get_budget',
    description: 'Retrieve department budget allocations, spending, remaining funds, and status. Manager & Admin only.',
    allowedRoles: ['manager', 'admin'],
    execute(params = {}) {
      const q = params.quarter ? String(params.quarter).trim().toUpperCase() : null;
      const d = params.department ? String(params.department).trim().toLowerCase() : null;
      const data = SEED_BUDGETS.filter((b) => (!q || b.quarter === q) && (!d || b.department.toLowerCase() === d)).map((b) => ({
        ...b,
        remaining: b.allocated - b.spent,
      }));
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found in budgets dataset.' };
      const totalAllocated = data.reduce((s, x) => s + x.allocated, 0);
      const totalSpent = data.reduce((s, x) => s + x.spent, 0);
      return {
        rows: data,
        summary: {
          records: data.length,
          total_allocated: totalAllocated,
          total_spent: totalSpent,
          total_remaining: totalAllocated - totalSpent,
          over_budget_count: data.filter((x) => x.spent > x.allocated).length,
        },
      };
    },
  },
  {
    name: 'get_invoices',
    description: 'Retrieve client invoices with amounts, due dates, and payment status. Manager & Admin only.',
    allowedRoles: ['manager', 'admin'],
    execute(params = {}) {
      const st = params.status ? String(params.status).trim().toLowerCase() : null;
      const m = params.month ? normalizeMonth(params.month) || String(params.month).trim() : null;
      const data = SEED_INVOICES.filter((iv) => (!st || iv.status.toLowerCase() === st) && (!m || iv.month === m));
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found in invoices dataset.' };
      return {
        rows: data,
        summary: {
          invoice_count: data.length,
          total_amount: data.reduce((s, x) => s + x.amount, 0),
          paid_count: data.filter((x) => x.status === 'Paid').length,
          overdue_count: data.filter((x) => x.status === 'Overdue').length,
        },
      };
    },
  },
  {
    name: 'get_payroll',
    description: 'Retrieve confidential employee salary, bonus, and compensation records. STRICTLY Admin only.',
    allowedRoles: ['admin'],
    execute(params = {}) {
      const d = params.department ? String(params.department).trim().toLowerCase() : null;
      const data = SEED_PAYROLL.filter((p) => !d || p.department.toLowerCase() === d)
        .map((p) => ({ ...p, total_comp: p.base_salary + p.bonus }))
        .sort((a, b) => b.base_salary - a.base_salary);
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found in payroll dataset.' };
      const totalBase = data.reduce((s, x) => s + x.base_salary, 0);
      const totalBonus = data.reduce((s, x) => s + x.bonus, 0);
      return {
        rows: data,
        summary: {
          employees: data.length,
          total_base_salary: totalBase,
          total_bonus: totalBonus,
          total_payroll: totalBase + totalBonus,
        },
      };
    },
  },
  {
    name: 'get_employees',
    description: 'Retrieve the non-salary employee directory. Available to all roles.',
    allowedRoles: ['staff', 'manager', 'admin'],
    execute(params = {}, user) {
      const d = params.department ? String(params.department).trim().toLowerCase() : null;
      const data = SEED_EMPLOYEES.filter((e) => !d || e.department.toLowerCase() === d).map((e) =>
        user?.role === 'staff' ? (({ email, ...rest }) => rest)(e) : e,
      );
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found in employees directory.' };
      return { rows: data, summary: { employee_count: data.length } };
    },
  },
  {
    name: 'get_department_summary',
    description: 'Retrieve department headcount and lead info (annual budget hidden from Staff).',
    allowedRoles: ['staff', 'manager', 'admin'],
    execute(params = {}, user) {
      const d = params.department ? String(params.department).trim().toLowerCase() : null;
      const data = SEED_DEPARTMENTS.filter((dp) => !d || dp.name.toLowerCase() === d).map((dp) =>
        user?.role === 'staff'
          ? { name: dp.name, code: dp.code, lead_name: dp.lead_name, headcount: dp.headcount }
          : { name: dp.name, code: dp.code, lead_name: dp.lead_name, headcount: dp.headcount, annual_budget: dp.annual_budget },
      );
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found for that department.' };
      const summary = {
        departments: data.length,
        total_headcount: data.reduce((s, x) => s + x.headcount, 0),
      };
      if (user?.role !== 'staff') summary.total_annual_budget = data.reduce((s, x) => s + (x.annual_budget || 0), 0);
      return { rows: data, summary };
    },
  },
  {
    name: 'get_inventory',
    description: 'Retrieve office & IT inventory stock and reorder thresholds. Unit cost shown to Manager/Admin only.',
    allowedRoles: ['staff', 'manager', 'admin'],
    execute(params = {}, user) {
      const cat = params.category ? String(params.category).trim().toLowerCase() : null;
      const data = SEED_INVENTORY.filter((i) => {
        if (params.low_stock_only && i.quantity > i.reorder_level) return false;
        if (cat && !i.category.toLowerCase().includes(cat)) return false;
        return true;
      })
        .sort((a, b) => a.quantity - a.reorder_level - (b.quantity - b.reorder_level))
        .map((i) =>
          user?.role === 'staff'
            ? { sku: i.sku, item_name: i.item_name, category: i.category, quantity: i.quantity, reorder_level: i.reorder_level, location: i.location }
            : i,
        );
      if (data.length === 0) return { rows: [], summary: null, message: 'No data found in inventory.' };
      return {
        rows: data,
        summary: {
          items: data.length,
          low_stock_count: data.filter((x) => x.quantity <= x.reorder_level).length,
        },
      };
    },
  },
  {
    name: 'get_emergency_contacts',
    description: 'Retrieve verified emergency contacts (fire, medical, it_outage, evacuation, security). All roles.',
    allowedRoles: ['staff', 'manager', 'admin'],
    execute(params = {}) {
      const cat = params.category ? String(params.category).trim().toLowerCase() : null;
      const data = SEED_EMERGENCY_CONTACTS.filter((c) => !cat || c.category.toLowerCase() === cat).map(({ id, ...rest }) => rest);
      if (data.length === 0) return { rows: [], summary: null, message: 'No emergency contacts found.' };
      return { rows: data, summary: { contact_count: data.length } };
    },
  },
  {
    name: 'get_incidents',
    description: 'Retrieve safety, medical, fire drill, and IT outage incident records. All roles.',
    allowedRoles: ['staff', 'manager', 'admin'],
    execute(params = {}) {
      const cat = params.category ? String(params.category).trim().toLowerCase() : null;
      const st = params.status ? String(params.status).trim().toLowerCase() : null;
      const data = SEED_INCIDENTS.filter((inc) => (!cat || inc.category === cat) && (!st || inc.status.toLowerCase() === st)).map(
        ({ id, ...rest }) => rest,
      );
      if (data.length === 0) return { rows: [], summary: null, message: 'No incident records found.' };
      return { rows: data, summary: { incident_count: data.length } };
    },
  },
  {
    name: 'get_announcements',
    description: 'Retrieve organization announcements filtered by role visibility.',
    allowedRoles: ['staff', 'manager', 'admin'],
    execute(_params = {}, user) {
      const data = SEED_ANNOUNCEMENTS.filter((a) => {
        if (user?.role === 'admin') return true;
        if (user?.role === 'manager') return a.visibility === 'all' || a.visibility === 'manager';
        return a.visibility === 'all';
      });
      if (data.length === 0) return { rows: [], summary: null, message: 'No announcements found.' };
      return { rows: data, summary: { announcement_count: data.length } };
    },
  },
  {
    name: 'get_audit_logs',
    description: 'Retrieve security audit logs of allowed & denied queries. STRICTLY Admin only.',
    allowedRoles: ['admin'],
    execute(params = {}) {
      const lim = Math.min(Math.max(Number(params.limit) || 20, 1), 50);
      const data = readJson(AUDIT_KEY, []).slice(0, lim).map(({ id, user_id, ...rest }) => rest);
      if (data.length === 0) return { rows: [], summary: null, message: 'No audit logs yet.' };
      return { rows: data, summary: { log_count: data.length } };
    },
  },
];

function executeSafeTool(toolName, params, user) {
  const tool = TOOLS.find((t) => t.name === toolName);
  if (!tool) {
    logAudit({ user, action: 'ai_tool_call', toolName, params, status: 'error', rowCount: 0 });
    return { ok: false, error: `Unknown tool "${toolName}".`, tool: toolName, params, rows: [], rowCount: 0 };
  }
  if (!hasRole(user?.role, tool.allowedRoles)) {
    logAudit({ user, action: 'ai_tool_call', toolName, params, status: 'denied', rowCount: 0 });
    return {
      ok: false,
      denied: true,
      error: `Access denied: your role (${user?.role}) does not have permission to call ${tool.name}. Required role: ${tool.allowedRoles.join(' or ')}.`,
      tool: toolName,
      params,
      rows: [],
      rowCount: 0,
    };
  }
  const result = tool.execute(params || {}, user);
  const rowCount = result.rows?.length || 0;
  logAudit({ user, action: 'ai_tool_call', toolName, params, status: rowCount === 0 ? 'empty' : 'allowed', rowCount });
  return {
    ok: true,
    empty: rowCount === 0,
    tool: toolName,
    params: params || {},
    rows: result.rows || [],
    summary: result.summary || null,
    rowCount,
    message: result.message || null,
  };
}

function detectIntentAndParams(prompt) {
  const text = String(prompt || '').toLowerCase().trim();
  const regions = ['north', 'south', 'east', 'west'];
  const regionMatch = regions.find((r) => new RegExp(`\\b${r}\\b`, 'i').test(text));
  const region = regionMatch ? regionMatch[0].toUpperCase() + regionMatch.slice(1) : undefined;

  const monthRegex =
    /(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)(?:\s*(20\d{2}))?|\b(20\d{2}-\d{2})\b/i;
  const mMatch = text.match(monthRegex);
  const month = mMatch ? normalizeMonth(mMatch[0]) : undefined;

  const deptList = ['sales', 'engineering', 'operations', 'support', 'marketing', 'finance', 'executive'];
  const deptMatch = deptList.find((d) => new RegExp(`\\b${d}\\b`, 'i').test(text));
  const department = deptMatch ? deptMatch[0].toUpperCase() + deptMatch.slice(1) : undefined;

  const qMatch = text.match(/\b(q[1-4])\b/i);
  const quarter = qMatch ? qMatch[1].toUpperCase() : undefined;

  if (/(drop table|delete from|truncate |insert into|update\s+\w+\s+set|select \* from)/i.test(text)) {
    return { blocked: true };
  }
  if (/(payroll|salary|salaries|compensation|bonus|paycheck|wages)/i.test(text)) {
    return { tool: 'get_payroll', params: department ? { department } : {} };
  }
  if (/(audit|security log|who queried|denied attempt|access log)/i.test(text)) {
    return { tool: 'get_audit_logs', params: { limit: 20 } };
  }
  if (/(emergency|fire warden|ambulance|hospital|hotline|noc|medical officer|evacuation contact|911|112)/i.test(text)) {
    let category;
    if (/(fire)/i.test(text)) category = 'fire';
    else if (/(medical|doctor|ambulance|hospital|health|injury)/i.test(text)) category = 'medical';
    else if (/(it |outage|server|network|cyber|noc)/i.test(text)) category = 'it_outage';
    else if (/(evacuat|marshal)/i.test(text)) category = 'evacuation';
    else if (/(security|gate)/i.test(text)) category = 'security';
    return { tool: 'get_emergency_contacts', params: category ? { category } : {} };
  }
  if (/(incident|drill|outage history|past outage|sprain|ups)/i.test(text)) {
    let category;
    if (/(fire)/i.test(text)) category = 'fire';
    else if (/(medical)/i.test(text)) category = 'medical';
    else if (/(it |outage|server|vpn|ups)/i.test(text)) category = 'it_outage';
    return { tool: 'get_incidents', params: category ? { category } : {} };
  }
  if (/(invoice|billing|overdue|unpaid|pending payment|receivable)/i.test(text)) {
    let status;
    if (/(overdue)/i.test(text)) status = 'Overdue';
    else if (/(pending|unpaid)/i.test(text)) status = 'Pending';
    else if (/(paid)/i.test(text)) status = 'Paid';
    return { tool: 'get_invoices', params: { ...(status ? { status } : {}), ...(month ? { month } : {}) } };
  }
  if (/(sales|revenue|deals|orders|sold|monthly report)/i.test(text)) {
    return { tool: 'get_sales', params: { ...(month ? { month } : {}), ...(region ? { region } : {}) } };
  }
  if (/(budget|spending|allocated|over budget|expense|fiscal)/i.test(text)) {
    return { tool: 'get_budget', params: { ...(quarter ? { quarter } : {}), ...(department ? { department } : {}) } };
  }
  if (/(inventory|stock|low stock|reorder|equipment|laptop|extinguisher|toner|supplies)/i.test(text)) {
    const lowStockOnly = /(low|reorder|running out|shortage|below)/i.test(text);
    return { tool: 'get_inventory', params: lowStockOnly ? { low_stock_only: true } : {} };
  }
  if (/(department|headcount|team size|org chart|division)/i.test(text)) {
    return { tool: 'get_department_summary', params: department ? { department } : {} };
  }
  if (/(employee|staff list|directory|who works|extension|colleague|team member)/i.test(text)) {
    return { tool: 'get_employees', params: department ? { department } : {} };
  }
  if (/(announcement|news|notice|office hours|memo)/i.test(text)) {
    return { tool: 'get_announcements', params: {} };
  }
  return { unknown: true };
}

function buildMarkdown(result) {
  if (!result.ok) {
    return result.denied
      ? `**Access Denied**\n\n${result.error}\n\nThis attempt has been recorded in the security audit log.`
      : `**Unable to complete query:** ${result.error}`;
  }
  if (result.empty || result.rows.length === 0) {
    return `**No data found.**\n\nI ran \`${result.tool}(${JSON.stringify(result.params)})\` and it returned **0 rows**. I will not guess or invent figures.\n\n*Tip:* Try **September–December 2026** for sales or **Q3/Q4 2026** for budgets.`;
  }
  const { tool, rows, summary } = result;
  const lines = [];
  if (tool === 'get_sales') {
    lines.push(`### Sales Report — ${summary.filter_month}`);
    lines.push(`- **Transactions:** ${summary.transactions} • **Units:** ${summary.total_units}`);
    lines.push(`- **Total Revenue:** ${fmtCurrency(summary.total_revenue)} • **Top Region:** ${summary.top_region}`);
    lines.push('');
    lines.push('| Date | Product | Region | Client | Units | Revenue |');
    lines.push('| --- | --- | --- | --- | ---: | ---: |');
    rows.forEach((r) => lines.push(`| ${r.date} | ${r.product} | ${r.region} | ${r.client} | ${r.units} | ${fmtCurrency(r.revenue)} |`));
  } else if (tool === 'get_budget') {
    lines.push(`### Budget Summary (${summary.records} items)`);
    lines.push(`- **Allocated:** ${fmtCurrency(summary.total_allocated)} • **Spent:** ${fmtCurrency(summary.total_spent)} • **Remaining:** ${fmtCurrency(summary.total_remaining)}`);
    lines.push('');
    lines.push('| Qtr | Department | Category | Allocated | Spent | Remaining | Status |');
    lines.push('| --- | --- | --- | ---: | ---: | ---: | --- |');
    rows.forEach((r) => lines.push(`| ${r.quarter} | ${r.department} | ${r.category} | ${fmtCurrency(r.allocated)} | ${fmtCurrency(r.spent)} | ${fmtCurrency(r.remaining)} | ${r.status} |`));
  } else if (tool === 'get_invoices') {
    lines.push(`### Client Invoices (${summary.invoice_count} found — ${fmtCurrency(summary.total_amount)})`);
    lines.push('');
    lines.push('| Invoice # | Client | Due Date | Amount | Status |');
    lines.push('| --- | --- | --- | ---: | --- |');
    rows.forEach((r) => lines.push(`| ${r.invoice_number} | ${r.client} | ${r.due_date} | ${fmtCurrency(r.amount)} | ${r.status} |`));
  } else if (tool === 'get_payroll') {
    lines.push(`### Confidential Payroll (Admin Only — ${fmtCurrency(summary.total_payroll)})`);
    lines.push('');
    lines.push('| Employee | Department | Base | Bonus | Total |');
    lines.push('| --- | --- | ---: | ---: | ---: |');
    rows.forEach((r) => lines.push(`| ${r.employee_name} | ${r.department} | ${fmtCurrency(r.base_salary)} | ${fmtCurrency(r.bonus)} | ${fmtCurrency(r.total_comp)} |`));
  } else if (tool === 'get_inventory') {
    lines.push(`### Inventory Status (${summary.items} item(s), ${summary.low_stock_count} low stock)`);
    lines.push('');
    lines.push('| SKU | Item | Qty | Reorder | Location |');
    lines.push('| --- | --- | ---: | ---: | --- |');
    rows.forEach((r) => lines.push(`| ${r.sku} | ${r.item_name} | ${r.quantity} | ${r.reorder_level} | ${r.location} |`));
  } else if (tool === 'get_emergency_contacts') {
    lines.push(`### Verified Emergency Contacts (${summary.contact_count})`);
    lines.push('');
    rows.forEach((r) => lines.push(`- **${r.name}** — ${r.role} • **${r.phone}** • ${r.location} (${r.availability})`));
  } else if (tool === 'get_incidents') {
    lines.push(`### Safety & IT Incidents (${summary.incident_count})`);
    lines.push('');
    rows.forEach((r) => lines.push(`- **${r.reported_date} — ${r.title}** [${r.status}]: ${r.resolution_summary}`));
  } else if (tool === 'get_employees') {
    lines.push(`### Employee Directory (${summary.employee_count})`);
    lines.push('');
    lines.push('| Name | Department | Title | Location | Ext. |');
    lines.push('| --- | --- | --- | --- | --- |');
    rows.forEach((r) => lines.push(`| ${r.name} | ${r.department} | ${r.title} | ${r.location} | ${r.extension} |`));
  } else if (tool === 'get_department_summary') {
    lines.push(`### Department Summary (${summary.departments} departments, ${summary.total_headcount} staff)`);
    lines.push('');
    rows.forEach((r) => lines.push(`- **${r.name} (${r.code})** — Lead: ${r.lead_name} • Staff: ${r.headcount}${r.annual_budget !== undefined ? ` • Budget: ${fmtCurrency(r.annual_budget)}` : ''}`));
  } else if (tool === 'get_announcements') {
    lines.push(`### Announcements (${summary.announcement_count})`);
    lines.push('');
    rows.forEach((r) => lines.push(`- **${r.title}** (${r.posted_date}) — ${r.body}`));
  } else if (tool === 'get_audit_logs') {
    lines.push(`### Security Audit Logs (${summary.log_count})`);
    lines.push('');
    rows.slice(0, 12).forEach((r) => lines.push(`- \`${r.created_at}\` **${r.user_role}** → \`${r.tool_name || r.action}\` [${r.status.toUpperCase()}, ${r.row_count} rows]`));
  }
  return lines.join('\n');
}

function canViewFile(file, user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (file.owner_id === user.id) return true;
  if (file.visibility === 'org') return true;
  return file.visibility === 'department' && file.department === user.department;
}

function canEditFile(_file, user) {
  // Every logged-in user can freely edit and organize documents, sheets,
  // presentations, and notes. RBAC remains strictly enforced on sensitive
  // database queries (sales, budgets, invoices, payroll, audit logs).
  return Boolean(user);
}

function httpError(status, message, payload = null) {
  const err = new Error(message);
  err.status = status;
  err.payload = payload;
  return err;
}

export async function handleLocalApi(path, options = {}, user = null) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const [cleanPath, queryString] = path.split('?');
  const params = new URLSearchParams(queryString || '');

  // Ensure seeded store exists
  const store = initStore();

  // AUTH
  if (cleanPath === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const found = SEED_USERS.find((u) => u.email.toLowerCase() === email && u.password === password);
    if (!found) throw httpError(401, 'Invalid email or password.');
    const { password: _, ...safeUser } = found;
    logAudit({ user: safeUser, action: 'login', status: 'allowed', rowCount: 1 });
    return { token: `local-demo-${safeUser.role}-${safeUser.id}`, user: safeUser };
  }

  if (cleanPath === '/api/auth/me') {
    if (!user) throw httpError(401, 'Not signed in.');
    return { user };
  }

  if (!user) throw httpError(401, 'Authentication required.');

  // AI STATUS
  if (cleanPath === '/api/ai/status') {
    return {
      mode: 'hardcoded',
      model: 'Built-in Tool-Calling Engine (Hardcoded Dataset)',
      tools: TOOLS.map((t) => ({ name: t.name, description: t.description, allowedRoles: t.allowedRoles, accessible: hasRole(user.role, t.allowedRoles) })),
    };
  }

  // AI ASK
  if (cleanPath === '/api/ai/ask' && method === 'POST') {
    const prompt = String(body.prompt || '').trim();
    const intent = detectIntentAndParams(prompt);
    if (intent.blocked) {
      return {
        mode: 'hardcoded',
        reply: '**Blocked for safety.**\n\nRaw SQL and write/delete statements are not allowed. Ask in plain English to run one of the approved read-only functions.',
        toolCalls: [],
        dataSets: [],
      };
    }
    if (intent.unknown) {
      return {
        mode: 'hardcoded',
        reply:
          'I did **not** find a matching safe query for that request, so I will not guess data.\n\nTry:\n- *"Make a sales report for November"*\n- *"Show Q4 budget summary"*\n- *"Show overdue invoices"*\n- *"Show low stock inventory items"*\n- *"Get fire emergency contacts"*\n- *"Show sales for January 2025"* (tests empty result)',
        toolCalls: [],
        dataSets: [],
      };
    }
    const res = executeSafeTool(intent.tool, intent.params, user);
    return {
      mode: 'hardcoded',
      reply: buildMarkdown(res),
      toolCalls: [{ tool: intent.tool, params: intent.params, ok: res.ok, denied: Boolean(res.denied), empty: Boolean(res.empty), rowCount: res.rowCount, error: res.error || null }],
      dataSets: res.ok && !res.empty ? [{ tool: intent.tool, params: intent.params, rows: res.rows, summary: res.summary }] : [],
    };
  }

  // AI REWRITE / SUMMARIZE
  if (cleanPath === '/api/ai/transform' && method === 'POST') {
    const clean = String(body.text || '').trim();
    const sentences = clean.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    if (body.action === 'summarize') {
      return {
        mode: 'hardcoded',
        result: `### Executive Summary\n\n${sentences.slice(0, 5).map((s) => `- ${s}`).join('\n')}`,
      };
    }
    return {
      mode: 'hardcoded',
      result: sentences.map((s) => s.replace(/\bvery\s+/gi, '').replace(/\bin order to\b/gi, 'to').replace(/\bdue to the fact that\b/gi, 'because')).join(' ') || clean,
    };
  }

  // DATA EXPLORER
  if (cleanPath === '/api/data/overview') {
    return {
      role: user.role,
      tools: TOOLS.map((t) => ({ name: t.name, description: t.description, allowedRoles: t.allowedRoles, accessible: hasRole(user.role, t.allowedRoles) })),
    };
  }

  if (cleanPath === '/api/data/query' && method === 'POST') {
    const res = executeSafeTool(String(body.tool || ''), body.params || {}, user);
    if (res.denied) throw httpError(403, res.error, res);
    if (!res.ok) throw httpError(400, res.error, res);
    return res;
  }

  // EMERGENCY BUNDLE
  if (cleanPath === '/api/emergency/bundle') {
    return {
      syncedAt: new Date().toISOString(),
      contacts: SEED_EMERGENCY_CONTACTS,
      incidents: SEED_INCIDENTS,
      playbooks: store.files.filter((f) => f.module === 'emergency'),
    };
  }

  // FILES LIST
  if (cleanPath === '/api/files' && method === 'GET') {
    const mod = params.get('module');
    const q = (params.get('q') || '').trim().toLowerCase();
    const files = store.files
      .filter((f) => (!mod || f.module === mod))
      .filter((f) => canViewFile(f, user))
      .filter((f) => !q || f.title.toLowerCase().includes(q) || f.template_type.toLowerCase().includes(q))
      .sort((a, b) => Number(Boolean(b.is_pinned)) - Number(Boolean(a.is_pinned)) || b.updated_at.localeCompare(a.updated_at))
      .map((f) => ({ ...f, canEdit: canEditFile(f, user) }));
    return { files };
  }

  // CREATE FILE
  if (cleanPath === '/api/files' && method === 'POST') {
    const id = nextId();
    const stamp = nowStamp();
    const newFile = {
      id,
      title: String(body.title || 'Untitled').trim().slice(0, 140),
      module: body.module,
      template_type: String(body.template_type || 'blank'),
      content: body.content || {},
      owner_id: user.id,
      owner_name: user.name,
      visibility: body.visibility || 'org',
      department: user.department,
      is_pinned: false,
      created_at: stamp,
      updated_at: stamp,
    };
    const nextFiles = [newFile, ...store.files];
    const nextVersions = [
      { id: nextId(), file_id: id, version_number: 1, content: newFile.content, saved_by: user.name, note: 'Created file', created_at: stamp },
      ...store.versions,
    ];
    writeJson(FILES_KEY, nextFiles);
    writeJson(VERSIONS_KEY, nextVersions);
    return { file: { ...newFile, canEdit: true } };
  }

  // RESTORE VERSION
  const restoreMatch = cleanPath.match(/^\/api\/files\/(\d+)\/versions\/(\d+)\/restore$/);
  if (restoreMatch && method === 'POST') {
    const fileId = Number(restoreMatch[1]);
    const versionId = Number(restoreMatch[2]);
    const existing = store.files.find((f) => f.id === fileId);
    if (!existing) throw httpError(404, 'File not found.');
    if (!canEditFile(existing, user)) throw httpError(403, 'Forbidden.');
    const ver = store.versions.find((v) => v.id === versionId && v.file_id === fileId);
    if (!ver) throw httpError(404, 'Version not found.');
    const stamp = nowStamp();
    const updated = { ...existing, content: ver.content, updated_at: stamp };
    const nextFiles = store.files.map((f) => (f.id === fileId ? updated : f));
    const maxV = Math.max(0, ...store.versions.filter((v) => v.file_id === fileId).map((v) => v.version_number));
    const nextVersions = [
      { id: nextId(), file_id: fileId, version_number: maxV + 1, content: ver.content, saved_by: user.name, note: `Restored v${ver.version_number}`, created_at: stamp },
      ...store.versions,
    ];
    writeJson(FILES_KEY, nextFiles);
    writeJson(VERSIONS_KEY, nextVersions);
    return { file: { ...updated, canEdit: true } };
  }

  // LIST VERSIONS
  const versionsMatch = cleanPath.match(/^\/api\/files\/(\d+)\/versions$/);
  if (versionsMatch && method === 'GET') {
    const fileId = Number(versionsMatch[1]);
    const vers = store.versions
      .filter((v) => v.file_id === fileId)
      .sort((a, b) => b.version_number - a.version_number)
      .map(({ content, ...rest }) => rest);
    return { versions: vers };
  }

  // GET / PUT / DELETE SINGLE FILE
  const fileMatch = cleanPath.match(/^\/api\/files\/(\d+)$/);
  if (fileMatch) {
    const fileId = Number(fileMatch[1]);
    const existing = store.files.find((f) => f.id === fileId);
    if (!existing) throw httpError(404, 'File not found.');

    if (method === 'GET') {
      if (!canViewFile(existing, user)) throw httpError(403, 'Forbidden.');
      return { file: { ...existing, canEdit: canEditFile(existing, user) } };
    }
    if (method === 'PUT') {
      if (!canEditFile(existing, user)) throw httpError(403, 'Forbidden.');
      const stamp = nowStamp();
      const updated = {
        ...existing,
        title: body.title !== undefined ? String(body.title).trim().slice(0, 140) || existing.title : existing.title,
        content: body.content !== undefined ? body.content : existing.content,
        updated_at: stamp,
      };
      writeJson(FILES_KEY, store.files.map((f) => (f.id === fileId ? updated : f)));
      if (body.content !== undefined) {
        const maxV = Math.max(0, ...store.versions.filter((v) => v.file_id === fileId).map((v) => v.version_number));
        writeJson(VERSIONS_KEY, [
          { id: nextId(), file_id: fileId, version_number: maxV + 1, content: body.content, saved_by: user.name, note: body.note || 'Saved changes', created_at: stamp },
          ...store.versions,
        ]);
      }
      return { file: { ...updated, canEdit: true } };
    }
    if (method === 'DELETE') {
      if (!canEditFile(existing, user)) throw httpError(403, 'Forbidden.');
      writeJson(FILES_KEY, store.files.filter((f) => f.id !== fileId));
      writeJson(VERSIONS_KEY, store.versions.filter((v) => v.file_id !== fileId));
      return { ok: true };
    }
  }

  throw httpError(404, `Unknown local endpoint: ${method} ${cleanPath}`);
}

export function resetHardcodedDemoData() {
  localStorage.removeItem(FILES_KEY);
  localStorage.removeItem(VERSIONS_KEY);
  localStorage.removeItem(AUDIT_KEY);
  localStorage.removeItem(NEXT_ID_KEY);
  initStore();
}
