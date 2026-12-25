/** Comments on tasks: reading, writing, editing, deleting and reacting. */
import { and, desc, eq, isNull, lt, sql, type SQL } from 'drizzle-orm';
import type { Comment, Page, PageQuery, ReactionName } from '@zensuite/contracts';
import { commentReactions, comments, users, type Database } from '@zensuite/db';
import { commitAndPublish, type Announce } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { decodeIdCursor, encodeCursor, toPage } from '../cursor.ts';
import { DomainError } from '../domain-error.ts';
import { notify } from '../notifications/notify.ts';
import { readRichText } from '../rich-text.ts';
import { openTask, type TaskAccess } from '../tasks/task-access.ts';
import { announceSavedTask } from '../tasks/task-change.ts';
import { announceDiscussion } from './announce-discussion.ts';
import { findWatcherIds, startWatching } from './watchers.ts';

const reactionsOfComment = sql<Comment['reactions']>`(
  SELECT coalesce(json_agg(json_build_object('name', name, 'people', people) ORDER BY name), '[]')
  FROM (
    SELECT
      ${commentReactions.name} AS name,
      json_agg(
        json_build_object('id', reactor.id, 'fullName', reactor.full_name)
        ORDER BY reactor.full_name
      ) AS people
    FROM ${commentReactions}
    JOIN ${users} AS reactor ON reactor.id = ${commentReactions.userId}
    WHERE ${commentReactions.commentId} = ${comments.id}
    GROUP BY ${commentReactions.name}
  ) AS grouped
)`;

const loadComments = (database: Database, condition: SQL | undefined) =>
  database
    .select({
      id: comments.id,
      author: { id: users.id, fullName: users.fullName },
      body: comments.body,
      reactions: reactionsOfComment,
      createdAt: comments.createdAt,
      editedAt: comments.editedAt,
    })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .where(and(isNull(comments.deletedAt), condition))
    .orderBy(desc(comments.id));

type LoadedComment = Awaited<ReturnType<typeof loadComments>>[number];

const toComment = (row: LoadedComment): Comment => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
  editedAt: row.editedAt?.toISOString() ?? null,
});

const commentNotFound = () => new DomainError('not_found', 'This comment no longer exists.');

async function getComment(database: Database, commentId: string) {
  const [comment] = await loadComments(database, eq(comments.id, commentId));
  if (!comment) throw commentNotFound();
  return toComment(comment);
}

/** Newest first, so a long discussion opens at its latest part. */
export async function listComments(
  context: ActorContext,
  taskKey: string,
  { cursor, limit }: PageQuery,
): Promise<Page<Comment>> {
  const { task } = await openTask(context, taskKey);
  const rows = await loadComments(
    context.database,
    and(eq(comments.taskId, task.id), cursor ? lt(comments.id, decodeIdCursor(cursor)) : undefined),
  ).limit(limit + 1);
  return toPage(rows, limit, toComment, (row) => encodeCursor(row.id));
}

function readCommentBody(untrusted: string) {
  const { html, text, mentionedIds } = readRichText(untrusted);
  if (html === '') throw new DomainError('invalid_request', 'Write something first.');
  return { body: html, bodyText: text, mentionedIds };
}

async function tellPeople(
  transaction: Database,
  announce: Announce,
  { taskId, projectId, actorId }: { taskId: string; projectId: string; actorId: string },
  mentionedIds: string[],
) {
  const about = { taskId, projectId, actorId };
  // Someone who is mentioned gets that message, not a second one about the same comment.
  const others = (await findWatcherIds(transaction, taskId)).filter(
    (id) => !mentionedIds.includes(id),
  );
  await notify(transaction, announce, { ...about, kind: 'mentioned', recipientIds: mentionedIds });
  await notify(transaction, announce, { ...about, kind: 'commented', recipientIds: others });
}

/** Viewers may join the discussion too: commenting changes nothing about the work itself. */
export async function addComment(
  context: ActorContext,
  taskKey: string,
  untrustedBody: string,
): Promise<Comment> {
  const actorId = context.actor.userId;
  const access = await openTask(context, taskKey);
  const { body, bodyText, mentionedIds } = readCommentBody(untrustedBody);
  const { id: taskId, projectId } = access.task;

  return commitAndPublish(context, async (transaction, announce) => {
    const [comment] = await transaction
      .insert(comments)
      .values({ taskId, authorId: actorId, body, bodyText })
      .returning({ id: comments.id });
    if (!comment) throw new Error('The comment was not saved.');

    await tellPeople(transaction, announce, { taskId, projectId, actorId }, mentionedIds);
    await startWatching(transaction, taskId, [actorId]);
    await announceCommentCount(transaction, announce, access);
    return getComment(transaction, comment.id);
  });
}

/** The number of comments shows on boards, so the whole task is announced as well. */
async function announceCommentCount(
  transaction: Database,
  announce: Announce,
  { task, key }: TaskAccess,
) {
  await announceSavedTask(transaction, announce, task);
  announceDiscussion(announce, { projectId: task.projectId, taskKey: key });
}

/** Finds a comment on the task that the actor wrote. Nobody edits someone else's words. */
async function openOwnComment(context: ActorContext, taskKey: string, commentId: string) {
  const access = await openTask(context, taskKey);
  const [comment] = await context.database
    .select({ authorId: comments.authorId })
    .from(comments)
    .where(
      and(
        eq(comments.id, commentId),
        eq(comments.taskId, access.task.id),
        isNull(comments.deletedAt),
      ),
    );
  if (!comment) throw commentNotFound();
  if (comment.authorId !== context.actor.userId) {
    throw new DomainError('forbidden', 'You can only change comments you wrote.');
  }
  return access;
}

export async function editComment(
  context: ActorContext,
  { taskKey, commentId }: { taskKey: string; commentId: string },
  untrustedBody: string,
): Promise<Comment> {
  const { task, key } = await openOwnComment(context, taskKey, commentId);
  const { body, bodyText } = readCommentBody(untrustedBody);
  return commitAndPublish(context, async (transaction, announce) => {
    await transaction
      .update(comments)
      .set({ body, bodyText, editedAt: new Date() })
      .where(eq(comments.id, commentId));
    announceDiscussion(announce, { projectId: task.projectId, taskKey: key });
    return getComment(transaction, commentId);
  });
}

/** Deleting only hides a comment, so it can be undone. */
export async function setCommentDeleted(
  context: ActorContext,
  { taskKey, commentId }: { taskKey: string; commentId: string },
  isDeleted: boolean,
) {
  const access = await openTask(context, taskKey);
  await commitAndPublish(context, async (transaction, announce) => {
    const { rowCount } = await transaction
      .update(comments)
      .set({ deletedAt: isDeleted ? new Date() : null })
      .where(
        and(
          eq(comments.id, commentId),
          eq(comments.taskId, access.task.id),
          eq(comments.authorId, context.actor.userId),
        ),
      );
    if (!rowCount) throw commentNotFound();
    await announceCommentCount(transaction, announce, access);
  });
}

export async function setReaction(
  context: ActorContext,
  { taskKey, commentId }: { taskKey: string; commentId: string },
  { name, isOn }: { name: ReactionName; isOn: boolean },
) {
  const { task, key } = await openTask(context, taskKey);
  const reaction = { commentId, userId: context.actor.userId, name };
  await commitAndPublish(context, async (transaction, announce) => {
    const [comment] = await loadComments(
      transaction,
      and(eq(comments.id, commentId), eq(comments.taskId, task.id)),
    );
    if (!comment) throw commentNotFound();
    await (isOn
      ? transaction.insert(commentReactions).values(reaction).onConflictDoNothing()
      : transaction
          .delete(commentReactions)
          .where(
            and(
              eq(commentReactions.commentId, commentId),
              eq(commentReactions.userId, reaction.userId),
              eq(commentReactions.name, name),
            ),
          ));
    announceDiscussion(announce, { projectId: task.projectId, taskKey: key });
  });
}
