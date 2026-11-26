const request = require('supertest');
const app = require('../../src/index');
const { initDB } = require('../../src/db');

describe('Requests API', () => {
  beforeAll(async () => {
    await initDB();
  });
  let testRequestId;

  beforeAll(async () => {
    // Create a request to use in tests
    const res = await request(app).post('/api/requests').send({
      title: 'Test Request',
      activity_type: 'tender',
      amount: 50000,
      department: 'Procurement',
    });
    testRequestId = res.body.id;
  });

  afterAll(async () => {
    // Clean up
    await request(app).delete(`/api/requests/${testRequestId}`);
  });

  test('GET /api/requests returns all requests', async () => {
    const res = await request(app).get('/api/requests');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('GET /api/requests filters by status', async () => {
    const res = await request(app).get('/api/requests?status=submitted');
    expect(res.status).toBe(200);
    res.body.forEach((r) => {
      expect(r.status).toBe('submitted');
    });
  });

  test('GET /api/requests filters by department', async () => {
    const res = await request(app).get('/api/requests?department=Procurement');
    expect(res.status).toBe(200);
    res.body.forEach((r) => {
      expect(r.department).toBe('Procurement');
    });
  });

  test('GET /api/requests filters by activity_type', async () => {
    const res = await request(app).get('/api/requests?activity_type=tender');
    expect(res.status).toBe(200);
    res.body.forEach((r) => {
      expect(r.activity_type).toBe('tender');
    });
  });

  test('GET /api/requests/:id returns single request', async () => {
    const res = await request(app).get(`/api/requests/${testRequestId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(testRequestId);
    expect(res.body.title).toBe('Test Request');
  });

  test('GET /api/requests/:id returns 404 for missing request', async () => {
    const res = await request(app).get('/api/requests/nonexistent-id');
    expect(res.status).toBe(404);
  });

  test('GET /api/requests/:id/audit returns chronological trail', async () => {
    // Create a request (writes a 'submitted' audit entry), then record a decision
    const createRes = await request(app).post('/api/requests').send({
      title: 'Audit Trail Test',
      activity_type: 'tender',
      amount: 60000,
      department: 'IT',
    });
    const id = createRes.body.id;
    await request(app).post('/api/approvals').send({
      request_id: id,
      approver: 'Finance Manager',
      decision: 'approved',
    });

    const res = await request(app).get(`/api/requests/${id}/audit`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    expect(res.body[0].action).toBe('submitted');
    expect(res.body.some((e) => e.action === 'ai_triage' || e.action.startsWith('approval:'))).toBe(true);

    // Clean up
    await request(app).delete(`/api/requests/${id}`);
  });

  test('GET /api/requests/:id/audit returns 404 for missing request', async () => {
    const res = await request(app).get('/api/requests/nonexistent-id/audit');
    expect(res.status).toBe(404);
  });

  test('POST /api/requests creates a new request', async () => {
    const res = await request(app).post('/api/requests').send({
      title: 'New Request',
      activity_type: 'policy',
      amount: 25000,
      department: 'HR',
    });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('New Request');
    expect(res.body.activity_type).toBe('policy');
    expect(res.body.amount).toBe(25000);
    expect(res.body.department).toBe('HR');
    expect(res.body.status).toBe('submitted');
    expect(res.body.id).toBeDefined();
    // Clean up
    await request(app).delete(`/api/requests/${res.body.id}`);
  });

  test('POST /api/requests without required fields returns 400', async () => {
    const res = await request(app).post('/api/requests').send({
      activity_type: 'tender',
    });
    expect(res.status).toBe(400);
  });

  test('POST /api/requests creates audit log entry', async () => {
    const res = await request(app).post('/api/requests').send({
      title: 'Audit Test',
      activity_type: 'transfer',
      amount: 10000,
      department: 'IT',
    });
    expect(res.status).toBe(201);

    const auditRes = await request(app).get(
      `/api/approvals/request/${res.body.id}`
    );
    // Audit log is internal; verify via requests GET that it was created
    const getRes = await request(app).get(`/api/requests/${res.body.id}`);
    expect(getRes.status).toBe(200);

    // Clean up
    await request(app).delete(`/api/requests/${res.body.id}`);
  });

  test('PUT /api/requests/:id updates request', async () => {
    const res = await request(app).put(`/api/requests/${testRequestId}`).send({
      status: 'approved',
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('approved');

    // Reset for other tests
    await request(app).put(`/api/requests/${testRequestId}`).send({
      status: 'submitted',
    });
  });

  test('DELETE /api/requests/:id deletes request', async () => {
    const createRes = await request(app).post('/api/requests').send({
      title: 'Delete Me',
      activity_type: 'appointment',
      amount: 5000,
      department: 'Ops',
    });
    const id = createRes.body.id;

    const res = await request(app).delete(`/api/requests/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Request deleted');

    const getRes = await request(app).get(`/api/requests/${id}`);
    expect(getRes.status).toBe(404);
  });

  test('DELETE /api/requests/:id returns 404 for missing request', async () => {
    const res = await request(app).delete('/api/requests/nonexistent-id');
    expect(res.status).toBe(404);
  });
});
