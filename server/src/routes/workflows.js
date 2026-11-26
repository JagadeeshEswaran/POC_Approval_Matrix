const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { queryAll, queryGet, runStmt } = require('../db');

// GET all workflows
router.get('/', (req, res) => {
  const workflows = queryAll('SELECT * FROM workflows WHERE enabled = 1 ORDER BY name');
  res.json(workflows.map((w) => ({ ...w, steps: JSON.parse(w.steps || '[]') })));
});

// GET single workflow
router.get('/:id', (req, res) => {
  const workflow = queryGet('SELECT * FROM workflows WHERE id = ?', [req.params.id]);
  if (!workflow) {
    return res.status(404).json({ error: 'Workflow not found' });
  }
  res.json({ ...workflow, steps: JSON.parse(workflow.steps || '[]') });
});

// POST create workflow
router.post('/', (req, res) => {
  const { name, description, steps, enabled } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }
  const id = uuidv4();
  runStmt(
    'INSERT INTO workflows (id, name, description, steps, enabled) VALUES (?, ?, ?, ?, ?)',
    [id, name, description || '', JSON.stringify(steps || []), enabled !== false ? 1 : 0]
  );
  const workflow = queryGet('SELECT * FROM workflows WHERE id = ?', [id]);
  res.status(201).json({ ...workflow, steps: JSON.parse(workflow.steps || '[]') });
});

// PUT update workflow
router.put('/:id', (req, res) => {
  const { name, description, steps, enabled } = req.body;
  runStmt(
    'UPDATE workflows SET name = COALESCE(?, name), description = COALESCE(?, description), steps = COALESCE(?, steps), enabled = COALESCE(?, enabled), updated_at = datetime("now") WHERE id = ?',
    [name, description || null, steps !== undefined ? JSON.stringify(steps) : null, enabled !== undefined ? enabled : null, req.params.id]
  );
  const workflow = queryGet('SELECT * FROM workflows WHERE id = ?', [req.params.id]);
  if (!workflow) {
    return res.status(404).json({ error: 'Workflow not found' });
  }
  res.json({ ...workflow, steps: JSON.parse(workflow.steps || '[]') });
});

// DELETE workflow
router.delete('/:id', (req, res) => {
  const result = runStmt('DELETE FROM workflows WHERE id = ?', [req.params.id]);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Workflow not found' });
  }
  res.json({ message: 'Workflow deleted' });
});

module.exports = router;