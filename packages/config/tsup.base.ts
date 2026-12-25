/**
 * Bundles a server program into one file, including its dependencies, so a
 * production image holds nothing but Node.js and the code that runs.
 */
import type { Options } from 'tsup';

export const serverBundle: Options = {
  format: 'esm',
  target: 'node24',
  platform: 'node',
  clean: true,
  sourcemap: true,
  noExternal: [/.*/],
  // An optional native driver that pg looks for and works without.
  external: ['pg-native'],
  // Some dependencies are CommonJS and still call require() for Node's own modules.
  banner: {
    js: "import { createRequire as createNodeRequire } from 'node:module'; const require = createNodeRequire(import.meta.url);",
  },
};
