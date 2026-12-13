import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { endSession } from '../shared/session.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  endSession();
});

// jsdom lacks the browser APIs Mantine reads at render time.
globalThis.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  dispatchEvent: () => false,
});

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Nor does it draw.
HTMLCanvasElement.prototype.getContext = () => null;

// Nor does it scroll: a select asks for that when it opens.
Element.prototype.scrollIntoView = () => {};
