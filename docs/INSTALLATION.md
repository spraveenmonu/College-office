# Installation & Deployment Guide

## Local Development

### Prerequisites
- Node.js **22.5+** (built-in `node:sqlite` requires zero native build tools)
- npm 10+

### Setup & Run
```bash
npm run install:all
cp server/.env.example server/.env   # Optional: add ANTHROPIC_API_KEY
```

Run the backend and frontend in two terminals:
```bash
# Terminal 1 — Backend API (http://localhost:4000)
npm run dev:server

# Terminal 2 — Frontend UI (http://localhost:5173)
npm run dev:client
```

Run the automated end-to-end test suite (while the server is running):
```bash
npm run test:api
```

## Production Deployment (Vercel + Render / Railway)

### 1. Backend & Database (Render or Railway)
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Environment Variables:
  - `PORT=4000` (or platform-assigned)
  - `JWT_SECRET=<strong-random-64-char-string>`
  - `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`
  - `ANTHROPIC_API_KEY=<your-claude-api-key>` *(optional — keep secret, never commit!)*
  - `CLAUDE_MODEL=claude-3-5-sonnet-20241022`

> **Switching SQLite → PostgreSQL:** Replace `DatabaseSync` queries in `server/src/db.js` and `server/src/tools.js` with `pg` `Pool` (`$1, $2` placeholders instead of `?`). All schema tables map 1-to-1 to PostgreSQL (`INTEGER GENERATED ALWAYS AS IDENTITY`, `DOUBLE PRECISION`, `TEXT`, `TIMESTAMPTZ`).

### 2. Frontend (Vercel)
- Root Directory: `client`
- Build Command: `npm run build`
- Output Directory: `dist`
- Environment Variable:
  - `VITE_API_URL=https://<your-backend-url>`
