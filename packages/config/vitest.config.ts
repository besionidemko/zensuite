/** Allows time for tests that start the real lint commands as separate processes. */
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { testTimeout: 30_000 } });
