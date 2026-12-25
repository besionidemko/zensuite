/** Bundles the migration command so the production image needs no source code. */
import { defineConfig } from 'tsup';
import { serverBundle } from '@zensuite/config/tsup.base.ts';

export default defineConfig({
  ...serverBundle,
  entry: ['src/cli/migrate.ts'],
});
