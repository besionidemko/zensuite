/** Private file storage in any S3-compatible product, with short-lived signed addresses. */
import { AwsClient } from 'aws4fetch';
import type { FileStorage, StoredFile } from '@zensuite/contracts';
import type { StorageOptions } from './configuration.ts';

const UPLOAD_SECONDS = 15 * 60;
const DOWNLOAD_SECONDS = 5 * 60;

export class StorageError extends Error {
  override readonly name = 'StorageError';
}

function requireSuccess(response: Response, action: string) {
  if (!response.ok) {
    throw new StorageError(`Storage could not ${action}: ${String(response.status)}`);
  }
}

/** Keeps the original name, whatever letters it has, without letting it break the header. */
function contentDisposition(fileName: string, isInline: boolean) {
  const encoded = encodeURIComponent(fileName).replaceAll("'", '%27');
  return `${isInline ? 'inline' : 'attachment'}; filename*=UTF-8''${encoded}`;
}

export class S3Storage implements FileStorage {
  readonly #client: AwsClient;
  readonly #options: StorageOptions;

  constructor(options: StorageOptions) {
    const { accessKeyId, secretAccessKey, region } = options;
    this.#client = new AwsClient({ accessKeyId, secretAccessKey, region, service: 's3' });
    this.#options = options;
  }

  #addressOf(baseUrl: string, storageKey = '') {
    return new URL(`${this.#options.bucket}/${storageKey}`, `${baseUrl.replace(/\/$/, '')}/`);
  }

  async createUpload(storageKey: string, { contentType, size }: StoredFile) {
    const url = this.#addressOf(this.#options.publicUrl, storageKey);
    url.searchParams.set('X-Amz-Expires', String(UPLOAD_SECONDS));
    // Signing the length and the type makes the storage refuse any other file.
    const signed = await this.#client.sign(url, {
      method: 'PUT',
      headers: { 'content-type': contentType, 'content-length': String(size) },
      aws: { signQuery: true, allHeaders: true },
    });
    // The browser sets the length itself.
    return { url: signed.url, headers: { 'content-type': contentType } };
  }

  async save(storageKey: string, content: Uint8Array, contentType: string) {
    const address = this.#addressOf(this.#options.endpoint, storageKey);
    // Copied, because the content may be a view into a larger, shared buffer.
    const body = new Uint8Array(content);
    const headers = { 'content-type': contentType };
    requireSuccess(
      await this.#client.fetch(address, { method: 'PUT', body, headers }),
      'save a file',
    );
  }

  async createDownload(
    storageKey: string,
    { fileName, isInline }: { fileName: string; isInline: boolean },
  ) {
    const url = this.#addressOf(this.#options.publicUrl, storageKey);
    url.searchParams.set('X-Amz-Expires', String(DOWNLOAD_SECONDS));
    url.searchParams.set('response-content-disposition', contentDisposition(fileName, isInline));
    return (await this.#client.sign(url, { method: 'GET', aws: { signQuery: true } })).url;
  }

  async describe(storageKey: string): Promise<StoredFile | undefined> {
    const response = await this.#client.fetch(this.#addressOf(this.#options.endpoint, storageKey), {
      method: 'HEAD',
    });
    if (response.status === 404) return undefined;
    requireSuccess(response, 'describe a file');
    return {
      size: Number(response.headers.get('content-length')),
      contentType: response.headers.get('content-type') ?? '',
    };
  }

  async remove(storageKey: string) {
    const response = await this.#client.fetch(this.#addressOf(this.#options.endpoint, storageKey), {
      method: 'DELETE',
    });
    if (response.status !== 404) requireSuccess(response, 'remove a file');
  }

  /** For local development and tests. Elsewhere the bucket is part of the infrastructure. */
  async createBucket() {
    const bucket = this.#addressOf(this.#options.endpoint);
    const existing = await this.#client.fetch(bucket, { method: 'HEAD' });
    if (existing.ok) return;
    requireSuccess(await this.#client.fetch(bucket, { method: 'PUT' }), 'create the bucket');
  }
}
