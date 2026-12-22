import { config } from './config.js';
import { executeSafeTool, getClaudeToolDefinitions, normalizeMonth } from './tools.js';

const SYSTEM_PROMPT = `You are Grace Office, a strict, accurate office assistant embedded in an organization's workspace (Docs, Sheets, Slides, Emergency Notes).

CRITICAL SECURITY & TRUTHFULNESS RULES:
1. NEVER guess, estimate, or invent any database numbers, dates, names, phone numbers, sales, budgets, or salaries.
2. ALWAYS call one of the provided read-only database tools to fetch real rows before answering a data question.
3. If a tool returns 0 rows or "empty", explicitly respond with "No data found" for that request and suggest available filters if helpful.
4. If a tool returns "Access denied", explain clearly that the current user's role lacks permission to view that data — do NOT try to bypass or speculate about the hidden values.
5. Keep answers concise, structured with crisp markdown bullets/tables, and ready to drop into a Doc, Sheet, or Slide.`;

function fmtCurrency(n) {
  return '$' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function buildMarkdownFromToolResult(result, promptContext = '') {
  if (!result.ok) {
    return result.denied
      ? `**Access Denied**\n\n${result.error}\n\nThis attempt has been recorded in the security audit log.`
      : `**Unable to complete query:** ${result.error}`;
  }
  if (result.empty || result.rows.length === 0) {
    return `**No data found.**\n\nI ran \`${result.tool}(${JSON.stringify(result.params)})\` against the database and it returned **0 rows**. I will not guess or invent figures.\n\n*Tip:* Try checking available periods such as **September–December 2026** for sales, **Q3/Q4 2026** for budgets, or remove a filter to view all records.`;
  }

  const { tool, rows, summary } = result;
  const lines = [];

  if (tool === 'get_sales') {
    const label = summary.filter_month || 'All Periods';
    lines.push(`### Sales Report — ${label}`);
    lines.push(`Found **${summary.transactions}** real transaction(s) in the database:`);
    lines.push(`- **Total Revenue:** ${fmtCurrency(summary.total_revenue)}`);
    lines.push(`- **Total Units Sold:** ${summary.total_units}`);
    lines.push(`- **Average Deal Size:** ${fmtCurrency(summary.average_deal)}`);
    lines.push(`- **Top Region:** ${summary.top_region}`);
    lines.push('');
    lines.push('| Date | Product | Region | Client | Units | Revenue |');
    lines.push('| --- | --- | --- | --- | ---: | ---: |');
    rows.forEach((r) => {
      lines.push(`| ${r.date} | ${r.product} | ${r.region} | ${r.client} | ${r.units} | ${fmtCurrency(r.revenue)} |`);
    });
  } else if (tool === 'get_budget') {
    lines.push(`### Budget Summary (${summary.records} line items)`);
    lines.push(`- **Total Allocated:** ${fmtCurrency(summary.total_allocated)}`);
    lines.push(`- **Total Spent:** ${fmtCurrency(summary.total_spent)}`);
    lines.push(`- **Remaining:** ${fmtCurrency(summary.total_remaining)}`);
    lines.push(`- **Over-Budget Lines:** ${summary.over_budget_count}`);
    lines.push('');
    lines.push('| Quarter | Department | Category | Allocated | Spent | Remaining | Status |');
    lines.push('| --- | --- | --- | ---: | ---: | ---: | --- |');
    rows.forEach((r) => {
      lines.push(`| ${r.quarter} ${r.fiscal_year} | ${r.department} | ${r.category} | ${fmtCurrency(r.allocated)} | ${fmtCurrency(r.spent)} | ${fmtCurrency(r.remaining)} | ${r.status} |`);
    });
  } else if (tool === 'get_invoices') {
    lines.push(`### Client Invoices (${summary.invoice_count} found)`);
    lines.push(`- **Total Amount:** ${fmtCurrency(summary.total_amount)} (${summary.paid_count} Paid, ${summary.overdue_count} Overdue)`);
    lines.push('');
    lines.push('| Invoice # | Client | Due Date | Amount | Status |');
    lines.push('| --- | --- | --- | ---: | --- |');
    rows.forEach((r) => {
      lines.push(`| ${r.invoice_number} | ${r.client} | ${r.due_date} | ${fmtCurrency(r.amount)} | ${r.status} |`);
    });
  } else if (tool === 'get_payroll') {
    lines.push(`### Confidential Payroll Report (Admin Only)`);
    lines.push(`- **Employees:** ${summary.employees}`);
    lines.push(`- **Total Base Salary:** ${fmtCurrency(summary.total_base_salary)}`);
    lines.push(`- **Total Bonuses:** ${fmtCurrency(summary.total_bonus)}`);
    lines.push(`- **Total Payroll:** ${fmtCurrency(summary.total_payroll)}`);
    lines.push('');
    lines.push('| Employee | Department | Role | Base | Bonus | Total |');
    lines.push('| --- | --- | --- | ---: | ---: | ---: |');
    rows.forEach((r) => {
      lines.push(`| ${r.employee_name} | ${r.department} | ${r.role_title} | ${fmtCurrency(r.base_salary)} | ${fmtCurrency(r.bonus)} | ${fmtCurrency(r.total_comp)} |`);
    });
  } else if (tool === 'get_inventory') {
    lines.push(`### Inventory Status (${summary.items} item(s), ${summary.low_stock_count} low stock)`);
    lines.push('');
    lines.push('| SKU | Item | Category | Qty | Reorder | Location |');
    lines.push('| --- | --- | --- | ---: | ---: | --- |');
    rows.forEach((r) => {
      lines.push(`| ${r.sku} | ${r.item_name} | ${r.category} | ${r.quantity} | ${r.reorder_level} | ${r.location} |`);
    });
  } else if (tool === 'get_emergency_contacts') {
    lines.push(`### Verified Emergency Contacts (${summary.contact_count})`);
    lines.push('');
    rows.forEach((r) => {
      lines.push(`- **${r.name}** — ${r.role} (${r.category.toUpperCase()}) • Phone: **${r.phone}**${r.alt_phone ? ` / ${r.alt_phone}` : ''} • ${r.location} (${r.availability})`);
    });
  } else if (tool === 'get_incidents') {
    lines.push(`### Safety & IT Incidents (${summary.incident_count})`);
    lines.push('');
    rows.forEach((r) => {
      lines.push(`- **${r.reported_date} — ${r.title}** [${r.severity.toUpperCase()} / ${r.status}]: ${r.resolution_summary}`);
    });
  } else if (tool === 'get_employees') {
    lines.push(`### Employee Directory (${summary.employee_count})`);
    lines.push('');
    lines.push('| Name | Department | Title | Location | Ext. |');
    lines.push('| --- | --- | --- | --- | --- |');
    rows.forEach((r) => {
      lines.push(`| ${r.name} | ${r.department} | ${r.title} | ${r.location} | ${r.extension} |`);
    });
  } else if (tool === 'get_department_summary') {
    lines.push(`### Department Summary (${summary.departments} departments, ${summary.total_headcount} staff)`);
    if (summary.total_annual_budget !== undefined) {
      lines.push(`- **Total Annual Budget:** ${fmtCurrency(summary.total_annual_budget)}`);
    }
    lines.push('');
    rows.forEach((r) => {
      const budgetPart = r.annual_budget !== undefined ? ` • Budget: ${fmtCurrency(r.annual_budget)}` : '';
      lines.push(`- **${r.name} (${r.code})** — Lead: ${r.lead_name} • Headcount: ${r.headcount}${budgetPart}`);
    });
  } else if (tool === 'get_announcements') {
    lines.push(`### Announcements (${summary.announcement_count})`);
    lines.push('');
    rows.forEach((r) => {
      lines.push(`- **${r.title}** (${r.posted_date}, ${r.department}) — ${r.body}`);
    });
  } else if (tool === 'get_audit_logs') {
    lines.push(`### Security Audit Logs (${summary.log_count} recent events)`);
    lines.push('');
    rows.slice(0, 12).forEach((r) => {
      lines.push(`- \`${r.created_at}\` **${r.user_role}** (${r.user_email}) → \`${r.tool_name || r.action}\` [${r.status.toUpperCase()}, ${r.row_count} rows]`);
    });
  } else {
    lines.push(`Found **${rows.length}** row(s) from \`${tool}\`.`);
  }

  if (promptContext && (promptContext.includes('slide') || promptContext.includes('deck') || promptContext.includes('presentation'))) {
    lines.push('');
    lines.push('*Ready to build a deck? Click **"Create Slides"** below to turn these verified rows into a presentation.*');
  }
  return lines.join('\n');
}

function detectIntentAndParams(prompt) {
  const text = String(prompt || '').toLowerCase().trim();

  // Extract region if present
  const regions = ['north', 'south', 'east', 'west'];
  const regionMatch = regions.find((r) => new RegExp(`\\b${r}\\b`, 'i').test(text));
  const region = regionMatch ? regionMatch[0].toUpperCase() + regionMatch.slice(1) : undefined;

  // Extract month if present
  const monthRegex =
    /(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)(?:\s*(20\d{2}))?|\b(20\d{2}-\d{2})\b/i;
  const mMatch = text.match(monthRegex);
  const month = mMatch ? normalizeMonth(mMatch[0]) : undefined;

  // Extract department if present
  const deptList = ['sales', 'engineering', 'operations', 'support', 'marketing', 'finance', 'executive'];
  const deptMatch = deptList.find((d) => new RegExp(`\\b${d}\\b`, 'i').test(text));
  const department = deptMatch ? deptMatch[0].toUpperCase() + deptMatch.slice(1) : undefined;

  // Quarter
  const qMatch = text.match(/\b(q[1-4])\b/i);
  const quarter = qMatch ? qMatch[1].toUpperCase() : undefined;

  // Block raw SQL / dangerous requests clearly without executing them
  if (/(drop table|delete from|truncate |insert into|update\s+\w+\s+set|select \* from)/i.test(text)) {
    return { blocked: true };
  }

  // Payroll / salaries (Admin only)
  if (/(payroll|salary|salaries|compensation|bonus|paycheck|wages)/i.test(text)) {
    return { tool: 'get_payroll', params: department ? { department } : {} };
  }

  // Audit logs (Admin only)
  if (/(audit|security log|who queried|denied attempt|access log)/i.test(text)) {
    return { tool: 'get_audit_logs', params: { limit: 20 } };
  }

  // Emergency contacts
  if (/(emergency|fire warden|ambulance|hospital|hotline|noc|medical officer|contact.*emergency|evacuation contact|911|112)/i.test(text)) {
    let category;
    if (/(fire)/i.test(text)) category = 'fire';
    else if (/(medical|doctor|ambulance|hospital|health|injury)/i.test(text)) category = 'medical';
    else if (/(it |outage|server|network|cyber|noc)/i.test(text)) category = 'it_outage';
    else if (/(evacuat|marshal)/i.test(text)) category = 'evacuation';
    else if (/(security|gate)/i.test(text)) category = 'security';
    return { tool: 'get_emergency_contacts', params: category ? { category } : {} };
  }

  // Incidents
  if (/(incident|drill|outage history|past outage|sprain|ups)/i.test(text)) {
    let category;
    if (/(fire)/i.test(text)) category = 'fire';
    else if (/(medical)/i.test(text)) category = 'medical';
    else if (/(it |outage|server|vpn|ups)/i.test(text)) category = 'it_outage';
    let status;
    if (/(open)/i.test(text)) status = 'Open';
    else if (/(monitoring)/i.test(text)) status = 'Monitoring';
    else if (/(resolved)/i.test(text)) status = 'Resolved';
    return { tool: 'get_incidents', params: { ...(category ? { category } : {}), ...(status ? { status } : {}) } };
  }

  // Invoices
  if (/(invoice|billing|overdue|unpaid|pending payment|receivable)/i.test(text)) {
    let status;
    if (/(overdue)/i.test(text)) status = 'Overdue';
    else if (/(pending|unpaid)/i.test(text)) status = 'Pending';
    else if (/(paid)/i.test(text)) status = 'Paid';
    return { tool: 'get_invoices', params: { ...(status ? { status } : {}), ...(month ? { month } : {}) } };
  }

  // Sales
  if (/(sales|revenue|deals|orders|sold|monthly report)/i.test(text)) {
    return { tool: 'get_sales', params: { ...(month ? { month } : {}), ...(region ? { region } : {}) } };
  }

  // Budget
  if (/(budget|spending|allocated|over budget|expense|fiscal)/i.test(text)) {
    return { tool: 'get_budget', params: { ...(quarter ? { quarter } : {}), ...(department ? { department } : {}) } };
  }

  // Inventory
  if (/(inventory|stock|low stock|reorder|equipment|laptop|extinguisher|toner|supplies)/i.test(text)) {
    const lowStockOnly = /(low|reorder|running out|shortage|below)/i.test(text);
    let category;
    if (/(it |hardware|laptop|monitor|switch)/i.test(text)) category = 'IT Hardware';
    else if (/(safety|fire|first aid|aed)/i.test(text)) category = 'Safety';
    else if (/(suppl|paper|toner|badge)/i.test(text)) category = 'Supplies';
    else if (/(av |webcam|conference)/i.test(text)) category = 'AV Gear';
    return { tool: 'get_inventory', params: { ...(lowStockOnly ? { low_stock_only: true } : {}), ...(category ? { category } : {}) } };
  }

  // Departments
  if (/(department|headcount|team size|org chart|division)/i.test(text)) {
    return { tool: 'get_department_summary', params: department ? { department } : {} };
  }

  // Employees
  if (/(employee|staff list|directory|who works|extension|colleague|team member)/i.test(text)) {
    return { tool: 'get_employees', params: department ? { department } : {} };
  }

  // Announcements
  if (/(announcement|news|notice|office hours|memo)/i.test(text)) {
    return { tool: 'get_announcements', params: {} };
  }

  // Unknown intent -> explicitly refuse to guess!
  return { unknown: true };
}

async function runClaudeToolLoop({ prompt, user, moduleName }) {
  const endpoint = 'https://api.anthropic.com/v1/messages';
  const tools = getClaudeToolDefinitions();
  const toolCalls = [];
  const dataSets = [];

  const messages = [
    {
      role: 'user',
      content: `Active module: ${moduleName || 'docs'}. Logged-in user role: ${user.role} (${user.name}, ${user.department}).\n\nUser request: ${prompt}`,
    },
  ];

  for (let step = 0; step < 4; step++) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.anthropicApiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.claudeModel,
        max_tokens: 1400,
        system: SYSTEM_PROMPT,
        tools,
        messages,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Claude API HTTP ${response.status}: ${errBody.slice(0, 200)}`);
    }

    const data = await response.json();
    const content = data.content || [];
    const toolUses = content.filter((b) => b.type === 'tool_use');

    if (toolUses.length === 0) {
      const finalText = content
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('\n')
        .trim();
      return {
        mode: 'claude',
        model: config.claudeModel,
        reply: finalText || 'No data found.',
        toolCalls,
        dataSets,
      };
    }

    messages.push({ role: 'assistant', content });
    const toolResults = [];

    for (const call of toolUses) {
      const res = executeSafeTool(call.name, call.input || {}, user);
      toolCalls.push({
        tool: call.name,
        params: call.input || {},
        ok: res.ok,
        denied: Boolean(res.denied),
        empty: Boolean(res.empty),
        rowCount: res.rowCount,
        error: res.error || null,
      });
      if (res.ok && !res.empty) {
        dataSets.push({
          tool: call.name,
          params: call.input || {},
          rows: res.rows,
          summary: res.summary,
        });
      }
      toolResults.push({
        type: 'tool_result',
        tool_use_id: call.id,
        content: JSON.stringify(
          res.ok
            ? { rows: res.rows, summary: res.summary, message: res.message || undefined }
            : { error: res.error, denied: Boolean(res.denied) },
        ),
        is_error: !res.ok,
      });
    }

    messages.push({ role: 'user', content: toolResults });
  }

  return {
    mode: 'claude',
    model: config.claudeModel,
    reply: 'Reached tool-calling step limit without a final summary. Please try a narrower query.',
    toolCalls,
    dataSets,
  };
}

export async function askDatabaseAI({ prompt, user, moduleName }) {
  const cleanPrompt = String(prompt || '').trim();
  if (!cleanPrompt) {
    return {
      mode: config.anthropicApiKey ? 'claude' : 'local',
      reply: 'Please enter a question — for example: *"Make a sales report for November"*.',
      toolCalls: [],
      dataSets: [],
    };
  }

  // If Claude API key is configured, run real Anthropic tool-use loop
  if (config.anthropicApiKey) {
    try {
      return await runClaudeToolLoop({ prompt: cleanPrompt, user, moduleName });
    } catch (err) {
      console.warn('Claude API call failed, falling back to Local Tool-Calling Engine:', err.message);
      const fallback = runLocalToolEngine({ prompt: cleanPrompt, user });
      return {
        ...fallback,
        warning: `Claude API unavailable (${err.message}); used Local Tool-Calling Engine instead.`,
      };
    }
  }

  return runLocalToolEngine({ prompt: cleanPrompt, user });
}

function runLocalToolEngine({ prompt, user }) {
  const intent = detectIntentAndParams(prompt);

  if (intent.blocked) {
    return {
      mode: 'local',
      reply:
        '**Blocked for safety.**\n\nRaw SQL and write/delete statements are not allowed. Ask in plain English and I will call one of the approved read-only database functions.',
      toolCalls: [],
      dataSets: [],
    };
  }

  if (intent.unknown) {
    return {
      mode: 'local',
      reply: [
        'I did **not** find a matching safe database query for that request, so I will not guess data.',
        '',
        'Try asking about:',
        '- **Sales** (e.g., *"Make a sales report for November"*, *"West region sales"*, or *"Sales for January 2025"* to test empty results)',
        '- **Budgets** (e.g., *"Show Q4 budget summary"*, *"Engineering budget"*)',
        '- **Invoices** (e.g., *"Show overdue invoices"*)',
        '- **Inventory** (e.g., *"Show low stock items"*)',
        '- **Employees / Departments** (e.g., *"Show department headcount"*, *"Sales team directory"*)',
        '- **Emergency Contacts / Incidents** (e.g., *"Get fire emergency contacts"*, *"Recent IT outage incidents"*)',
        '- **Payroll / Audit Logs** *(Admin role only)*',
      ].join('\n'),
      toolCalls: [],
      dataSets: [],
    };
  }

  const res = executeSafeTool(intent.tool, intent.params, user);
  const toolCalls = [
    {
      tool: intent.tool,
      params: intent.params,
      ok: res.ok,
      denied: Boolean(res.denied),
      empty: Boolean(res.empty),
      rowCount: res.rowCount,
      error: res.error || null,
    },
  ];
  const dataSets =
    res.ok && !res.empty
      ? [{ tool: intent.tool, params: intent.params, rows: res.rows, summary: res.summary }]
      : [];

  return {
    mode: 'local',
    reply: buildMarkdownFromToolResult(res, prompt.toLowerCase()),
    toolCalls,
    dataSets,
  };
}

export async function transformTextWithAI({ text, action }) {
  const clean = String(text || '').trim();
  if (!clean) return { mode: 'local', result: 'No document text provided.' };

  if (config.anthropicApiKey) {
    try {
      const instruction =
        action === 'summarize'
          ? 'Summarize the following text into 3-5 crisp executive bullet points. Do NOT invent any new facts or numbers.'
          : 'Rewrite the following text to be clearer, more concise, and professionally toned. Preserve every number and fact exactly.';
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': config.anthropicApiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: config.claudeModel,
          max_tokens: 800,
          messages: [{ role: 'user', content: `${instruction}\n\n${clean}` }],
        }),
      });
      if (response.ok) {
        const data = await response.json();
        const out = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
        if (out) return { mode: 'claude', result: out };
      }
    } catch {
      // fall through to local transform
    }
  }

  // Deterministic local fallback preserving all exact facts
  const sentences = clean
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (action === 'summarize') {
    const keyPoints = sentences.slice(0, 5).map((s) => `- ${s}`);
    return {
      mode: 'local',
      result: `### Executive Summary\n\n${keyPoints.length ? keyPoints.join('\n') : `- ${clean.slice(0, 260)}`}`,
    };
  }

  const polished = sentences
    .map((s) =>
      s
        .replace(/\bvery\s+/gi, '')
        .replace(/\bbasically\s+/gi, '')
        .replace(/\bkind of\s+/gi, '')
        .replace(/\bin order to\b/gi, 'to')
        .replace(/\bdue to the fact that\b/gi, 'because'),
    )
    .join(' ');
  return {
    mode: 'local',
    result: polished || clean,
  };
}
