/** ESLint rules for every package: strict types, small files and safe React hooks. */
import { reactRules, typescriptRules } from './packages/config/eslint-rules.js';

export default [
  {
    ignores: [
      '**/dist/**',
      '**/*.gen.ts',
      '**/playwright-report/**',
      '**/test-results/**',
      '**/.vitest/**',
    ],
  },
  ...typescriptRules(import.meta.dirname),
  ...reactRules,
];
