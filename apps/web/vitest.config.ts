/** Runs unit tests of the web app without a browser. */
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { environment: 'node' } });
