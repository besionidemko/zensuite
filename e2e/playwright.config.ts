/** Browser tests against the real API and web app, on ports nothing else uses. */
import { defineConfig, devices } from '@playwright/test';

const WEB_PORT = 4400;
const API_PORT = 4410;
const WEB_URL = `http://localhost:${String(WEB_PORT)}`;
const API_URL = `http://127.0.0.1:${String(API_PORT)}`;
const vite = 'node node_modules/vite/bin/vite.js';
const webOutput = '--outDir node_modules/.cache/e2e';
const isContinuousIntegration = Boolean(process.env.CI);

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: isContinuousIntegration,
  // A test that passes only on a second try is a bug to fix, so nothing is retried.
  retries: 0,
  // Busy machines draw late. Tests about speed set a stricter limit of their own.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: isContinuousIntegration ? 2 : 4,
  reporter: isContinuousIntegration ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: WEB_URL,
    locale: 'en-GB',
    timezoneId: 'Europe/Tirane',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'sign in', testMatch: 'sign-in.setup.ts' },
    { name: 'browser', testMatch: '*.test.ts', dependencies: ['sign in'] },
  ],
  webServer: [
    {
      command: 'node --import tsx src/main.ts',
      cwd: '../apps/api',
      url: `${API_URL}/health/ready`,
      env: {
        NODE_ENV: 'development',
        LOG_LEVEL: 'warn',
        PORT: String(API_PORT),
        PUBLIC_URL: WEB_URL,
        ALLOWED_EMAIL_DOMAINS: 'zentech.example',
        DEVELOPMENT_SIGN_IN: 'true',
      },
    },
    {
      // A bundled app loads much faster than the development server's many files. Built
      // for development, it still has the sample sign-in and the component gallery.
      command: `${vite} build ${webOutput} --mode development && ${vite} preview ${webOutput} --port ${String(WEB_PORT)}`,
      cwd: '../apps/web',
      url: WEB_URL,
      env: { NODE_ENV: 'development', WEB_HOST: 'localhost', API_URL },
    },
  ],
});
