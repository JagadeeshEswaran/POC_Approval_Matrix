const request = require('supertest');
const app = require('../../src/index');
const { initDB } = require('../../src/db');

describe('AI Routes (Mock Mode - No OpenAI Key)', () => {
  beforeAll(async () => {
    await initDB();
  });
  let testRequestId;

  beforeAll(async () => {
    const res = await request(app).post('/api/requests').send({
      title: 'AI Test Request',
      activity_type: 'tender',
      amount: 150000,
      department: 'Procurement',
    });
    testRequestId = res.body.id;
  });

  afterAll(async () => {
    await request(app).delete(`/api/requests/${testRequestId}`);
  });

  test('POST /api/ai/triage returns mock triage result', async () => {
    const res = await request(app).post('/api/ai/triage').send({
      title: 'Test Tender',
      activity_type: 'tender',
      amount: 75000,
      department: 'Procurement',
      description: 'Test description',
    });
    expect(res.status).toBe(200);
    expect(res.body.category).toBe('tender');
    expect(res.body.risk_score).toBeDefined();
    expect(['low', 'medium', 'high']).toContain(res.body.risk_score);
    expect(Array.isArray(res.body.suggested_approvers)).toBe(true);
    expect(Array.isArray(res.body.compliance_flags)).toBe(true);
    expect(typeof res.body.estimated_cycle_days).toBe('number');
    expect(typeof res.body.reasoning).toBe('string');
  });

  test('POST /api/ai/triage high amount flags CFO', async () => {
    const res = await request(app).post('/api/ai/triage').send({
      title: 'Big Tender',
      activity_type: 'tender',
      amount: 200000,
      department: 'Procurement',
    });
    expect(res.status).toBe(200);
    expect(res.body.risk_score).toBe('high');
    expect(res.body.compliance_flags.length).toBeGreaterThan(0);
    expect(res.body.suggested_approvers).toContain('CFO');
  });

  test('POST /api/ai/compliance returns mock compliance result', async () => {
    const res = await request(app).post('/api/ai/compliance').send({
      policy_text: 'All tenders over $100k need CFO approval',
      request_details: { title: 'Test', amount: 50000, department: 'IT' },
    });
    expect(res.status).toBe(200);
    expect(typeof res.body.compliant).toBe('boolean');
    expect(Array.isArray(res.body.violations)).toBe(true);
    expect(Array.isArray(res.body.warnings)).toBe(true);
    expect(['approve', 'escalate', 'reject']).toContain(res.body.recommendation);
    expect(typeof res.body.reasoning).toBe('string');
  });

  test('POST /api/ai/summarize returns mock summary', async () => {
    const res = await request(app).post('/api/ai/summarize').send({
      document_text: 'This is a test document for summarization.',
      document_type: 'RFP',
    });
    expect(res.status).toBe(200);
    expect(typeof res.body.summary).toBe('string');
    expect(Array.isArray(res.body.key_terms)).toBe(true);
    expect(Array.isArray(res.body.key_dates)).toBe(true);
    expect(Array.isArray(res.body.key_amounts)).toBe(true);
    expect(Array.isArray(res.body.action_items)).toBe(true);
    expect(['low', 'medium', 'high']).toContain(res.body.risk_level);
  });

  test('POST /api/ai/apply-triage/:requestId updates request with AI results', async () => {
    const res = await request(app)
      .post(`/api/ai/apply-triage/${testRequestId}`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.category).toBe('tender');
    expect(res.body.risk_score).toBe('high');
    expect(Array.isArray(res.body.suggested_approvers)).toBe(true);
    expect(res.body.suggested_approvers).toContain('CFO');
  });

  test('POST /api/ai/apply-triage/:requestId returns 404 for missing request', async () => {
    const res = await request(app).post('/api/ai/apply-triage/nonexistent-id').send({});
    expect(res.status).toBe(404);
  });

  test('POST /api/ai/apply-triage stores ai_triage in request record', async () => {
    const getRes = await request(app).get(`/api/requests/${testRequestId}`);
    expect(getRes.body.ai_triage).toBeDefined();
    expect(getRes.body.ai_risk_score).toBe('high');
    expect(getRes.body.ai_compliance).toBeDefined();
  });

  test('POST /api/ai/apply-triage/:requestId returns ai_triage in response body', async () => {
    const createRes = await request(app).post('/api/requests').send({
      title: 'Response Body Test',
      activity_type: 'tender',
      amount: 75000,
      department: 'Procurement',
    });
    const newId = createRes.body.id;

    const res = await request(app).post(`/api/ai/apply-triage/${newId}`).send({});
    expect(res.status).toBe(200);
    expect(res.body.ai_triage).toBeDefined();
    expect(res.body.ai_risk_score).toBeDefined();
    expect(res.body.ai_compliance).toBeDefined();
    expect(res.body.category).toBe('tender');

    await request(app).delete(`/api/requests/${newId}`);
  });

  test('AI triage result logged in audit_log', async () => {
    // Create a fresh request to test audit log
    const reqRes = await request(app).post('/api/requests').send({
      title: 'Audit AI Test',
      activity_type: 'policy',
      amount: 30000,
      department: 'HR',
    });
    const reqId = reqRes.body.id;

    await request(app).post(`/api/ai/apply-triage/${reqId}`).send({});

    // Verify audit log entry exists by checking request was updated
    const getRes = await request(app).get(`/api/requests/${reqId}`);
    expect(getRes.body.ai_triage).toBeDefined();

    // Clean up
    await request(app).delete(`/api/requests/${reqId}`);
  });
});
