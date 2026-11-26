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

// Demo dataset â€” used by initDB (on empty tables) and scripts/seed.js (forced reset)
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

const DEMO_REQUESTS = [
  { title: 'Q3 Enterprise Software License Tender', activity_type: 'tender', amount: 150000, department: 'Procurement', status: 'submitted' },
  { title: 'New Remote Work Policy Update', activity_type: 'policy', amount: null, department: 'HR', status: 'pending' },
  { title: 'IT Staff Transfer â€” Ops to Engineering', activity_type: 'transfer', amount: null, department: 'IT', status: 'approved' },
  { title: 'Vendor Onboarding â€” Facilities Contract', activity_type: 'tender', amount: 35000, department: 'Facilities', status: 'rejected' },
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
      const stmt = database.prepare(
        'INSERT INTO requests (id, title, activity_type, amount, department, status) VALUES (?, ?, ?, ?, ?, ?)'
      );
      stmt.bind([crypto.randomUUID(), r.title, r.activity_type, r.amount, r.department, r.status]);
      stmt.step();
      stmt.free();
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

    // Auto-save database on changes
    setInterval(() => {
      const data = db.export();
      fs.writeFileSync(dbPath, Buffer.from(data));
    }, 5000);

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
