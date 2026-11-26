import axios from 'axios';

const API_BASE = import.meta.env?.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Workflows
export const getWorkflows = () => api.get('/api/workflows');
export const getWorkflow = (id) => api.get(`/api/workflows/${id}`);
export const createWorkflow = (data) => api.post('/api/workflows', data);
export const updateWorkflow = (id, data) => api.put(`/api/workflows/${id}`, data);
export const deleteWorkflow = (id) => api.delete(`/api/workflows/${id}`);

// Requests
export const getRequests = (params) => api.get('/api/requests', { params });
export const getRequest = (id) => api.get(`/api/requests/${id}`);
export const getRequestAudit = (id) => api.get(`/api/requests/${id}/audit`);
export const createRequest = (data) => api.post('/api/requests', data);
export const updateRequest = (id, data) => api.put(`/api/requests/${id}`, data);
export const deleteRequest = (id) => api.delete(`/api/requests/${id}`);

// Approvals
export const getApprovals = (requestId) => api.get(`/api/approvals/request/${requestId}`);
export const createApproval = (data) => api.post('/api/approvals', data);
export const updateApproval = (id, data) => api.put(`/api/approvals/${id}`, data);
export const deleteApproval = (id) => api.delete(`/api/approvals/${id}`);

// AI
export const aiTriage = (data) => api.post('/api/ai/triage', data);
export const aiCompliance = (data) => api.post('/api/ai/compliance', data);
export const aiSummarize = (data) => api.post('/api/ai/summarize', data);
export const aiApplyTriage = (requestId) => api.post(`/api/ai/apply-triage/${requestId}`);

export default api;