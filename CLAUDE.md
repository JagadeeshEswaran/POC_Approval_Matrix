# ERP POC V1 — Context Note

This file persists project context across model/provider/agent switches.

---

## Project Overview
**ERP Approval Flow Orchestration App** — A standalone AI agentic POC that centralizes and automates cross-departmental approval flows for finance-related activities (Tenders/RFPs, policy updates, staff transfers, appointments).

**Path:** `D:\Applications\ERP_POC_V1`  
**Status:** POC — Day 1 complete, Day 2 in planning  
**Target Delivery:** 3 days total

---

## Architecture

| Layer | Tech | Details |
|-------|------|---------|
| Frontend | React 18 + Vite + Tailwind CSS | `client/` — monolithic `App.jsx` (all pages in one file) |
| Backend | Node.js + Express + SQLite (sql.js) | `server/` — Express API with 4 route groups |
| Database | SQLite via `sql.js` | `server/src/erp_poc.sqlite` — file-based, auto-saves every 5s |
| AI | OpenAI API (mock fallback) | `server/src/routes/ai.js` — triage, compliance, summarize, apply-triage |
| Container | Docker Compose | `docker-compose.yml` — API, Client, Postgres (prod) |

---

## Currently Running Services (Background)

| Service | URL | Status |
|---------|-----|--------|
| Server (nodemon) | http://localhost:5000 | ✅ Running |
| Health check | http://localhost:5000/api/health | ✅ `{"status":"ok"}` |
| Client (Vite + HMR) | http://localhost:5173 | ✅ Running |

---

## API Endpoints

### Workflows
- `GET /api/workflows` — List all (3 seeded: Tender/RFP, Policy Update, Staff Transfer)
- `GET /api/workflows/:id` — Single workflow
- `POST /api/workflows` — Create
- `PUT /api/workflows/:id` — Update
- `DELETE /api/workflows/:id` — Delete

### Requests
- `GET /api/requests` — List (filters: `status`, `department`, `activity_type`)
- `GET /api/requests/:id` — Single
- `GET /api/requests/:id/audit` — Full audit trail (chronological; feeds the Activity timeline)
- `POST /api/requests` — Create (status defaults to `submitted`, audit log written)
- `PUT /api/requests/:id` — Update status/AI fields
- `DELETE /api/requests/:id` — Delete

### Approvals
- `GET /api/approvals/request/:requestId` — List for request
- `POST /api/approvals` — Create (decision: approved/rejected/sent_back, updates request status)
- `PUT /api/approvals/:id` — Update
- `DELETE /api/approvals/:id` — Delete

### AI (mock fallback when no OpenAI key)
- `POST /api/ai/triage` — Categorize + risk score + suggested approvers
- `POST /api/ai/compliance` — Policy compliance check
- `POST /api/ai/summarize` — Document summarization
- `POST /api/ai/apply-triage/:id` — Apply triage to request + audit log

### Health
- `GET /api/health` — `{"status":"ok","timestamp":"..."}`

---

## Database Tables

| Table | Purpose |
|-------|---------|
| `workflows` | Approval templates (3 seeded) |
| `requests` | Approval requests with AI fields |
| `approvals` | Individual approver decisions |
| `audit_log` | Full history of all actions |

---

## Test Status (All Passing)

**Backend — 48/48 tests passing** (`server/npm test` / `jest`)
- `test/db.test.js` — DB init, tables, seeding, runStmt helper
- `test/routes/workflows.test.js` — CRUD for workflows
- `test/routes/requests.test.js` — CRUD for requests + audit
- `test/routes/approvals.test.js` — CRUD for approvals + status transitions
- `test/routes/ai.test.js` — Mock AI triage/compliance/summarize/apply-triage

**Frontend — 32/32 tests passing** (`client/npm test` / `vitest`)
- `test/api.test.js` — 18 API service function tests
- `test/App.test.jsx` — 4 App component tests
- `test/Dashboard.test.jsx` — 2 Dashboard tests
- `test/RequestsPage.test.jsx` — 4 Requests page tests
- `test/NewRequest.test.jsx` — 4 New Request form tests

---

## Key Implementation Fixes (Already Applied)

1. **sql.js parameter binding:** `stmt.run(params)` (array as single arg), NOT `stmt.run(...params)` (spread fails)
2. **`undefined` → `null`:** sql.js rejects `undefined` in params; convert to `null` before binding
3. **Server auto-start guard:** `if (require.main === module)` prevents port conflict during tests
4. **`initDB()` in test `beforeAll`:** Server no longer auto-initializes on import
5. **CSS Tailwind classes:** `bg-primary-600` → `bg-primary` (single-hex color, not a shade scale)
6. **Nested Router removed:** `App.jsx` no longer wraps in `<BrowserRouter>` (main.jsx provides it)
7. **Mock AI fallback:** All 4 AI routes return deterministic mock data when `OPENAI_API_KEY` is empty
8. **Request creation returns UUID:** Uses `uuidv4()` instead of broken `last_insert_rowid()`
9. **RequestDetail uses `useParams()`:** React Router v6 doesn't pass `params` as prop to route elements
10. **`getApprovals` import added:** Was used in RequestDetail but never imported (ReferenceError)
11. **Router future flags:** `v7_startTransition` + `v7_relativeSplatPath` set on `BrowserRouter` in main.jsx
12. **Workflow seeding loop fixed:** Fresh `prepare/bind/step/free` per insert (reusing a bound statement without `reset()` caused `NOT NULL constraint failed: workflows.name` on 2nd iteration)
13. **`saveDB()` helper exported:** Scripts must call `saveDB()` before exit — sql.js auto-save interval (5s) never fires in short-lived scripts
14. **Seed script added:** `server/scripts/seed.js` (`npm run seed`) — inserts 4 demo requests; stop server before seeding, restart after
15. **UI redesign ("the intelligent ledger"):** navy sidebar shell (#16233B) + brass accent (#B08A2E) reserved exclusively for AI elements; Space Grotesk (display) + Inter (UI) via Google Fonts in index.html; hairline-divided stat strip, dot-status badges, ai-panel brass cards. Tailwind theme tokens: ink/surface/jade/brass/danger/caution. Changing tailwind.config.js requires a Vite restart (stale JIT cache otherwise).

---

## .env Configuration

**`server/.env`:**
```
NODE_ENV=development
PORT=5000
OPENAI_API_KEY=          ← EMPTY — mock AI fallback active
DATABASE_TYPE=sqlite
DATABASE_PATH=./src/erp_poc.sqlite
```

**`client/.env`:**
```
VITE_API_URL=http://localhost:5000
```

---

## Day 1 — COMPLETE ✅
- Backend bugs fixed (parameter binding, UUID generation, mock AI)
- Frontend UI wired (Dashboard → New Request → Request Detail → AI Triage → Approval)
- CSS Tailwind classes fixed
- Nested Router error resolved
- All 80 tests passing

## Day 2 — COMPLETE ✅
- Compliance Center page fully wired → `POST /api/ai/compliance` with results panel (compliant badge, recommendation, violations, warnings, reasoning)
- Seed script created (`server/scripts/seed.js`, `npm run seed`) — 4 demo requests across all statuses
- `saveDB()` helper added to db.js; workflow seeding loop bug fixed
- Full E2E walkthrough verified: submit → AI triage (high risk, CFO flagged) → compliance (approve) → CFO approval → status `approved` → approval history
- Database seeded with 4 requests: submitted / pending / approved / rejected

## Day 3 — COMPLETE ✅
- ✅ UI redesign applied: navy sidebar + brass AI identity, Space Grotesk/Inter type, stat strip, refined tables/badges/forms
- ✅ Impeccable audit pass: 17/20; all P1/P2 fixed (label association, contrast, one-sided-bar ban, mobile tables, aria-label, mock copy leak)
- ✅ DESIGN.md + .impeccable/design.json generated ("The Intelligent Ledger" system, user-confirmed)
- ✅ Audit trail: `GET /api/requests/:id/audit` endpoint + Activity timeline UI on Request Detail (brass dots = AI events, refreshes after triage/decisions)
- ✅ DEMO_SCRIPT.md written (6 scenes, talking points, recovery playbook)
- ✅ Final QA: 82/82 tests (50 backend + 32 client), health OK, 5 seeded/live requests

## Post-POC backlog (pitch as Phase 2)
- CSV export, OpenAI key integration (mock engine currently), authentication/RBAC, Postgres migration, notifications/escalation, workflow builder UI

---

## Commands

```bash
# Server
cd D:\Applications\ERP_POC_V1\server
npm run dev          # Start with nodemon (port 5000)
npm test             # Run jest tests

# Client
cd D:\Applications\ERP_POC_V1\client
npm run dev          # Start Vite dev server (port 5173)
npm test             # Run vitest tests

# Docker (production)
cd D:\Applications\ERP_POC_V1
docker-compose up --build
```

---

## Design System Documentation
- `DESIGN.md` (project root) — full token spec + "The Intelligent Ledger" system doc (generated by impeccable document; North Star confirmed by user)
- `.impeccable/design.json` — machine-readable sidecar (tonal ramps, shadows, motion, 8 drop-in ds- components)
- `.impeccable/audit/2026-11-26T20-28-47Z__project.md` — audit report: 17/20 Good (post-fix); all P1/P2 issues resolved

---

## Installed Skill Toolkit (global: ~\.agents\skills)

Design depth: `impeccable` (437K installs — UI audit/polish/motion), `frontend-design`, `better-typography`, `ux-copy` (Anthropic), `extract-design-system` (132K — generates DESIGN.md/tokens), `tailwind-design-system`, `optimize-web-animations` (Meng To), `accessibility` (Addy Osmani, WCAG 2.2).
Engineering: `frontend-ui-engineering`, `performance-optimization`, `code-review-and-quality` (all addyosmani/agent-skills, 80K+ each).
Note: `npx skills add` shows a benign "PromptScript does not support global skill installation" failure per package — the main skill still copies successfully.

---

## Known Limitations (POC Scope)
- No authentication (hardcoded demo user)
- No document upload (text-only summarization)
- No reminders/escalation scheduler
- No audit trail UI page (table exists, no UI)
- Workflow builder UI not built (3 seeded templates only)
- No RBAC / role-based access
- OpenAI API key not configured (mock responses used)

---

## How to Resume Work

1. Both services are running in background (nodemon + Vite with HMR)
2. If ports are occupied: `Stop-Process -Name node -Force` then restart with `npm run dev`
3. Run tests: `npm test` in both `server/` and `client/`
4. For Day 2: Wire Compliance page, seed sample data, do full demo walkthrough
