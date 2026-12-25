/** Starts real S3-compatible storage in a container, for tests. */
import { randomUUID } from 'node:crypto';
import { GenericContainer, Wait } from 'testcontainers';
import type { StorageOptions } from '../configuration.ts';
import { S3Storage } from '../s3-storage.ts';

const IMAGE = 'chrislusf/seaweedfs:4.59';
const S3_PORT = 8333;
const CONFIGURATION_PATH = '/etc/seaweedfs/s3.json';

/** The first file is slow, because the storage sets aside its space only then. */
async function storeFirstFile(storage: S3Storage) {
  const upload = await storage.createUpload('first', { size: 1, contentType: 'text/plain' });
  const { ok } = await fetch(upload.url, { method: 'PUT', body: '1', headers: upload.headers });
  if (!ok) throw new Error('The storage started, but does not accept files.');
  await storage.remove('first');
}

export async function startStorage() {
  const accessKeyId = 'test';
  const secretAccessKey = randomUUID();
  const configuration = {
    identities: [
      {
        name: 'test',
        credentials: [{ accessKey: accessKeyId, secretKey: secretAccessKey }],
        actions: ['Admin', 'Read', 'Write', 'List', 'Tagging'],
      },
    ],
  };
  const container = await new GenericContainer(IMAGE)
    .withCommand(['server', '-s3', `-s3.config=${CONFIGURATION_PATH}`, '-dir=/data'])
    .withCopyContentToContainer([
      { content: JSON.stringify(configuration), target: CONFIGURATION_PATH },
    ])
    .withExposedPorts(S3_PORT)
    // Any answer will do: without a signature the storage refuses, which means it is running.
    .withWaitStrategy(Wait.forHttp('/', S3_PORT).forStatusCodeMatching((code) => code < 500))
    .start();

  const address = `http://${container.getHost()}:${String(container.getMappedPort(S3_PORT))}`;
  const options: StorageOptions = {
    endpoint: address,
    publicUrl: address,
    bucket: 'zensuite-test',
    region: 'us-east-1',
    accessKeyId,
    secretAccessKey,
  };
  const storage = new S3Storage(options);
  await storage.createBucket();
  await storeFirstFile(storage);
  return { options, stop: () => container.stop() };
}
