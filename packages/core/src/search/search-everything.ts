/** Searches tasks, comments, projects and people the actor may see. */
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import type { SearchResults } from '@zensuite/contracts';
import { projects, users } from '@zensuite/db';
import type { ActorContext } from '../context.ts';
import { visibleProjects } from '../projects/project-access.ts';
import { matchesNameOrEmail } from '../users/name-order.ts';
import { searchComments } from './search-comments.ts';
import { searchTasks } from './search-tasks.ts';

const MAXIMUM_RESULTS = 5;
/** How alike two words must be, from 0 to 1. Low enough to forgive two swapped letters. */
const SIMILARITY_THRESHOLD = 0.4;

function searchProjects(context: ActorContext, text: string): Promise<SearchResults['projects']> {
  const similarity = sql`word_similarity(search_text(${text}), search_text(${projects.name}))`;
  return context.database
    .select({ key: projects.key, name: projects.name, color: projects.color })
    .from(projects)
    .where(
      and(
        isNull(projects.deletedAt),
        visibleProjects(context),
        or(
          eq(projects.key, text.toUpperCase()),
          sql`strpos(search_text(${projects.name}), search_text(${text})) > 0`,
          sql`${similarity} >= ${SIMILARITY_THRESHOLD}`,
        ),
      ),
    )
    .orderBy(sql`(${projects.key} = ${text.toUpperCase()}) DESC`, sql`${similarity} DESC`)
    .limit(MAXIMUM_RESULTS);
}

function searchPeople({ database }: ActorContext, text: string): Promise<SearchResults['people']> {
  const similarity = sql`word_similarity(search_text(${text}), search_text(${users.fullName}))`;
  return database
    .select({ id: users.id, fullName: users.fullName, email: users.email })
    .from(users)
    .where(
      and(
        eq(users.status, 'active'),
        or(matchesNameOrEmail(text), sql`${similarity} >= ${SIMILARITY_THRESHOLD}`),
      ),
    )
    .orderBy(sql`${similarity} DESC`, users.fullName)
    .limit(MAXIMUM_RESULTS);
}

export async function searchEverything(
  context: ActorContext,
  text: string,
): Promise<SearchResults> {
  const [foundTasks, foundComments, foundProjects, foundPeople] = await Promise.all([
    searchTasks(context, text),
    searchComments(context, text),
    searchProjects(context, text),
    searchPeople(context, text),
  ]);
  return {
    tasks: foundTasks,
    comments: foundComments,
    projects: foundProjects,
    people: foundPeople,
  };
}
