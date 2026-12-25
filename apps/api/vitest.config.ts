/** Runs API tests against real PostgreSQL and Redis containers. */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['@zensuite/db/testing/global-setup', './test/redis-global-setup.ts'],
    hookTimeout: 60_000,
  },
});
