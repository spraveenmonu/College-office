# User Guide — Grace Office

## 1. Logging In
Open the app and either enter credentials or click one of the three **Quick Demo Login** cards (`Admin`, `Manager`, `Staff`). Your role badge appears in the top bar and governs which company data **Ask AI** and **DB Tools** can access.

## 2. Navigation Layout
- **Left Sidebar:** Switch between **Docs**, **Sheets**, **Slides**, and **Emergency**, create new files from templates, search saved files, and sign out.
- **Center Canvas:** Full editor for the selected module.
- **Top Bar:** Edit document title, **Save** (`Ctrl+S`), inspect **Version History**, **Export** (`.docx`, `.xlsx`, `.pptx`, or Print), open **DB Tools**, toggle **Dark Mode**, toggle **Ask AI**, and click the red **Emergency** button anytime.
- **Right Panel (`Ask AI`):** Ask questions in plain English, inspect the exact database function trace badge, and push verified results straight into Docs, Sheets, or Slides with one click.

## 3. Using the Four Modules
- **Docs:** Rich-text editing (headings, bold/italic/underline, highlight, alignment, lists, quotes, resizable tables). Templates: *Executive Report, Official Letter, Client Invoice, Meeting Minutes*.
- **Sheets:** Editable spreadsheet grid with formula bar supporting `=SUM`, `=AVG`, `=MIN`, `=MAX`, `=COUNT`, and cell arithmetic like `=C2-D2`. Export directly to `.xlsx`.
- **Slides:** Slide strip sidebar, 16:9 canvas editor, themes, KPI cards, bullet editor, reorder/duplicate/delete slides. Export directly to `.pptx`.
- **Emergency Notes:** Pre-built playbooks for **Fire**, **Medical**, **IT Outage**, and **Evacuation**. Pulls live contacts from the `emergency_contacts` table and automatically caches them in `localStorage` so they remain accessible even if the backend goes offline.

## 4. Asking the AI Safely
- Example prompts:
  - *"Make a sales report for November"*
  - *"Show Q4 budget summary"*
  - *"Show overdue invoices"*
  - *"Show low stock inventory items"*
  - *"Get fire emergency contacts"*
  - *"Show sales for January 2025"* → returns **"No data found"** (never fabricates rows!)
- On **Docs**, use **AI Rewrite** and **Summarize** buttons at the top of the Ask AI panel to polish or condense your active document.
