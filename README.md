# ERP POC V1 - Approval Flow Orchestration App

A standalone AI agentic POC that centralizes and automates cross-departmental approval flows for finance-related activities (Tenders/RFPs, policy updates, staff transfers, appointments).

## Architecture

| Layer | Tech | Details |
|-------|------|---------|
| Frontend | React 18 + Vite + Tailwind CSS | `client/` — monolithic `App.jsx` (all pages in one file) |
| Backend | Node.js + Express + SQLite (sql.js) | `server/` — Express API with 4 route groups |
| Database | SQLite via sql.js | `server/src/erp_poc.sqlite` — file-based, auto-saves every 5s |
| AI | OpenAI API (mock fallback) | `server/src/routes/ai.js` — triage, compliance, summarize, apply-triage |
| Deployment | Render free tier (single service) | `render.yaml` blueprint — Express serves API + built client |

## Project Structure

```
ERP_POC_V1/
├── server/              # Express backend API
│   ├── src/
│   │   ├── index.js     # Entry point (serves API + built client in prod)
│   │   ├── db.js        # SQLite database + auto-seed on empty tables
│   │   ├── routes/      # API route handlers (workflows, requests, approvals, ai)
│   │   └── erp_poc.sqlite  # Database file (auto-created, gitignored)
│   ├── scripts/
│   │   └── seed.js      # Force-reset demo data: npm run seed
│   ├── test/            # Jest test suites (5 suites, 51 tests)
│   └── package.json
├── client/              # React frontend
│   ├── src/
│   │   ├── App.jsx      # All pages: Dashboard, Requests, Request Detail, New Request, Compliance, Workflows
│   │   ├── index.css    # Tailwind component layer
│   │   ├── main.jsx     # Router + app bootstrap
│   │   └── services/
│   │       └── api.js   # Axios API client
│   ├── test/            # Vitest test suites (5 files, 32 tests)
│   ├── dist/            # Built for production (gitignored)
│   ├── index.html       # Entry HTML + Google Fonts
│   └── package.json
├── CLAUDE.md            # Persistent project context (fixes log, Day 1-3 status, deploy notes)
├── DESIGN.md            # "The Intelligent Ledger" design system spec
├── DEMO_SCRIPT.md       # 10-minute client demo script (6 scenes + recovery playbook)
├── DEVLOG.md            # (optional) changelog
├── render.yaml          # Render.com blueprint for one-click deploy
├── package.json         # Root: setup, build, start, seed scripts
├── .gitignore
└── docker-compose.yml   # Legacy multi-service (API + Client + Postgres)
```

## Quick Start

### Prerequisites
- Node.js 20+

### Local Development

```bash
# 1. Install all dependencies (root + server + client)
npm run setup

# 2. Start the backend (port 5000)
cd server
npm run dev

# 3. Start the frontend (port 5173)
cd client
npm run dev

# 4. Open http://localhost:5173
```

Both services reload on change (nodemon + Vite HMR). The API uses relative URLs in production and a Vite `/api` proxy in dev.

### Tests

```bash
cd server && npm test      # 5 suites / 51 tests
cd client && npm test      # 5 files / 32 tests
```

### Seed / Re-seed Demo Data

```bash
# Stop the server first, then:
cd server
npm run seed               # Wipes + restores 5-request demo set
# Restart the server
```

The server also auto-seeds on boot whenever the workflows/requests tables are empty, so demo data survives restarts/spin-downs.

### Production (single service)

```bash
npm run build              # Build client dist
npm start                  # Serves API + client on port 5000
# Open http://localhost:5000
```

### Render.com Deploy (Free Tier)

1. Push this repo to GitHub
2. render.com → New + → Blueprint → select repo → Apply
3. `render.yaml` handles build (`npm run setup && npm run build`) and start (`npm start`)
4. Health check: `GET /api/health`

Free tier: 15-min spin-down, ~50s cold start. Demo data auto-reseeds on every cold start.

## Core Features

- **Dashboard** — stat strip (total / in review / approved / rejected) + recent-requests table
- **Requests** — list with status/department/activity-type filters
- **New Request** — submit with title, type, amount, department, optional workflow template
- **Request Detail** — request info, AI triage panel (brass), Activity timeline, decision history, record a decision
- **AI Triage** — categorize, risk score, suggested approvers, estimated cycle (mock engine; OpenAI-ready)
- **Compliance Center** — validate requests against policy text
- **Workflows** — read-only approval templates (Tender/RFP, Policy Update, Staff Transfer)
- **Audit Trail** — `GET /api/requests/:id/audit` chronological event log

## Known Limitations (POC Scope)

- No authentication / RBAC (hardcoded demo user)
- No document upload (text-only summarization)
- No reminders / escalation scheduler
- SQLite for POC; Postgres containerized in docker-compose for production
- OpenAI key not configured — deterministic mock AI engine (live-ready for GPT integration)

## License

MIT - Built for POC demonstration
