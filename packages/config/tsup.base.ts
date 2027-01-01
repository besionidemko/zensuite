/**
 * Bundles a server program into one file, including its dependencies, so a
 * production image holds nothing but Node.js and the code that runs.
 */
import { cp } from 'node:fs/promises';
import { join } from 'node:path';
import type { Options } from 'tsup';

/** The PDF writer reads its font from here. A bundle only holds code. */
const fonts = new URL('../core/src/reports/files/fonts/', import.meta.url);

/**
 * The PDF writer's character table normally sits in a file beside its code,
 * which a bundle leaves behind. This takes the variant with the table in the code.
 */
const characterTable: NonNullable<Options['esbuildPlugins']>[number] = {
  name: 'character-table-in-code',
  setup(build) {
    build.onResolve({ filter: /^#binary-trie$/ }, ({ resolveDir }) => ({
      path: join(resolveDir, 'binaryTrie.browser.js'),
    }));
  },
};

export const serverBundle: Options = {
  format: 'esm',
  target: 'node24',
  platform: 'node',
  clean: true,
  sourcemap: true,
  onSuccess: () => cp(fonts, 'dist/fonts', { recursive: true }),
  noExternal: [/.*/],
  esbuildPlugins: [characterTable],
  // An optional native driver that pg looks for and works without.
  external: ['pg-native'],
  // Some dependencies are CommonJS and still call require() for Node's own modules.
  banner: {
    js: "import { createRequire as createNodeRequire } from 'node:module'; const require = createNodeRequire(import.meta.url);",
  },
};
