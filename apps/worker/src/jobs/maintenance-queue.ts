/** The queue for regular housekeeping, and the schedule of each job in it. */
import { Queue, Worker, type ConnectionOptions } from 'bullmq';
import type { FileStorage } from '@zensuite/contracts';
import {
  deleteExpiredSessions,
  purgeTrash,
  removeAbandonedUploads,
  takeSprintSnapshots,
} from '@zensuite/core';
import type { Database } from '@zensuite/db';

const QUEUE_NAME = 'maintenance';
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const jobSchedules = {
  'delete-expired-sessions': { every: HOUR },
  'purge-trash': { every: DAY },
  'remove-abandoned-uploads': { every: DAY },
  // Often, so the last snapshot of a day is close to how the day ended.
  'take-sprint-snapshots': { every: 10 * MINUTE },
};
type MaintenanceJobName = keyof typeof jobSchedules;

export type MaintenanceDependencies = { database: Database; storage: FileStorage };
type JobHandler = (dependencies: MaintenanceDependencies) => Promise<unknown>;

/** What a handler returns is written to the log when the job is done. */
const jobHandlers: Record<MaintenanceJobName, JobHandler> = {
  'delete-expired-sessions': ({ database }) => deleteExpiredSessions(database),
  'purge-trash': ({ database, storage }) => purgeTrash(database, storage),
  'remove-abandoned-uploads': ({ database, storage }) => removeAbandonedUploads(database, storage),
  'take-sprint-snapshots': ({ database }) => takeSprintSnapshots(database),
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

export function startMaintenanceWorker(
  connection: ConnectionOptions,
  dependencies: MaintenanceDependencies,
) {
  return new Worker<unknown, unknown>(
    QUEUE_NAME,
    async (job) => {
      if (!isMaintenanceJob(job.name)) throw new Error(`Unknown maintenance job: ${job.name}`);
      return jobHandlers[job.name](dependencies);
    },
    { connection },
  );
}
