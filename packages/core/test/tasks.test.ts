/** Tasks: creating, changing, moving, numbering, hierarchy, bulk changes and trash. */
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import type { FileStorage } from '@zensuite/contracts';
import { projectMembers, tasks, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  getTask,
  listActivity,
  listTrashedTasks,
  moveTask,
  moveToProject,
  purgeTrash,
  restoreTask,
  trashTasks,
  updateTask,
  updateTasks,
} from '../src/index.ts';
import { addProject } from './project-factory.ts';

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});
afterAll(() => connection.close());

const firstPage = { limit: 50 };
const emptyStorage: FileStorage = {
  createUpload: () => Promise.reject(new Error('Not used here.')),
  createDownload: () => Promise.reject(new Error('Not used here.')),
  save: () => Promise.reject(new Error('Not used here.')),
  describe: () => Promise.resolve(undefined),
  remove: () => Promise.resolve(),
};

describe('creating tasks', () => {
  it('needs only a title', async () => {
    const { key, lead, addTask } = await addProject(connection.database);
    expect(await addTask('First')).toMatchObject({
      key: `${key}-1`,
      type: 'task',
      priority: 'medium',
      status: { category: 'to_do' },
      assignee: null,
      reporter: { id: lead.actor.userId },
    });
  });

  it('gives tasks created at the same time different numbers', async () => {
    const { key, addTask } = await addProject(connection.database);
    const created = await Promise.all(
      Array.from({ length: 8 }, (_, index) => addTask(`Task ${String(index)}`)),
    );
    expect(new Set(created.map((task) => task.key)).size).toBe(8);
    expect(created.map((task) => task.key)).toContain(`${key}-8`);
  });

  it('is refused to viewers, and strangers do not learn that the project exists', async () => {
    const { addTask, viewer, stranger } = await addProject(connection.database);
    await expect(addTask('No', {}, viewer)).rejects.toMatchObject({ code: 'forbidden' });
    await expect(addTask('No', {}, stranger)).rejects.toMatchObject({ code: 'not_found' });
  });

  it('refuses an assignee from outside and a status from another project', async () => {
    const { addTask, stranger } = await addProject(connection.database);
    const other = await addProject(connection.database);
    await expect(addTask('No', { assigneeId: stranger.actor.userId })).rejects.toMatchObject({
      code: 'not_a_member',
    });
    await expect(addTask('No', { statusId: other.statusId('done') })).rejects.toMatchObject({
      code: 'invalid_request',
    });
  });

  it('removes code from descriptions', async () => {
    const { lead, addTask } = await addProject(connection.database);
    const { key } = await addTask('Unsafe', {
      description:
        '<p onclick="steal()">Hi <a href="javascript:steal()">there</a><script>steal()</script></p>',
    });
    const { description } = await getTask(lead, key);
    expect(description).toBe(
      '<p>Hi <a target="_blank" rel="noopener noreferrer nofollow">there</a></p>',
    );
  });
});

describe('changing tasks', () => {
  it('records readable history and refuses a second change of the same version', async () => {
    const { lead, contributor, addTask, statusId } = await addProject(connection.database);
    const task = await addTask('Before');
    const changed = await updateTask(lead, task.key, {
      version: task.version,
      title: 'After',
      statusId: statusId('in_progress'),
      assigneeId: contributor.actor.userId,
    });
    expect(changed).toMatchObject({ title: 'After', version: task.version + 1 });
    await expect(
      updateTask(contributor, task.key, { version: task.version, title: 'Late' }),
    ).rejects.toMatchObject({ code: 'stale_version' });

    const history = await listActivity(lead, task.key, firstPage);
    const entries = history.items.map(({ field, before, after }) => [field, before, after]);
    expect(entries).toEqual(
      expect.arrayContaining([
        ['created', null, null],
        ['title', 'Before', 'After'],
        ['status', 'To do', 'In progress'],
        ['assignee', null, 'Cara Contributor'],
      ]),
    );
  });

  it('keeps the version when nothing really changes', async () => {
    const { lead, addTask } = await addProject(connection.database);
    const task = await addTask('Same');
    const saved = await updateTask(lead, task.key, { version: task.version, title: 'Same' });
    expect(saved.version).toBe(task.version);
  });
});

describe('hierarchy', () => {
  it('accepts only a larger kind of work as the parent', async () => {
    const { addTask, lead } = await addProject(connection.database);
    const epic = await addTask('Epic', { type: 'epic' });
    const story = await addTask('Story', { type: 'story', parentKey: epic.key });
    expect(story.parent).toEqual({ key: epic.key, title: 'Epic' });

    await expect(
      updateTask(lead, epic.key, { version: epic.version, parentKey: story.key }),
    ).rejects.toMatchObject({ code: 'invalid_parent' });
    await expect(
      updateTask(lead, epic.key, { version: epic.version, type: 'bug' }),
    ).rejects.toMatchObject({ code: 'invalid_parent' });
    await expect(
      updateTask(lead, story.key, { version: story.version, type: 'epic' }),
    ).rejects.toMatchObject({ code: 'invalid_parent' });
  });
});

describe('moving tasks', () => {
  it('changes the order without a new version, so nobody’s edit is interrupted', async () => {
    const { lead, addTask } = await addProject(connection.database);
    const bottom = await addTask('Bottom');
    const middle = await addTask('Middle');
    const top = await addTask('Top');
    expect(top.rank < middle.rank && middle.rank < bottom.rank).toBe(true);

    const moved = await moveTask(lead, top.key, {
      version: top.version,
      place: { after: middle.key },
    });
    expect(moved.version).toBe(top.version);
    expect(middle.rank < moved.rank && moved.rank < bottom.rank).toBe(true);
    const back = await moveTask(lead, top.key, {
      version: top.version,
      place: { before: middle.key },
    });
    expect(back.rank < middle.rank).toBe(true);
  });

  it('moves a family to another project, where old keys still lead to it', async () => {
    const from = await addProject(connection.database);
    const to = await addProject(connection.database);
    await connection.database.insert(projectMembers).values({
      projectId: to.project.id,
      userId: from.lead.actor.userId,
      role: 'contributor',
    });
    const story = await from.addTask('Story', { type: 'story' });
    const child = await from.addTask('Child', {
      parentKey: story.key,
      assigneeId: from.contributor.actor.userId,
      statusId: from.statusId('in_review'),
    });

    const moved = await moveToProject(from.lead, story.key, {
      version: story.version,
      projectKey: to.key,
    });
    expect(moved.projectKey).toBe(to.key);
    const movedChild = await getTask(from.lead, child.key);
    expect(movedChild).toMatchObject({
      projectKey: to.key,
      parent: { key: moved.key },
      status: { category: 'in_review', id: to.statusId('in_review') },
      // The assignee is not a member of the new project.
      assignee: null,
    });
    // The number is never given to another task.
    expect((await from.addTask('Next')).key).toBe(`${from.key}-3`);
  });

  it('refuses to move a task into a project the person may not edit', async () => {
    const from = await addProject(connection.database);
    const to = await addProject(connection.database);
    const task = await from.addTask('Stays');
    await expect(
      moveToProject(from.lead, task.key, { version: task.version, projectKey: to.key }),
    ).rejects.toMatchObject({ code: 'not_found' });
  });
});

describe('bulk changes', () => {
  it('changes what it can and reports what a colleague changed first', async () => {
    const { lead, addTask } = await addProject(connection.database);
    const [first, second] = [await addTask('First'), await addTask('Second')];
    await updateTask(lead, second.key, { version: second.version, title: 'Second, edited' });

    const result = await updateTasks(lead, {
      tasks: [first, second].map(({ key, version }) => ({ key, version })),
      changes: { priority: 'urgent' },
    });
    expect(result.updated.map((task) => [task.key, task.priority])).toEqual([
      [first.key, 'urgent'],
    ]);
    expect(result.failedKeys).toEqual([second.key]);
  });
});

describe('trash', () => {
  it('restores a task within 30 days, purges it afterwards and never reuses its key', async () => {
    const { key, lead, addTask } = await addProject(connection.database);
    const task = await addTask('Temporary');
    expect(await trashTasks(lead, [task])).toEqual({ failedKeys: [] });
    expect((await getTask(lead, task.key)).deletedAt).not.toBeNull();
    await expect(
      updateTask(lead, task.key, { version: task.version + 1, title: 'No' }),
    ).rejects.toMatchObject({ code: 'not_found' });

    const restored = await restoreTask(lead, task.key);
    await trashTasks(lead, [restored]);
    expect(await purgeTrash(connection.database, emptyStorage)).toMatchObject({ tasks: 0 });
    expect(await listTrashedTasks(lead, key)).toHaveLength(1);

    const longAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    await connection.database
      .update(tasks)
      .set({ deletedAt: longAgo })
      .where(eq(tasks.id, task.id));
    expect(await purgeTrash(connection.database, emptyStorage)).toMatchObject({ tasks: 1 });
    await expect(getTask(lead, task.key)).rejects.toMatchObject({ code: 'not_found' });
    expect((await addTask('New')).key).toBe(`${key}-2`);
  });
});
