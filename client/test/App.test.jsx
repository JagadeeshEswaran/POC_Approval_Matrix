import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App';

vi.mock('../src/services/api', () => ({
  getWorkflows: vi.fn(() => Promise.resolve({ data: [] })),
  getRequests: vi.fn(() => Promise.resolve({ data: [] })),
}));

import { getWorkflows, getRequests } from '../src/services/api';
const mockGetWorkflows = vi.mocked(getWorkflows);
const mockGetRequests = vi.mocked(getRequests);

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetRequests.mockResolvedValue({ data: [] });
    mockGetWorkflows.mockResolvedValue({ data: [] });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders Navbar with app title', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText(/ERP/i)).toBeInTheDocument();
    expect(screen.getByText(/POC/i)).toBeInTheDocument();
  });

  test('renders Dashboard at root route', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
  });

  test('navbar has navigation links', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /Dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Workflows/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Compliance/i })).toBeInTheDocument();
  });

  test('API functions are called on load', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(mockGetRequests).toHaveBeenCalled();
    expect(mockGetWorkflows).toHaveBeenCalled();
  });
});
