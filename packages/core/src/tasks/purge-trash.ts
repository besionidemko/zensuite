/** Removes for good what has been in the trash for 30 days, and uploads nobody finished. */
import { and, eq, inArray, isNull, lt, notExists, or, sql } from 'drizzle-orm';
import { TRASH_DAYS, type FileStorage } from '@zensuite/contracts';
import {
  attachments,
  correctedCells,
  projects,
  runningTimers,
  tasks,
  timeEntries,
  type Database,
} from '@zensuite/db';

const DAY = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 500;

/** Files go first. If that fails, their details are still there for the next attempt. */
async function removeFiles(
  database: Database,
  storage: FileStorage,
  files: { id: string; storageKey: string }[],
) {
  for (const { id, storageKey } of files) {
    await storage.remove(storageKey);
    await database.delete(attachments).where(eq(attachments.id, id));
  }
}

const timeTables = [timeEntries, runningTimers, correctedCells];

/** Reports and approved weeks need to know what time was spent on, so that stays in the trash. */
const isTaskWithoutTime = (database: Database) =>
  and(
    ...timeTables.map((table) =>
      notExists(
        database
          .select({ found: sql`1` })
          .from(table)
          .where(eq(table.taskId, tasks.id)),
      ),
    ),
  );

/** Time stays with the project it was recorded in, but also needs a task that moved since. */
const isProjectWithoutTime = (database: Database) =>
  and(
    ...timeTables.map((table) => {
      const ownTasks = database
        .select({ id: tasks.id })
        .from(tasks)
        .where(eq(tasks.projectId, projects.id));
      const isInProject = or(eq(table.projectId, projects.id), inArray(table.taskId, ownTasks));
      return notExists(
        database
          .select({ found: sql`1` })
          .from(table)
          .where(isInProject),
      );
    }),
  );

export async function purgeTrash(database: Database, storage: FileStorage, now = new Date()) {
  const cutoff = new Date(now.getTime() - TRASH_DAYS * DAY);
  const isTaskExpired = and(lt(tasks.deletedAt, cutoff), isTaskWithoutTime(database));
  const isProjectExpired = and(lt(projects.deletedAt, cutoff), isProjectWithoutTime(database));
  const isExpired = or(isTaskExpired, isProjectExpired);

  const expiredFiles = () =>
    database
      .select({ id: attachments.id, storageKey: attachments.storageKey })
      .from(attachments)
      .innerJoin(tasks, eq(tasks.id, attachments.taskId))
      .innerJoin(projects, eq(projects.id, tasks.projectId))
      .where(isExpired)
      .limit(BATCH_SIZE);
  for (let files = await expiredFiles(); files.length > 0; files = await expiredFiles()) {
    await removeFiles(database, storage, files);
  }

  const purgedTasks = await database.delete(tasks).where(isTaskExpired);
  const purgedProjects = await database.delete(projects).where(isProjectExpired);
  return { tasks: purgedTasks.rowCount ?? 0, projects: purgedProjects.rowCount ?? 0 };
}

/** An upload address works for minutes, so after a day the file is not coming anymore. */
export async function removeAbandonedUploads(
  database: Database,
  storage: FileStorage,
  now = new Date(),
) {
  const abandoned = await database
    .select({ id: attachments.id, storageKey: attachments.storageKey })
    .from(attachments)
    .where(
      and(isNull(attachments.uploadedAt), lt(attachments.createdAt, new Date(now.getTime() - DAY))),
    )
    .limit(BATCH_SIZE);
  await removeFiles(database, storage, abandoned);
  return abandoned.length;
}
