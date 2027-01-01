/** Proves against real S3-compatible storage that signed addresses accept only the agreed file. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { S3Storage } from '../src/storage/index.ts';
import { startStorage } from '../src/storage/testing/start-storage.ts';

const START_TIMEOUT = 90_000;
const content = 'Hello, files.';
const file = { size: content.length, contentType: 'text/plain' };

let running: Awaited<ReturnType<typeof startStorage>>;
let storage: S3Storage;

beforeAll(async () => {
  running = await startStorage();
  storage = new S3Storage(running.options);
}, START_TIMEOUT);
afterAll(() => running.stop());

async function upload(storageKey: string, body: string, headers: Record<string, string> = {}) {
  const target = await storage.createUpload(storageKey, file);
  return fetch(target.url, { method: 'PUT', body, headers: { ...target.headers, ...headers } });
}

describe('uploads', () => {
  it('accept exactly the agreed file', async () => {
    expect((await upload('good', content)).status).toBe(200);
    expect(await storage.describe('good')).toEqual(file);
  });

  it.each([
    ['another size', `${content} And more.`, {}],
    ['another type', content, { 'content-type': 'text/html' }],
  ])('refuse %s', async (_name, body, headers) => {
    expect((await upload('bad', body, headers)).status).toBe(403);
    expect(await storage.describe('bad')).toBeUndefined();
  });
});

it('saves a file made on the server, also from a part of a larger buffer', async () => {
  const made = new TextEncoder().encode(`before ${content}`).subarray('before '.length);
  await storage.save('made', made, 'text/csv');
  expect(await storage.describe('made')).toEqual({ size: content.length, contentType: 'text/csv' });
  const url = await storage.createDownload('made', { fileName: 'made.csv', isInline: false });
  expect(await (await fetch(url)).text()).toBe(content);
});

describe('downloads', () => {
  it('need a signature and keep the original file name', async () => {
    await upload('named', content);
    const { endpoint, bucket } = running.options;
    expect((await fetch(`${endpoint}/${bucket}/named`)).status).toBe(403);

    const url = await storage.createDownload('named', {
      fileName: 'Përshëndetje "1".txt',
      isInline: false,
    });
    const response = await fetch(url);
    expect(await response.text()).toBe(content);
    const disposition = response.headers.get('content-disposition') ?? '';
    expect(disposition).toMatch(/^attachment;/);
    expect(decodeURIComponent(disposition)).toContain('Përshëndetje "1".txt');
  });
});

describe('removing', () => {
  it('works, and does nothing for a file that is already gone', async () => {
    await upload('temporary', content);
    await storage.remove('temporary');
    expect(await storage.describe('temporary')).toBeUndefined();
    await expect(storage.remove('temporary')).resolves.toBeUndefined();
  });
});
