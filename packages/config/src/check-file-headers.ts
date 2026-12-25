/**
 * Command run by `pnpm lint`: fails when a tracked or new source file
 * has no purpose header.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { findHeaderProblem, requiresHeader } from './file-header.ts';

const root = process.argv[2] ?? process.cwd();

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  .filter((path) => path !== '' && requiresHeader(path) && existsSync(join(root, path)));

const problems = files.flatMap((path) => {
  const problem = findHeaderProblem(path, readFileSync(join(root, path), 'utf8'));
  return problem ? [`${path}: ${problem}`] : [];
});

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\n${String(problems.length)} file(s) need a purpose header of 1-3 lines.`);
  process.exitCode = 1;
} else {
  console.log(`File headers: ${String(files.length)} files checked.`);
}
