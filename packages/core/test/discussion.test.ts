/** Around a task: comments, mentions, reactions, checklist, links, files and saved views. */
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import type { FileStorage, StoredFile } from '@zensuite/contracts';
import type { DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  addChecklistItem,
  addComment,
  addRelation,
  completeAttachment,
  createAttachment,
  createAttachmentDownload,
  createSavedView,
  editComment,
  getTask,
  listActivity,
  listComments,
  listNotifications,
  listSavedViews,
  markNotificationsRead,
  removeAbandonedUploads,
  removeAttachment,
  removeSavedView,
  setCommentDeleted,
  setReaction,
  setWatching,
  updateChecklistItem,
  updateTask,
} from '../src/index.ts';
import { addProject } from './project-factory.ts';

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});
afterAll(() => connection.close());

const firstPage = { limit: 50 };
const mention = (id: string) =>
  `<p>Look <span data-type="mention" data-id="${id}" data-label="Someone">@Someone</span></p>`;

describe('comments', () => {
  it('lets every member, viewers included, take part, and nobody else', async () => {
    const { viewer, stranger, lead, addTask } = await addProject(connection.database);
    const { key } = await addTask('Discussed');
    await addComment(viewer, key, '<p>First</p>');
    await addComment(lead, key, '<p>Second</p>');
    const page = await listComments(viewer, key, firstPage);
    expect(page.items.map((comment) => comment.body)).toEqual(['<p>Second</p>', '<p>First</p>']);
    await expect(addComment(stranger, key, '<p>Hi</p>')).rejects.toMatchObject({
      code: 'not_found',
    });
    await expect(addComment(lead, key, '<p> </p>')).rejects.toMatchObject({
      code: 'invalid_request',
    });
  });

  it('can be edited, deleted and brought back only by their author', async () => {
    const { viewer, lead, addTask } = await addProject(connection.database);
    const { key: taskKey } = await addTask('Discussed');
    const { id: commentId } = await addComment(viewer, taskKey, '<p>Mine</p>');
    const path = { taskKey, commentId };

    await expect(editComment(lead, path, '<p>Changed</p>')).rejects.toMatchObject({
      code: 'forbidden',
    });
    await expect(setCommentDeleted(lead, path, true)).rejects.toMatchObject({ code: 'not_found' });
    expect((await editComment(viewer, path, '<p>Better</p>')).editedAt).not.toBeNull();

    await setCommentDeleted(viewer, path, true);
    expect((await listComments(lead, taskKey, firstPage)).items).toEqual([]);
    await setCommentDeleted(viewer, path, false);
    expect((await listComments(lead, taskKey, firstPage)).items).toHaveLength(1);
  });

  it('collects each person’s reaction once', async () => {
    const { viewer, lead, addTask } = await addProject(connection.database);
    const { key: taskKey } = await addTask('Discussed');
    const { id: commentId } = await addComment(lead, taskKey, '<p>Done</p>');
    const path = { taskKey, commentId };
    await setReaction(viewer, path, { name: 'heart', isOn: true });
    await setReaction(viewer, path, { name: 'heart', isOn: true });
    await setReaction(lead, path, { name: 'heart', isOn: true });
    await setReaction(lead, path, { name: 'heart', isOn: false });

    const [comment] = (await listComments(lead, taskKey, firstPage)).items;
    expect(comment?.reactions).toEqual([
      { name: 'heart', people: [{ id: viewer.actor.userId, fullName: 'Vera Viewer' }] },
    ]);
  });
});

describe('notifications', () => {
  const kindsFor = async (person: Parameters<typeof listNotifications>[0]) =>
    (await listNotifications(person, firstPage)).items.map((item) => item.kind);

  it('tell people about assignments, comments, mentions and status, never about themselves', async () => {
    const { lead, contributor, viewer, addTask, statusId } = await addProject(connection.database);
    const task = await addTask('Watched', { assigneeId: contributor.actor.userId });
    await addComment(lead, task.key, mention(viewer.actor.userId));
    await updateTask(contributor, task.key, {
      version: task.version,
      statusId: statusId('in_progress'),
    });

    expect(await kindsFor(contributor)).toEqual(['commented', 'assigned']);
    expect(await kindsFor(viewer)).toEqual(['mentioned']);
    expect(await kindsFor(lead)).toEqual(['status_changed']);
  });

  it('stay away from people who cannot see the project or stopped watching', async () => {
    const { lead, contributor, stranger, addTask } = await addProject(connection.database);
    const { key } = await addTask('Quiet', { assigneeId: contributor.actor.userId });
    await setWatching(contributor, key, false);
    await addComment(lead, key, mention(stranger.actor.userId));
    expect(await kindsFor(contributor)).toEqual(['assigned']);
    expect(await kindsFor(stranger)).toEqual([]);
  });

  it('are marked as read one by one or all at once', async () => {
    const { contributor, addTask } = await addProject(connection.database);
    const assigneeId = contributor.actor.userId;
    await addTask('One', { assigneeId });
    await addTask('Two', { assigneeId });
    const before = await listNotifications(contributor, firstPage);
    expect(before.unreadCount).toBe(2);
    await markNotificationsRead(contributor, [before.items[0]?.id ?? '']);
    expect((await listNotifications(contributor, firstPage)).unreadCount).toBe(1);
    await markNotificationsRead(contributor);
    expect((await listNotifications(contributor, firstPage)).unreadCount).toBe(0);
  });
});

describe('checklist', () => {
  it('counts what is done without changing the version of the task', async () => {
    const { contributor, viewer, addTask } = await addProject(connection.database);
    const { key: taskKey, version } = await addTask('Listed');
    await addChecklistItem(contributor, taskKey, 'Write');
    await addChecklistItem(contributor, taskKey, 'Review');
    const [first] = (await getTask(contributor, taskKey)).checklistItems;
    await updateChecklistItem(contributor, { taskKey, itemId: first?.id ?? '' }, { isDone: true });

    const task = await getTask(viewer, taskKey);
    expect(task.checklistItems.map((item) => item.text)).toEqual(['Write', 'Review']);
    expect(task).toMatchObject({ checklist: { done: 1, total: 2 }, version });
    await expect(addChecklistItem(viewer, taskKey, 'No')).rejects.toMatchObject({
      code: 'forbidden',
    });
  });
});

describe('links between tasks', () => {
  it('read correctly from both sides and exist once', async () => {
    const { lead, addTask } = await addProject(connection.database);
    const first = await addTask('First');
    const second = await addTask('Second');
    await addRelation(lead, first.key, { kind: 'blocked_by', taskKey: second.key });

    expect((await getTask(lead, first.key)).relations).toMatchObject([
      { kind: 'blocked_by', task: { key: second.key } },
    ]);
    expect((await getTask(lead, second.key)).relations).toMatchObject([
      { kind: 'blocks', task: { key: first.key } },
    ]);
    await expect(
      addRelation(lead, second.key, { kind: 'blocks', taskKey: first.key }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
    await expect(
      addRelation(lead, first.key, { kind: 'relates_to', taskKey: first.key }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });

  it('cannot point to a task the person may not see', async () => {
    const mine = await addProject(connection.database);
    const theirs = await addProject(connection.database);
    const task = await mine.addTask('Mine');
    const secret = await theirs.addTask('Secret');
    await expect(
      addRelation(mine.lead, task.key, { kind: 'blocks', taskKey: secret.key }),
    ).rejects.toMatchObject({ code: 'not_found' });
  });
});

function createMemoryStorage() {
  const files = new Map<string, StoredFile>();
  const uploads: string[] = [];
  const storage: FileStorage = {
    createUpload: (storageKey) => {
      uploads.push(storageKey);
      return Promise.resolve({ url: `https://files.example/${storageKey}`, headers: {} });
    },
    createDownload: (storageKey, { isInline }) =>
      Promise.resolve(`https://files.example/${storageKey}?inline=${String(isInline)}`),
    describe: (storageKey) => Promise.resolve(files.get(storageKey)),
    save: (storageKey, content, contentType) => {
      files.set(storageKey, { size: content.length, contentType });
      return Promise.resolve();
    },
    remove: (storageKey) => {
      files.delete(storageKey);
      return Promise.resolve();
    },
  };
  return { files, uploads, storage };
}

describe('files', () => {
  const file = { fileName: 'plan.pdf', contentType: 'application/pdf', size: 100 } as const;

  it('appear only once the storage confirms that exactly this file arrived', async () => {
    const { lead, viewer, addTask } = await addProject(connection.database);
    const { key: taskKey } = await addTask('With file');
    const { files, uploads, storage } = createMemoryStorage();
    const { id: attachmentId } = await createAttachment(lead, storage, taskKey, file);
    const path = { taskKey, attachmentId };
    const storageKey = uploads[0] ?? '';

    await expect(completeAttachment(lead, storage, path)).rejects.toMatchObject({
      code: 'upload_incomplete',
    });
    files.set(storageKey, { size: 99, contentType: file.contentType });
    await expect(completeAttachment(lead, storage, path)).rejects.toMatchObject({
      code: 'upload_incomplete',
    });
    expect((await getTask(lead, taskKey)).attachments).toEqual([]);

    files.set(storageKey, { size: 100, contentType: file.contentType });
    await completeAttachment(lead, storage, path);
    expect((await getTask(viewer, taskKey)).attachments).toMatchObject([{ fileName: 'plan.pdf' }]);
    expect(await createAttachmentDownload(viewer, storage, path)).toContain('inline=false');

    await expect(removeAttachment(viewer, storage, path)).rejects.toMatchObject({
      code: 'forbidden',
    });
    await removeAttachment(lead, storage, path);
    expect(files.size).toBe(0);
    const [latest] = (await listActivity(lead, taskKey, firstPage)).items;
    expect(latest).toMatchObject({ field: 'attachment', before: 'plan.pdf', after: null });
  });

  it('are cleaned up a day after an upload was abandoned', async () => {
    const { lead, addTask } = await addProject(connection.database);
    const { key } = await addTask('With file');
    const { storage } = createMemoryStorage();
    await createAttachment(lead, storage, key, file);
    expect(await removeAbandonedUploads(connection.database, storage)).toBe(0);
    const inTwoDays = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    expect(await removeAbandonedUploads(connection.database, storage, inTwoDays)).toBe(1);
  });
});

describe('saved views', () => {
  it('stay personal unless shared, and shared ones need the right to edit tasks', async () => {
    const { key, lead, contributor, viewer } = await addProject(connection.database);
    const view = { name: 'My bugs', view: 'list', search: { type: ['bug'] } } as const;
    const search = { type: [...view.search.type] };
    await createSavedView(contributor, key, { ...view, search, isShared: false });
    await createSavedView(contributor, key, { ...view, search, name: 'Ours', isShared: true });
    await expect(
      createSavedView(viewer, key, { ...view, search, isShared: true }),
    ).rejects.toMatchObject({ code: 'forbidden' });

    expect((await listSavedViews(contributor, key)).map(({ name }) => name)).toEqual([
      'My bugs',
      'Ours',
    ]);
    const [shared] = await listSavedViews(viewer, key);
    expect(shared).toMatchObject({ name: 'Ours', search });
    await expect(removeSavedView(viewer, key, shared?.id ?? '')).rejects.toMatchObject({
      code: 'not_found',
    });
    await removeSavedView(lead, key, shared?.id ?? '');
    expect(await listSavedViews(viewer, key)).toEqual([]);
  });
});
