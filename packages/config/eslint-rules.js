/** Shared ESLint rule sets used by the root configuration. */
import eslint from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import typescriptEslint from 'typescript-eslint';

const TYPESCRIPT_FILES = ['**/*.{ts,tsx}'];
const TEST_FILES = ['**/*.test.{ts,tsx}', '**/test/**', 'e2e/**'];

/** Strict, type-aware rules for all TypeScript in the repository. */
export function typescriptRules(rootDirectory) {
  return typescriptEslint.config(
    {
      files: TYPESCRIPT_FILES,
      extends: [
        eslint.configs.recommended,
        typescriptEslint.configs.strictTypeChecked,
        typescriptEslint.configs.stylisticTypeChecked,
      ],
      linterOptions: { reportUnusedDisableDirectives: 'error' },
      languageOptions: {
        parserOptions: { projectService: true, tsconfigRootDir: rootDirectory },
      },
      rules: {
        '@typescript-eslint/consistent-type-definitions': 'off',
        '@typescript-eslint/no-confusing-void-expression': [
          'error',
          { ignoreArrowShorthand: true },
        ],
        // Fastify plugins and provider interfaces are asynchronous by contract, even without an await.
        '@typescript-eslint/require-await': 'off',
        '@typescript-eslint/switch-exhaustiveness-check': 'error',
        'no-restricted-syntax': [
          'error',
          {
            selector: 'ExportDefaultDeclaration',
            message: 'Use named exports so names stay the same everywhere.',
          },
        ],
        complexity: ['error', 12],
        'max-depth': ['error', 3],
        // Naming a property only to leave it out of the rest is how objects are trimmed here.
        '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
        'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
        'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
        'no-console': 'error',
      },
    },
    {
      files: ['**/*.config.ts', '**/vitest.setup.ts'],
      rules: { 'no-restricted-syntax': 'off' },
    },
    {
      files: ['**/src/cli/**', 'packages/config/src/check-file-headers.ts', 'e2e/scripts/**'],
      rules: { 'no-console': 'off' },
    },
    {
      files: TEST_FILES,
      rules: { 'max-lines-per-function': 'off' },
    },
  );
}

export const reactRules = [
  {
    files: ['apps/web/**/*.{ts,tsx}', 'packages/ui/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat.recommended,
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    // Only warns that the React Compiler skips a component, and this app does not use it.
    rules: { 'react-hooks/incompatible-library': 'off' },
  },
];
