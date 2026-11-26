const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { queryAll, queryGet, runStmt } = require('../db');

// GET all requests with optional filters
router.get('/', (req, res) => {
  const { status, department, activity_type } = req.query;
  let query = 'SELECT * FROM requests';
  const params = [];
  const conditions = [];

  if (status) {
    conditions.push('status = ?');
    params.push(status);
  }
  if (department) {
    conditions.push('department = ?');
    params.push(department);
  }
  if (activity_type) {
    conditions.push('activity_type = ?');
    params.push(activity_type);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY created_at DESC';

  const requests = queryAll(query, params);
  res.json(requests);
});

// GET single request
router.get('/:id', (req, res) => {
  const request = queryGet('SELECT * FROM requests WHERE id = ?', [req.params.id]);
  if (!request) {
    return res.status(404).json({ error: 'Request not found' });
  }
  res.json(request);
});

// GET full audit trail for a request (chronological)
router.get('/:id/audit', (req, res) => {
  const request = queryGet('SELECT id FROM requests WHERE id = ?', [req.params.id]);
  if (!request) {
    return res.status(404).json({ error: 'Request not found' });
  }
  const audit = queryAll(
    'SELECT id, action, actor, details, created_at FROM audit_log WHERE request_id = ? ORDER BY created_at ASC, rowid ASC',
    [req.params.id]
  );
  res.json(audit);
});

// POST create request
router.post('/', (req, res) => {
  const { workflow_id, title, activity_type, amount, department, ai_triage, ai_risk_score, ai_compliance } = req.body;

  if (!title || !activity_type || !department) {
    return res.status(400).json({ error: 'Title, activity type, and department are required' });
  }

  const id = uuidv4();
  runStmt(
    'INSERT INTO requests (id, workflow_id, title, activity_type, amount, department, ai_triage, ai_risk_score, ai_compliance, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, workflow_id || null, title, activity_type, amount || null, department, ai_triage || null, ai_risk_score || null, ai_compliance || null, 'submitted']
  );
  const newRequest = queryGet('SELECT * FROM requests WHERE id = ?', [id]);

  // Audit log
  runStmt(
    'INSERT INTO audit_log (request_id, action, actor, details) VALUES (?, ?, ?, ?)',
    [newRequest.id, 'submitted', 'system', JSON.stringify({ title, activity_type, department, amount })]
  );

  res.status(201).json(newRequest);
});

// PUT update request
router.put('/:id', (req, res) => {
  const { status, ai_triage, ai_risk_score, ai_compliance } = req.body;
  runStmt(
    'UPDATE requests SET status = COALESCE(?, status), ai_triage = COALESCE(?, ai_triage), ai_risk_score = COALESCE(?, ai_risk_score), ai_compliance = COALESCE(?, ai_compliance), updated_at = datetime("now") WHERE id = ?',
    [status, ai_triage || null, ai_risk_score || null, ai_compliance || null, req.params.id]
  );
  const updated = queryGet('SELECT * FROM requests WHERE id = ?', [req.params.id]);
  if (!updated) {
    return res.status(404).json({ error: 'Request not found' });
  }
  res.json(updated);
});

// DELETE request
router.delete('/:id', (req, res) => {
  const result = runStmt('DELETE FROM requests WHERE id = ?', [req.params.id]);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Request not found' });
  }
  res.json({ message: 'Request deleted' });
});

module.exports = router;