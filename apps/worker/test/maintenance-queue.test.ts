/** Proves the scheduled cleanup runs through a real queue and is scheduled only once. */
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, expect, inject, it } from 'vitest';
import type { FileStorage } from '@zensuite/contracts';
import { sessions, users, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import { scheduleMaintenance, startMaintenanceWorker } from '../src/jobs/maintenance-queue.ts';

const JOB_COUNT = 7;

let container: StartedRedisContainer;
let redis: Redis;
let connection: DatabaseConnection;

beforeAll(async () => {
  [container, connection] = await Promise.all([
    new RedisContainer('redis:8-alpine').start(),
    createTestDatabase(inject('postgresUrl')),
  ]);
  redis = new Redis(container.getConnectionUrl(), { maxRetriesPerRequest: null });
});
afterAll(async () => {
  redis.disconnect();
  await Promise.all([connection.close(), container.stop()]);
});

const storage: FileStorage = {
  createUpload: () => Promise.reject(new Error('Not used here.')),
  createDownload: () => Promise.reject(new Error('Not used here.')),
  describe: () => Promise.reject(new Error('Not used here.')),
  save: () => Promise.reject(new Error('Not used here.')),
  remove: () => Promise.resolve(),
};

it('runs every job as soon as the worker starts', async () => {
  const { database } = connection;
  const [person] = await database
    .insert(users)
    .values({ email: 'test@zentech.example', fullName: 'Test Person' })
    .returning();
  const longAgo = new Date('2020-01-01T00:00:00Z');
  await database.insert(sessions).values({
    tokenHash: 'hash',
    userId: person?.id ?? '',
    createdAt: longAgo,
    lastSeenAt: longAgo,
    expiresAt: longAgo,
  });

  await scheduleMaintenance(redis);
  const results = new Map<string, unknown>();
  const worker = startMaintenanceWorker(redis, { database, storage, publish: () => undefined });
  await new Promise<void>((resolve, reject) => {
    worker.on('completed', (job, value) => {
      results.set(job.name, value);
      if (results.size === JOB_COUNT) resolve();
    });
    worker.on('failed', (_job, error) => reject(error));
  });
  await worker.close();

  // How many are reminded depends on the time of day at which the test runs.
  expect(results.get('send-time-reminders')).toBeTypeOf('number');
  results.delete('send-time-reminders');
  expect(Object.fromEntries(results)).toEqual({
    'delete-expired-sessions': 1,
    'process-exports': 0,
    'purge-trash': { tasks: 0, projects: 0 },
    'remove-abandoned-uploads': 0,
    'remove-old-exports': 0,
    'take-sprint-snapshots': 0,
  });
  expect(await database.$count(sessions)).toBe(0);
});

it('keeps one schedule when several workers start', async () => {
  await Promise.all([scheduleMaintenance(redis), scheduleMaintenance(redis)]);
  const queue = new Queue('maintenance', { connection: redis });
  expect(await queue.getJobSchedulersCount()).toBe(JOB_COUNT);
  await queue.close();
});
