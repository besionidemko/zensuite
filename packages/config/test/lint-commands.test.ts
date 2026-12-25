/**
 * Runs the real lint commands on small broken repositories to prove
 * they fail on a missing header, a forbidden import and a cycle.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it, type TestContext } from 'vitest';

const configDirectory = resolve(import.meta.dirname, '..');
const cruiserDirectory = join(configDirectory, '../../node_modules/dependency-cruiser');

type Files = Record<string, string>;

/** Tests run side by side here, so each cleans up through its own context. */
async function createRepository({ onTestFinished }: TestContext, files: Files) {
  const repository = await mkdtemp(join(tmpdir(), 'zensuite-lint-'));
  // Windows can hold on to files for a moment after the lint process ends.
  onTestFinished(() => rm(repository, { recursive: true, force: true, maxRetries: 10 }));
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(repository, path)), { recursive: true });
    await writeFile(join(repository, path), content);
  }
  return repository;
}

function run(repository: string, command: string, ...commandArguments: string[]) {
  return new Promise<{ passed: boolean; output: string }>((resolveResult) => {
    execFile(command, commandArguments, { cwd: repository }, (error, stdout, stderr) => {
      resolveResult({ passed: error === null, output: stdout + stderr });
    });
  });
}

async function checkHeaders(context: TestContext, files: Files) {
  const repository = await createRepository(context, files);
  await run(repository, 'git', 'init', '--quiet');
  return run(repository, process.execPath, join(configDirectory, 'src/check-file-headers.ts'));
}

async function checkImports(context: TestContext, files: Files) {
  return run(
    await createRepository(context, files),
    process.execPath,
    join(cruiserDirectory, 'bin/dependency-cruiser.mjs'),
    'packages',
    '--config',
    join(configDirectory, 'dependency-cruiser.cjs'),
  );
}

describe.concurrent('header check', () => {
  it('passes when every file has a header', async (context) => {
    const result = await checkHeaders(context, {
      'src/a.ts': '/** Adds numbers. */\nexport const a = 1;\n',
    });
    expect(result).toMatchObject({ passed: true });
  });

  it('fails and names the file when a header is missing', async (context) => {
    const result = await checkHeaders(context, { 'src/a.ts': 'export const a = 1;\n' });
    expect(result.passed).toBe(false);
    expect(result.output).toContain('src/a.ts: missing header comment');
  });
});

describe.concurrent('import rules', () => {
  it('passes when imports point down', async (context) => {
    const result = await checkImports(context, {
      'packages/contracts/src/a.js': 'export const a = 1;\n',
      'packages/core/src/b.js': "export { a } from '../../contracts/src/a.js';\n",
    });
    expect(result).toMatchObject({ passed: true });
  });

  it.for<[string, string, Files]>([
    [
      'contracts import core',
      'boundary-packages-contracts',
      {
        'packages/core/src/a.js': 'export const a = 1;\n',
        'packages/contracts/src/b.js': "export { a } from '../../core/src/a.js';\n",
      },
    ],
    [
      'core imports a web framework',
      'core-has-no-frameworks',
      {
        'node_modules/fastify/package.json': '{ "name": "fastify", "main": "index.js" }',
        'node_modules/fastify/index.js': 'module.exports = {};\n',
        'packages/core/src/a.js': "import 'fastify';\n",
      },
    ],
    [
      'two files import each other',
      'no-circular',
      {
        'packages/core/src/a.js': "import './b.js';\n",
        'packages/core/src/b.js': "import './a.js';\n",
      },
    ],
  ])('fails when %s', async ([, rule, files], context) => {
    const result = await checkImports(context, files);
    expect(result.passed).toBe(false);
    expect(result.output).toContain(rule);
  });
});
