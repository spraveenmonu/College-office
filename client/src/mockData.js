/**
 * HARDCODED ORGANIZATION DATASET (Standalone Browser Mode)
 * --------------------------------------------------------
 * Identical realistic records used by the safe tool-calling engine.
 * Saved files, version history, and audit logs persist in localStorage.
 */

export const SEED_USERS = [
  { id: 1, name: 'Aarav Mehta', email: 'admin@office.org', password: 'admin123', role: 'admin', department: 'Executive', title: 'Director of Operations' },
  { id: 2, name: 'Priya Nair', email: 'manager@office.org', password: 'manager123', role: 'manager', department: 'Sales', title: 'Sales & Operations Manager' },
  { id: 3, name: 'Rohan Verma', email: 'staff@office.org', password: 'staff123', role: 'staff', department: 'Support', title: 'Office Coordinator' },
];

export const SEED_DEPARTMENTS = [
  { id: 1, name: 'Sales', code: 'SLS', lead_name: 'Priya Nair', headcount: 14, annual_budget: 480000 },
  { id: 2, name: 'Engineering', code: 'ENG', lead_name: 'Kabir Sharma', headcount: 22, annual_budget: 1120000 },
  { id: 3, name: 'Operations', code: 'OPS', lead_name: 'Aarav Mehta', headcount: 10, annual_budget: 390000 },
  { id: 4, name: 'Support', code: 'SUP', lead_name: 'Meera Joshi', headcount: 12, annual_budget: 260000 },
  { id: 5, name: 'Marketing', code: 'MKT', lead_name: 'Ananya Rao', headcount: 8, annual_budget: 310000 },
  { id: 6, name: 'Finance', code: 'FIN', lead_name: 'Vikram Patel', headcount: 6, annual_budget: 220000 },
];

// Intentionally NO 2025 or Jan–Aug 2026 rows so queries like "Sales for January 2025" return "No data found"
export const SEED_SALES = [
  // September 2026
  { month: '2026-09', date: '2026-09-04', department: 'Sales', product: 'Grace Office Pro License', region: 'North', rep_name: 'Priya Nair', units: 25, revenue: 12500, client: 'Northstar Edu' },
  { month: '2026-09', date: '2026-09-12', department: 'Sales', product: 'Cloud Archive Add-on', region: 'West', rep_name: 'Dev Kapoor', units: 18, revenue: 5400, client: 'Crestline College' },
  { month: '2026-09', date: '2026-09-19', department: 'Sales', product: 'Enterprise Suite', region: 'South', rep_name: 'Neha Kulkarni', units: 4, revenue: 24000, client: 'Metro Health Group' },
  { month: '2026-09', date: '2026-09-27', department: 'Sales', product: 'Staff Training Pack', region: 'East', rep_name: 'Siddharth Sen', units: 6, revenue: 4800, client: 'Riverdale Tech' },
  // October 2026
  { month: '2026-10', date: '2026-10-03', department: 'Sales', product: 'Grace Office Pro License', region: 'North', rep_name: 'Priya Nair', units: 32, revenue: 16000, client: 'Summit Polytechnic' },
  { month: '2026-10', date: '2026-10-09', department: 'Sales', product: 'Enterprise Suite', region: 'West', rep_name: 'Dev Kapoor', units: 5, revenue: 30000, client: 'Pacific Logistics' },
  { month: '2026-10', date: '2026-10-15', department: 'Sales', product: 'Cloud Archive Add-on', region: 'South', rep_name: 'Neha Kulkarni', units: 22, revenue: 6600, client: 'Deccan Labs' },
  { month: '2026-10', date: '2026-10-22', department: 'Sales', product: 'AI Assistant Seat Pack', region: 'North', rep_name: 'Priya Nair', units: 40, revenue: 10000, client: 'Northstar Edu' },
  { month: '2026-10', date: '2026-10-28', department: 'Sales', product: 'Staff Training Pack', region: 'East', rep_name: 'Siddharth Sen', units: 8, revenue: 6400, client: 'Heritage Academy' },
  // November 2026
  { month: '2026-11', date: '2026-11-02', department: 'Sales', product: 'Enterprise Suite', region: 'North', rep_name: 'Priya Nair', units: 6, revenue: 36000, client: 'Apex University' },
  { month: '2026-11', date: '2026-11-05', department: 'Sales', product: 'Grace Office Pro License', region: 'West', rep_name: 'Dev Kapoor', units: 45, revenue: 22500, client: 'Western State Campus' },
  { month: '2026-11', date: '2026-11-09', department: 'Sales', product: 'AI Assistant Seat Pack', region: 'South', rep_name: 'Neha Kulkarni', units: 60, revenue: 15000, client: 'Solstice Clinics' },
  { month: '2026-11', date: '2026-11-12', department: 'Sales', product: 'Cloud Archive Add-on', region: 'East', rep_name: 'Siddharth Sen', units: 30, revenue: 9000, client: 'Eastern Maritime' },
  { month: '2026-11', date: '2026-11-16', department: 'Sales', product: 'Enterprise Suite', region: 'West', rep_name: 'Dev Kapoor', units: 3, revenue: 18000, client: 'Harborview Systems' },
  { month: '2026-11', date: '2026-11-20', department: 'Sales', product: 'Grace Office Pro License', region: 'South', rep_name: 'Neha Kulkarni', units: 28, revenue: 14000, client: 'Cauvery Institute' },
  { month: '2026-11', date: '2026-11-24', department: 'Sales', product: 'Staff Training Pack', region: 'North', rep_name: 'Priya Nair', units: 10, revenue: 8000, client: 'Apex University' },
  { month: '2026-11', date: '2026-11-28', department: 'Sales', product: 'AI Assistant Seat Pack', region: 'East', rep_name: 'Siddharth Sen', units: 35, revenue: 8750, client: 'Riverdale Tech' },
  // December 2026
  { month: '2026-12', date: '2026-12-03', department: 'Sales', product: 'Grace Office Pro License', region: 'North', rep_name: 'Priya Nair', units: 20, revenue: 10000, client: 'Pinecrest Academy' },
  { month: '2026-12', date: '2026-12-08', department: 'Sales', product: 'Enterprise Suite', region: 'South', rep_name: 'Neha Kulkarni', units: 2, revenue: 12000, client: 'Bayview Medical' },
  { month: '2026-12', date: '2026-12-14', department: 'Sales', product: 'AI Assistant Seat Pack', region: 'West', rep_name: 'Dev Kapoor', units: 48, revenue: 12000, client: 'Horizon Builders' },
  { month: '2026-12', date: '2026-12-18', department: 'Sales', product: 'Cloud Archive Add-on', region: 'North', rep_name: 'Siddharth Sen', units: 15, revenue: 4500, client: 'Summit Polytechnic' },
];

export const SEED_BUDGETS = [
  { fiscal_year: 2026, quarter: 'Q4', department: 'Sales', category: 'Events & Travel', allocated: 45000, spent: 38200, status: 'On Track' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Sales', category: 'CRM & Tools', allocated: 28000, spent: 26400, status: 'On Track' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Engineering', category: 'Cloud Infrastructure', allocated: 110000, spent: 118500, status: 'Over Budget' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Engineering', category: 'Software Licenses', allocated: 65000, spent: 59000, status: 'On Track' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Operations', category: 'Facilities & Safety', allocated: 52000, spent: 44100, status: 'On Track' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Operations', category: 'Equipment Upgrade', allocated: 35000, spent: 31800, status: 'On Track' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Marketing', category: 'Digital Campaigns', allocated: 75000, spent: 71200, status: 'Near Limit' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Support', category: 'Helpdesk & Telephony', allocated: 32000, spent: 24900, status: 'Under Budget' },
  { fiscal_year: 2026, quarter: 'Q4', department: 'Finance', category: 'Audit & Compliance', allocated: 40000, spent: 33000, status: 'On Track' },
  { fiscal_year: 2026, quarter: 'Q3', department: 'Sales', category: 'Events & Travel', allocated: 42000, spent: 39500, status: 'Closed' },
  { fiscal_year: 2026, quarter: 'Q3', department: 'Engineering', category: 'Cloud Infrastructure', allocated: 105000, spent: 101200, status: 'Closed' },
  { fiscal_year: 2026, quarter: 'Q3', department: 'Marketing', category: 'Digital Campaigns', allocated: 68000, spent: 66100, status: 'Closed' },
];

export const SEED_PAYROLL = [
  { employee_name: 'Aarav Mehta', department: 'Executive', role_title: 'Director of Operations', base_salary: 142000, bonus: 18000, pay_period: '2026-11' },
  { employee_name: 'Priya Nair', department: 'Sales', role_title: 'Sales & Operations Manager', base_salary: 98000, bonus: 14500, pay_period: '2026-11' },
  { employee_name: 'Kabir Sharma', department: 'Engineering', role_title: 'Engineering Lead', base_salary: 124000, bonus: 15000, pay_period: '2026-11' },
  { employee_name: 'Meera Joshi', department: 'Support', role_title: 'Support Lead', base_salary: 76000, bonus: 6000, pay_period: '2026-11' },
  { employee_name: 'Ananya Rao', department: 'Marketing', role_title: 'Marketing Lead', base_salary: 84000, bonus: 8500, pay_period: '2026-11' },
  { employee_name: 'Vikram Patel', department: 'Finance', role_title: 'Finance Controller', base_salary: 108000, bonus: 12000, pay_period: '2026-11' },
  { employee_name: 'Rohan Verma', department: 'Support', role_title: 'Office Coordinator', base_salary: 48000, bonus: 3000, pay_period: '2026-11' },
  { employee_name: 'Dev Kapoor', department: 'Sales', role_title: 'Senior Account Executive', base_salary: 79000, bonus: 11000, pay_period: '2026-11' },
  { employee_name: 'Neha Kulkarni', department: 'Sales', role_title: 'Account Executive', base_salary: 68000, bonus: 9200, pay_period: '2026-11' },
  { employee_name: 'Siddharth Sen', department: 'Sales', role_title: 'Account Representative', base_salary: 59000, bonus: 5800, pay_period: '2026-11' },
];

export const SEED_EMPLOYEES = [
  { name: 'Aarav Mehta', email: 'admin@office.org', department: 'Executive', title: 'Director of Operations', location: 'Block A, Floor 4', extension: '4001', status: 'Active' },
  { name: 'Priya Nair', email: 'manager@office.org', department: 'Sales', title: 'Sales & Operations Manager', location: 'Block A, Floor 2', extension: '2101', status: 'Active' },
  { name: 'Kabir Sharma', email: 'kabir@office.org', department: 'Engineering', title: 'Engineering Lead', location: 'Block B, Floor 3', extension: '3201', status: 'Active' },
  { name: 'Meera Joshi', email: 'meera@office.org', department: 'Support', title: 'Support Lead', location: 'Block A, Floor 1', extension: '1104', status: 'Active' },
  { name: 'Ananya Rao', email: 'ananya@office.org', department: 'Marketing', title: 'Marketing Lead', location: 'Block A, Floor 2', extension: '2205', status: 'Active' },
  { name: 'Vikram Patel', email: 'vikram@office.org', department: 'Finance', title: 'Finance Controller', location: 'Block A, Floor 4', extension: '4102', status: 'Active' },
  { name: 'Rohan Verma', email: 'staff@office.org', department: 'Support', title: 'Office Coordinator', location: 'Block A, Reception', extension: '1001', status: 'Active' },
  { name: 'Dev Kapoor', email: 'dev@office.org', department: 'Sales', title: 'Senior Account Executive', location: 'Block A, Floor 2', extension: '2104', status: 'Active' },
  { name: 'Neha Kulkarni', email: 'neha@office.org', department: 'Sales', title: 'Account Executive', location: 'Block A, Floor 2', extension: '2108', status: 'Active' },
  { name: 'Siddharth Sen', email: 'sid@office.org', department: 'Sales', title: 'Account Representative', location: 'Remote / East', extension: '2112', status: 'Active' },
];

export const SEED_INVENTORY = [
  { sku: 'EQ-101', item_name: 'Dell Latitude 5450 Laptop', category: 'IT Hardware', department: 'Engineering', quantity: 14, reorder_level: 5, unit_cost: 1150, location: 'IT Store Room B1' },
  { sku: 'EQ-102', item_name: '27-inch IPS Monitor', category: 'IT Hardware', department: 'Operations', quantity: 22, reorder_level: 8, unit_cost: 280, location: 'IT Store Room B1' },
  { sku: 'EQ-103', item_name: 'Network Switch 24-Port', category: 'IT Hardware', department: 'Engineering', quantity: 3, reorder_level: 4, unit_cost: 640, location: 'Server Rack Rm 302' },
  { sku: 'SF-201', item_name: 'First Aid Trauma Kit', category: 'Safety', department: 'Operations', quantity: 12, reorder_level: 6, unit_cost: 85, location: 'All Floor Lobby Stations' },
  { sku: 'SF-202', item_name: 'CO2 Fire Extinguisher (4.5kg)', category: 'Safety', department: 'Operations', quantity: 4, reorder_level: 6, unit_cost: 110, location: 'Corridor Cabinets' },
  { sku: 'SF-203', item_name: 'AED Defibrillator Battery Pack', category: 'Safety', department: 'Operations', quantity: 2, reorder_level: 3, unit_cost: 240, location: 'Reception & Block B' },
  { sku: 'OF-301', item_name: 'A4 Copy Paper (5-Ream Box)', category: 'Supplies', department: 'Support', quantity: 38, reorder_level: 15, unit_cost: 24, location: 'Supply Closet A1' },
  { sku: 'OF-302', item_name: 'Laser Printer Toner Cartridge', category: 'Supplies', department: 'Support', quantity: 5, reorder_level: 6, unit_cost: 95, location: 'Supply Closet A1' },
  { sku: 'OF-303', item_name: 'Visitor ID Badges (Pack of 100)', category: 'Supplies', department: 'Support', quantity: 9, reorder_level: 4, unit_cost: 32, location: 'Reception Desk' },
  { sku: 'AV-401', item_name: 'Conference Room Webcam 4K', category: 'AV Gear', department: 'Operations', quantity: 6, reorder_level: 3, unit_cost: 185, location: 'AV Cabinet Floor 2' },
];

export const SEED_INVOICES = [
  { invoice_number: 'INV-2026-1101', client: 'Apex University', issue_date: '2026-11-02', due_date: '2026-12-02', month: '2026-11', amount: 36000, status: 'Paid', items_summary: '6x Enterprise Suite annual licenses' },
  { invoice_number: 'INV-2026-1102', client: 'Western State Campus', issue_date: '2026-11-05', due_date: '2026-12-05', month: '2026-11', amount: 22500, status: 'Paid', items_summary: '45x Grace Office Pro seats' },
  { invoice_number: 'INV-2026-1103', client: 'Solstice Clinics', issue_date: '2026-11-09', due_date: '2026-12-09', month: '2026-11', amount: 15000, status: 'Pending', items_summary: '60x AI Assistant Seat Pack' },
  { invoice_number: 'INV-2026-1104', client: 'Eastern Maritime', issue_date: '2026-11-12', due_date: '2026-12-12', month: '2026-11', amount: 9000, status: 'Overdue', items_summary: '30x Cloud Archive Add-on' },
  { invoice_number: 'INV-2026-1105', client: 'Harborview Systems', issue_date: '2026-11-16', due_date: '2026-12-16', month: '2026-11', amount: 18000, status: 'Paid', items_summary: '3x Enterprise Suite licenses' },
  { invoice_number: 'INV-2026-1201', client: 'Pinecrest Academy', issue_date: '2026-12-03', due_date: '2027-01-02', month: '2026-12', amount: 10000, status: 'Pending', items_summary: '20x Grace Office Pro seats' },
  { invoice_number: 'INV-2026-1202', client: 'Bayview Medical', issue_date: '2026-12-08', due_date: '2027-01-07', month: '2026-12', amount: 12000, status: 'Pending', items_summary: '2x Enterprise Suite licenses' },
];

export const SEED_EMERGENCY_CONTACTS = [
  { id: 1, name: 'City Emergency Services', role: 'Fire / Ambulance / Police', category: 'fire', phone: '112', alt_phone: '101 (Fire) / 108 (Medical)', email: 'dispatch@city-emergency.gov', location: 'Off-site Rapid Response', availability: '24/7', priority: 1 },
  { id: 2, name: 'Rajesh Deshmukh', role: 'Chief Fire Warden', category: 'fire', phone: '+91-98200-11223', alt_phone: 'Ext. 9110', email: 'firewarden@office.org', location: 'Block A, Ground Floor', availability: 'Mon–Sat 08:00–20:00', priority: 1 },
  { id: 3, name: 'Dr. Kavita Iyer', role: 'On-Site Medical Officer', category: 'medical', phone: '+91-98200-44556', alt_phone: 'Ext. 9120', email: 'medical@office.org', location: 'Health Bay, Room 108', availability: 'Mon–Fri 08:30–18:30', priority: 1 },
  { id: 4, name: 'St. Jude General Hospital', role: 'Nearest Trauma Center (1.8 km)', category: 'medical', phone: '+91-22-4099-1000', alt_phone: '108 (Ambulance)', email: 'er@stjudehospital.org', location: '42 Ring Road, Sector 4', availability: '24/7', priority: 2 },
  { id: 5, name: 'Kabir Sharma', role: 'IT Incident Commander', category: 'it_outage', phone: '+91-98200-77889', alt_phone: 'Ext. 3201', email: 'kabir@office.org', location: 'Block B, Floor 3 / On-Call', availability: '24/7 On-Call', priority: 1 },
  { id: 6, name: 'NOC Helpdesk', role: 'Server & Network Emergency Line', category: 'it_outage', phone: '+91-22-5550-0999', alt_phone: 'Ext. 9999', email: 'noc@office.org', location: 'Data Center Room 302', availability: '24/7', priority: 1 },
  { id: 7, name: 'Aarav Mehta', role: 'Evacuation Coordinator', category: 'evacuation', phone: '+91-98200-33445', alt_phone: 'Ext. 4001', email: 'admin@office.org', location: 'Block A, Floor 4 / Assembly Lawn', availability: '24/7 On-Call', priority: 1 },
  { id: 8, name: 'Campus Security Gate', role: 'Main Gate & Access Control', category: 'security', phone: '+91-22-5550-0100', alt_phone: 'Ext. 9000', email: 'security@office.org', location: 'Main Entrance Gate 1', availability: '24/7', priority: 1 },
  { id: 9, name: 'Meera Joshi', role: 'Floor Safety Marshal (Block A)', category: 'evacuation', phone: '+91-98200-66778', alt_phone: 'Ext. 1104', email: 'meera@office.org', location: 'Block A, Floor 1', availability: 'Mon–Fri 09:00–18:00', priority: 2 },
];

export const SEED_INCIDENTS = [
  { id: 1, title: 'Annual Fire Drill — Block A & B', category: 'fire', severity: 'low', reported_date: '2026-10-18', location: 'All Blocks', status: 'Resolved', resolution_summary: 'Full evacuation completed in 3 min 40 sec. Two stairwell lights flagged for replacement.' },
  { id: 2, title: 'Core VPN Gateway Outage', category: 'it_outage', severity: 'high', reported_date: '2026-11-11', location: 'Server Room 302', status: 'Resolved', resolution_summary: 'Failover router activated in 14 minutes; primary firmware patched during maintenance window.' },
  { id: 3, title: 'Minor Lab Sprain Injury', category: 'medical', severity: 'medium', reported_date: '2026-11-22', location: 'Block B, Floor 2', status: 'Resolved', resolution_summary: 'First aid applied by Dr. Kavita Iyer; employee cleared and escorted home safely.' },
  { id: 4, title: 'UPS Battery Warning Alert', category: 'it_outage', severity: 'medium', reported_date: '2026-12-09', location: 'Server Room 302', status: 'Monitoring', resolution_summary: 'Replacement battery module ordered (ETA 2026-12-23); secondary UPS running at 100%.' },
];

export const SEED_ANNOUNCEMENTS = [
  { title: 'Year-End Office Hours', body: 'The office will close at 2:00 PM on December 24 and reopen on January 2. Emergency IT & Security remain on-call 24/7.', department: 'All', author: 'Aarav Mehta', posted_date: '2026-12-15', visibility: 'all' },
  { title: 'Mandatory Fire Drill — Q1 2027', body: 'Next quarterly evacuation drill is scheduled for January 14, 2027 at 10:30 AM. Please review your floor marshal contact list.', department: 'Operations', author: 'Rajesh Deshmukh', posted_date: '2026-12-10', visibility: 'all' },
  { title: 'Q4 Sales Target Review', body: 'Managers: please finalize Q4 regional forecasts before December 22 ahead of the leadership review.', department: 'Sales', author: 'Priya Nair', posted_date: '2026-12-12', visibility: 'manager' },
  { title: 'Executive FY2027 Compensation Committee', body: 'Confidential compensation benchmarking packet is ready for Admin review.', department: 'Executive', author: 'Aarav Mehta', posted_date: '2026-12-16', visibility: 'admin' },
];

export function createSeedFiles() {
  const now = '2026-12-21 14:30:00';
  return [
    {
      id: 1,
      title: 'Welcome & Quick Start Guide',
      module: 'docs',
      template_type: 'report',
      owner_id: 1,
      owner_name: 'Aarav Mehta',
      visibility: 'org',
      department: 'Executive',
      is_pinned: true,
      created_at: now,
      updated_at: now,
      content: {
        html: `<h1>Welcome to Grace Office</h1>
<p><strong>Standalone Hardcoded Workspace &bull; Q4 2026</strong></p>
<p>Grace Office brings together <strong>Word</strong>, <strong>Sheets</strong>, <strong>PowerPoint</strong>, and <strong>Notes</strong> with a safe AI assistant that queries the built-in organization dataset through pre-written, role-checked functions &mdash; no backend server or API key needed.</p>
<h2>Quick Things to Try</h2>
<ul>
  <li>Open <strong>Ask AI</strong> on the right and try: <em>"Make a sales report for November"</em></li>
  <li>Ask: <em>"Show low stock inventory items"</em> or <em>"Show Q4 budget summary"</em></li>
  <li>Test the no-guessing rule: <em>"Show sales for January 2025"</em></li>
  <li>Click the red <strong>Notes</strong> button in the top bar anytime for instant emergency playbooks and live contacts.</li>
</ul>
<table>
  <tr><th>Module</th><th>Best For</th><th>Export Format</th></tr>
  <tr><td>Word</td><td>Letters, Reports, Invoices, Meeting Minutes</td><td>.docx (Word)</td></tr>
  <tr><td>Sheets</td><td>Budgets, Sales Trackers, Expense Logs, Inventory</td><td>.xlsx (Excel)</td></tr>
  <tr><td>PowerPoint</td><td>Pitch Decks, Monthly Reviews, Onboarding</td><td>.pptx (PowerPoint)</td></tr>
  <tr><td>Notes</td><td>Fire, Medical, IT Outage &amp; Evacuation Notes</td><td>Print / Offline Copy</td></tr>
</table>`,
      },
    },
    {
      id: 2,
      title: 'Q4 2026 Department Budget',
      module: 'sheets',
      template_type: 'budget',
      owner_id: 2,
      owner_name: 'Priya Nair',
      visibility: 'org',
      department: 'Finance',
      is_pinned: true,
      created_at: now,
      updated_at: now,
      content: {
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
      },
    },
    {
      id: 3,
      title: 'Grace Office — Overview Deck',
      module: 'slides',
      template_type: 'pitch',
      owner_id: 1,
      owner_name: 'Aarav Mehta',
      visibility: 'org',
      department: 'Executive',
      is_pinned: true,
      created_at: now,
      updated_at: now,
      content: {
        theme: 'indigo',
        slides: [
          {
            id: 's1',
            title: 'Grace Office — Q4 2026 Review',
            subtitle: 'Standalone Office Suite with Hardcoded Sample Data',
            bullets: [
              'Four unified modules: Docs, Sheets, Slides & Emergency Notes',
              'Safe AI tool-calling: zero guessed numbers, real dataset rows only',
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
              'Step 3: Role guard checks permissions & filters dataset rows',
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
              'Verified contacts & incident history built straight in',
              'Works completely offline inside the browser',
            ],
            footer: 'Safety & Continuity',
          },
        ],
      },
    },
    {
      id: 4,
      title: 'Fire Emergency Response Plan',
      module: 'emergency',
      template_type: 'fire',
      owner_id: 1,
      owner_name: 'Aarav Mehta',
      visibility: 'org',
      department: 'Operations',
      is_pinned: true,
      created_at: now,
      updated_at: now,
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
      id: 5,
      title: 'Medical Emergency Protocol',
      module: 'emergency',
      template_type: 'medical',
      owner_id: 1,
      owner_name: 'Aarav Mehta',
      visibility: 'org',
      department: 'Operations',
      is_pinned: true,
      created_at: now,
      updated_at: now,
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
      id: 6,
      title: 'IT Outage & Cyber Incident Playbook',
      module: 'emergency',
      template_type: 'it_outage',
      owner_id: 1,
      owner_name: 'Aarav Mehta',
      visibility: 'org',
      department: 'Operations',
      is_pinned: true,
      created_at: now,
      updated_at: now,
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
      id: 7,
      title: 'Full Campus Evacuation Guide',
      module: 'emergency',
      template_type: 'evacuation',
      owner_id: 1,
      owner_name: 'Aarav Mehta',
      visibility: 'org',
      department: 'Operations',
      is_pinned: true,
      created_at: now,
      updated_at: now,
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
}
