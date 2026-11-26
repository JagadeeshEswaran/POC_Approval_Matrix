const request = require('supertest');
const app = require('../../src/index');
const { initDB } = require('../../src/db');

describe('Workflows API', () => {
  beforeAll(async () => {
    await initDB();
  });
  test('GET /api/workflows returns seeded workflows', async () => {
    const res = await request(app).get('/api/workflows');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
    // Steps should be parsed from JSON string to array
    res.body.forEach((w) => {
      expect(w.steps).toBeInstanceOf(Array);
      expect(w.steps.length).toBeGreaterThan(0);
    });
  });

  test('GET /api/workflows/:id returns single workflow', async () => {
    const workflows = await request(app).get('/api/workflows');
    const id = workflows.body[0].id;
    const res = await request(app).get(`/api/workflows/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(id);
    expect(res.body.name).toBeDefined();
  });

  test('GET /api/workflows/:id returns 404 for missing workflow', async () => {
    const res = await request(app).get('/api/workflows/nonexistent-id');
    expect(res.status).toBe(404);
  });

  test('POST /api/workflows creates a new workflow', async () => {
    const newWorkflow = {
      name: 'Test Workflow',
      description: 'A test workflow',
      steps: [
        { step: 1, role: 'Reviewer', action: 'review', required: true },
        { step: 2, role: 'Approver', action: 'approve', required: true },
      ],
      enabled: true,
    };
    const res = await request(app).post('/api/workflows').send(newWorkflow);
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Test Workflow');
    expect(res.body.description).toBe('A test workflow');
    expect(res.body.enabled).toBe(1);
    expect(Array.isArray(res.body.steps)).toBe(true);
    expect(res.body.steps.length).toBe(2);
    // Clean up
    await request(app).delete(`/api/workflows/${res.body.id}`);
  });

  test('POST /api/workflows without name returns 400', async () => {
    const res = await request(app)
      .post('/api/workflows')
      .send({ description: 'No name' });
    expect(res.status).toBe(400);
  });

  test('PUT /api/workflows/:id updates workflow', async () => {
    // Create first
    const createRes = await request(app).post('/api/workflows').send({
      name: 'Before Update',
      description: 'Original',
      steps: [{ step: 1, role: 'Reviewer', action: 'review', required: true }],
      enabled: true,
    });
    const id = createRes.body.id;

    const res = await request(app)
      .put(`/api/workflows/${id}`)
      .send({ name: 'After Update', description: 'Updated' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('After Update');
    expect(res.body.description).toBe('Updated');

    // Clean up
    await request(app).delete(`/api/workflows/${id}`);
  });

  test('PUT /api/workflows/:id returns 404 for missing workflow', async () => {
    const res = await request(app)
      .put('/api/workflows/nonexistent-id')
      .send({ name: 'Nope' });
    expect(res.status).toBe(404);
  });

  test('DELETE /api/workflows/:id deletes workflow', async () => {
    const createRes = await request(app).post('/api/workflows').send({
      name: 'To Delete',
      description: 'Will be deleted',
      steps: [{ step: 1, role: 'Reviewer', action: 'review', required: true }],
      enabled: true,
    });
    const id = createRes.body.id;

    const res = await request(app).delete(`/api/workflows/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Workflow deleted');

    // Verify it's gone
    const getRes = await request(app).get(`/api/workflows/${id}`);
    expect(getRes.status).toBe(404);
  });

  test('DELETE /api/workflows/:id returns 404 for missing workflow', async () => {
    const res = await request(app).delete('/api/workflows/nonexistent-id');
    expect(res.status).toBe(404);
  });
});
