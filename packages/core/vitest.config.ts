/** Runs domain tests, those with a database against a real PostgreSQL container. */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: '@zensuite/db/testing/global-setup',
    hookTimeout: 60_000,
    // Some tests follow a sprint over many days, on a machine that also runs the other suites.
    testTimeout: 20_000,
  },
});
