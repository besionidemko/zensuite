/** Fails the build when the JavaScript needed for the first page exceeds its budget. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import * as z from 'zod';

const BYTES_PER_KILOBYTE = 1024;
const BUDGET_KILOBYTES = 200;
const distDirectory = join(import.meta.dirname, '../dist');

/** What a person downloads to see the first signed-in page. */
const firstPageModules = [
  'index.html',
  'src/routes/_app.tsx?tsr-split=component',
  'src/routes/_app/people.tsx?tsr-split=component',
  'src/i18n/en.json',
];

const manifestSchema = z.record(
  z.string(),
  z.object({ file: z.string(), imports: z.array(z.string()).optional() }),
);
const manifest = manifestSchema.parse(
  JSON.parse(readFileSync(join(distDirectory, '.vite/manifest.json'), 'utf8')),
);

const files = new Set<string>();

function collect(moduleName: string) {
  const entry = manifest[moduleName];
  if (!entry) throw new Error(`The build has no module named ${moduleName}.`);
  if (files.has(entry.file)) return;
  files.add(entry.file);
  entry.imports?.forEach(collect);
}
firstPageModules.forEach(collect);

const compressedBytes = [...files]
  .filter((file) => file.endsWith('.js'))
  .reduce((total, file) => total + gzipSync(readFileSync(join(distDirectory, file))).length, 0);
const kilobytes = compressedBytes / BYTES_PER_KILOBYTE;

const summary = `Initial JavaScript: ${kilobytes.toFixed(1)} KB of ${String(BUDGET_KILOBYTES)} KB compressed.`;
if (kilobytes > BUDGET_KILOBYTES) throw new Error(summary);
process.stdout.write(`${summary}\n`);
