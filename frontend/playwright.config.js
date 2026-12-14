import { defineConfig, devices } from '@playwright/test';

// The app (Vite dev server + Spring Boot backend with seeded data) must already be running.
// Locally: `npx playwright install chromium`, then `npm run e2e`.
// To use an already-installed Chrome instead: CHROME_PATH=/usr/bin/google-chrome npm run e2e
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: { executablePath: process.env.CHROME_PATH || undefined },
      },
    },
  ],
});
