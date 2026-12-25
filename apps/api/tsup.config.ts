/** Bundles the API for production, removing code that exists only for development. */
import { defineConfig } from 'tsup';
import { serverBundle } from '@zensuite/config/tsup.base.ts';

export default defineConfig({
  ...serverBundle,
  entry: ['src/main.ts'],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
});
