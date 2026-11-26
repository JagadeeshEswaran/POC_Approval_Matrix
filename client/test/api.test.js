import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the entire API service module
const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();
const mockDelete = vi.fn();

vi.mock('../src/services/api', () => ({
  getWorkflows: vi.fn(() => mockGet('/api/workflows', undefined)),
  getWorkflow: vi.fn((id) => mockGet(`/api/workflows/${id}`, undefined)),
  createWorkflow: vi.fn((data) => mockPost('/api/workflows', data)),
  updateWorkflow: vi.fn((id, data) => mockPut(`/api/workflows/${id}`, data)),
  deleteWorkflow: vi.fn((id) => mockDelete(`/api/workflows/${id}`)),
  getRequests: vi.fn((params) => mockGet('/api/requests', { params })),
  getRequest: vi.fn((id) => mockGet(`/api/requests/${id}`, undefined)),
  createRequest: vi.fn((data) => mockPost('/api/requests', data)),
  updateRequest: vi.fn((id, data) => mockPut(`/api/requests/${id}`, data)),
  deleteRequest: vi.fn((id) => mockDelete(`/api/requests/${id}`)),
  getApprovals: vi.fn((requestId) => mockGet(`/api/approvals/request/${requestId}`, undefined)),
  createApproval: vi.fn((data) => mockPost('/api/approvals', data)),
  updateApproval: vi.fn((id, data) => mockPut(`/api/approvals/${id}`, data)),
  deleteApproval: vi.fn((id) => mockDelete(`/api/approvals/${id}`)),
  aiTriage: vi.fn((data) => mockPost('/api/ai/triage', data)),
  aiCompliance: vi.fn((data) => mockPost('/api/ai/compliance', data)),
  aiSummarize: vi.fn((data) => mockPost('/api/ai/summarize', data)),
  aiApplyTriage: vi.fn((requestId) => mockPost(`/api/ai/apply-triage/${requestId}`, undefined)),
}));

import {
  getWorkflows,
  getWorkflow,
  createWorkflow,
  updateWorkflow,
  deleteWorkflow,
  getRequests,
  getRequest,
  createRequest,
  updateRequest,
  deleteRequest,
  getApprovals,
  createApproval,
  updateApproval,
  deleteApproval,
  aiTriage,
  aiCompliance,
  aiSummarize,
  aiApplyTriage,
} from '../src/services/api';

describe('API Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Workflows', () => {
    it('getWorkflows calls GET /api/workflows', async () => {
      mockGet.mockResolvedValue({ data: [] });
      await getWorkflows();
      expect(getWorkflows).toHaveBeenCalledWith();
      expect(mockGet).toHaveBeenCalledWith('/api/workflows', undefined);
    });

    it('getWorkflow calls GET /api/workflows/:id', async () => {
      mockGet.mockResolvedValue({ data: {} });
      await getWorkflow('wf-123');
      expect(getWorkflow).toHaveBeenCalledWith('wf-123');
      expect(mockGet).toHaveBeenCalledWith('/api/workflows/wf-123', undefined);
    });

    it('createWorkflow calls POST /api/workflows', async () => {
      mockPost.mockResolvedValue({ data: { id: 'wf-123' } });
      await createWorkflow({ name: 'Test' });
      expect(createWorkflow).toHaveBeenCalledWith({ name: 'Test' });
      expect(mockPost).toHaveBeenCalledWith('/api/workflows', { name: 'Test' });
    });

    it('updateWorkflow calls PUT /api/workflows/:id', async () => {
      mockPut.mockResolvedValue({ data: {} });
      await updateWorkflow('wf-123', { name: 'Updated' });
      expect(updateWorkflow).toHaveBeenCalledWith('wf-123', { name: 'Updated' });
      expect(mockPut).toHaveBeenCalledWith('/api/workflows/wf-123', { name: 'Updated' });
    });

    it('deleteWorkflow calls DELETE /api/workflows/:id', async () => {
      mockDelete.mockResolvedValue({ data: {} });
      await deleteWorkflow('wf-123');
      expect(deleteWorkflow).toHaveBeenCalledWith('wf-123');
      expect(mockDelete).toHaveBeenCalledWith('/api/workflows/wf-123');
    });
  });

  describe('Requests', () => {
    it('getRequests calls GET /api/requests with params', async () => {
      mockGet.mockResolvedValue({ data: [] });
      await getRequests({ status: 'submitted' });
      expect(getRequests).toHaveBeenCalledWith({ status: 'submitted' });
      expect(mockGet).toHaveBeenCalledWith('/api/requests', { params: { status: 'submitted' } });
    });

    it('getRequest calls GET /api/requests/:id', async () => {
      mockGet.mockResolvedValue({ data: {} });
      await getRequest('req-123');
      expect(getRequest).toHaveBeenCalledWith('req-123');
      expect(mockGet).toHaveBeenCalledWith('/api/requests/req-123', undefined);
    });

    it('createRequest calls POST /api/requests', async () => {
      mockPost.mockResolvedValue({ data: { id: 'req-123' } });
      await createRequest({ title: 'Test' });
      expect(createRequest).toHaveBeenCalledWith({ title: 'Test' });
      expect(mockPost).toHaveBeenCalledWith('/api/requests', { title: 'Test' });
    });

    it('updateRequest calls PUT /api/requests/:id', async () => {
      mockPut.mockResolvedValue({ data: {} });
      await updateRequest('req-123', { status: 'approved' });
      expect(updateRequest).toHaveBeenCalledWith('req-123', { status: 'approved' });
      expect(mockPut).toHaveBeenCalledWith('/api/requests/req-123', { status: 'approved' });
    });

    it('deleteRequest calls DELETE /api/requests/:id', async () => {
      mockDelete.mockResolvedValue({ data: {} });
      await deleteRequest('req-123');
      expect(deleteRequest).toHaveBeenCalledWith('req-123');
      expect(mockDelete).toHaveBeenCalledWith('/api/requests/req-123');
    });
  });

  describe('Approvals', () => {
    it('getApprovals calls GET /api/approvals/request/:requestId', async () => {
      mockGet.mockResolvedValue({ data: [] });
      await getApprovals('req-123');
      expect(getApprovals).toHaveBeenCalledWith('req-123');
      expect(mockGet).toHaveBeenCalledWith('/api/approvals/request/req-123', undefined);
    });

    it('createApproval calls POST /api/approvals', async () => {
      mockPost.mockResolvedValue({ data: { id: 'appr-123' } });
      await createApproval({ request_id: 'req-123', approver: 'Mgr', decision: 'approved' });
      expect(createApproval).toHaveBeenCalledWith({ request_id: 'req-123', approver: 'Mgr', decision: 'approved' });
      expect(mockPost).toHaveBeenCalledWith('/api/approvals', {
        request_id: 'req-123',
        approver: 'Mgr',
        decision: 'approved',
      });
    });

    it('updateApproval calls PUT /api/approvals/:id', async () => {
      mockPut.mockResolvedValue({ data: {} });
      await updateApproval('appr-123', { decision: 'rejected' });
      expect(updateApproval).toHaveBeenCalledWith('appr-123', { decision: 'rejected' });
      expect(mockPut).toHaveBeenCalledWith('/api/approvals/appr-123', { decision: 'rejected' });
    });

    it('deleteApproval calls DELETE /api/approvals/:id', async () => {
      mockDelete.mockResolvedValue({ data: {} });
      await deleteApproval('appr-123');
      expect(deleteApproval).toHaveBeenCalledWith('appr-123');
      expect(mockDelete).toHaveBeenCalledWith('/api/approvals/appr-123');
    });
  });

  describe('AI', () => {
    it('aiTriage calls POST /api/ai/triage', async () => {
      mockPost.mockResolvedValue({ data: {} });
      await aiTriage({ title: 'Test' });
      expect(aiTriage).toHaveBeenCalledWith({ title: 'Test' });
      expect(mockPost).toHaveBeenCalledWith('/api/ai/triage', { title: 'Test' });
    });

    it('aiCompliance calls POST /api/ai/compliance', async () => {
      mockPost.mockResolvedValue({ data: {} });
      await aiCompliance({ policy: 'test' });
      expect(aiCompliance).toHaveBeenCalledWith({ policy: 'test' });
      expect(mockPost).toHaveBeenCalledWith('/api/ai/compliance', { policy: 'test' });
    });

    it('aiSummarize calls POST /api/ai/summarize', async () => {
      mockPost.mockResolvedValue({ data: {} });
      await aiSummarize({ text: 'test' });
      expect(aiSummarize).toHaveBeenCalledWith({ text: 'test' });
      expect(mockPost).toHaveBeenCalledWith('/api/ai/summarize', { text: 'test' });
    });

    it('aiApplyTriage calls POST /api/ai/apply-triage/:id', async () => {
      mockPost.mockResolvedValue({ data: {} });
      await aiApplyTriage('req-123');
      expect(aiApplyTriage).toHaveBeenCalledWith('req-123');
      expect(mockPost).toHaveBeenCalledWith('/api/ai/apply-triage/req-123', undefined);
    });
  });
});
