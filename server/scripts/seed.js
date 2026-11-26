/**
 * Force-reset the database to the demo dataset.
 * Usage: node scripts/seed.js  (or: npm run seed)
 * Note: stop the server first — it holds the DB in memory and
 * auto-saves every 5s, which would overwrite this script's output.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { initDB, getDb, runStmt, queryGet, saveDB } = require('../src/db');
const { seedDemoData } = require('../src/db');

(async () => {
  await initDB();
  const db = getDb();

  // Wipe everything, then restore the shared demo dataset
  runStmt('DELETE FROM audit_log');
  runStmt('DELETE FROM approvals');
  runStmt('DELETE FROM requests');
  runStmt('DELETE FROM workflows');
  seedDemoData(db);

  const count = queryGet('SELECT COUNT(*) as count FROM requests');
  console.log(`\nDemo data restored: ${count.count} requests.`);

  saveDB();
  console.log('Database saved to disk.');
  process.exit(0);
})().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
