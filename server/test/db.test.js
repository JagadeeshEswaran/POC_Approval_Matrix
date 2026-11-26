const { initDB, queryAll, queryGet, runStmt, dbPath } = require('../src/db');
const { v4: uuidv4 } = require('uuid');

jest.mock('sql.js', () => {
  const actual = jest.requireActual('sql.js');
  return actual;
});

describe('Database Initialization', () => {
  beforeAll(async () => {
    await initDB();
  });

  test('creates all 4 required tables', async () => {
    const tables = queryAll(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );
    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toContain('workflows');
    expect(tableNames).toContain('requests');
    expect(tableNames).toContain('approvals');
    expect(tableNames).toContain('audit_log');
  });

  test('seeds default workflows', async () => {
    const count = queryGet('SELECT COUNT(*) as count FROM workflows');
    expect(count.count).toBeGreaterThanOrEqual(1);
  });

  test('seeded workflows have parsed steps', async () => {
    const workflows = queryAll('SELECT * FROM workflows');
    workflows.forEach((w) => {
      expect(w.steps).toBeDefined();
      const parsed = JSON.parse(w.steps);
      expect(Array.isArray(parsed)).toBe(true);
      expect(parsed.length).toBeGreaterThan(0);
    });
  });

  test('dbPath points to erp_poc.sqlite', () => {
    expect(dbPath).toContain('erp_poc.sqlite');
  });
});

describe('runStmt helper', () => {
  test('inserts a row and returns changes count', async () => {
    const id = uuidv4();
    const result = runStmt(
      'INSERT INTO workflows (id, name, description, steps, enabled) VALUES (?, ?, ?, ?, ?)',
      [id, 'Test Workflow', 'Test desc', JSON.stringify([]), 1]
    );
    expect(result.changes).toBe(1);

    // Clean up
    runStmt('DELETE FROM workflows WHERE id = ?', [id]);
  });

  test('updates rows and returns changes count', async () => {
    const id = uuidv4();
    runStmt(
      'INSERT INTO workflows (id, name, description, steps, enabled) VALUES (?, ?, ?, ?, ?)',
      [id, 'To Update', 'Test desc', JSON.stringify([]), 1]
    );

    const result = runStmt(
      'UPDATE workflows SET name = ? WHERE id = ?',
      ['Updated Name', id]
    );
    expect(result.changes).toBe(1);

    // Clean up
    runStmt('DELETE FROM workflows WHERE id = ?', [id]);
  });
});
