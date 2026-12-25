/** Bundles the worker for production. */
import { defineConfig } from 'tsup';
import { serverBundle } from '@zensuite/config/tsup.base.ts';

export default defineConfig({
  ...serverBundle,
  entry: ['src/main.ts'],
});
