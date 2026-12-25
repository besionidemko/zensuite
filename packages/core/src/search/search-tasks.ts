/**
 * Finds tasks. An exact task key comes first, then matching words, then words that
 * are spelled almost the same.
 */
import { and, desc, eq, inArray, isNull, notInArray, sql, type SQL } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';
import { taskKeySchema, type TaskLink } from '@zensuite/contracts';
import { projects, tasks, workflowStatuses } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { visibleProjects } from '../projects/project-access.ts';
import { taskLinkColumns } from '../tasks/get-task.ts';
import { openTask } from '../tasks/task-access.ts';
import { prefixQuery } from './prefix-query.ts';
import { similarWordsQuery } from './similar-words.ts';

const MAXIMUM_TASKS = 10;
/** Ranking every task with a common word would take too long, so at most twice this many are. */
const MAXIMUM_CANDIDATES = 2000;

export const isVisibleTask = (context: ActorContext) =>
  and(isNull(tasks.deletedAt), isNull(projects.deletedAt), visibleProjects(context));

/**
 * Tasks worth ranking: those the search index finds first, up to a limit, together with
 * the matches among the newest tasks, so a word found everywhere still brings up recent work.
 */
function candidateIds(context: ActorContext, hasWords: SQL) {
  const { database } = context;
  const found = database
    .select({ id: tasks.id })
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(and(hasWords, isVisibleTask(context)))
    .limit(MAXIMUM_CANDIDATES);
  const newest = database
    .select({ id: tasks.id })
    .from(tasks)
    .orderBy(desc(tasks.id))
    .limit(MAXIMUM_CANDIDATES)
    .as('newest');
  const foundAmongNewest = database
    .select({ id: tasks.id })
    .from(tasks)
    .innerJoin(newest, eq(newest.id, tasks.id))
    .where(hasWords);
  return union(found, foundAmongNewest);
}

type FoundTask = TaskLink & { id: string };

function selectTasks(
  context: ActorContext,
  { where, best, limit }: { where: SQL | undefined; best?: SQL; limit: number },
): Promise<FoundTask[]> {
  return context.database
    .select({ id: tasks.id, ...taskLinkColumns })
    .from(tasks)
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .innerJoin(workflowStatuses, eq(workflowStatuses.id, tasks.statusId))
    .where(and(where, isVisibleTask(context)))
    .orderBy(...(best ? [desc(best)] : []), desc(tasks.updatedAt))
    .limit(limit);
}

async function findByKey(context: ActorContext, text: string): Promise<FoundTask[]> {
  const taskKey = taskKeySchema.safeParse(text);
  if (!taskKey.success) return [];
  try {
    const { task } = await openTask(context, taskKey.data);
    return await selectTasks(context, { where: eq(tasks.id, task.id), limit: 1 });
  } catch (error) {
    if (error instanceof DomainError && error.code === 'not_found') return [];
    throw error;
  }
}

/** Adds the best matches for a full-text query to what was found already. */
async function fillUp(context: ActorContext, found: FoundTask[], query: string | undefined) {
  const missing = MAXIMUM_TASKS - found.length;
  if (missing === 0 || !query) return found;

  const matching = sql`to_tsquery('simple', ${query})`;
  const isCandidate = inArray(tasks.id, candidateIds(context, sql`${tasks.search} @@ ${matching}`));
  const foundIds = found.map((task) => task.id);
  const more = await selectTasks(context, {
    where: and(isCandidate, notInArray(tasks.id, foundIds)),
    best: sql`ts_rank(${tasks.search}, ${matching})`,
    limit: missing,
  });
  return [...found, ...more];
}

export async function searchTasks(context: ActorContext, text: string): Promise<TaskLink[]> {
  const withKey = await findByKey(context, text);
  const withWords = await fillUp(context, withKey, prefixQuery(text));
  // A search for a key is never a misspelled word.
  const needsMore = withKey.length === 0 && withWords.length < MAXIMUM_TASKS;
  const found = needsMore
    ? await fillUp(context, withWords, await similarWordsQuery(context.database, text))
    : withWords;
  return found.map(({ id: _id, ...task }) => task);
}
