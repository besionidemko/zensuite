/** Starts the background worker and shuts it down cleanly when the platform asks. */
import { Redis } from 'ioredis';
import { pino } from 'pino';
import { connectDatabase } from '@zensuite/db';
import { createPublisher } from '@zensuite/integrations/live';
import { S3Storage } from '@zensuite/integrations/storage';
import { readConfiguration } from './configuration.ts';
import { scheduleMaintenance, startMaintenanceWorker } from './jobs/maintenance-queue.ts';

const configuration = readConfiguration(process.env);
const log = pino({ level: configuration.logLevel });

// BullMQ workers wait on Redis without a limit, so retries per request must be off.
const redis = new Redis(configuration.redisUrl, { maxRetriesPerRequest: null });
redis.on('error', (error) => log.error({ err: error }, 'Redis connection problem'));

const connection = connectDatabase({
  url: configuration.databaseUrl,
  onIdleClientError: (error) => log.error({ err: error }, 'Database connection lost'),
});

await scheduleMaintenance(redis);
const worker = startMaintenanceWorker(redis, {
  database: connection.database,
  storage: new S3Storage(configuration.storage),
  publish: createPublisher(redis, log),
});
worker.on('completed', (job, result) => log.info({ job: job.name, result }, 'Job completed'));
worker.on('failed', (job, error) => log.error({ job: job?.name, err: error }, 'Job failed'));
worker.on('error', (error) => log.error({ err: error }, 'Worker problem'));
log.info('Worker started');

async function shutDown() {
  await worker.close();
  await connection.close();
  redis.disconnect();
}
process.once('SIGTERM', () => void shutDown());
process.once('SIGINT', () => void shutDown());
