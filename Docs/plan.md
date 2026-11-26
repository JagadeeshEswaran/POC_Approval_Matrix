# POC Plan: Approval Flow Orchestration App for ERP Finance Organization

**Status:** Proof of Concept — Prospective Client  
**Target Path (network):** Z:\Applications\ERP_POC_V1  
**Local Plan Directory:** C:\Users\home_server\.opencode\plan  

---

## 1. Executive Summary

Build a **standalone AI Agentic App** that centralizes and automates cross-departmental approval flows for finance-related activities (Tenders/RFPs, policy updates, staff transfers, appointments, etc.). The app will act as a lightweight orchestration layer where an AI agent manages request routing, triage, document handling, compliance checks, and escalation — reducing bottlenecks and "and-forth" delays between departments.

This is a **POC**, so we keep scope tight, use mock data, and avoid full ERP integration. It demonstrates the core value proposition before investing in production.

---

## 2. Goals & Success Criteria

| Goal | Success Metric |
|---|---|
| Reduce approval cycle time | ≥30% faster from submission to final sign-off in POC |
| Lower manual handoff errors | Zero lost documents; all requests traceable |
| Intelligent routing | AI auto-categorizes & suggests approver based on amount, department, urgency |
| Compliance guardrails | Policy validation rules enforced before approval |
| User adoption | At least 3 internal users complete a workflow end-to-end |

---

## 3. Core Features (MVP Scope)

### 3.1 Workflow Builder (UI)
- Visual drag-and-drop approval chain builder
- Predefined templates for common flows (RFP → Tender → Award; Policy Update → Dept Head → Legal → CFO)
- Conditional branches (e.g., "if amount >  → require CFO")
- Parallel vs. sequential execution toggle

### 3.2 Request Submission
- Submit request via form (name, activity type, amount, department, priority, attachments)
- Auto-generate request ID and timestamp

### 3.3 AI Agent Capabilities
- **Triage**: Classify request type (tender, transfer, policy, appointment) + risk score
- **Document Summarization**: Extract key terms from RFP/tender docs
- **Compliance Check**: Validate against internal policies (mock ruleset)
- **Smart Reminders**: Notify approvers N days before deadline
- **Escalation**: Auto-escalate unapproved items after SLA window

### 3.4 Notifications
- In-app notifications + email/Slack webhook stubs
- Status changes visible to requester & approvers

### 3.5 Audit Trail
- Full history: who submitted, who approved, timestamps, decisions, attached files

---

## 4. Target Use Cases (Examples)

| Activity | Typical Flow | AI Role |
|---|---|---|
| New tender | Req → Procurement → Finance → Legal → CFO | Categorize, flag high-value, suggest next approver |
| Policy update | Req → HR → Legal → CFO | Draft summary, check regulatory alignment |
| Staff transfer | Req → HR → Department Head → Finance | Verify eligibility, route to right head |
| Appointment booking | Req → Ops → Manager | Confirm availability, notify participants |

---

## 5. Technology Stack (POC)

### 5.1 Frontend
- **React 18** + TypeScript
- Tailwind CSS (quick, modern UI)
- shadcn/ui components (for auth, forms, cards)
- Local state management (React Context / Zustand)

### 5.2 Backend / API
- **Node.js 20** + Express (or FastAPI if prefer Python)
- RESTful endpoints for workflows, requests, audit logs
- Mock database (SQLite via better-sqlite3 for dev; PostgreSQL later)

### 5.3 Database
- SQLite (dev/simple) → migrate to Postgres (prod)
- Tables: equests, workflows, pprovals, udit_log

### 5.4 AI Integration
- **OpenAI API** (or similar LLM provider) — for document summarization, triage, policy checking
- Prompt templates pre-built per activity type
- Rate-limit handling (caching responses)

### 5.5 Infrastructure
- Docker Compose (local dev env)
- GitHub Actions for CI (lint, test)
- No cloud spend needed for POC (free tier OpenAI)

### 5.6 Deployment (POC)
- Run on any machine with internet (to hit OpenAI API)
- Single-page app served from local server

---

## 6. Data Model (Simplified)

`sql
-- workflows
CREATE TABLE workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  steps JSONB NOT NULL,
  enabled BOOLEAN DEFAULT true
);

-- requests
CREATE TABLE requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID REFERENCES workflows(id),
  title TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  amount DECIMAL(14,2),
  department TEXT NOT NULL,
  status TEXT DEFAULT 'submitted',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- approvals
CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID REFERENCES requests(id),
  approver TEXT NOT NULL,
  decision TEXT NOT NULL,
  comments TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
`

---

## 7. AI Agent Design

### 7.1 When the Agent Activates
- On each new equest record being saved.
- Optionally on scheduled re-check (daily) for stale requests.

### 7.2 Per Task Prompts (example)

**Tender categorization:**
> "You are a procurement assistant. Given these fields: amount=,000, department=Procurement, activity=Tender, source=Website... Recommend the correct approval flow and list required approvers. Flag if amount exceeds  threshold requiring CFO sign-off."

**Policy compliance:**
> "Check whether this policy update ('New Remote Work Policy') conflicts with existing employee handbook clauses. Summarize findings and recommend legal review."

**Risk scoring:**
> "Score this staff transfer request (department change from IT to Sales, salary ). Factors: seniority drop, relocation distance, prior tenure. Return risk level (low/medium/high)."

### 7.3 Safety / Guardrails
- Never approve without human confirmation (final step always requires explicit approver action).
- Log every AI suggestion as a comment on the request.
- Allow manual override at any stage.

---

## 8. Workflow Engine (Simple State Machine)

`
[Submitted] → [Triage/AI] → [Route to Approvers] → [Parallel/Sequential]
    ↓
If condition met (amount > X, expiry < Y): → Escalate
    ↓
Approver reviews → Decision → [Approve / Reject / Resubmit]
    ↓
Audit log written → Notification sent
`

Implemented as a lightweight orchestrator in the backend (state transitions driven by DB writes).

---

## 9. Implementation Roadmap (Phased)

### Phase 0 — Setup (Week 1)
- Repo init (Git), Docker compose file
- Install dependencies, run dev server
- Create sample data (one workflow, one request)

### Phase 1 — MVP Core (Weeks 2–3)
- React frontend: login, dashboard, add workflow template
- Backend: CRUD APIs for workflows & requests
- Basic UI: submit request, view queue
- Mock AI calls (return static suggestions for demo)

### Phase 2 — AI Integration (Weeks 4–5)
- Plug in OpenAI API for triage/compliance prompts
- Add document upload (file picker, base64 storage)
- Implement reminders & escalation logic

### Phase 3 — Polish & Demo (Weeks 6–7)
- Audit trail, notifications, mobile-responsive design
- End-to-end demo: submit a tender → see AI route → approvers get notified → approve
- Export report / CSV export

### Phase 4 — Production Readiness (Optional, Week 8+)
- Migrate to Postgres
- Add Slack/email webhooks
- Security hardening (password reset, role-based access)

---

## 10. Timeline (Total ~8 weeks for POC)

| Week | Milestone |
|---|---|
| 1 | Project setup, repo, docker-compose |
| 2–3 | Frontend + backend MVP, basic UI |
| 4–5 | AI integration, document handling |
| 6–7 | Polish, audit trail, demo end-to-end |
| 8 | Optional: production prep |

---

## 11. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| OpenAI rate limits / cost | Medium | Use free tier; cache responses; batch requests |
| Network latency on Z: drive | Low-Medium | Keep data local; sync only when online; offline mode for UI |
| Team unfamiliarity with React/Node | Medium | Keep scope small; use shadcn/ui for fast UI |
| False positives in AI triage | Medium | Human-in-the-loop; allow manual overrides |
| ERP not connected yet | Low (POC) | Mock ERP endpoints; design hooks for future integration |

---

## 12. Next Steps

1. Folder created locally: C:\Users\home_server\.opencode\plan
2. App folder target: Z:\Applications\ERP_POC_V1 *(requires mounting the Z: network drive)*
3. Define exact workflow templates your friend wants (RFP, policy, transfer, etc.)
4. Pick AI provider (OpenAI recommended for free tier)
5. Decide on tech preference (React vs. FastAPI, SQLite vs. Postgres)

---

*Plan version: 1.0 — POC for prospective client*
