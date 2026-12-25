/** Finds the newest comments with the typed words, and shows the part where they appear. */
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { union } from 'drizzle-orm/pg-core';
import type { SearchResults } from '@zensuite/contracts';
import { comments, projects, tasks } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { taskKeyColumn } from '../tasks/task-key.ts';
import { prefixQuery } from './prefix-query.ts';
import { isVisibleTask } from './search-tasks.ts';

const MAXIMUM_COMMENTS = 5;
/** Sorting every comment with a common word would take too long, so at most twice this many are. */
const MAXIMUM_CANDIDATES = 2000;

export async function searchComments(
  context: ActorContext,
  text: string,
): Promise<SearchResults['comments']> {
  const query = prefixQuery(text);
  if (!query) return [];
  const { database } = context;
  const matching = sql`to_tsquery('simple', ${query})`;
  const hasWords = sql`${comments.search} @@ ${matching}`;
  const isVisible = and(isNull(comments.deletedAt), isVisibleTask(context));

  const found = database
    .select({ id: comments.id })
    .from(comments)
    .innerJoin(tasks, eq(tasks.id, comments.taskId))
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(and(hasWords, isVisible))
    .limit(MAXIMUM_CANDIDATES);
  const newest = database
    .select({ id: comments.id })
    .from(comments)
    .orderBy(desc(comments.id))
    .limit(MAXIMUM_CANDIDATES)
    .as('newest');
  const foundAmongNewest = database
    .select({ id: comments.id })
    .from(comments)
    .innerJoin(newest, eq(newest.id, comments.id))
    .where(hasWords);

  return database
    .select({
      taskKey: taskKeyColumn,
      taskTitle: tasks.title,
      excerpt: sql<string>`ts_headline(
        'simple', ${comments.bodyText}, ${matching},
        'StartSel="", StopSel="", MinWords=8, MaxWords=24'
      )`,
    })
    .from(comments)
    .innerJoin(tasks, eq(tasks.id, comments.taskId))
    .innerJoin(projects, eq(projects.id, tasks.projectId))
    .where(and(inArray(comments.id, union(found, foundAmongNewest)), isVisible))
    .orderBy(desc(comments.id))
    .limit(MAXIMUM_COMMENTS);
}
