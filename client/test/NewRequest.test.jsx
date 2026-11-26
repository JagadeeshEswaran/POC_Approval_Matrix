import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';

vi.mock('../src/services/api', () => ({
  getWorkflows: vi.fn(() =>
    Promise.resolve({
      data: [
        { id: 'wf-1', name: 'Tender / RFP Approval', description: 'Tender flow', steps: [], enabled: 1 },
        { id: 'wf-2', name: 'Policy Update Approval', description: 'Policy flow', steps: [], enabled: 1 },
      ],
    })
  ),
  createRequest: vi.fn(() => Promise.resolve({ data: { id: 'new-req-123' } })),
}));

import { getWorkflows, createRequest } from '../src/services/api';
const mockGetWorkflows = vi.mocked(getWorkflows);
const mockCreateRequest = vi.mocked(createRequest);

describe('New Request Form', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders New Request form at /requests/new', async () => {
    mockGetWorkflows.mockResolvedValue({ data: [] });
    render(
      <MemoryRouter initialEntries={['/requests/new']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/New Request/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/e\.g\., Q3 Software License Tender/i)).toBeInTheDocument();
    });
  });

  test('displays activity type options', async () => {
    mockGetWorkflows.mockResolvedValue({ data: [] });
    render(
      <MemoryRouter initialEntries={['/requests/new']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      // Find the activity type select by finding the label and navigating to its sibling select
      const labels = screen.getAllByText(/Activity Type \*/i);
      const label = labels[0];
      const select = label.closest('div').querySelector('select');
      expect(select).toBeInTheDocument();
      const options = select.querySelectorAll('option');
      const optionTexts = Array.from(options).map((o) => o.textContent);
      expect(optionTexts).toContain('Tender / RFP');
      expect(optionTexts).toContain('Policy Update');
      expect(optionTexts).toContain('Staff Transfer');
      expect(optionTexts).toContain('Appointment');
    });
  });

  test('submitting form creates request', async () => {
    mockGetWorkflows.mockResolvedValue({ data: [] });
    mockCreateRequest.mockResolvedValue({ data: { id: 'new-req-123' } });
    render(
      <MemoryRouter initialEntries={['/requests/new']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      screen.getByPlaceholderText(/e\.g\., Q3 Software License Tender/i);
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\., Q3 Software License Tender/i), {
      target: { value: 'Q3 Software Tender' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\., Procurement/i), {
      target: { value: 'Procurement' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
    await waitFor(() => {
      expect(mockCreateRequest).toHaveBeenCalledWith({
        title: 'Q3 Software Tender',
        activity_type: 'tender',
        amount: '',
        department: 'Procurement',
        workflow_id: '',
      });
    });
  });

  test('shows error when submission fails', async () => {
    mockGetWorkflows.mockResolvedValue({ data: [] });
    mockCreateRequest.mockRejectedValue(new Error('Server error'));
    render(
      <MemoryRouter initialEntries={['/requests/new']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      screen.getByPlaceholderText(/e\.g\., Q3 Software License Tender/i);
    });
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    fireEvent.change(screen.getByPlaceholderText(/e\.g\., Q3 Software License Tender/i), {
      target: { value: 'Test' },
    });
    fireEvent.change(screen.getByPlaceholderText(/e\.g\., Procurement/i), {
      target: { value: 'IT' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Failed to create request');
    });
    alertSpy.mockRestore();
  });
});
