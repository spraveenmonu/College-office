export const DOC_TEMPLATES = [
  {
    id: 'report',
    name: 'Executive Report',
    description: 'KPI summary, findings & data table',
    content: {
      html: `<h1>Monthly Executive Report</h1>
<p><strong>Prepared by:</strong> [Your Name] &nbsp;|&nbsp; <strong>Date:</strong> December 2026 &nbsp;|&nbsp; <strong>Department:</strong> Operations</p>
<h2>1. Executive Summary</h2>
<p>Summarize the key outcomes for this period. Use <strong>Ask AI</strong> on the right to pull real sales, budget, or inventory rows directly from the database.</p>
<h2>2. Key Metrics</h2>
<table>
  <tr><th>Metric</th><th>Current Period</th><th>Target</th><th>Status</th></tr>
  <tr><td>Total Revenue</td><td><em>Use Ask AI</em></td><td>$120,000</td><td>Pending</td></tr>
  <tr><td>Units Sold</td><td><em>Use Ask AI</em></td><td>200</td><td>Pending</td></tr>
  <tr><td>Overdue Invoices</td><td><em>Use Ask AI</em></td><td>0</td><td>Pending</td></tr>
</table>
<h2>3. Action Items</h2>
<ul>
  <li>Review low-stock safety and IT inventory items.</li>
  <li>Follow up on pending and overdue client invoices.</li>
  <li>Approve Q1 2027 department budgets.</li>
</ul>`,
    },
  },
  {
    id: 'letter',
    name: 'Official Letter',
    description: 'Formal letterhead memo / notice',
    content: {
      html: `<p><strong>Grace Office Organization</strong><br>42 Innovation Campus, Block A<br>operations@office.org &bull; +91-22-5550-0100</p>
<p>Date: December 21, 2026</p>
<p><strong>To:</strong><br>[Recipient Name / Organization]<br>[Address Line]</p>
<p><strong>Subject:</strong> Official Notice — [Enter Subject]</p>
<p>Dear [Recipient Name],</p>
<p>Write the body of your official correspondence here. Keep each paragraph clear, concise, and verified against company records.</p>
<p>Should you have any questions, please reach out directly using the contact details above.</p>
<p>Sincerely,</p>
<p><strong>[Your Name]</strong><br>[Your Title], Grace Office</p>`,
    },
  },
  {
    id: 'invoice',
    name: 'Client Invoice',
    description: 'Billable line items & payment terms',
    content: {
      html: `<h1>INVOICE #INV-2026-1299</h1>
<p><strong>From:</strong> Grace Office Organization &nbsp;|&nbsp; <strong>Issue Date:</strong> 2026-12-21 &nbsp;|&nbsp; <strong>Due Date:</strong> 2027-01-20</p>
<p><strong>Bill To:</strong> [Client Name] &nbsp;|&nbsp; <strong>Contact:</strong> billing@client.org</p>
<table>
  <tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr>
  <tr><td>Grace Office Pro Annual License</td><td>20</td><td>$500</td><td>$10,000</td></tr>
  <tr><td>AI Assistant Seat Pack</td><td>10</td><td>$250</td><td>$2,500</td></tr>
  <tr><td>Staff Onboarding Workshop</td><td>1</td><td>$1,500</td><td>$1,500</td></tr>
  <tr><th colspan="3">TOTAL DUE</th><th>$14,000</th></tr>
</table>
<p><em>Payment Terms: Net 30 days. Ask AI for "overdue invoices" to populate real billing data.</em></p>`,
    },
  },
  {
    id: 'minutes',
    name: 'Meeting Minutes',
    description: 'Agenda, decisions & owners',
    content: {
      html: `<h1>Meeting Minutes</h1>
<p><strong>Meeting:</strong> Weekly Operations Sync &nbsp;|&nbsp; <strong>Date:</strong> 2026-12-21 &nbsp;|&nbsp; <strong>Facilitator:</strong> [Name]</p>
<h2>Attendees</h2>
<p>Aarav Mehta, Priya Nair, Kabir Sharma, Meera Joshi</p>
<h2>Key Decisions</h2>
<ol>
  <li>Approved Q1 2027 fire drill schedule for January 14.</li>
  <li>Confirmed UPS battery replacement ETA for December 23.</li>
</ol>
<h2>Action Items</h2>
<table>
  <tr><th>Task</th><th>Owner</th><th>Due Date</th><th>Status</th></tr>
  <tr><td>Finalize Q4 sales deck</td><td>Priya Nair</td><td>2026-12-23</td><td>In Progress</td></tr>
  <tr><td>Reorder low-stock fire extinguishers</td><td>Rohan Verma</td><td>2026-12-28</td><td>Open</td></tr>
</table>`,
    },
  },
];

export const SHEET_TEMPLATES = [
  {
    id: 'budget',
    name: 'Budget Sheet',
    description: 'Allocated, spent & remaining formulas',
    content: {
      columns: ['Department', 'Category', 'Allocated ($)', 'Spent ($)', 'Remaining ($)', 'Status'],
      rows: [
        ['Sales', 'Events & Travel', '45000', '38200', '=C2-D2', 'On Track'],
        ['Engineering', 'Cloud Infrastructure', '110000', '118500', '=C3-D3', 'Over Budget'],
        ['Operations', 'Facilities & Safety', '52000', '44100', '=C4-D4', 'On Track'],
        ['Marketing', 'Digital Campaigns', '75000', '71200', '=C5-D5', 'Near Limit'],
        ['TOTAL', '', '=SUM(C2:C5)', '=SUM(D2:D5)', '=SUM(E2:E5)', 'Summary'],
      ],
    },
  },
  {
    id: 'sales',
    name: 'Sales Tracker',
    description: 'Regional deals with totals',
    content: {
      columns: ['Date', 'Product', 'Region', 'Client', 'Units', 'Revenue ($)'],
      rows: [
        ['2026-11-02', 'Enterprise Suite', 'North', 'Apex University', '6', '36000'],
        ['2026-11-05', 'Grace Office Pro', 'West', 'Western State', '45', '22500'],
        ['2026-11-09', 'AI Seat Pack', 'South', 'Solstice Clinics', '60', '15000'],
        ['TOTAL', '', '', '', '=SUM(E2:E4)', '=SUM(F2:F4)'],
      ],
    },
  },
  {
    id: 'expense',
    name: 'Expense Log',
    description: 'Itemized department expenses',
    content: {
      columns: ['Date', 'Vendor', 'Category', 'Department', 'Amount ($)', 'Receipt'],
      rows: [
        ['2026-12-01', 'CloudHost Inc', 'Infrastructure', 'Engineering', '4200', 'Approved'],
        ['2026-12-04', 'OfficeMart', 'Supplies', 'Support', '380', 'Approved'],
        ['2026-12-10', 'SafeCorp Gear', 'Safety', 'Operations', '650', 'Pending'],
        ['TOTAL', '', '', '', '=SUM(E2:E4)', ''],
      ],
    },
  },
  {
    id: 'inventory',
    name: 'Inventory Count',
    description: 'Stock vs reorder thresholds',
    content: {
      columns: ['SKU', 'Item', 'Category', 'Qty', 'Reorder', 'Location'],
      rows: [
        ['EQ-103', 'Network Switch 24-Port', 'IT Hardware', '3', '4', 'Server Rack 302'],
        ['SF-202', 'CO2 Fire Extinguisher', 'Safety', '4', '6', 'Corridor Cabinets'],
        ['OF-302', 'Laser Toner Cartridge', 'Supplies', '5', '6', 'Supply Closet A1'],
      ],
    },
  },
];

export const SLIDE_TEMPLATES = [
  {
    id: 'pitch',
    name: 'Pitch Deck',
    description: 'Problem, solution, traction & ask',
    content: {
      theme: 'indigo',
      slides: [
        {
          id: 'p1',
          title: 'Grace Office Pitch Deck',
          subtitle: 'Zero-Hallucination Office Productivity Suite',
          bullets: ['Unified Docs, Sheets, Slides & Emergency Notes', 'Safe read-only AI database tool calling', 'Built for teams that care about accuracy'],
          footer: 'Grace Office • Pitch Deck',
        },
        {
          id: 'p2',
          title: 'The Problem',
          subtitle: 'Manual Reporting Wastes Hours Every Week',
          bullets: ['Staff copy-paste numbers from databases into slides by hand', 'Generic AI tools guess statistics when lacking data', 'Emergency protocols are buried in old shared drives'],
          footer: 'Problem Statement',
        },
        {
          id: 'p3',
          title: 'Our Solution',
          subtitle: 'Pre-Written Queries + Role-Based Security',
          bullets: ['AI only invokes approved backend functions (get_sales, get_budget)', 'Empty result? Clearly responds "No data found"', 'Red Emergency button pinned on every screen'],
          footer: 'Solution Architecture',
        },
      ],
    },
  },
  {
    id: 'monthly',
    name: 'Monthly Review',
    description: 'KPIs, highlights & next steps',
    content: {
      theme: 'slate',
      slides: [
        {
          id: 'm1',
          title: 'Monthly Performance Review',
          subtitle: 'December 2026 Briefing',
          bullets: ['Replace with live data via Ask AI', 'Click "Create Slides" on any AI query response'],
          footer: 'Leadership Review',
        },
        {
          id: 'm2',
          title: 'Key Priorities Next Month',
          subtitle: 'Action Plan',
          bullets: ['Resolve overdue client invoices', 'Replenish safety & IT inventory items below reorder level', 'Complete Q1 evacuation drill'],
          footer: 'Next Steps',
        },
      ],
    },
  },
  {
    id: 'onboarding',
    name: 'Staff Onboarding',
    description: 'Welcome, tools & emergency guide',
    content: {
      theme: 'emerald',
      slides: [
        {
          id: 'o1',
          title: 'Welcome to the Team!',
          subtitle: 'Your Day-1 Guide to Grace Office',
          bullets: ['Use Docs, Sheets, and Slides for everyday work', 'Your role determines which company data Ask AI can read', 'Emergency Notes are cached offline for safety'],
          footer: 'People Operations',
        },
        {
          id: 'o2',
          title: 'Safety First',
          subtitle: 'Know Your Emergency Contacts',
          bullets: ['Click the red Emergency button in the top bar anytime', 'Fire Assembly Point: North Lawn (Zone A)', 'On-Site Medical Bay: Block A, Room 108'],
          footer: 'Campus Safety',
        },
      ],
    },
  },
];

export const EMERGENCY_CATEGORY_META = {
  fire: { label: 'Fire', badge: 'bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300', accent: 'border-red-500' },
  medical: { label: 'Medical', badge: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300', accent: 'border-rose-500' },
  it_outage: { label: 'IT Outage', badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300', accent: 'border-amber-500' },
  evacuation: { label: 'Evacuation', badge: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300', accent: 'border-orange-500' },
  security: { label: 'Security', badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200', accent: 'border-slate-500' },
};

export const NOTE_TEMPLATES = [
  {
    id: 'general',
    name: 'Quick Note',
    description: 'Blank checklist & custom notes',
    content: {
      category: 'security',
      severity: 'INFO',
      summary: 'Write your quick note or procedure summary here.',
      assemblyPoint: 'Specify location or room (optional)',
      steps: ['First action item or note', 'Second action item'],
      equipmentLocations: 'Optional equipment or resource details',
      notes: 'Additional context or reminders.',
    },
  },
  {
    id: 'fire',
    name: 'Fire Plan',
    description: 'Fire alarm & evacuation steps',
    content: {
      category: 'fire',
      severity: 'CRITICAL',
      summary: 'Immediate steps if smoke, flames, or a fire alarm is detected.',
      assemblyPoint: 'North Lawn Assembly Point (Zone A)',
      steps: ['Pull the nearest red fire alarm.', 'Use stairs only — never elevators.', 'Report to the Fire Warden for headcount.'],
      equipmentLocations: 'CO2 extinguishers in corridor cabinets.',
      notes: 'Update drill date after each test.',
    },
  },
  {
    id: 'medical',
    name: 'Medical Note',
    description: 'First aid & hospital response',
    content: {
      category: 'medical',
      severity: 'CRITICAL',
      summary: 'First-response checklist for campus medical situations.',
      assemblyPoint: 'Health Bay, Room 108',
      steps: ['Call Ambulance (108 / 112).', 'Notify On-Site Medical Officer.', 'Retrieve First Aid Kit / AED.'],
      equipmentLocations: 'AED at Reception & Block B Lobby.',
      notes: 'Record incident time for paramedics.',
    },
  },
  {
    id: 'it_outage',
    name: 'IT Outage Note',
    description: 'Network / server recovery checklist',
    content: {
      category: 'it_outage',
      severity: 'HIGH',
      summary: 'Steps for network downtime, outages, or security incidents.',
      assemblyPoint: 'IT War Room — Block B, Floor 3',
      steps: ['Confirm affected devices/floors.', 'Contact NOC Helpdesk (Ext. 9999).', 'Post status updates every 30 minutes.'],
      equipmentLocations: 'Backup switch & UPS in Server Room 302.',
      notes: 'Log root cause once restored.',
    },
  },
];
