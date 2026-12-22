import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
import { hashPassword } from './auth.js';

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

export const db = new DatabaseSync(config.dbPath);

// Convert SQLite null-prototype rows to plain JS objects
export function rows(stmt, ...params) {
  return stmt.all(...params).map((r) => ({ ...r }));
}

export function one(stmt, ...params) {
  const r = stmt.get(...params);
  return r ? { ...r } : null;
}

export function initDatabase() {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'staff')),
      department TEXT NOT NULL,
      title TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      code TEXT NOT NULL,
      lead_name TEXT NOT NULL,
      headcount INTEGER NOT NULL,
      annual_budget REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      month TEXT NOT NULL,
      date TEXT NOT NULL,
      department TEXT NOT NULL,
      product TEXT NOT NULL,
      region TEXT NOT NULL,
      rep_name TEXT NOT NULL,
      units INTEGER NOT NULL,
      revenue REAL NOT NULL,
      client TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fiscal_year INTEGER NOT NULL,
      quarter TEXT NOT NULL,
      department TEXT NOT NULL,
      category TEXT NOT NULL,
      allocated REAL NOT NULL,
      spent REAL NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payroll (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_name TEXT NOT NULL,
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      role_title TEXT NOT NULL,
      base_salary REAL NOT NULL,
      bonus REAL NOT NULL,
      pay_period TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      title TEXT NOT NULL,
      location TEXT NOT NULL,
      extension TEXT NOT NULL,
      status TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      item_name TEXT NOT NULL,
      category TEXT NOT NULL,
      department TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      reorder_level INTEGER NOT NULL,
      unit_cost REAL NOT NULL,
      location TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT UNIQUE NOT NULL,
      client TEXT NOT NULL,
      issue_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      month TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      department TEXT NOT NULL,
      items_summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      reported_date TEXT NOT NULL,
      location TEXT NOT NULL,
      status TEXT NOT NULL,
      resolution_summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS emergency_contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      category TEXT NOT NULL,
      phone TEXT NOT NULL,
      alt_phone TEXT,
      email TEXT NOT NULL,
      location TEXT NOT NULL,
      availability TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      department TEXT NOT NULL,
      author TEXT NOT NULL,
      posted_date TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'all' CHECK (visibility IN ('all', 'manager', 'admin'))
    );

    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      module TEXT NOT NULL CHECK (module IN ('docs', 'sheets', 'slides', 'emergency')),
      template_type TEXT NOT NULL,
      content_json TEXT NOT NULL,
      owner_id INTEGER NOT NULL,
      owner_name TEXT NOT NULL,
      visibility TEXT NOT NULL DEFAULT 'org' CHECK (visibility IN ('private', 'department', 'org')),
      department TEXT NOT NULL,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS file_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      file_id INTEGER NOT NULL,
      version_number INTEGER NOT NULL,
      content_json TEXT NOT NULL,
      saved_by TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_email TEXT NOT NULL,
      user_role TEXT NOT NULL,
      action TEXT NOT NULL,
      tool_name TEXT,
      params_json TEXT,
      status TEXT NOT NULL,
      row_count INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  const userCount = one(db.prepare('SELECT COUNT(*) AS count FROM users')).count;
  if (userCount === 0) {
    seedDatabase();
  }
}

function seedDatabase() {
  // Users (demo accounts for Admin, Manager, Staff)
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, department, title)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertUser.run('Aarav Mehta', 'admin@office.org', hashPassword('admin123'), 'admin', 'Executive', 'Director of Operations');
  insertUser.run('Priya Nair', 'manager@office.org', hashPassword('manager123'), 'manager', 'Sales', 'Sales & Operations Manager');
  insertUser.run('Rohan Verma', 'staff@office.org', hashPassword('staff123'), 'staff', 'Support', 'Office Coordinator');

  // Departments
  const insertDept = db.prepare(`
    INSERT INTO departments (name, code, lead_name, headcount, annual_budget)
    VALUES (?, ?, ?, ?, ?)
  `);
  [
    ['Sales', 'SLS', 'Priya Nair', 14, 480000],
    ['Engineering', 'ENG', 'Kabir Sharma', 22, 1120000],
    ['Operations', 'OPS', 'Aarav Mehta', 10, 390000],
    ['Support', 'SUP', 'Meera Joshi', 12, 260000],
    ['Marketing', 'MKT', 'Ananya Rao', 8, 310000],
    ['Finance', 'FIN', 'Vikram Patel', 6, 220000],
  ].forEach((d) => insertDept.run(...d));

  // Sales data (Sep, Oct, Nov, Dec 2026) — intentionally NO 2025 or early 2026 data for "no data found" testing
  const insertSale = db.prepare(`
    INSERT INTO sales (month, date, department, product, region, rep_name, units, revenue, client)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const salesSeed = [
    // September 2026
    ['2026-09', '2026-09-04', 'Sales', 'Grace Office Pro License', 'North', 'Priya Nair', 25, 12500, 'Northstar Edu'],
    ['2026-09', '2026-09-12', 'Sales', 'Cloud Archive Add-on', 'West', 'Dev Kapoor', 18, 5400, 'Crestline College'],
    ['2026-09', '2026-09-19', 'Sales', 'Enterprise Suite', 'South', 'Neha Kulkarni', 4, 24000, 'Metro Health Group'],
    ['2026-09', '2026-09-27', 'Sales', 'Staff Training Pack', 'East', 'Siddharth Sen', 6, 4800, 'Riverdale Tech'],
    // October 2026
    ['2026-10', '2026-10-03', 'Sales', 'Grace Office Pro License', 'North', 'Priya Nair', 32, 16000, 'Summit Polytechnic'],
    ['2026-10', '2026-10-09', 'Sales', 'Enterprise Suite', 'West', 'Dev Kapoor', 5, 30000, 'Pacific Logistics'],
    ['2026-10', '2026-10-15', 'Sales', 'Cloud Archive Add-on', 'South', 'Neha Kulkarni', 22, 6600, 'Deccan Labs'],
    ['2026-10', '2026-10-22', 'Sales', 'AI Assistant Seat Pack', 'North', 'Priya Nair', 40, 10000, 'Northstar Edu'],
    ['2026-10', '2026-10-28', 'Sales', 'Staff Training Pack', 'East', 'Siddharth Sen', 8, 6400, 'Heritage Academy'],
    // November 2026 (rich demo month!)
    ['2026-11', '2026-11-02', 'Sales', 'Enterprise Suite', 'North', 'Priya Nair', 6, 36000, 'Apex University'],
    ['2026-11', '2026-11-05', 'Sales', 'Grace Office Pro License', 'West', 'Dev Kapoor', 45, 22500, 'Western State Campus'],
    ['2026-11', '2026-11-09', 'Sales', 'AI Assistant Seat Pack', 'South', 'Neha Kulkarni', 60, 15000, 'Solstice Clinics'],
    ['2026-11', '2026-11-12', 'Sales', 'Cloud Archive Add-on', 'East', 'Siddharth Sen', 30, 9000, 'Eastern Maritime'],
    ['2026-11', '2026-11-16', 'Sales', 'Enterprise Suite', 'West', 'Dev Kapoor', 3, 18000, 'Harborview Systems'],
    ['2026-11', '2026-11-20', 'Sales', 'Grace Office Pro License', 'South', 'Neha Kulkarni', 28, 14000, 'Cauvery Institute'],
    ['2026-11', '2026-11-24', 'Sales', 'Staff Training Pack', 'North', 'Priya Nair', 10, 8000, 'Apex University'],
    ['2026-11', '2026-11-28', 'Sales', 'AI Assistant Seat Pack', 'East', 'Siddharth Sen', 35, 8750, 'Riverdale Tech'],
    // December 2026 (partial month up to Dec 21)
    ['2026-12', '2026-12-03', 'Sales', 'Grace Office Pro License', 'North', 'Priya Nair', 20, 10000, 'Pinecrest Academy'],
    ['2026-12', '2026-12-08', 'Sales', 'Enterprise Suite', 'South', 'Neha Kulkarni', 2, 12000, 'Bayview Medical'],
    ['2026-12', '2026-12-14', 'Sales', 'AI Assistant Seat Pack', 'West', 'Dev Kapoor', 48, 12000, 'Horizon Builders'],
    ['2026-12', '2026-12-18', 'Sales', 'Cloud Archive Add-on', 'North', 'Siddharth Sen', 15, 4500, 'Summit Polytechnic'],
  ];
  salesSeed.forEach((s) => insertSale.run(...s));

  // Budgets
  const insertBudget = db.prepare(`
    INSERT INTO budgets (fiscal_year, quarter, department, category, allocated, spent, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  [
    [2026, 'Q4', 'Sales', 'Events & Travel', 45000, 38200, 'On Track'],
    [2026, 'Q4', 'Sales', 'CRM & Tools', 28000, 26400, 'On Track'],
    [2026, 'Q4', 'Engineering', 'Cloud Infrastructure', 110000, 118500, 'Over Budget'],
    [2026, 'Q4', 'Engineering', 'Software Licenses', 65000, 59000, 'On Track'],
    [2026, 'Q4', 'Operations', 'Facilities & Safety', 52000, 44100, 'On Track'],
    [2026, 'Q4', 'Operations', 'Equipment Upgrade', 35000, 31800, 'On Track'],
    [2026, 'Q4', 'Marketing', 'Digital Campaigns', 75000, 71200, 'Near Limit'],
    [2026, 'Q4', 'Support', 'Helpdesk & Telephony', 32000, 24900, 'Under Budget'],
    [2026, 'Q4', 'Finance', 'Audit & Compliance', 40000, 33000, 'On Track'],
    [2026, 'Q3', 'Sales', 'Events & Travel', 42000, 39500, 'Closed'],
    [2026, 'Q3', 'Engineering', 'Cloud Infrastructure', 105000, 101200, 'Closed'],
    [2026, 'Q3', 'Marketing', 'Digital Campaigns', 68000, 66100, 'Closed'],
  ].forEach((b) => insertBudget.run(...b));

  // Payroll (ADMIN ONLY!)
  const insertPayroll = db.prepare(`
    INSERT INTO payroll (employee_name, email, department, role_title, base_salary, bonus, pay_period)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['Aarav Mehta', 'admin@office.org', 'Executive', 'Director of Operations', 142000, 18000, '2026-11'],
    ['Priya Nair', 'manager@office.org', 'Sales', 'Sales & Operations Manager', 98000, 14500, '2026-11'],
    ['Kabir Sharma', 'kabir@office.org', 'Engineering', 'Engineering Lead', 124000, 15000, '2026-11'],
    ['Meera Joshi', 'meera@office.org', 'Support', 'Support Lead', 76000, 6000, '2026-11'],
    ['Ananya Rao', 'ananya@office.org', 'Marketing', 'Marketing Lead', 84000, 8500, '2026-11'],
    ['Vikram Patel', 'vikram@office.org', 'Finance', 'Finance Controller', 108000, 12000, '2026-11'],
    ['Rohan Verma', 'staff@office.org', 'Support', 'Office Coordinator', 48000, 3000, '2026-11'],
    ['Dev Kapoor', 'dev@office.org', 'Sales', 'Senior Account Executive', 79000, 11000, '2026-11'],
    ['Neha Kulkarni', 'neha@office.org', 'Sales', 'Account Executive', 68000, 9200, '2026-11'],
    ['Siddharth Sen', 'sid@office.org', 'Sales', 'Account Representative', 59000, 5800, '2026-11'],
  ].forEach((p) => insertPayroll.run(...p));

  // Employee directory (non-salary)
  const insertEmp = db.prepare(`
    INSERT INTO employees (name, email, department, title, location, extension, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['Aarav Mehta', 'admin@office.org', 'Executive', 'Director of Operations', 'Block A, Floor 4', '4001', 'Active'],
    ['Priya Nair', 'manager@office.org', 'Sales', 'Sales & Operations Manager', 'Block A, Floor 2', '2101', 'Active'],
    ['Kabir Sharma', 'kabir@office.org', 'Engineering', 'Engineering Lead', 'Block B, Floor 3', '3201', 'Active'],
    ['Meera Joshi', 'meera@office.org', 'Support', 'Support Lead', 'Block A, Floor 1', '1104', 'Active'],
    ['Ananya Rao', 'ananya@office.org', 'Marketing', 'Marketing Lead', 'Block A, Floor 2', '2205', 'Active'],
    ['Vikram Patel', 'vikram@office.org', 'Finance', 'Finance Controller', 'Block A, Floor 4', '4102', 'Active'],
    ['Rohan Verma', 'staff@office.org', 'Support', 'Office Coordinator', 'Block A, Reception', '1001', 'Active'],
    ['Dev Kapoor', 'dev@office.org', 'Sales', 'Senior Account Executive', 'Block A, Floor 2', '2104', 'Active'],
    ['Neha Kulkarni', 'neha@office.org', 'Sales', 'Account Executive', 'Block A, Floor 2', '2108', 'Active'],
    ['Siddharth Sen', 'sid@office.org', 'Sales', 'Account Representative', 'Remote / East', '2112', 'Active'],
  ].forEach((e) => insertEmp.run(...e));

  // Inventory
  const insertInv = db.prepare(`
    INSERT INTO inventory (sku, item_name, category, department, quantity, reorder_level, unit_cost, location)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['EQ-101', 'Dell Latitude 5450 Laptop', 'IT Hardware', 'Engineering', 14, 5, 1150, 'IT Store Room B1'],
    ['EQ-102', '27-inch IPS Monitor', 'IT Hardware', 'Operations', 22, 8, 280, 'IT Store Room B1'],
    ['EQ-103', 'Network Switch 24-Port', 'IT Hardware', 'Engineering', 3, 4, 640, 'Server Rack Rm 302'],
    ['SF-201', 'First Aid Trauma Kit', 'Safety', 'Operations', 12, 6, 85, 'All Floor Lobby Stations'],
    ['SF-202', 'CO2 Fire Extinguisher (4.5kg)', 'Safety', 'Operations', 4, 6, 110, 'Corridor Cabinets'],
    ['SF-203', 'AED Defibrillator Battery Pack', 'Safety', 'Operations', 2, 3, 240, 'Reception & Block B'],
    ['OF-301', 'A4 Copy Paper (5-Ream Box)', 'Supplies', 'Support', 38, 15, 24, 'Supply Closet A1'],
    ['OF-302', 'Laser Printer Toner Cartridge', 'Supplies', 'Support', 5, 6, 95, 'Supply Closet A1'],
    ['OF-303', 'Visitor ID Badges (Pack of 100)', 'Supplies', 'Support', 9, 4, 32, 'Reception Desk'],
    ['AV-401', 'Conference Room Webcam 4K', 'AV Gear', 'Operations', 6, 3, 185, 'AV Cabinet Floor 2'],
  ].forEach((i) => insertInv.run(...i));

  // Invoices
  const insertInvBill = db.prepare(`
    INSERT INTO invoices (invoice_number, client, issue_date, due_date, month, amount, status, department, items_summary)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['INV-2026-1101', 'Apex University', '2026-11-02', '2026-12-02', '2026-11', 36000, 'Paid', 'Sales', '6x Enterprise Suite annual licenses'],
    ['INV-2026-1102', 'Western State Campus', '2026-11-05', '2026-12-05', '2026-11', 22500, 'Paid', 'Sales', '45x Grace Office Pro seats'],
    ['INV-2026-1103', 'Solstice Clinics', '2026-11-09', '2026-12-09', '2026-11', 15000, 'Pending', 'Sales', '60x AI Assistant Seat Pack'],
    ['INV-2026-1104', 'Eastern Maritime', '2026-11-12', '2026-12-12', '2026-11', 9000, 'Overdue', 'Sales', '30x Cloud Archive Add-on'],
    ['INV-2026-1105', 'Harborview Systems', '2026-11-16', '2026-12-16', '2026-11', 18000, 'Paid', 'Sales', '3x Enterprise Suite licenses'],
    ['INV-2026-1201', 'Pinecrest Academy', '2026-12-03', '2027-01-02', '2026-12', 10000, 'Pending', 'Sales', '20x Grace Office Pro seats'],
    ['INV-2026-1202', 'Bayview Medical', '2026-12-08', '2027-01-07', '2026-12', 12000, 'Pending', 'Sales', '2x Enterprise Suite licenses'],
  ].forEach((iv) => insertInvBill.run(...iv));

  // Emergency Contacts (accessible to ALL roles including Staff!)
  const insertContact = db.prepare(`
    INSERT INTO emergency_contacts (name, role, category, phone, alt_phone, email, location, availability, priority)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['City Emergency Services', 'Fire / Ambulance / Police', 'fire', '112', '101 (Fire) / 108 (Medical)', 'dispatch@city-emergency.gov', 'Off-site Rapid Response', '24/7', 1],
    ['Rajesh Deshmukh', 'Chief Fire Warden', 'fire', '+91-98200-11223', 'Ext. 9110', 'firewarden@office.org', 'Block A, Ground Floor', 'Mon–Sat 08:00–20:00', 1],
    ['Dr. Kavita Iyer', 'On-Site Medical Officer', 'medical', '+91-98200-44556', 'Ext. 9120', 'medical@office.org', 'Health Bay, Room 108', 'Mon–Fri 08:30–18:30', 1],
    ['St. Jude General Hospital', 'Nearest Trauma Center (1.8 km)', 'medical', '+91-22-4099-1000', '108 (Ambulance)', 'er@stjudehospital.org', '42 Ring Road, Sector 4', '24/7', 2],
    ['Kabir Sharma', 'IT Incident Commander', 'it_outage', '+91-98200-77889', 'Ext. 3201', 'kabir@office.org', 'Block B, Floor 3 / On-Call', '24/7 On-Call', 1],
    ['NOC Helpdesk', 'Server & Network Emergency Line', 'it_outage', '+91-22-5550-0999', 'Ext. 9999', 'noc@office.org', 'Data Center Room 302', '24/7', 1],
    ['Aarav Mehta', 'Evacuation Coordinator', 'evacuation', '+91-98200-33445', 'Ext. 4001', 'admin@office.org', 'Block A, Floor 4 / Assembly Lawn', '24/7 On-Call', 1],
    ['Campus Security Gate', 'Main Gate & Access Control', 'security', '+91-22-5550-0100', 'Ext. 9000', 'security@office.org', 'Main Entrance Gate 1', '24/7', 1],
    ['Meera Joshi', 'Floor Safety Marshal (Block A)', 'evacuation', '+91-98200-66778', 'Ext. 1104', 'meera@office.org', 'Block A, Floor 1', 'Mon–Fri 09:00–18:00', 2],
  ].forEach((c) => insertContact.run(...c));

  // Past Incidents
  const insertIncident = db.prepare(`
    INSERT INTO incidents (title, category, severity, reported_date, location, status, resolution_summary)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['Annual Fire Drill — Block A & B', 'fire', 'low', '2026-10-18', 'All Blocks', 'Resolved', 'Full evacuation completed in 3 min 40 sec. Two stairwell lights flagged for replacement.'],
    ['Core VPN Gateway Outage', 'it_outage', 'high', '2026-11-11', 'Server Room 302', 'Resolved', 'Failover router activated in 14 minutes; primary firmware patched during maintenance window.'],
    ['Minor Lab Sprain Injury', 'medical', 'medium', '2026-11-22', 'Block B, Floor 2', 'Resolved', 'First aid applied by Dr. Kavita Iyer; employee cleared and escorted home safely.'],
    ['UPS Battery Warning Alert', 'it_outage', 'medium', '2026-12-09', 'Server Room 302', 'Monitoring', 'Replacement battery module ordered (ETA 2026-12-23); secondary UPS running at 100%.'],
  ].forEach((inc) => insertIncident.run(...inc));

  // Announcements
  const insertAnn = db.prepare(`
    INSERT INTO announcements (title, body, department, author, posted_date, visibility)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  [
    ['Year-End Office Hours', 'The office will close at 2:00 PM on December 24 and reopen on January 2. Emergency IT & Security remain on-call 24/7.', 'All', 'Aarav Mehta', '2026-12-15', 'all'],
    ['Mandatory Fire Drill — Q1 2027', 'Next quarterly evacuation drill is scheduled for January 14, 2027 at 10:30 AM. Please review your floor marshal contact list.', 'Operations', 'Rajesh Deshmukh', '2026-12-10', 'all'],
    ['Q4 Sales Target Review', 'Managers: please finalize Q4 regional forecasts before December 22 ahead of the leadership review.', 'Sales', 'Priya Nair', '2026-12-12', 'manager'],
    ['Executive FY2027 Compensation Committee', 'Confidential compensation benchmarking packet is ready for Admin review.', 'Executive', 'Aarav Mehta', '2026-12-16', 'admin'],
  ].forEach((a) => insertAnn.run(...a));

  // Starter Saved Files across all 4 modules
  const insertFile = db.prepare(`
    INSERT INTO files (title, module, template_type, content_json, owner_id, owner_name, visibility, department, is_pinned)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVersion = db.prepare(`
    INSERT INTO file_versions (file_id, version_number, content_json, saved_by, note)
    VALUES (?, ?, ?, ?, ?)
  `);

  const welcomeDoc = {
    html: `<h1>Welcome to Grace Office</h1>
<p><strong>Organization Workspace &bull; Q4 2026</strong></p>
<p>Grace Office brings together <strong>Docs</strong>, <strong>Sheets</strong>, <strong>Slides</strong>, and <strong>Emergency Notes</strong> with a safe AI assistant that queries our live database through pre-written, role-checked functions.</p>
<h2>Quick Things to Try</h2>
<ul>
  <li>Open <strong>Ask AI</strong> on the right and try: <em>"Make a sales report for November"</em></li>
  <li>Ask: <em>"Check low stock inventory items"</em> or <em>"Show Q4 budget summary"</em></li>
  <li>Test the no-guessing rule: <em>"Show sales for January 2025"</em></li>
  <li>Click the red <strong>Emergency</strong> button in the top bar anytime for instant emergency protocols and live database contacts.</li>
</ul>
<table>
  <tr><th>Module</th><th>Best For</th><th>Export Format</th></tr>
  <tr><td>Docs</td><td>Letters, Reports, Invoices, Meeting Minutes</td><td>.docx (Word)</td></tr>
  <tr><td>Sheets</td><td>Budgets, Sales Trackers, Expense Logs, Inventory</td><td>.xlsx (Excel)</td></tr>
  <tr><td>Slides</td><td>Pitch Decks, Monthly Reviews, Onboarding</td><td>.pptx (PowerPoint)</td></tr>
  <tr><td>Emergency Notes</td><td>Fire, Medical, IT Outage &amp; Evacuation Playbooks</td><td>Print / Offline Copy</td></tr>
</table>`,
  };
  const docId = insertFile.run('Welcome & Quick Start Guide', 'docs', 'report', JSON.stringify(welcomeDoc), 1, 'Aarav Mehta', 'org', 'Executive', 1).lastInsertRowid;
  insertVersion.run(docId, 1, JSON.stringify(welcomeDoc), 'Aarav Mehta', 'Initial starter guide');

  const q4BudgetSheet = {
    columns: ['Department', 'Category', 'Allocated ($)', 'Spent ($)', 'Remaining ($)', 'Status'],
    rows: [
      ['Sales', 'Events & Travel', '45000', '38200', '=C2-D2', 'On Track'],
      ['Sales', 'CRM & Tools', '28000', '26400', '=C3-D3', 'On Track'],
      ['Engineering', 'Cloud Infrastructure', '110000', '118500', '=C4-D4', 'Over Budget'],
      ['Engineering', 'Software Licenses', '65000', '59000', '=C5-D5', 'On Track'],
      ['Operations', 'Facilities & Safety', '52000', '44100', '=C6-D6', 'On Track'],
      ['Marketing', 'Digital Campaigns', '75000', '71200', '=C7-D7', 'Near Limit'],
      ['Support', 'Helpdesk & Telephony', '32000', '24900', '=C8-D8', 'Under Budget'],
      ['TOTAL', '', '=SUM(C2:C8)', '=SUM(D2:D8)', '=SUM(E2:E8)', 'Q4 Summary'],
    ],
  };
  const sheetId = insertFile.run('Q4 2026 Department Budget', 'sheets', 'budget', JSON.stringify(q4BudgetSheet), 2, 'Priya Nair', 'org', 'Finance', 1).lastInsertRowid;
  insertVersion.run(sheetId, 1, JSON.stringify(q4BudgetSheet), 'Priya Nair', 'Initial Q4 budget snapshot');

  const overviewSlides = {
    theme: 'indigo',
    slides: [
      {
        id: 's1',
        title: 'Grace Office — Q4 2026 Review',
        subtitle: 'Live Database-Connected Office Suite',
        bullets: [
          'Four unified modules: Docs, Sheets, Slides & Emergency Notes',
          'Safe AI tool-calling: zero guessed numbers, real database rows only',
          'Role-Based Access Control (Admin, Manager, Staff)',
        ],
        footer: 'Confidential — Internal Overview',
        kpi: [
          { label: 'Nov 2026 Revenue', value: '$131,250' },
          { label: 'Active Modules', value: '4' },
          { label: 'Departments', value: '6' },
        ],
      },
      {
        id: 's2',
        title: 'How Our Safe AI Works',
        subtitle: 'Strict Function-Calling Pipeline',
        bullets: [
          'Step 1: User asks a question in natural language',
          'Step 2: AI selects an approved read-only query (e.g., get_sales)',
          'Step 3: Backend checks user role & queries SQLite/PostgreSQL',
          'Step 4: Empty result? AI replies "No data found" — never invents data',
        ],
        footer: 'Grace Office Architecture',
      },
      {
        id: 's3',
        title: 'Emergency Readiness',
        subtitle: 'Always One Click Away',
        bullets: [
          'Red Quick Access button pinned on every screen',
          'Pre-built playbooks: Fire, Medical, IT Outage & Evacuation',
          'Contacts pulled directly from live emergency_contacts table',
          'Offline cached in browser storage for outage resilience',
        ],
        footer: 'Safety & Continuity',
      },
    ],
  };
  const slideId = insertFile.run('Grace Office — Overview Deck', 'slides', 'pitch', JSON.stringify(overviewSlides), 1, 'Aarav Mehta', 'org', 'Executive', 1).lastInsertRowid;
  insertVersion.run(slideId, 1, JSON.stringify(overviewSlides), 'Aarav Mehta', 'Initial overview deck');

  const emergencyTemplates = [
    {
      title: 'Fire Emergency Response Plan',
      template_type: 'fire',
      content: {
        category: 'fire',
        severity: 'CRITICAL',
        summary: 'Immediate steps if smoke, flames, or a fire alarm is detected anywhere on campus.',
        assemblyPoint: 'North Lawn Assembly Point (Zone A — behind Main Gate 1)',
        steps: [
          'Activate the nearest red manual pull-station alarm immediately.',
          'Alert people around you verbally — do NOT stop to pack personal bags or laptops.',
          'Evacuate via the nearest marked fire staircase. NEVER use elevators.',
          'Feel closed doors with the back of your hand before opening; if hot, use an alternate route.',
          'If smoke is present, stay low to the floor and cover nose/mouth with a cloth.',
          'Assemble at North Lawn Zone A and report to the Chief Fire Warden for headcount.',
          'Do NOT re-enter any building until Fire Services gives the official All Clear.',
        ],
        equipmentLocations: 'CO2 Extinguishers: corridor cabinets on every floor. Fire Hose Reels: beside Stairwell A & B.',
        notes: 'Last drill completed 2026-10-18 in 3 min 40 sec.',
      },
    },
    {
      title: 'Medical Emergency Protocol',
      template_type: 'medical',
      content: {
        category: 'medical',
        severity: 'CRITICAL',
        summary: 'Rapid first-response actions for injury, fainting, chest pain, or severe allergic reaction.',
        assemblyPoint: 'Health Bay, Room 108 (Ground Floor, Block A)',
        steps: [
          'Ensure the area is safe for you and the injured person before approaching.',
          'Call Ambulance (108 / 112) immediately if unconscious, bleeding heavily, or struggling to breathe.',
          'Notify Dr. Kavita Iyer (On-Site Medical Officer, Ext. 9120) and Campus Security (Ext. 9000).',
          'Send one colleague to Main Gate 1 to guide the ambulance directly to the entrance.',
          'Do NOT move a person with suspected neck, back, or head injury unless in immediate danger.',
          'Retrieve the nearest First Aid Trauma Kit or AED Defibrillator from Lobby / Reception.',
          'Record time of incident and symptoms to hand over to paramedics.',
        ],
        equipmentLocations: 'AED units: Reception Desk (Block A) & Block B Ground Lobby. Trauma Kits: all floor lobbies.',
        notes: 'Nearest hospital: St. Jude General Hospital (1.8 km).',
      },
    },
    {
      title: 'IT Outage & Cyber Incident Playbook',
      template_type: 'it_outage',
      content: {
        category: 'it_outage',
        severity: 'HIGH',
        summary: 'Action checklist for network failures, server downtime, cloud outages, or suspected breaches.',
        assemblyPoint: 'IT War Room — Block B, Floor 3 (or backup SMS/phone bridge)',
        steps: [
          'Confirm scope: is it one laptop, one floor, or organization-wide?',
          'Call NOC Helpdesk (Ext. 9999) and notify IT Incident Commander Kabir Sharma.',
          'If ransomware or phishing is suspected: disconnect Ethernet / turn off Wi-Fi immediately. Do NOT power off yet.',
          'Switch critical operations to offline cached Emergency Notes and backup mobile hotspots.',
          'Post status updates every 30 minutes via SMS/WhatsApp leadership group (do not rely on broken email).',
          'Verify failover router / backup UPS status in Server Room 302.',
          'After restoration, log the incident summary and root cause in the Incidents register.',
        ],
        equipmentLocations: 'Spare network switch & backup LTE router: Server Room 302 Rack C.',
        notes: 'Secondary UPS currently running at 100%; battery module ETA 2026-12-23.',
      },
    },
    {
      title: 'Full Campus Evacuation Guide',
      template_type: 'evacuation',
      content: {
        category: 'evacuation',
        severity: 'CRITICAL',
        summary: 'Orderly building-wide evacuation for gas leaks, structural hazards, earthquakes, or security threats.',
        assemblyPoint: 'North Lawn Assembly Point (Zone A) — Alternate: South Parking Lot (Zone B)',
        steps: [
          'Wait for official PA announcement or marshal instruction (unless immediate life danger).',
          'Stop machines/stoves/lab equipment safely if possible within 10 seconds.',
          'Assist visitors, guests, and colleagues with mobility needs — use buddy system.',
          'Walk calmly in single file down the right side of the nearest marked stairwell.',
          'Keep exit doors clear once outside; move at least 50 meters from all glass facades.',
          'Check in with your Floor Safety Marshal (Name + Department) for attendance.',
          'Remain in the assembly zone until Evacuation Coordinator Aarav Mehta issues the return order.',
        ],
        equipmentLocations: 'Megaphones & Hi-Vis vests: Reception Security Desk & Block B Lobby closet.',
        notes: 'Emergency assembly roster kept inside the red binder at Gate 1.',
      },
    },
  ];

  emergencyTemplates.forEach((em) => {
    const eid = insertFile.run(em.title, 'emergency', em.template_type, JSON.stringify(em.content), 1, 'Aarav Mehta', 'org', 'Operations', 1).lastInsertRowid;
    insertVersion.run(eid, 1, JSON.stringify(em.content), 'Aarav Mehta', 'Approved emergency playbook');
  });
}
