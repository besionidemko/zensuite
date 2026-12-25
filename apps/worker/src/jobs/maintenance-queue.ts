/** The queue for regular housekeeping, and the schedule of each job in it. */
import { Queue, Worker, type ConnectionOptions } from 'bullmq';
import { deleteExpiredSessions } from '@zensuite/core';
import type { Database } from '@zensuite/db';

const QUEUE_NAME = 'maintenance';
const HOUR = 60 * 60 * 1000;

const jobSchedules = {
  'delete-expired-sessions': { every: HOUR },
};
type MaintenanceJobName = keyof typeof jobSchedules;

const jobHandlers: Record<MaintenanceJobName, (database: Database) => Promise<number>> = {
  'delete-expired-sessions': (database) => deleteExpiredSessions(database),
};

function isMaintenanceJob(name: string): name is MaintenanceJobName {
  return Object.hasOwn(jobHandlers, name);
}

/** Safe to run on every start and from several workers: each schedule exists once. */
export async function scheduleMaintenance(connection: ConnectionOptions) {
  const queue = new Queue(QUEUE_NAME, { connection });
  try {
    for (const [name, schedule] of Object.entries(jobSchedules)) {
      await queue.upsertJobScheduler(name, schedule, {
        name,
        opts: {
          attempts: 5,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: { count: 100 },
          removeOnFail: { count: 1000 },
        },
      });
    }
  } finally {
    await queue.close();
  }
}

export function startMaintenanceWorker(connection: ConnectionOptions, database: Database) {
  return new Worker<unknown, number>(
    QUEUE_NAME,
    async (job) => {
      if (!isMaintenanceJob(job.name)) throw new Error(`Unknown maintenance job: ${job.name}`);
      return jobHandlers[job.name](database);
    },
    { connection },
  );
}
