# ERP POC — Client Demo Script

**Total runtime:** ~10 minutes live demo + Q&A
**URL:** http://localhost:5173 (client) · http://localhost:5000/api/health (backend)
**Prepared:** Day 3 — app is seeded with 4 requests across all statuses

---

## Before the demo (5-min checklist)

1. Start both terminals (VS Code integrated terminal):
   - `cd D:\Applications\ERP_POC_V1\server` → `npm run dev`
   - `cd D:\Applications\ERP_POC_V1\client` → `npm run dev`
2. Open http://localhost:5173 in the browser — confirm the dashboard shows 5 requests and no console errors.
3. If ports are busy: `Stop-Process -Name node -Force`, then restart both.
4. Optional: have a second browser tab open on http://localhost:5000/api/health to show the backend heartbeat.
5. Close unrelated tabs/apps; set browser zoom to 100%.

**Talking point (opening, 30 sec):**
> "This is our AI approval orchestrator. Every finance request — tenders, policy changes, transfers — flows through one pipeline. The AI agent triages each request, suggests the right approvers, checks compliance, and every action lands in a full audit trail. Let me walk you through one end-to-end."

---

## Scene 1 — Dashboard (1 min)

**Do:** Land on the dashboard. Pause on the stat strip.

**Say:**
- "Six requests in the pipeline — two in review, three approved, one rejected. Leadership sees the whole desk at a glance."
- "Every figure updates live as decisions happen downstream."

**Point at:** the stat strip, then the status badges in the table — "color plus a label, so status survives even for color-blind users."

---

## Scene 2 — Submit a request (2 min)

**Do:** Click **New Request** → fill the form:
- Title: `Q4 Cloud Migration Tender`
- Type: `Tender / RFP`
- Amount: `180000`
- Department: `IT`
- Workflow: leave as **Route automatically (AI triage)** — key beat.

**Say:**
- "Submitters pick the basics — the workflow template is optional. If they don't know the routing, the agent decides."
- Submit → lands on the request detail page. "A reference ID is issued and the audit trail has already started."

---

## Scene 3 — The AI agent works (2.5 min) ⭐ key moment

**Do:** On the new request, click **Run AI triage** (brass button). While it loads:

**Say:**
- "Watch — the agent reads the request and makes three calls: what kind of request is it, how risky, and who should see it."

**Point at the brass panel when it lands:**
- Risk pill: *"high risk — $180k is above the CFO approval threshold."*
- Approver chain: *"Procurement Lead → Finance Manager → CFO — that's the routing decision, made in seconds."*
- Estimated cycle: *"ten days — the buyer gets a realistic expectation immediately."*
- "Everything brass on this screen is the agent. Human content stays navy — you can always tell who said what."

---

## Scene 4 — Compliance check (1.5 min)

**Do:** Sidebar → **Compliance**. Paste:
- Policy: `All tenders above 100,000 require CFO approval and Legal review before award.`
- Request: `Cloud migration tender, 180,000 USD, IT department.`
- Click **Run compliance check**.

**Say:**
- "Before anything reaches an approver, the agent validates it against internal policy — here it's compliant, and it recommends approval."
- "In production this is where violations and warnings would block or escalate the request."

---

## Scene 5 — Human decision (1.5 min)

**Do:** Back to the request (Requests → top row). In **Record a decision**:
- Approver: `CFO` · Decision: `Approved` · Comments: `Approved for Q4 execution.`
- Click **Record decision**.

**Say:**
- "The AI recommends; the human decides. Status flips to approved the moment the CFO signs."
- Point at **Decision history**: "Every decision is captured with the approver's name and comment."

---

## Scene 6 — The audit trail (1.5 min) ⭐ closer

**Do:** Point at the **Activity** timeline at the bottom left:
1. Request submitted — system, timestamp
2. AI triage recorded — AI agent (brass dot)
3. Decision: approved — CFO (jade dot)

**Say:**
- "This is the closer. Every event — submission, AI analysis, human decision — is on one immutable timeline with actor and timestamp. Zero lost documents, full traceability. That's the compliance story your auditors will ask for."

**Optional beat:** click **Dashboard** — "and the pipeline numbers just moved because of what we did."

---

## Closing line

> "That's the loop: submit, AI triage, compliance, human decision, full audit trail. In production this plugs into your ERP and your real policy library. What would you route through it first?"

---

## Recovery playbook (if something breaks live)

| Symptom | Fix | Say |
|---------|-----|-----|
| Port 5000 busy on startup | `Stop-Process -Name node -Force`, restart both | "One sec — restarting the environment." |
| AI triage error | Refresh page, retry once; mock never fails on retry | "The agent service hiccuped — retrying." |
| Wrong data on screen | Requests list has filters; use them to find the record | — |
| Total failure | Fall back to screenshots in `.impeccable/shots/` | "Let me show you captured screens instead." |

## Known demo caveats (don't volunteer, but can answer)
- OpenAI key is not configured — the agent runs on a deterministic rules engine today; the API contract is live-ready for GPT integration.
- No login in the POC — role-based access is Phase 2.
- Data lives in SQLite for the POC; Postgres is containerized in the repo for production.
