import { db, rows, one } from './db.js';

/**
 * STRICT SAFE TOOL REGISTRY
 * -----------------------------------------------------------
 * The AI can NEVER run arbitrary SQL or access tables directly.
 * It can ONLY invoke one of the pre-written parameterized functions below.
 * Every call enforces Role-Based Access Control (RBAC) and writes an audit log.
 */

export const ROLE_HIERARCHY = {
  staff: 1,
  manager: 2,
  admin: 3,
};

export function hasRole(userRole, allowedRoles) {
  return allowedRoles.includes(userRole);
}

function logAudit({ user, action, toolName, params, status, rowCount }) {
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, user_email, user_role, action, tool_name, params_json, status, row_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      user?.id || null,
      user?.email || 'unknown',
      user?.role || 'unknown',
      action,
      toolName || null,
      JSON.stringify(params || {}),
      status,
      rowCount || 0,
    );
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}

export function normalizeMonth(input) {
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

export const TOOLS = [
  {
    name: 'get_sales',
    description:
      'Retrieve real sales transaction records and totals from the database. Filter optionally by month (YYYY-MM, e.g., "2026-11") or region (North, South, East, West). Restricted to Manager and Admin roles.',
    allowedRoles: ['manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        month: { type: 'string', description: 'Month in YYYY-MM format (e.g. 2026-11 for November 2026).' },
        region: { type: 'string', description: 'Optional region filter: North, South, East, West.' },
      },
    },
    execute(params = {}) {
      const clauses = [];
      const values = [];
      const normalizedMonth = normalizeMonth(params.month);
      if (params.month) {
        clauses.push('month = ?');
        values.push(normalizedMonth || String(params.month).trim());
      }
      if (params.region) {
        clauses.push('LOWER(region) = LOWER(?)');
        values.push(String(params.region).trim());
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const data = rows(
        db.prepare(`SELECT month, date, product, region, rep_name, client, units, revenue FROM sales ${where} ORDER BY date ASC`),
        ...values,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found in sales table for the specified filters.' };
      }
      const totalRevenue = data.reduce((sum, r) => sum + Number(r.revenue || 0), 0);
      const totalUnits = data.reduce((sum, r) => sum + Number(r.units || 0), 0);
      const byRegion = {};
      for (const r of data) {
        byRegion[r.region] = (byRegion[r.region] || 0) + Number(r.revenue || 0);
      }
      return {
        rows: data,
        summary: {
          transactions: data.length,
          total_units: totalUnits,
          total_revenue: totalRevenue,
          average_deal: Math.round(totalRevenue / data.length),
          top_region: Object.entries(byRegion).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
          by_region: byRegion,
          filter_month: normalizedMonth || params.month || 'All available',
        },
      };
    },
  },
  {
    name: 'get_budget',
    description:
      'Retrieve department budget allocations, spending, remaining funds, and status. Filter optionally by quarter (Q3, Q4) or department. Restricted to Manager and Admin roles.',
    allowedRoles: ['manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        quarter: { type: 'string', description: 'Optional quarter filter, e.g., Q4 or Q3.' },
        department: { type: 'string', description: 'Optional department name, e.g., Engineering, Sales.' },
      },
    },
    execute(params = {}) {
      const clauses = [];
      const values = [];
      if (params.quarter) {
        clauses.push('UPPER(quarter) = UPPER(?)');
        values.push(String(params.quarter).trim());
      }
      if (params.department) {
        clauses.push('LOWER(department) = LOWER(?)');
        values.push(String(params.department).trim());
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const data = rows(
        db.prepare(`SELECT fiscal_year, quarter, department, category, allocated, spent, (allocated - spent) AS remaining, status FROM budgets ${where} ORDER BY fiscal_year DESC, quarter DESC, department ASC`),
        ...values,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found in budgets table for the specified filters.' };
      }
      const totalAllocated = data.reduce((s, r) => s + Number(r.allocated), 0);
      const totalSpent = data.reduce((s, r) => s + Number(r.spent), 0);
      return {
        rows: data,
        summary: {
          records: data.length,
          total_allocated: totalAllocated,
          total_spent: totalSpent,
          total_remaining: totalAllocated - totalSpent,
          over_budget_count: data.filter((r) => Number(r.spent) > Number(r.allocated)).length,
        },
      };
    },
  },
  {
    name: 'get_invoices',
    description:
      'Retrieve client invoices with amounts, due dates, and payment status (Paid, Pending, Overdue). Filter optionally by status or month (YYYY-MM). Restricted to Manager and Admin roles.',
    allowedRoles: ['manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        status: { type: 'string', description: 'Optional status filter: Paid, Pending, or Overdue.' },
        month: { type: 'string', description: 'Optional month filter in YYYY-MM format.' },
      },
    },
    execute(params = {}) {
      const clauses = [];
      const values = [];
      if (params.status) {
        clauses.push('LOWER(status) = LOWER(?)');
        values.push(String(params.status).trim());
      }
      if (params.month) {
        clauses.push('month = ?');
        values.push(normalizeMonth(params.month) || String(params.month).trim());
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const data = rows(
        db.prepare(`SELECT invoice_number, client, issue_date, due_date, month, amount, status, items_summary FROM invoices ${where} ORDER BY issue_date DESC`),
        ...values,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found in invoices table for the specified filters.' };
      }
      const totalAmount = data.reduce((s, r) => s + Number(r.amount), 0);
      return {
        rows: data,
        summary: {
          invoice_count: data.length,
          total_amount: totalAmount,
          paid_count: data.filter((r) => r.status === 'Paid').length,
          overdue_count: data.filter((r) => r.status === 'Overdue').length,
        },
      };
    },
  },
  {
    name: 'get_payroll',
    description:
      'Retrieve confidential employee salary, bonus, and compensation payroll records. STRICTLY RESTRICTED to Admin role only.',
    allowedRoles: ['admin'],
    input_schema: {
      type: 'object',
      properties: {
        department: { type: 'string', description: 'Optional department filter.' },
      },
    },
    execute(params = {}) {
      const where = params.department ? 'WHERE LOWER(department) = LOWER(?)' : '';
      const values = params.department ? [String(params.department).trim()] : [];
      const data = rows(
        db.prepare(`SELECT employee_name, department, role_title, base_salary, bonus, (base_salary + bonus) AS total_comp, pay_period FROM payroll ${where} ORDER BY base_salary DESC`),
        ...values,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found in payroll table for the specified department.' };
      }
      const totalBase = data.reduce((s, r) => s + Number(r.base_salary), 0);
      const totalBonus = data.reduce((s, r) => s + Number(r.bonus), 0);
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
    description:
      'Retrieve the non-salary employee directory (name, department, title, location, extension). Available to all roles (email hidden from Staff if restricted).',
    allowedRoles: ['staff', 'manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        department: { type: 'string', description: 'Optional department filter.' },
      },
    },
    execute(params = {}, user) {
      const where = params.department ? 'WHERE LOWER(department) = LOWER(?)' : '';
      const values = params.department ? [String(params.department).trim()] : [];
      const cols =
        user?.role === 'staff'
          ? 'name, department, title, location, extension, status'
          : 'name, email, department, title, location, extension, status';
      const data = rows(db.prepare(`SELECT ${cols} FROM employees ${where} ORDER BY department, name`), ...values);
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found in employees directory for the specified filter.' };
      }
      return { rows: data, summary: { employee_count: data.length } };
    },
  },
  {
    name: 'get_department_summary',
    description:
      'Retrieve department headcount and lead info. Annual budget figures are included only for Manager and Admin roles.',
    allowedRoles: ['staff', 'manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        department: { type: 'string', description: 'Optional department name.' },
      },
    },
    execute(params = {}, user) {
      const where = params.department ? 'WHERE LOWER(name) = LOWER(?)' : '';
      const values = params.department ? [String(params.department).trim()] : [];
      const cols =
        user?.role === 'staff'
          ? 'name, code, lead_name, headcount'
          : 'name, code, lead_name, headcount, annual_budget';
      const data = rows(db.prepare(`SELECT ${cols} FROM departments ${where} ORDER BY name`), ...values);
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found for the specified department.' };
      }
      const totalHeadcount = data.reduce((s, r) => s + Number(r.headcount), 0);
      const summary = { departments: data.length, total_headcount: totalHeadcount };
      if (user?.role !== 'staff') {
        summary.total_annual_budget = data.reduce((s, r) => s + Number(r.annual_budget || 0), 0);
      }
      return { rows: data, summary };
    },
  },
  {
    name: 'get_inventory',
    description:
      'Retrieve office & IT inventory items, stock quantities, and locations. Can filter by low_stock_only or category. Unit cost shown to Manager/Admin only.',
    allowedRoles: ['staff', 'manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        low_stock_only: { type: 'boolean', description: 'Set true to return only items at or below reorder level.' },
        category: { type: 'string', description: 'Optional category: IT Hardware, Safety, Supplies, AV Gear.' },
      },
    },
    execute(params = {}, user) {
      const clauses = [];
      const values = [];
      if (params.low_stock_only) {
        clauses.push('quantity <= reorder_level');
      }
      if (params.category) {
        clauses.push('LOWER(category) LIKE LOWER(?)');
        values.push(`%${String(params.category).trim()}%`);
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const cols =
        user?.role === 'staff'
          ? 'sku, item_name, category, quantity, reorder_level, location'
          : 'sku, item_name, category, department, quantity, reorder_level, unit_cost, location';
      const data = rows(db.prepare(`SELECT ${cols} FROM inventory ${where} ORDER BY (quantity - reorder_level) ASC`), ...values);
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No data found in inventory for the specified filter.' };
      }
      return {
        rows: data,
        summary: {
          items: data.length,
          low_stock_count: data.filter((r) => Number(r.quantity) <= Number(r.reorder_level)).length,
        },
      };
    },
  },
  {
    name: 'get_emergency_contacts',
    description:
      'Retrieve verified emergency contacts from the database (fire, medical, it_outage, evacuation, security). Available to ALL roles.',
    allowedRoles: ['staff', 'manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Optional category: fire, medical, it_outage, evacuation, security.' },
      },
    },
    execute(params = {}) {
      const where = params.category ? 'WHERE LOWER(category) = LOWER(?)' : '';
      const values = params.category ? [String(params.category).trim()] : [];
      const data = rows(
        db.prepare(`SELECT name, role, category, phone, alt_phone, email, location, availability, priority FROM emergency_contacts ${where} ORDER BY priority ASC, category ASC`),
        ...values,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No emergency contacts found for that category.' };
      }
      return { rows: data, summary: { contact_count: data.length } };
    },
  },
  {
    name: 'get_incidents',
    description:
      'Retrieve logged safety, medical, fire drill, and IT outage incident records. Available to ALL roles.',
    allowedRoles: ['staff', 'manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: 'Optional category: fire, medical, it_outage, evacuation.' },
        status: { type: 'string', description: 'Optional status: Resolved, Monitoring, Open.' },
      },
    },
    execute(params = {}) {
      const clauses = [];
      const values = [];
      if (params.category) {
        clauses.push('LOWER(category) = LOWER(?)');
        values.push(String(params.category).trim());
      }
      if (params.status) {
        clauses.push('LOWER(status) = LOWER(?)');
        values.push(String(params.status).trim());
      }
      const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
      const data = rows(
        db.prepare(`SELECT title, category, severity, reported_date, location, status, resolution_summary FROM incidents ${where} ORDER BY reported_date DESC`),
        ...values,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No incident records found for the specified filter.' };
      }
      return { rows: data, summary: { incident_count: data.length } };
    },
  },
  {
    name: 'get_announcements',
    description:
      'Retrieve official organization announcements filtered strictly by the current user role visibility.',
    allowedRoles: ['staff', 'manager', 'admin'],
    input_schema: {
      type: 'object',
      properties: {},
    },
    execute(_params = {}, user) {
      let where = "WHERE visibility = 'all'";
      if (user?.role === 'manager') where = "WHERE visibility IN ('all', 'manager')";
      if (user?.role === 'admin') where = '';
      const data = rows(
        db.prepare(`SELECT title, body, department, author, posted_date, visibility FROM announcements ${where} ORDER BY posted_date DESC`),
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No announcements found.' };
      }
      return { rows: data, summary: { announcement_count: data.length } };
    },
  },
  {
    name: 'get_audit_logs',
    description:
      'Retrieve AI tool-calling security audit logs (who queried what, allowed vs denied). STRICTLY RESTRICTED to Admin role only.',
    allowedRoles: ['admin'],
    input_schema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Number of recent logs to return (default 20, max 50).' },
      },
    },
    execute(params = {}) {
      const lim = Math.min(Math.max(Number(params.limit) || 20, 1), 50);
      const data = rows(
        db.prepare(`SELECT user_email, user_role, action, tool_name, params_json, status, row_count, created_at FROM audit_logs ORDER BY id DESC LIMIT ?`),
        lim,
      );
      if (data.length === 0) {
        return { rows: [], summary: null, message: 'No audit logs found yet.' };
      }
      return { rows: data, summary: { log_count: data.length } };
    },
  },
];

export function getClaudeToolDefinitions() {
  return TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.input_schema,
  }));
}

export function getToolCatalogForUser(role) {
  return TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    allowedRoles: t.allowedRoles,
    accessible: hasRole(role, t.allowedRoles),
  }));
}

export function executeSafeTool(toolName, params, user) {
  const tool = TOOLS.find((t) => t.name === toolName);
  if (!tool) {
    logAudit({ user, action: 'ai_tool_call', toolName, params, status: 'error', rowCount: 0 });
    return {
      ok: false,
      error: `Unknown tool "${toolName}". The AI can only execute pre-approved database functions.`,
      tool: toolName,
      params,
      rows: [],
      rowCount: 0,
    };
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

  try {
    const result = tool.execute(params || {}, user);
    const rowCount = result.rows ? result.rows.length : 0;
    logAudit({
      user,
      action: 'ai_tool_call',
      toolName,
      params,
      status: rowCount === 0 ? 'empty' : 'allowed',
      rowCount,
    });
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
  } catch (err) {
    logAudit({ user, action: 'ai_tool_call', toolName, params, status: 'error', rowCount: 0 });
    return {
      ok: false,
      error: `Database query failed safely: ${err.message}`,
      tool: toolName,
      params,
      rows: [],
      rowCount: 0,
    };
  }
}

export function getOrgOverviewCounts(user) {
  const counts = {
    emergency_contacts: one(db.prepare('SELECT COUNT(*) AS c FROM emergency_contacts')).c,
    incidents: one(db.prepare('SELECT COUNT(*) AS c FROM incidents')).c,
    inventory: one(db.prepare('SELECT COUNT(*) AS c FROM inventory')).c,
    employees: one(db.prepare('SELECT COUNT(*) AS c FROM employees')).c,
    departments: one(db.prepare('SELECT COUNT(*) AS c FROM departments')).c,
  };
  if (hasRole(user.role, ['manager', 'admin'])) {
    counts.sales = one(db.prepare('SELECT COUNT(*) AS c FROM sales')).c;
    counts.budgets = one(db.prepare('SELECT COUNT(*) AS c FROM budgets')).c;
    counts.invoices = one(db.prepare('SELECT COUNT(*) AS c FROM invoices')).c;
  }
  if (hasRole(user.role, ['admin'])) {
    counts.payroll = one(db.prepare('SELECT COUNT(*) AS c FROM payroll')).c;
    counts.audit_logs = one(db.prepare('SELECT COUNT(*) AS c FROM audit_logs')).c;
  }
  return counts;
}
