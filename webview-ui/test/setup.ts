import '@testing-library/svelte/vitest';

// Mock VSCode API
(globalThis as unknown as Record<string, unknown>).acquireVsCodeApi = () => ({
  postMessage: vi.fn(),
  getState: vi.fn(),
  setState: vi.fn(),
});
