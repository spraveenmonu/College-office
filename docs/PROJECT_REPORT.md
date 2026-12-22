# Grace Office — Project Report (v1.0)

## 1. Idea & Problem Statement
Staff across offices and colleges spend hours formatting recurring documents (sales reports, invoices, budget sheets, briefing decks) and manually looking up figures across spreadsheets or databases. Generic AI tools worsen accuracy risks by inventing plausible-sounding numbers when data is missing. **Grace Office** combines ready-made templates across four individual modules (**Word**, **Sheets**, **PowerPoint**, and **Notes**) with a safe AI assistant strictly bound to pre-written, read-only, role-checked functions.

## 2. Requirements & Implemented Features
- **Individual App Launcher (`HomeHub.jsx`):** After login, users see 4 separate app cards (**Word**, **Sheets**, **PowerPoint**, **Notes**) that each open a dedicated, scrollable, distraction-free workspace.
- **Role-Based Access Control (RBAC):** `Admin`, `Manager`, and `Staff` roles control sensitive data queries (`sales`, `budgets`, `invoices`, `payroll`, `audit_logs`), while every logged-in user can freely edit, save, create, and delete files across all 4 modules.
- **Zero-Hallucination Safe AI (`mockBackend.js` & `server/src/tools.js`):**
  - 11 pre-written read-only query functions (`get_sales`, `get_budget`, `get_invoices`, `get_payroll`, `get_employees`, `get_department_summary`, `get_inventory`, `get_emergency_contacts`, `get_incidents`, `get_announcements`, `get_audit_logs`)
  - Returns **"No data found"** when 0 rows match (e.g., *January 2025 sales*)
  - Blocks raw SQL strings (`DROP TABLE`, `DELETE FROM`, etc.) and records audit logs
- **Built-In AI Quick-Action Bars (`aiActions.js`):**
  - **Word AI:** *Polish*, *Summarize*, *Action Items*, *Format Memo*, *Insert Nov Sales*
  - **Sheets AI:** *Auto-Total (`=SUM`)*, *Insights*, *Load Q4 Budget*, *Load Nov Sales*, *Clean Grid*
  - **PowerPoint AI:** *Draft from Outline*, *Build Sales Deck*, *Build Budget Deck*, *Action Plan Slide*, *Summary Slide*
  - **Notes AI:** *Generate Checklist* (Power Cut, Phishing, Event Setup, Visitor First Aid), *Condense to 3 Steps*, *Attach Live Contacts*, *Readiness Check*
- **Customization & Usability:**
  - Independent per-module **Style** tab (8 fonts, 11–24px font size, text color, accent color, page tint)
  - Smooth vertical & horizontal scrolling across all 4 modules; **Sheets** horizontal scrollbar anchored directly beneath the table
  - Dark mode toggle, version history snapshots & restore, keyboard save (`Ctrl+S`), and offline `localStorage` caching for **Notes**
- **Native Exports & A4 Print / PDF (`PrintModal.jsx` + `exporters.js`):**
  - Native exports: `.docx`, `.xlsx`, `.pptx`
  - **Print / PDF Modal** powered by `jsPDF` + strict `@media print` CSS:
    - Default **A4** paper size (also supports Letter & Legal) and Portrait/Landscape orientation
    - Default **Black & White** mode (**pure white `#FFFFFF` page + pure black `#000000` text in both Dark & Light mode**), plus **Color** toggle (white page with accents)
    - One-click **Download PDF** and **Print Now**

## 3. Architecture Modes
- **Default Standalone Browser Mode:** Zero backend or API key needed (`client/src/mockData.js` + `mockBackend.js` + `localStorage`). Deploy `client/dist` directly to Vercel, Netlify, or GitHub Pages.
- **Optional Full-Stack Server Mode (`server/`):** Node.js + Express + built-in SQLite (`node:sqlite`) + optional Claude API tool-use loop (`ANTHROPIC_API_KEY`). Enable via `VITE_USE_REMOTE_API=true` in `client/.env`.

## 4. 12-Week Project Plan (Reference)
| Weeks | Milestone |
| --- | --- |
| 1–2 | Requirements, screen sketches, ER schema |
| 3–4 | Auth, RBAC, API adapter, Word module + `.docx` export |
| 5–6 | Sheets (formulas + `.xlsx`) & PowerPoint (`.pptx`) |
| 7 | Notes + live verified contacts + offline cache |
| 8–9 | Safe AI tool-calling, Ask AI drawer & in-module AI bars |
| 10 | Functional, AI accuracy, RBAC, scrolling & Print/PDF testing |
| 11–12 | Deployment & documentation (Markdown + 8-page PDF report) |

## 5. Verification Summary
- All 16 AI, empty-query, SQL-blocking & RBAC tests passed (`Nov 2026 sales = 8 rows / \$131,250`, `Jan 2025 = 0 rows → "No data found"`, `low stock = 4 items`, Staff blocked from `sales`/`payroll`, Manager blocked from `payroll`, full editing unlocked across all 4 modules).
- All `aiActions.js` unit assertions passed.
- Production build (`npm run build`) succeeded cleanly with exit code `0` (including `jsPDF`).

## 6. Maintenance & Future Ideas
- Voice-to-prompt input via Web Speech API
- Installable mobile companion app / PWA service worker
- Real-time collaborative editing (Yjs / WebSockets)
- Expanded templates (Purchase Orders, HR Offer Letters, Lab Safety Forms)
- PostgreSQL production migration with automated daily backups and SSO (Google Workspace / Microsoft Entra)
- Live interactive charts inside Sheets & PowerPoint
