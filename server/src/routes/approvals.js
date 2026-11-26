const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { queryAll, queryGet, runStmt } = require('../db');

// GET approvals for a request
router.get('/request/:requestId', (req, res) => {
  const approvals = queryAll('SELECT * FROM approvals WHERE request_id = ? ORDER BY created_at DESC', [req.params.requestId]);
  res.json(approvals);
});

// POST create approval
router.post('/', (req, res) => {
  const { request_id, approver, decision, comments } = req.body;

  if (!request_id || !approver || !decision) {
    return res.status(400).json({ error: 'request_id, approver, and decision are required' });
  }

  const validDecisions = ['approved', 'rejected', 'sent_back'];
  if (!validDecisions.includes(decision)) {
    return res.status(400).json({ error: 'Invalid decision. Must be one of: approved, rejected, sent_back' });
  }

  const id = uuidv4();
  runStmt(
    'INSERT INTO approvals (id, request_id, approver, decision, comments) VALUES (?, ?, ?, ?, ?)',
    [id, request_id, approver, decision, comments || '']
  );
  const newApproval = queryGet('SELECT * FROM approvals WHERE id = ?', [id]);

  // Update request status based on decision
  let newStatus = 'pending';
  if (decision === 'approved') newStatus = 'approved';
  if (decision === 'rejected') newStatus = 'rejected';
  if (decision === 'sent_back') newStatus = 'sent_back';

  runStmt('UPDATE requests SET status = ?, updated_at = datetime("now") WHERE id = ?', [newStatus, request_id]);

  // Audit log
  runStmt(
    'INSERT INTO audit_log (request_id, action, actor, details) VALUES (?, ?, ?, ?)',
    [request_id, `approval:${decision}`, approver, JSON.stringify({ decision, comments })]
  );

  res.status(201).json(newApproval);
});

// PUT update approval
router.put('/:id', (req, res) => {
  const { decision, comments } = req.body;
  runStmt(
    'UPDATE approvals SET decision = COALESCE(?, decision), comments = COALESCE(?, comments) WHERE id = ?',
    [decision, comments || null, req.params.id]
  );
  const updated = queryGet('SELECT * FROM approvals WHERE id = ?', [req.params.id]);
  if (!updated) {
    return res.status(404).json({ error: 'Approval not found' });
  }
  res.json(updated);
});

// DELETE approval
router.delete('/:id', (req, res) => {
  const result = runStmt('DELETE FROM approvals WHERE id = ?', [req.params.id]);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Approval not found' });
  }
  res.json({ message: 'Approval deleted' });
});

module.exports = router;