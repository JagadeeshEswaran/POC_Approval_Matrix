const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const SQL = require('sql.js');

const dbPath = path.join(__dirname, 'erp_poc.sqlite');

let db = null;
let dbInitPromise = null;

function getDb() {
  return db;
}

// Demo dataset — used by initDB (on empty tables) and scripts/seed.js (forced reset)
const DEMO_WORKFLOWS = [
  {
    id: 'wf_001',
    name: 'Tender / RFP Approval',
    description: 'Standard flow for tender and RFP submissions',
    steps: JSON.stringify([
      { step: 1, role: 'Procurement Lead', action: 'review', required: true },
      { step: 2, role: 'Finance Manager', action: 'approve', required: true, condition: 'amount > 50000' },
      { step: 3, role: 'Legal Counsel', action: 'review', required: true },
      { step: 4, role: 'CFO', action: 'final_approve', required: true, condition: 'amount > 100000' },
    ]),
    enabled: 1,
  },
  {
    id: 'wf_002',
    name: 'Policy Update Approval',
    description: 'Flow for new policy updates and changes',
    steps: JSON.stringify([
      { step: 1, role: 'HR Manager', action: 'review', required: true },
      { step: 2, role: 'Legal Counsel', action: 'compliance_check', required: true },
      { step: 3, role: 'CFO', action: 'approve', required: true },
    ]),
    enabled: 1,
  },
  {
    id: 'wf_003',
    name: 'Staff Transfer / Appointment',
    description: 'Flow for staff transfers and new appointments',
    steps: JSON.stringify([
      { step: 1, role: 'Department Head', action: 'request', required: true },
      { step: 2, role: 'HR Manager', action: 'verify_eligibility', required: true },
      { step: 3, role: 'Finance Manager', action: 'budget_check', required: true },
      { step: 4, role: 'CFO', action: 'approve', required: true },
    ]),
    enabled: 1,
  },
];

// Each entry: request fields + approvals/audit to attach when the row is first created.
// Dates are staggered so the Activity timeline reads as a realistic history.
const DEMO_REQUESTS = [
  {
    title: 'Q3 Enterprise Software License Tender',
    activity_type: 'tender',
    amount: 150000,
    department: 'Procurement',
    status: 'submitted',
    created_at: '2026-11-25 09:15:00',
    updated_at: '2026-11-25 09:15:00',
    ai_triage: JSON.stringify({
      category: 'tender',
      risk_score: 'high',
      suggested_approvers: ['Procurement Lead', 'Finance Manager', 'CFO'],
      compliance_flags: ['Amount exceeds CFO approval threshold'],
      estimated_cycle_days: 10,
      reasoning: 'High-risk tender request from Procurement valued at $150,000. Amount is above the CFO approval threshold, so executive sign-off is required. Routed through Procurement Lead → Finance Manager → CFO.',
    }),
    ai_risk_score: 'high',
    ai_compliance: JSON.stringify({ compliance_flags: ['Amount exceeds CFO approval threshold'] }),
    approvals: [],
    audit: [
      { action: 'submitted', actor: 'system', details: JSON.stringify({ title: 'Q3 Enterprise Software License Tender', activity_type: 'tender', department: 'Procurement', amount: 150000 }), created_at: '2026-11-25 09:15:00' },
      { action: 'ai_triage', actor: 'system', details: JSON.stringify({ category: 'tender', risk_score: 'high', suggested_approvers: ['Procurement Lead', 'Finance Manager', 'CFO'], compliance_flags: ['Amount exceeds CFO approval threshold'], estimated_cycle_days: 10 }), created_at: '2026-11-25 09:22:00' },
    ],
  },
  {
    title: 'New Remote Work Policy Update',
    activity_type: 'policy',
    amount: null,
    department: 'HR',
    status: 'pending',
    created_at: '2026-11-25 11:30:00',
    updated_at: '2026-11-25 14:45:00',
    ai_triage: null,
    ai_risk_score: null,
    ai_compliance: null,
    approvals: [
      { approver: 'HR Manager', decision: 'approved', comments: 'Policy drafted and reviewed internally.', created_at: '2026-11-25 14:45:00' },
    ],
    audit: [
      { action: 'submitted', actor: 'system', details: JSON.stringify({ title: 'New Remote Work Policy Update', activity_type: 'policy', department: 'HR', amount: null }), created_at: '2026-11-25 11:30:00' },
      { action: 'approval:approved', actor: 'HR Manager', details: JSON.stringify({ decision: 'approved', comments: 'Policy drafted and reviewed internally.' }), created_at: '2026-11-25 14:45:00' },
    ],
  },
  {
    title: 'IT Staff Transfer \u2014 Ops to Engineering',
    activity_type: 'transfer',
    amount: null,
    department: 'IT',
    status: 'approved',
    created_at: '2026-11-24 16:00:00',
    updated_at: '2026-11-24 18:30:00',
    ai_triage: null,
    ai_risk_score: null,
    ai_compliance: null,
    approvals: [
      { approver: 'Department Head', decision: 'approved', comments: 'Backfill approved by IT leadership.', created_at: '2026-11-24 17:00:00' },
      { approver: 'HR Manager', decision: 'approved', comments: 'Eligibility verified; start date confirmed.', created_at: '2026-11-24 17:45:00' },
      { approver: 'Finance Manager', decision: 'approved', comments: 'Budget check passed \u2014 no net new headcount.', created_at: '2026-11-24 18:15:00' },
      { approver: 'CFO', decision: 'approved', comments: 'Final sign-off granted.', created_at: '2026-11-24 18:30:00' },
    ],
    audit: [
      { action: 'submitted', actor: 'system', details: JSON.stringify({ title: 'IT Staff Transfer \u2014 Ops to Engineering', activity_type: 'transfer', department: 'IT', amount: null }), created_at: '2026-11-24 16:00:00' },
      { action: 'approval:approved', actor: 'Department Head', details: JSON.stringify({ decision: 'approved', comments: 'Backfill approved by IT leadership.' }), created_at: '2026-11-24 17:00:00' },
      { action: 'approval:approved', actor: 'HR Manager', details: JSON.stringify({ decision: 'approved', comments: 'Eligibility verified; start date confirmed.' }), created_at: '2026-11-24 17:45:00' },
      { action: 'approval:approved', actor: 'Finance Manager', details: JSON.stringify({ decision: 'approved', comments: 'Budget check passed \u2014 no net new headcount.' }), created_at: '2026-11-24 18:15:00' },
      { action: 'approval:approved', actor: 'CFO', details: JSON.stringify({ decision: 'approved', comments: 'Final sign-off granted.' }), created_at: '2026-11-24 18:30:00' },
    ],
  },
  {
    title: 'Vendor Onboarding \u2014 Facilities Contract',
    activity_type: 'tender',
    amount: 35000,
    department: 'Facilities',
    status: 'rejected',
    created_at: '2026-11-23 10:00:00',
    updated_at: '2026-11-23 15:20:00',
    ai_triage: JSON.stringify({
      category: 'tender',
      risk_score: 'medium',
      suggested_approvers: ['Procurement Lead', 'Finance Manager'],
      compliance_flags: [],
      estimated_cycle_days: 5,
      reasoning: 'Medium-risk tender request from Facilities valued at $35,000. Amount is within department-level authority; standard review applies. Routed through Procurement Lead → Finance Manager.',
    }),
    ai_risk_score: 'medium',
    ai_compliance: JSON.stringify({ compliance_flags: [] }),
    approvals: [
      { approver: 'Procurement Lead', decision: 'rejected', comments: 'Vendor did not meet security compliance requirements.', created_at: '2026-11-23 15:20:00' },
    ],
    audit: [
      { action: 'submitted', actor: 'system', details: JSON.stringify({ title: 'Vendor Onboarding \u2014 Facilities Contract', activity_type: 'tender', department: 'Facilities', amount: 35000 }), created_at: '2026-11-23 10:00:00' },
      { action: 'ai_triage', actor: 'system', details: JSON.stringify({ category: 'tender', risk_score: 'medium', suggested_approvers: ['Procurement Lead', 'Finance Manager'], compliance_flags: [], estimated_cycle_days: 5 }), created_at: '2026-11-23 10:45:00' },
      { action: 'approval:rejected', actor: 'Procurement Lead', details: JSON.stringify({ decision: 'rejected', comments: 'Vendor did not meet security compliance requirements.' }), created_at: '2026-11-23 15:20:00' },
    ],
  },
  {
    title: 'Q4 Cloud Migration Tender',
    activity_type: 'tender',
    amount: 180000,
    department: 'IT',
    status: 'pending',
    created_at: '2026-11-26 14:10:00',
    updated_at: '2026-11-26 14:10:00',
    ai_triage: null,
    ai_risk_score: null,
    ai_compliance: null,
    approvals: [],
    audit: [
      { action: 'submitted', actor: 'system', details: JSON.stringify({ title: 'Q4 Cloud Migration Tender', activity_type: 'tender', department: 'IT', amount: 180000 }), created_at: '2026-11-26 14:10:00' },
    ],
  },
];

function isEmpty(database, table) {
  const stmt = database.prepare(`SELECT COUNT(*) as count FROM ${table}`);
  stmt.step();
  const row = stmt.getAsObject();
  stmt.free();
  return !row || row.count === 0;
}

function seedDemoData(database) {
  if (isEmpty(database, 'workflows')) {
    DEMO_WORKFLOWS.forEach((wf) => {
      const stmt = database.prepare(
        'INSERT INTO workflows (id, name, description, steps, enabled) VALUES (?, ?, ?, ?, ?)'
      );
      stmt.bind([wf.id, wf.name, wf.description, wf.steps, wf.enabled]);
      stmt.step();
      stmt.free();
    });
  }

  if (isEmpty(database, 'requests')) {
    DEMO_REQUESTS.forEach((r) => {
      const id = crypto.randomUUID();
      const reqStmt = database.prepare(
        'INSERT INTO requests (id, title, activity_type, amount, department, status, ai_triage, ai_risk_score, ai_compliance, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      );
      reqStmt.bind([
        id,
        r.title,
        r.activity_type,
        r.amount,
        r.department,
        r.status,
        r.ai_triage,
        r.ai_risk_score,
        r.ai_compliance,
        r.created_at,
        r.updated_at,
      ]);
      reqStmt.step();
      reqStmt.free();

      // Approvals
      (r.approvals || []).forEach((a) => {
        const aid = crypto.randomUUID();
        const aStmt = database.prepare(
          'INSERT INTO approvals (id, request_id, approver, decision, comments, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        );
        aStmt.bind([aid, id, a.approver, a.decision, a.comments || '', a.created_at]);
        aStmt.step();
        aStmt.free();
      });

      // Audit trail
      (r.audit || []).forEach((e) => {
        const eid = crypto.randomUUID();
        const eStmt = database.prepare(
          'INSERT INTO audit_log (id, request_id, action, actor, details, created_at) VALUES (?, ?, ?, ?, ?, ?)'
        );
        eStmt.bind([eid, id, e.action, e.actor, e.details, e.created_at]);
        eStmt.step();
        eStmt.free();
      });
    });
  }
}

async function initDB() {
  if (dbInitPromise) return dbInitPromise;

  dbInitPromise = (async () => {
    const SQLModule = await SQL();
    const fsPromises = fs.promises;

    let existingDb = null;
    try {
      const fileBuffer = await fsPromises.readFile(dbPath);
      existingDb = fileBuffer;
    } catch (err) {
      // No existing database file - will create new one
    }

    db = new SQLModule.Database(existingDb);

    // Create tables
    db.run(`
      CREATE TABLE IF NOT EXISTS workflows (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        name TEXT NOT NULL,
        description TEXT,
        steps TEXT NOT NULL DEFAULT '[]',
        enabled INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS requests (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        workflow_id TEXT REFERENCES workflows(id),
        title TEXT NOT NULL,
        activity_type TEXT NOT NULL,
        amount REAL,
        department TEXT NOT NULL,
        status TEXT DEFAULT 'submitted',
        ai_triage TEXT,
        ai_risk_score TEXT,
        ai_compliance TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS approvals (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        request_id TEXT REFERENCES requests(id),
        approver TEXT NOT NULL,
        decision TEXT NOT NULL,
        comments TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
        request_id TEXT REFERENCES requests(id),
        action TEXT NOT NULL,
        actor TEXT NOT NULL,
        details TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );
    `);

    // Seed demo workflows + requests when tables are empty
    // (keeps free-host demos alive across restarts/spin-downs)
    seedDemoData(db);

    // Auto-save database on changes (unref so it doesn't keep the process alive)
    const saveTimer = setInterval(() => {
      const data = db.export();
      fs.writeFileSync(dbPath, Buffer.from(data));
    }, 5000);
    saveTimer.unref();

    return db;
  })();

  return dbInitPromise;
}

// Helper: run a query and return all rows as objects
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

// Helper: run a query and return first row as object
function queryGet(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  let row = null;
  if (stmt.step()) {
    row = stmt.getAsObject();
  }
  stmt.free();
  return row;
}

// Helper: run a non-query statement (INSERT/UPDATE/DELETE)
// Returns { changes }
function runStmt(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.run(params);
  const changesStmt = db.prepare('SELECT changes() as c');
  changesStmt.step();
  const changes = changesStmt.getAsObject().c;
  stmt.free();
  changesStmt.free();
  return { changes };
}

// Helper: explicitly persist the in-memory database to disk
function saveDB() {
  if (!db) return false;
  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  return true;
}

module.exports = { getDb, initDB, queryAll, queryGet, runStmt, saveDB, seedDemoData, dbPath };
