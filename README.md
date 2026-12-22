# Grace Office — Smart Office Suite (Standalone Mode)

Grace Office runs **100% standalone in the browser** with a built-in hardcoded organization dataset — no backend server, database setup, or API key required. Deploy `client/dist` straight to Vercel, Netlify, or GitHub Pages.

## Quick Start (One Command)

```bash
npm run dev
```

Open `http://localhost:5173` and click any demo login button:

| Role | Email | Password | Data Access |
| --- | --- | --- | --- |
| **Admin** | `admin@office.org` | `admin123` | All data, including confidential `payroll` & `audit_logs` |
| **Manager** | `manager@office.org` | `manager123` | Sales, Budgets, Invoices, Inventory, Directory, Emergency |
| **Staff** | `staff@office.org` | `staff123` | Emergency Contacts, Incidents, Directory (public), Inventory (qty), Announcements |

## What's Included
- **Hardcoded Dataset & Safe Tool-Calling Engine:** [mockData.js](client/src/mockData.js) + [mockBackend.js](client/src/mockBackend.js)
  - Strict read-only query functions (`get_sales`, `get_budget`, `get_invoices`, `get_payroll`, `get_employees`, `get_department_summary`, `get_inventory`, `get_emergency_contacts`, `get_incidents`, `get_announcements`, `get_audit_logs`)
  - Returns **"No data found"** when 0 rows match (e.g., *"Show sales for January 2025"*)
  - Enforces **Admin / Manager / Staff RBAC** and records allowed/denied audit logs in `localStorage`
  - Persists created/edited files and version history snapshots in `localStorage`
- **4 Modules + Exports:** Docs (TipTap → `.docx`), Sheets (formulas → `.xlsx`), Slides (`.pptx`), Emergency Notes (Fire, Medical, IT Outage, Evacuation + live contacts + Print/Offline)
- **Optional Full-Stack Backend:** The Node/Express + SQLite server in `server/` is still included if you want to connect a live backend later — set `VITE_USE_REMOTE_API=true` and `VITE_API_URL=http://localhost:4000` in `client/.env`.

## Production Build

```bash
npm run build
```

## Documentation
- [Project Report & Maintenance Roadmap](docs/PROJECT_REPORT.md)
- [System Architecture & Database ER Diagram](docs/ARCHITECTURE.md)
- [User Guide](docs/USER_GUIDE.md)
- [Installation & Deployment Guide](docs/INSTALLATION.md)
- [AI & RBAC Test Plan](docs/AI_TEST_PLAN.md)
