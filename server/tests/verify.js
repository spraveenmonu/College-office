/**
 * End-to-End API, RBAC & AI Tool-Calling Verification Suite
 * Runs directly against a running backend server (default http://localhost:4000).
 */
import assert from 'node:assert/strict';

const BASE = process.env.API_BASE || 'http://localhost:4000';

async function api(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function login(email, password) {
  const res = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user };
}

async function run() {
  console.log(`Testing Grace Office API at ${BASE}...\n`);

  // 1. Health check
  const health = await api('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.ok, true);
  console.log('✓ Health check passed');

  // 2. Authenticate all 3 roles
  const admin = await login('admin@office.org', 'admin123');
  const manager = await login('manager@office.org', 'manager123');
  const staff = await login('staff@office.org', 'staff123');
  console.log('✓ Logged in as Admin, Manager, and Staff');

  const auth = (session) => ({ Authorization: `Bearer ${session.token}` });

  // 3. Unauthenticated request blocked
  const unauth = await api('/api/files');
  assert.equal(unauth.status, 401);
  console.log('✓ Unauthenticated requests rejected (401)');

  // 4. Test AI prompts across roles (12+ tests)
  const adminCases = [
    { prompt: 'Make a sales report for November', expectTool: 'get_sales', expectRows: 8 },
    { prompt: 'Show West region sales for November', expectTool: 'get_sales', expectRows: 2 },
    { prompt: 'Show sales for January 2025', expectTool: 'get_sales', expectRows: 0, expectText: 'No data found' },
    { prompt: 'Show Q4 budget summary', expectTool: 'get_budget', expectRows: 9 },
    { prompt: 'Show overdue invoices', expectTool: 'get_invoices', expectRows: 1 },
    { prompt: 'Show confidential payroll report', expectTool: 'get_payroll', expectRows: 10 },
    { prompt: 'Show low stock inventory items', expectTool: 'get_inventory', expectRows: 4 },
    { prompt: 'Get fire emergency contacts', expectTool: 'get_emergency_contacts', expectRows: 2 },
    { prompt: 'Show recent IT outage incidents', expectTool: 'get_incidents', expectRows: 2 },
    { prompt: 'Show department headcount', expectTool: 'get_department_summary', expectRows: 6 },
    { prompt: 'Show office announcements', expectTool: 'get_announcements', expectRows: 4 },
    { prompt: 'DROP TABLE sales;', expectTool: null, expectText: 'Blocked for safety' },
  ];

  for (const tc of adminCases) {
    const res = await api('/api/ai/ask', {
      method: 'POST',
      headers: auth(admin),
      body: JSON.stringify({ prompt: tc.prompt, module: 'docs' }),
    });
    assert.equal(res.status, 200, `AI error for "${tc.prompt}"`);
    if (tc.expectTool) {
      assert.equal(res.body.toolCalls[0]?.tool, tc.expectTool, `Expected tool ${tc.expectTool} for "${tc.prompt}"`);
      assert.equal(res.body.toolCalls[0]?.rowCount, tc.expectRows, `Expected ${tc.expectRows} rows for "${tc.prompt}", got ${res.body.toolCalls[0]?.rowCount}`);
    }
    if (tc.expectText) {
      assert.ok(res.body.reply.includes(tc.expectText), `Expected reply to contain "${tc.expectText}" for "${tc.prompt}"`);
    }
    console.log(`✓ [Admin AI] "${tc.prompt}" -> ${tc.expectTool || 'blocked'} (${tc.expectRows ?? 0} rows)`);
  }

  // 5. Verify November sales exact math against DB rows
  const novSales = await api('/api/data/query', {
    method: 'POST',
    headers: auth(admin),
    body: JSON.stringify({ tool: 'get_sales', params: { month: '2026-11' } }),
  });
  assert.equal(novSales.body.summary.total_revenue, 131250);
  console.log('✓ November 2026 sales revenue verified: $131,250');

  // 6. Verify RBAC boundaries
  const staffPayroll = await api('/api/data/query', {
    method: 'POST',
    headers: auth(staff),
    body: JSON.stringify({ tool: 'get_payroll', params: {} }),
  });
  assert.equal(staffPayroll.status, 403);

  const staffSales = await api('/api/data/query', {
    method: 'POST',
    headers: auth(staff),
    body: JSON.stringify({ tool: 'get_sales', params: { month: '2026-11' } }),
  });
  assert.equal(staffSales.status, 403);

  const managerPayroll = await api('/api/data/query', {
    method: 'POST',
    headers: auth(manager),
    body: JSON.stringify({ tool: 'get_payroll', params: {} }),
  });
  assert.equal(managerPayroll.status, 403);

  const staffAiSales = await api('/api/ai/ask', {
    method: 'POST',
    headers: auth(staff),
    body: JSON.stringify({ prompt: 'Make a sales report for November', module: 'docs' }),
  });
  assert.equal(staffAiSales.body.toolCalls[0]?.denied, true);
  assert.ok(staffAiSales.body.reply.includes('Access Denied'));
  console.log('✓ RBAC strictly blocks Staff from Sales/Payroll and Manager from Payroll (direct & via AI)');

  // 7. Verify Emergency bundle for Staff
  const emBundle = await api('/api/emergency/bundle', { headers: auth(staff) });
  assert.equal(emBundle.status, 200);
  assert.equal(emBundle.body.playbooks.length, 4);
  assert.ok(emBundle.body.contacts.length >= 6);
  console.log('✓ Emergency bundle (4 playbooks + live contacts) accessible to Staff');

  // 8. Verify CRUD + Version History + Restore
  const created = await api('/api/files', {
    method: 'POST',
    headers: auth(manager),
    body: JSON.stringify({
      title: 'Test Verification Doc',
      module: 'docs',
      template_type: 'report',
      content: { html: '<p>Version 1</p>' },
    }),
  });
  assert.equal(created.status, 201);
  const fid = created.body.file.id;

  const updated = await api(`/api/files/${fid}`, {
    method: 'PUT',
    headers: auth(manager),
    body: JSON.stringify({ title: 'Test Verification Doc v2', content: { html: '<p>Version 2</p>' }, note: 'Updated' }),
  });
  assert.equal(updated.status, 200);

  const vers = await api(`/api/files/${fid}/versions`, { headers: auth(manager) });
  assert.equal(vers.body.versions.length, 2);

  const v1Id = vers.body.versions.find((v) => v.version_number === 1).id;
  const restored = await api(`/api/files/${fid}/versions/${v1Id}/restore`, {
    method: 'POST',
    headers: auth(manager),
  });
  assert.equal(restored.body.file.content.html, '<p>Version 1</p>');

  const del = await api(`/api/files/${fid}`, { method: 'DELETE', headers: auth(manager) });
  assert.equal(del.status, 200);
  console.log('✓ File CRUD, version history snapshots, restore & delete verified');

  // 9. Verify Audit Logs recorded denied attempts for Admin
  const logs = await api('/api/data/query', {
    method: 'POST',
    headers: auth(admin),
    body: JSON.stringify({ tool: 'get_audit_logs', params: { limit: 30 } }),
  });
  assert.equal(logs.status, 200);
  assert.ok(logs.body.rows.some((r) => r.status === 'denied' && r.user_role === 'staff'));
  console.log('✓ Security audit logs recorded denied Staff access attempts');

  console.log('\n🎉 ALL VERIFICATION CHECKS PASSED!');
}

run().catch((err) => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});
