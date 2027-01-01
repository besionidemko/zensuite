/** Background work for exports: making large files, and removing old ones. */
import { and, asc, eq, gte, inArray, lt, notInArray, sql } from 'drizzle-orm';
import { EXPORT_KEPT_DAYS, type FileStorage, type LiveMessage } from '@zensuite/contracts';
import { reportExports, userRoles, users, type Database } from '@zensuite/db';
import { createActor } from '../access/actor.ts';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { notifyAboutTime } from '../notifications/notify-about-time.ts';
import { storeExportFile, type ExportRow } from './report-exports.ts';

const MAXIMUM_ATTEMPTS = 3;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const BATCH_SIZE = 500;

type Publish = (message: LiveMessage) => void;

/** Counts the attempt before the work starts, so a file that crashes the worker is given up. */
async function claimNext(database: Database, triedIds: string[]): Promise<ExportRow | undefined> {
  const next = database
    .select({ id: reportExports.id })
    .from(reportExports)
    .where(
      and(
        eq(reportExports.status, 'waiting'),
        lt(reportExports.attempts, MAXIMUM_ATTEMPTS),
        notInArray(reportExports.id, triedIds),
      ),
    )
    .orderBy(asc(reportExports.id))
    .limit(1)
    .for('update', { skipLocked: true });
  const [claimed] = await database
    .update(reportExports)
    .set({ attempts: sql`${reportExports.attempts} + 1` })
    .where(inArray(reportExports.id, next))
    .returning();
  return claimed;
}

/** Roles may have changed since the request, so they are read again. */
async function contextFor(
  database: Database,
  publish: Publish,
  { id, userId }: ExportRow,
): Promise<ActorContext> {
  const roles = await database
    .select({ role: userRoles.role })
    .from(userRoles)
    .innerJoin(users, and(eq(users.id, userRoles.userId), eq(users.status, 'active')))
    .where(eq(userRoles.userId, userId));
  const actor = createActor(
    userId,
    roles.map(({ role }) => role),
  );
  return { database, publish, actor, requestId: `export-${id}` };
}

async function finish(context: ActorContext, exportId: string, status: 'ready' | 'failed') {
  const { userId } = context.actor;
  await commitAndPublish(context, async (transaction, announce) => {
    const [finished] = await transaction
      .update(reportExports)
      .set({ status })
      .where(and(eq(reportExports.id, exportId), eq(reportExports.status, 'waiting')))
      .returning({ id: reportExports.id });
    if (!finished) return;
    await notifyAboutTime(transaction, announce, { kind: `export_${status}`, userId });
    announce({ audience: { userId }, event: { type: 'exports.changed' } });
  });
}

/** Exports whose last attempt ended without an answer, because the worker itself stopped. */
async function giveUpAbandoned(database: Database, publish: Publish, now: Date) {
  const abandoned = await database
    .select()
    .from(reportExports)
    .where(
      and(
        eq(reportExports.status, 'waiting'),
        gte(reportExports.attempts, MAXIMUM_ATTEMPTS),
        lt(reportExports.createdAt, new Date(now.getTime() - HOUR)),
      ),
    );
  for (const row of abandoned) {
    await finish(await contextFor(database, publish, row), row.id, 'failed');
  }
}

type ExportWork = { database: Database; storage: FileStorage; publish: Publish };

/** Tries each waiting export once. The first problem is thrown at the end, so it gets logged. */
export async function processWaitingExports(
  { database, storage, publish }: ExportWork,
  now = new Date(),
) {
  await giveUpAbandoned(database, publish, now);
  const triedIds: string[] = [];
  const problems: unknown[] = [];
  let claimed = await claimNext(database, triedIds);
  while (claimed) {
    triedIds.push(claimed.id);
    const context = await contextFor(database, publish, claimed);
    try {
      await storeExportFile(context, storage, claimed);
      await finish(context, claimed.id, 'ready');
    } catch (problem) {
      problems.push(problem);
      if (claimed.attempts >= MAXIMUM_ATTEMPTS) await finish(context, claimed.id, 'failed');
    }
    claimed = await claimNext(database, triedIds);
  }
  if (problems.length > 0) throw new AggregateError(problems, 'Some exports could not be made.');
  return triedIds.length;
}

/** The file goes first. If that fails, the export is still there for the next attempt. */
export async function removeOldExports(database: Database, storage: FileStorage, now = new Date()) {
  const cutoff = new Date(now.getTime() - EXPORT_KEPT_DAYS * DAY);
  const old = await database
    .select({ id: reportExports.id, storageKey: reportExports.storageKey })
    .from(reportExports)
    .where(lt(reportExports.createdAt, cutoff))
    .limit(BATCH_SIZE);
  for (const { id, storageKey } of old) {
    await storage.remove(storageKey);
    await database.delete(reportExports).where(eq(reportExports.id, id));
  }
  return old.length;
}
