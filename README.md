# Grace Office — PHP Edition (Deep Navy & Crisp Blue UI)

Grace Office is now built in **pure PHP + custom Deep Navy & Blue CSS + vanilla JavaScript** (no React, no Tailwind CSS, no Composer, no database server required).

## How to Run

### Option 1 — Built-in PHP Server
```bash
php -S localhost:8000
```
Open `http://localhost:8000` in your browser.

### Option 2 — XAMPP / WAMP / Laragon
Copy this folder into `C:\xampp\htdocs\grace-office` and open:
`http://localhost/grace-office`

> **Tip (if PHP is not installed yet):** Run `winget install PHP.PHP.8.3` in PowerShell, or install XAMPP/Laragon.

## Demo Login Credentials
| Role | Email | Password | Data Access |
| --- | --- | --- | --- |
| **Admin** | `admin@office.org` | `admin123` | Full access incl. Payroll & Audit Logs |
| **Manager** | `manager@office.org` | `manager123` | Sales, Budgets, Invoices & Directory |
| **Staff** | `staff@office.org` | `staff123` | Notes, Directory & Inventory |

*(Change any password in **Settings → Change Password** — you will be prompted to confirm and save your new credentials!)*

## Key Files (PHP App at Project Root)
- `index.php` — Entry page (Login + Dashboard + Individual Module Workspaces + Settings)
- `api.php` — JSON API (Login, Change Password, Files CRUD, Version History, RBAC Dashboard Charts, Safe AI Tool Calling, Audit Logs)
- `export.php` — Zero-dependency pure-PHP exporters (`.pdf` A4 B&W default / Color, `.docx`, `.xlsx`, `.pptx`)
- `includes/seed.php` — Hardcoded organization dataset (auto-seeded to `data/store.json`)
- `includes/store.php` — JSON datastore + `password_hash()` / `password_verify()` auth
- `includes/tools.php` — 11 strict read-only AI tool functions + RBAC + audit logging
- `includes/export_helpers.php` — Pure-PHP ZIP (OOXML) & PDF 1.4 writers
- `assets/css/style.css` — Custom White & Purple design system + Dark Mode + A4 Black & White `@media print`
- `assets/js/app.js` — Vanilla JS UI controller

*(Pure PHP workspace — old React/Tailwind/Node files have been removed.)*
