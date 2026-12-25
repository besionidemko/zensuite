/** Proves the scheduled cleanup runs through a real queue and is scheduled only once. */
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { afterAll, beforeAll, expect, inject, it } from 'vitest';
import { sessions, users, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import { scheduleMaintenance, startMaintenanceWorker } from '../src/jobs/maintenance-queue.ts';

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

it('removes expired sessions as soon as the worker starts', async () => {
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
  const worker = startMaintenanceWorker(redis, database);
  const result = await new Promise((resolve, reject) => {
    worker.on('completed', (_job, value) => resolve(value));
    worker.on('failed', (_job, error) => reject(error));
  });
  await worker.close();

  expect(result).toBe(1);
  expect(await database.$count(sessions)).toBe(0);
});

it('keeps one schedule when several workers start', async () => {
  await Promise.all([scheduleMaintenance(redis), scheduleMaintenance(redis)]);
  const queue = new Queue('maintenance', { connection: redis });
  expect(await queue.getJobSchedulersCount()).toBe(1);
  await queue.close();
});
