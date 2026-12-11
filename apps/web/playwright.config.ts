import { defineConfig, devices } from '@playwright/test'
import { e2eAccessServerEnv } from './e2e/access'
import { BASE_URL, E2E_PORT, TARGET_URL } from './e2e/env'

// This run's throwaway Access key pair, made before the build starts (e2e/access.ts).
e2eAccessServerEnv()

/**
 * End-to-end tests: a real browser against a production build running in workerd (`vite preview`),
 * on a fresh local D1 database in .wrangler/e2e (your dev data in .wrangler/state isn't touched).
 *   bun run test:e2e          # headless
 *   bun run test:e2e --ui     # interactive
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  // Deletes the test build afterwards, so it can never be deployed by mistake (e2e/teardown.ts).
  globalTeardown: './e2e/teardown.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, grepInvert: /@mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: [
    {
      // The production build in workerd with the E2E build's test vars (vite.config.ts), not the
      // dev server: what ships, prerendered pages included.
      command: `rm -rf .wrangler/e2e && wrangler d1 migrations apply DB --local --persist-to .wrangler/e2e && vite build && vite preview --port ${E2E_PORT} --strictPort --host 127.0.0.1`,
      url: `${BASE_URL}/robots.txt`,
      // Only the throwaway test vars: never the real settings in your .env.
      env: { E2E: '1', CI: '1', CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false' },
      reuseExistingServer: false,
      timeout: 240_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      // The site Is It Down checks during tests (never the app itself).
      command: 'bun e2e/target-server.ts',
      url: `${TARGET_URL}/ok`,
      reuseExistingServer: false,
    },
  ],
})
