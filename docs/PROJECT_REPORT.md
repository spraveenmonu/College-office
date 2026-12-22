# Grace Office — Project Report

## 1. Idea & Problem Statement
Staff across offices and colleges spend hours formatting recurring documents (sales reports, invoices, budget sheets, briefing decks) and manually looking up figures across spreadsheets or databases. Generic AI tools worsen accuracy risks by inventing plausible-sounding numbers when data is missing. **Grace Office** combines ready-made templates across four essential modules with an AI assistant strictly bound to safe, read-only, role-checked database functions.

## 2. Requirements Summary
- **Functional (Implemented):**
  - Role-based authentication (`Admin`, `Manager`, `Staff`)
  - Four modules with predefined templates: **Docs**, **Sheets**, **Slides**, **Emergency Notes**
  - Save, open, search, delete, and **version history with restore**
  - **Ask AI** panel wired to parameterized backend query functions (`get_sales`, `get_budget`, etc.)
  - Real file exports: **`.docx`**, **`.xlsx`**, **`.pptx`**, and printable Emergency Notes
  - Always-visible red **Emergency** Quick Access modal with offline `localStorage` caching
  - Extras included: **AI Rewrite & Summarize**, **Dark Mode**, **Safe DB Tool Explorer**, **Audit Logging**
- **Non-Functional:** Fast Vite SPA, parameterized SQL (zero SQL injection surface), scrypt password hashing, HMAC-signed JWTs, zero-hallucination AI design.

## 3. 12-Week Project Plan (Reference)
| Weeks | Milestone |
| --- | --- |
| 1–2 | Requirements, Figma wireframes, DB schema |
| 3–4 | Auth, RBAC, backend API, Docs module |
| 5–6 | Sheets (with formula engine + `.xlsx`) & Slides (`.pptx`) |
| 7 | Emergency Notes + live DB contacts + offline cache |
| 8–9 | AI tool-calling service & audit logs |
| 10 | Functional, AI accuracy & RBAC testing |
| 11–12 | Deployment (Vercel + Render/Railway) & documentation |

## 4. Maintenance & Future Ideas
- Voice-to-prompt input via Web Speech API
- Dedicated mobile companion app (React Native / PWA service worker)
- Real-time collaborative editing (Yjs / WebSockets)
- Expanded department templates (Purchase Orders, HR Offer Letters, Lab Incident Forms)
- PostgreSQL production migration with automated daily backups and SSO (Google Workspace / Microsoft Entra)
