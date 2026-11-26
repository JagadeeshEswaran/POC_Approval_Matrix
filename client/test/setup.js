import '@testing-library/jest-dom';

// Set environment variables for tests
Object.defineProperty(import.meta, 'env', {
  value: { VITE_API_URL: 'http://localhost:5000' },
  writable: false,
});
