import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';

vi.mock('../src/services/api', () => ({
  getWorkflows: vi.fn(() => Promise.resolve({ data: [] })),
  getRequests: vi.fn(() => Promise.resolve({ data: [] })),
}));

import { getWorkflows, getRequests } from '../src/services/api';
const mockGetWorkflows = vi.mocked(getWorkflows);
const mockGetRequests = vi.mocked(getRequests);

describe('Requests Page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetRequests.mockResolvedValue({ data: [] });
    mockGetWorkflows.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders Requests page heading at /requests', async () => {
    render(
      <MemoryRouter initialEntries={['/requests']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Requests/i })).toBeInTheDocument();
    });
  });

  test('displays status filter buttons', async () => {
    render(
      <MemoryRouter initialEntries={['/requests']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /all/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /submitted/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /approved/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /rejected/i })).toBeInTheDocument();
    });
  });

  test('shows empty state when no requests', async () => {
    render(
      <MemoryRouter initialEntries={['/requests']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/No requests found/i)).toBeInTheDocument();
    });
  });

  test('New Request link navigates to /requests/new', async () => {
    render(
      <MemoryRouter initialEntries={['/requests']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /New Request/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('link', { name: /New Request/i }));
    await waitFor(() => {
      expect(screen.getByText(/Submit a new approval request/i)).toBeInTheDocument();
    });
  });
});
