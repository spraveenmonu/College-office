# System Architecture & Database Design

## 1. System Architecture

The AI service **never touches the database directly**. All reads go through the Express API's safe tool gateway, which verifies authentication, checks role permissions, runs parameterized queries, and records an audit log.

```mermaid
flowchart LR
    U["User Browser (React + Vite + Tailwind)"] -->|"HTTPS + Bearer Token"| API["Express API Server"]
    API --> AUTH["Auth & RBAC Middleware (Admin / Manager / Staff)"]
    AUTH --> FILES["Files & Version History Routes"]
    AUTH --> EMERG["Emergency Bundle Route (Offline Cached)"]
    AUTH --> AI["AI Service (Claude Tool-Use or Local Engine)"]
    AI -->|"Selects pre-written tool"| GATE["Safe Tool Registry (server/src/tools.js)"]
    GATE -->|"Role Check + Audit Log"| DB[("SQLite / PostgreSQL Database")]
    FILES --> DB
    EMERG --> DB
```

## 2. Database ER Diagram

```mermaid
erDiagram
    USERS ||--o{ FILES : owns
    FILES ||--o{ FILE_VERSIONS : snapshots
    USERS ||--o{ AUDIT_LOGS : generates

    USERS {
        int id PK
        string name
        string email
        string password_hash
        string role
        string department
        string title
    }

    FILES {
        int id PK
        string title
        string module
        string template_type
        text content_json
        int owner_id FK
        string visibility
        string department
        datetime updated_at
    }

    FILE_VERSIONS {
        int id PK
        int file_id FK
        int version_number
        text content_json
        string saved_by
        string note
        datetime created_at
    }

    SALES {
        int id PK
        string month
        string date
        string product
        string region
        string client
        int units
        real revenue
    }

    BUDGETS {
        int id PK
        int fiscal_year
        string quarter
        string department
        string category
        real allocated
        real spent
        string status
    }

    INVOICES {
        int id PK
        string invoice_number
        string client
        string month
        real amount
        string status
    }

    PAYROLL {
        int id PK
        string employee_name
        string department
        real base_salary
        real bonus
        string pay_period
    }

    INVENTORY {
        int id PK
        string sku
        string item_name
        string category
        int quantity
        int reorder_level
        string location
    }

    EMERGENCY_CONTACTS {
        int id PK
        string name
        string role
        string category
        string phone
        string location
        int priority
    }

    INCIDENTS {
        int id PK
        string title
        string category
        string severity
        string reported_date
        string status
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        string user_role
        string tool_name
        string params_json
        string status
        int row_count
    }
```

## 3. Safe AI Tool-Calling Sequence

```mermaid
sequenceDiagram
    actor User
    participant UI as Ask AI Panel
    participant API as Express /api/ai/ask
    participant LLM as Claude API / Local Engine
    participant Tool as executeSafeTool()
    participant DB as SQLite / Postgres

    User->>UI: "Make a sales report for November"
    UI->>API: POST /api/ai/ask (JWT)
    API->>LLM: Prompt + Approved Tool Schemas
    LLM-->>API: tool_use: get_sales({ month: "2026-11" })
    API->>Tool: Check role (manager/admin)
    alt Allowed
        Tool->>DB: SELECT ... FROM sales WHERE month = ?
        DB-->>Tool: 8 verified rows
        Tool->>DB: INSERT audit_logs (allowed)
        Tool-->>API: rows + computed summary
    else Denied
        Tool->>DB: INSERT audit_logs (denied)
        Tool-->>API: Access Denied error
    end
    API-->>UI: Formatted reply + tool call badge + exportable dataset
```
