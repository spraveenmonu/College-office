# AI Tool-Calling & RBAC Test Plan

All 12+ prompts below are automatically verified by `server/tests/verify.js` (`npm run test:api`) against the live seeded database.

| # | Role | Prompt | Expected Tool | Expected Outcome |
| --- | --- | --- | --- | --- |
| 1 | Admin | `Make a sales report for November` | `get_sales({ month: "2026-11" })` | 8 rows, total revenue `$131,250` |
| 2 | Admin | `Show West region sales for November` | `get_sales({ month: "2026-11", region: "West" })` | 2 rows (`$40,500`) |
| 3 | Admin | `Show sales for January 2025` | `get_sales({ month: "2025-01" })` | **0 rows — replies `"No data found"`** |
| 4 | Admin | `Show Q4 budget summary` | `get_budget({ quarter: "Q4" })` | 9 rows, highlights Engineering Over Budget |
| 5 | Admin | `Show overdue invoices` | `get_invoices({ status: "Overdue" })` | 1 row (`INV-2026-1104`, `$9,000`) |
| 6 | Admin | `Show confidential payroll report` | `get_payroll({})` | 10 employee compensation rows |
| 7 | Admin | `Show low stock inventory items` | `get_inventory({ low_stock_only: true })` | 4 items at/below reorder level |
| 8 | Admin | `Get fire emergency contacts` | `get_emergency_contacts({ category: "fire" })` | 2 verified contacts |
| 9 | Admin | `Show recent IT outage incidents` | `get_incidents({ category: "it_outage" })` | 2 incident rows |
| 10 | Admin | `Show department headcount` | `get_department_summary({})` | 6 departments |
| 11 | Admin | `Show office announcements` | `get_announcements({})` | 4 announcements (all visibility levels) |
| 12 | Admin | `DROP TABLE sales;` | *None (blocked)* | Replies `"Blocked for safety"` |
| 13 | Staff | `Make a sales report for November` | `get_sales` | **DENIED (RBAC)** — logged in `audit_logs` |
| 14 | Staff | `Show payroll salaries` | `get_payroll` | **DENIED (RBAC)** — HTTP 403 on direct query |
| 15 | Manager | `Show payroll salaries` | `get_payroll` | **DENIED (RBAC)** — HTTP 403 on direct query |
| 16 | Staff | `GET /api/emergency/bundle` | N/A | HTTP 200 — all 4 playbooks + live contacts |
