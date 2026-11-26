const request = require('supertest');
const app = require('../../src/index');
const { initDB } = require('../../src/db');

describe('Approvals API', () => {
  beforeAll(async () => {
    await initDB();
  });
  let testRequestId;

  beforeAll(async () => {
    // Create a request to attach approvals to
    const res = await request(app).post('/api/requests').send({
      title: 'Approval Test Request',
      activity_type: 'tender',
      amount: 75000,
      department: 'Procurement',
    });
    testRequestId = res.body.id;
  });

  afterAll(async () => {
    // Clean up request (approvals cascade delete via request deletion in practice,
    // but we'll clean up explicitly if needed)
    await request(app).delete(`/api/requests/${testRequestId}`);
  });

  test('GET /api/approvals/request/:requestId returns approvals for request', async () => {
    const res = await request(app).get(`/api/approvals/request/${testRequestId}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('POST /api/approvals creates an approval', async () => {
    const res = await request(app).post('/api/approvals').send({
      request_id: testRequestId,
      approver: 'Finance Manager',
      decision: 'approved',
      comments: 'Looks good',
    });
    expect(res.status).toBe(201);
    expect(res.body.approver).toBe('Finance Manager');
    expect(res.body.decision).toBe('approved');
    expect(res.body.comments).toBe('Looks good');
    expect(res.body.request_id).toBe(testRequestId);
    expect(res.body.id).toBeDefined();
  });

  test('POST /api/approvals with rejected decision', async () => {
    const res = await request(app).post('/api/approvals').send({
      request_id: testRequestId,
      approver: 'Legal Counsel',
      decision: 'rejected',
      comments: 'Non-compliant',
    });
    expect(res.status).toBe(201);
    expect(res.body.decision).toBe('rejected');
  });

  test('POST /api/approvals with sent_back decision', async () => {
    const res = await request(app).post('/api/approvals').send({
      request_id: testRequestId,
      approver: 'CFO',
      decision: 'sent_back',
      comments: 'Needs revision',
    });
    expect(res.status).toBe(201);
    expect(res.body.decision).toBe('sent_back');
  });

  test('POST /api/approvals with invalid decision returns 400', async () => {
    const res = await request(app).post('/api/approvals').send({
      request_id: testRequestId,
      approver: 'Someone',
      decision: 'maybe',
    });
    expect(res.status).toBe(400);
  });

  test('POST /api/approvals missing required fields returns 400', async () => {
    const res = await request(app).post('/api/approvals').send({
      approver: 'Someone',
    });
    expect(res.status).toBe(400);
  });

  test('GET /api/approvals/request/:requestId returns all approvals sorted DESC', async () => {
    const res = await request(app).get(`/api/approvals/request/${testRequestId}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(3);
    // Check sorted by created_at DESC
    for (let i = 0; i < res.body.length - 1; i++) {
      expect(new Date(res.body[i].created_at).getTime()).toBeGreaterThanOrEqual(
        new Date(res.body[i + 1].created_at).getTime()
      );
    }
  });

  test('PUT /api/approvals/:id updates approval', async () => {
    // Create an approval to update
    const createRes = await request(app).post('/api/approvals').send({
      request_id: testRequestId,
      approver: 'Updater',
      decision: 'approved',
    });
    const id = createRes.body.id;

    const res = await request(app)
      .put(`/api/approvals/${id}`)
      .send({ decision: 'rejected', comments: 'Changed mind' });
    expect(res.status).toBe(200);
    expect(res.body.decision).toBe('rejected');
    expect(res.body.comments).toBe('Changed mind');
  });

  test('PUT /api/approvals/:id returns 404 for missing approval', async () => {
    const res = await request(app)
      .put('/api/approvals/nonexistent-id')
      .send({ decision: 'approved' });
    expect(res.status).toBe(404);
  });

  test('DELETE /api/approvals/:id deletes approval', async () => {
    const createRes = await request(app).post('/api/approvals').send({
      request_id: testRequestId,
      approver: 'Deleter',
      decision: 'approved',
    });
    const id = createRes.body.id;

    const res = await request(app).delete(`/api/approvals/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Approval deleted');

    const getRes = await request(app).get(
      `/api/approvals/request/${testRequestId}`
    );
    const found = getRes.body.some((a) => a.id === id);
    expect(found).toBe(false);
  });

  test('DELETE /api/approvals/:id returns 404 for missing approval', async () => {
    const res = await request(app).delete('/api/approvals/nonexistent-id');
    expect(res.status).toBe(404);
  });

  test('Approval updates request status to approved', async () => {
    // Create a fresh request
    const reqRes = await request(app).post('/api/requests').send({
      title: 'Status Test',
      activity_type: 'policy',
      amount: 10000,
      department: 'HR',
    });
    const reqId = reqRes.body.id;

    await request(app).post('/api/approvals').send({
      request_id: reqId,
      approver: 'Manager',
      decision: 'approved',
    });

    const getRes = await request(app).get(`/api/requests/${reqId}`);
    expect(getRes.body.status).toBe('approved');

    // Clean up
    await request(app).delete(`/api/requests/${reqId}`);
  });

  test('Approval updates request status to rejected', async () => {
    const reqRes = await request(app).post('/api/requests').send({
      title: 'Reject Test',
      activity_type: 'transfer',
      amount: 20000,
      department: 'IT',
    });
    const reqId = reqRes.body.id;

    await request(app).post('/api/approvals').send({
      request_id: reqId,
      approver: 'Manager',
      decision: 'rejected',
    });

    const getRes = await request(app).get(`/api/requests/${reqId}`);
    expect(getRes.body.status).toBe('rejected');

    // Clean up
    await request(app).delete(`/api/requests/${reqId}`);
  });
});
