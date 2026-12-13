import { defineConfig, devices } from '@playwright/test';

/*
 * End-to-end tests with Playwright.
 * By default this builds the production site (prerendered pages) and serves it with `vite preview`,
 * so tests see exactly what visitors and search engines get.
 * Set PW_BASE_URL to test another server instead, e.g. PW_BASE_URL=http://127.0.0.1:5173 npm run test:e2e
 * Uses the Microsoft Edge already installed on the machine — no browser download needed.
 * Never submits a real enquiry: the local build has no backend configured.
 */
const external = process.env.PW_BASE_URL;
const baseURL = external || 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'artifacts/playwright/results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['html', { outputFolder: 'artifacts/playwright/report', open: 'never' }]],
  use: {
    baseURL,
    channel: 'msedge',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', testIgnore: /performance\.spec/, use: { ...devices['Desktop Edge'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', testIgnore: /performance\.spec/, use: { ...devices['Pixel 7'], channel: 'msedge' } },
    // Performance: run on its own with `npm run test:perf` (one page at a time), so other tests cannot skew timings.
    { name: 'perf-desktop', testMatch: /performance\.spec/, fullyParallel: false, use: { ...devices['Desktop Edge'], viewport: { width: 1440, height: 900 } } },
    { name: 'perf-mobile', testMatch: /performance\.spec/, fullyParallel: false, use: { ...devices['Pixel 7'], channel: 'msedge' } },
  ],
  webServer: external ? undefined : {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: baseURL,
    // Always build and serve fresh, so tests never run against an old build left on the port.
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
