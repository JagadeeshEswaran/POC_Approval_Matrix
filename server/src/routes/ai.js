const express = require('express');
const router = express.Router();
const { OpenAI } = require('openai');
const { queryGet, runStmt } = require('../db');

const HAS_OPENAI_KEY = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
// Construct the client lazily — the SDK throws at import time without a key,
// and mock mode doesn't need it at all.
const openai = HAS_OPENAI_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

// Mock AI responses for demo when no OpenAI key is configured
const mockTriage = (title, activity_type, amount, department) => {
  const risk = (amount && amount > 100000) ? 'high' : (amount && amount > 20000) ? 'medium' : 'low';
  const approvers = activity_type === 'tender' ? ['Procurement Lead', 'Finance Manager']
    : activity_type === 'policy' ? ['HR Manager', 'Legal Counsel']
    : activity_type === 'transfer' ? ['Department Head', 'HR Manager']
    : ['Operations Manager', 'Department Head'];
  if (amount && amount > 100000) approvers.push('CFO');
  const riskNote = risk === 'high'
    ? 'Amount is above the CFO approval threshold, so executive sign-off is required.'
    : risk === 'medium'
      ? 'Amount is within department-level authority; standard review applies.'
      : 'Low-value request; fast-track review is appropriate.';
  return {
    category: activity_type || 'other',
    risk_score: risk,
    suggested_approvers: approvers,
    compliance_flags: risk === 'high' ? ['Amount exceeds CFO approval threshold'] : [],
    estimated_cycle_days: risk === 'high' ? 10 : risk === 'medium' ? 5 : 3,
    reasoning: `${risk.charAt(0).toUpperCase() + risk.slice(1)}-risk ${activity_type || 'general'} request from ${department}${amount ? ` valued at $${Number(amount).toLocaleString('en-US')}` : ''}. ${riskNote} Routed through ${approvers.join(' → ')}.`
  };
};

const mockCompliance = (policy_text, request_details) => ({
  compliant: true,
  violations: [],
  warnings: ['No policy conflicts detected against the provided ruleset.'],
  recommendation: 'approve',
  reasoning: 'Reviewed the request against the supplied policy clauses. No conflicts found; the standard approval path applies.'
});

const mockSummarize = (document_text, document_type) => ({
  summary: `${document_type || 'Document'} reviewed for approval: key commercial terms extracted below for sign-off.`,
  key_terms: ['payment terms', 'delivery timeline', 'service level agreement'],
  key_dates: ['2026-12-01'],
  key_amounts: [],
  action_items: ['Review contract terms', 'Obtain department head sign-off'],
  risk_level: 'low'
});

// AI triage: categorize request and suggest routing
router.post('/triage', async (req, res) => {
  try {
    const { title, activity_type, amount, department, description } = req.body;

    if (!HAS_OPENAI_KEY) {
      return res.json(mockTriage(title, activity_type, amount, department));
    }

    const prompt = `You are a procurement and finance assistant. Analyze this request and provide triage recommendations:

Title: ${title}
Activity Type: ${activity_type}
Amount: $${amount || 'N/A'}
Department: ${department}
Description: ${description || 'N/A'}

Respond with JSON only:
{
  "category": "tender|policy|transfer|appointment|other",
  "risk_score": "low|medium|high",
  "suggested_approvers": ["role1", "role2"],
  "compliance_flags": ["flag1", "flag2"],
  "estimated_cycle_days": number,
  "reasoning": "brief explanation"
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 500,
    });

    const result = JSON.parse(completion.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error('AI triage error:', err);
    res.status(500).json({ error: 'AI triage failed', detail: err.message });
  }
});

// AI compliance check
router.post('/compliance', async (req, res) => {
  try {
    const { policy_text, request_details } = req.body;

    if (!HAS_OPENAI_KEY) {
      return res.json(mockCompliance(policy_text, request_details));
    }

    const prompt = `You are a compliance officer. Check if this request complies with the given policy:

Policy: ${policy_text}
Request: ${JSON.stringify(request_details)}

Respond with JSON only:
{
  "compliant": true|false,
  "violations": ["violation1"],
  "warnings": ["warning1"],
  "recommendation": "approve|escalate|reject",
  "reasoning": "brief explanation"
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 400,
    });

    const result = JSON.parse(completion.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error('AI compliance error:', err);
    res.status(500).json({ error: 'AI compliance check failed', detail: err.message });
  }
});

// AI document summarization
router.post('/summarize', async (req, res) => {
  try {
    const { document_text, document_type } = req.body;

    if (!HAS_OPENAI_KEY) {
      return res.json(mockSummarize(document_text, document_type));
    }

    const prompt = `You are a document analyst. Summarize this ${document_type || 'document'} for approval purposes:

Document: ${document_text}

Respond with JSON only:
{
  "summary": "brief summary",
  "key_terms": ["term1", "term2"],
  "key_dates": ["date1"],
  "key_amounts": ["amount1"],
  "action_items": ["item1"],
  "risk_level": "low|medium|high"
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 500,
    });

    const result = JSON.parse(completion.choices[0].message.content);
    res.json(result);
  } catch (err) {
    console.error('AI summarize error:', err);
    res.status(500).json({ error: 'AI summarization failed', detail: err.message });
  }
});

// AI apply triage to a specific request
router.post('/apply-triage/:requestId', async (req, res) => {
  try {
    const { requestId } = req.params;
    const request = queryGet('SELECT * FROM requests WHERE id = ?', [requestId]);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (!HAS_OPENAI_KEY) {
      const result = mockTriage(request.title, request.activity_type, request.amount, request.department);

      runStmt(
        'UPDATE requests SET ai_triage = ?, ai_risk_score = ?, ai_compliance = ?, updated_at = datetime("now") WHERE id = ?',
        [JSON.stringify(result), result.risk_score, JSON.stringify({ compliance_flags: result.compliance_flags }), requestId]
      );

      runStmt(
        'INSERT INTO audit_log (request_id, action, actor, details) VALUES (?, ?, ?, ?)',
        [requestId, 'ai_triage', 'system', JSON.stringify(result)]
      );

      // Return the refreshed row so the UI gets ai_triage / ai_risk_score immediately,
      // plus the parsed triage result as top-level fields (category, risk_score, etc.)
      const updated = queryGet('SELECT * FROM requests WHERE id = ?', [requestId]);
      return res.json({ ...updated, ...result });
    }

    const prompt = `You are a procurement and finance assistant. Analyze this request for triage:

Title: ${request.title}
Activity Type: ${request.activity_type}
Amount: $${request.amount || 'N/A'}
Department: ${request.department}

Respond with JSON only:
{
  "category": "tender|policy|transfer|appointment|other",
  "risk_score": "low|medium|high",
  "suggested_approvers": ["role1", "role2"],
  "compliance_flags": [],
  "estimated_cycle_days": 5,
  "reasoning": "brief explanation"
}`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 400,
    });

    const result = JSON.parse(completion.choices[0].message.content);

    // Update request with AI results
    runStmt(
      'UPDATE requests SET ai_triage = ?, ai_risk_score = ?, ai_compliance = ?, updated_at = datetime("now") WHERE id = ?',
      [JSON.stringify(result), result.risk_score, JSON.stringify({ compliance_flags: result.compliance_flags }), requestId]
    );

    // Audit log
    runStmt(
      'INSERT INTO audit_log (request_id, action, actor, details) VALUES (?, ?, ?, ?)',
      [requestId, 'ai_triage', 'system', JSON.stringify(result)]
    );

    const updated = queryGet('SELECT * FROM requests WHERE id = ?', [requestId]);
    res.json({ ...updated, ...result });
  } catch (err) {
    console.error('AI apply-triage error:', err);
    res.status(500).json({ error: 'AI triage application failed', detail: err.message });
  }
});

module.exports = router;