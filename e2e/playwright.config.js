import { defineConfig, devices } from '@playwright/test';

const API_PORT = 4100;
const WEB_PORT = 4173;
const DESKTOP = { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } };
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never', outputFolder: 'playwright-report' }]] : 'list',
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    // One token per role: signing in through the form every time would hit the sign-in limit.
    { name: 'sign-in', testMatch: 'signIn.setup.js' },
    {
      name: 'read-only',
      testDir: './tests/read-only',
      dependencies: ['sign-in'],
      use: DESKTOP,
    },
    // Uploads and invoices change the seeded figures, so these come last, one at a time.
    {
      name: 'changes',
      testDir: './tests/changes',
      workers: 1,
      dependencies: ['read-only'],
      use: DESKTOP,
    },
  ],
  webServer: [
    {
      // The real API on an in-memory replica set (no Docker needed).
      command: 'npm run e2e-server -w server',
      cwd: '..',
      url: `http://localhost:${API_PORT}/api/health`,
      env: { PORT: String(API_PORT), CORS_ORIGINS: `http://localhost:${WEB_PORT}`, LOG_LEVEL: 'warn' },
      reuseExistingServer: !isCI,
      timeout: 180_000,
    },
    {
      // The production build of the client, proxying /api to the server above.
      command: 'npm run build -w client && npm run preview -w client -- --strictPort',
      cwd: '..',
      url: `http://localhost:${WEB_PORT}`,
      env: { VITE_API_PROXY_TARGET: `http://localhost:${API_PORT}` },
      reuseExistingServer: !isCI,
      timeout: 180_000,
    },
  ],
});
