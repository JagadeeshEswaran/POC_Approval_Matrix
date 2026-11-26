import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';

vi.mock('../src/services/api', () => ({
  getWorkflows: vi.fn(() => Promise.resolve({ data: [] })),
  getRequests: vi.fn(() => Promise.resolve({ data: [] })),
}));

import { getWorkflows, getRequests } from '../src/services/api';
const mockGetWorkflows = vi.mocked(getWorkflows);
const mockGetRequests = vi.mocked(getRequests);

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetRequests.mockResolvedValue({ data: [] });
    mockGetWorkflows.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders Dashboard at root route', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    await waitFor(() => {
      expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
    });
  });

  test('displays loading state initially', async () => {
    mockGetRequests.mockResolvedValue(new Promise(() => {}));
    mockGetWorkflows.mockResolvedValue(new Promise(() => {}));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });
});
