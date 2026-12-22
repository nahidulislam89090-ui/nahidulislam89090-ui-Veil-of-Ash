import { defineConfig } from '@playwright/test';

/**
 * End-to-end smoke tests.
 *
 * Run once with `npx playwright install chromium`, then `npm run test:e2e`.
 * These tests are intentionally shallow: they prove the game boots, the
 * canvas is present, and a level can be started. Extend them as you go.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  fullyParallel: false,
  use: {
    baseURL: 'http://127.0.0.1:62001',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 62001 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:62001',
    timeout: 180_000,
    reuseExistingServer: false,
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROME_PATH || undefined } } }],
});
