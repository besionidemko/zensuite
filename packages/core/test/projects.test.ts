/** Projects: who may see and change them, members, workflow, settings lists and trash. */
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import type { DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import {
  createProject,
  deleteProject,
  getProject,
  getTask,
  listProjects,
  listTrashedProjects,
  removeMember,
  restoreProject,
  saveLabels,
  saveMilestones,
  saveWorkflow,
  setMemberRole,
  updateProject,
} from '../src/index.ts';
import { addPerson, contextOf } from './people-factory.ts';
import { addProject } from './project-factory.ts';

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});
afterAll(() => connection.close());

const newProject = { name: 'New', description: '', color: 'blue' } as const;

describe('seeing projects', () => {
  it('hides a project from people who are not members', async () => {
    const { key, stranger, viewer } = await addProject(connection.database);
    await expect(getProject(stranger, key)).rejects.toMatchObject({ code: 'not_found' });
    expect(await listProjects(stranger)).toEqual([]);
    expect((await listProjects(viewer)).map((project) => project.key)).toEqual([key]);
  });

  it('shows every project to Admins, who manage it without editing its tasks', async () => {
    const { key } = await addProject(connection.database);
    const admin = await addPerson(connection.database, { roles: ['admin'] });
    const { permissions } = await getProject(
      contextOf(connection.database, admin.id, ['admin']),
      key,
    );
    expect(permissions).toEqual({ editTasks: false, manage: true });
  });
});

describe('creating projects', () => {
  it('is refused to people without the right role', async () => {
    const { stranger } = await addProject(connection.database);
    await expect(createProject(stranger, { ...newProject, key: 'NOPE' })).rejects.toMatchObject({
      code: 'forbidden',
    });
  });

  it('refuses a key that is already used', async () => {
    const { key, lead } = await addProject(connection.database);
    await expect(createProject(lead, { ...newProject, key })).rejects.toMatchObject({
      code: 'project_key_taken',
    });
  });

  it('keeps the creator in a project made for someone else', async () => {
    const { lead, contributor } = await addProject(connection.database);
    const leadId = contributor.actor.userId;
    const project = await createProject(lead, { ...newProject, key: 'FOROTHER', leadId });
    expect(project.lead.id).toBe(leadId);
    expect(project.permissions).toEqual({ editTasks: true, manage: false });
  });
});

describe('changing projects', () => {
  it('saves details once per version', async () => {
    const { key, lead, project } = await addProject(connection.database);
    const changed = await updateProject(lead, key, {
      version: project.version,
      name: 'Renamed',
      client: 'Acme',
      status: 'on_hold',
    });
    expect(changed).toMatchObject({ name: 'Renamed', client: 'Acme', status: 'on_hold' });
    await expect(
      updateProject(lead, key, { version: project.version, name: 'Late' }),
    ).rejects.toMatchObject({ code: 'stale_version' });
  });

  it('is refused to contributors', async () => {
    const { key, contributor, project } = await addProject(connection.database);
    await expect(
      updateProject(contributor, key, { version: project.version, name: 'Mine' }),
    ).rejects.toMatchObject({ code: 'forbidden' });
  });

  it('refuses an end before the start', async () => {
    const { key, lead, project } = await addProject(connection.database);
    await expect(
      updateProject(lead, key, {
        version: project.version,
        startDate: '2026-05-02',
        endDate: '2026-05-01',
      }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });
});

describe('members', () => {
  it('replaces the lead without ever having two or none', async () => {
    const { key, lead, contributor } = await addProject(connection.database);
    const userId = contributor.actor.userId;
    const project = await setMemberRole(lead, key, { userId, role: 'lead' });
    expect(project.lead.id).toBe(userId);
    expect(project.members.filter((member) => member.role === 'lead')).toHaveLength(1);
    await expect(removeMember(contributor, key, userId)).rejects.toMatchObject({
      code: 'lead_required',
    });
  });

  it('closes the project to someone who is removed and tells their browsers', async () => {
    const { key, lead, viewer, published } = await addProject(connection.database);
    await removeMember(lead, key, viewer.actor.userId);
    await expect(getProject(viewer, key)).rejects.toMatchObject({ code: 'not_found' });
    expect(published).toContainEqual({ accessChangedFor: viewer.actor.userId });
  });
});

describe('workflow', () => {
  it('asks where tasks of a removed status go, then moves them', async () => {
    const { key, lead, project, statusId, addTask } = await addProject(connection.database);
    const task = await addTask('In review', { statusId: statusId('in_review') });
    const statuses = project.statuses.filter((status) => status.category !== 'in_review');
    const change = { version: project.version, statuses };

    await expect(saveWorkflow(lead, key, { ...change, replacements: {} })).rejects.toMatchObject({
      code: 'invalid_request',
    });
    await saveWorkflow(lead, key, {
      ...change,
      replacements: { [statusId('in_review')]: statusId('in_progress') },
    });
    expect((await getTask(lead, task.key)).status.category).toBe('in_progress');
  });

  it('counts tasks as finished when their status becomes a finished one', async () => {
    const { key, lead, project, statusId, addTask } = await addProject(connection.database);
    await addTask('Nearly done', { statusId: statusId('in_review') });
    const statuses = project.statuses.map((status) =>
      status.category === 'in_review' ? { ...status, category: 'done' as const } : status,
    );
    await saveWorkflow(lead, key, { version: project.version, statuses, replacements: {} });
    const [summary] = await listProjects(lead);
    expect(summary).toMatchObject({ openTaskCount: 0, finishedTaskCount: 1 });
  });
});

describe('settings lists', () => {
  it('adds, renames and removes labels in one save', async () => {
    const { key, lead, project, addTask } = await addProject(connection.database);
    const first = await saveLabels(lead, key, {
      version: project.version,
      items: [
        { name: 'Bugfix', color: 'red' },
        { name: 'Design', color: 'teal' },
      ],
    });
    const [bugfix, design] = first.labels;
    if (!bugfix || !design) throw new Error('The labels were not saved.');
    const task = await addTask('Labelled', { labelIds: [bugfix.id, design.id] });

    const second = await saveLabels(lead, key, {
      version: first.version,
      items: [{ ...design, name: 'UX' }],
    });
    expect(second.labels).toEqual([{ ...design, name: 'UX' }]);
    expect((await getTask(lead, task.key)).labels.map((label) => label.name)).toEqual(['UX']);
  });

  it('cannot change an entry of another project', async () => {
    const other = await addProject(connection.database);
    const { milestones } = await saveMilestones(other.lead, other.key, {
      version: other.project.version,
      items: [{ name: 'Theirs', dueDate: null }],
    });
    const mine = await addProject(connection.database);
    await expect(
      saveMilestones(mine.lead, mine.key, { version: mine.project.version, items: milestones }),
    ).rejects.toMatchObject({ code: 'invalid_request' });
  });
});

describe('trash', () => {
  it('hides a deleted project with its tasks until it is restored', async () => {
    const { key, lead, viewer, addTask } = await addProject(connection.database);
    const task = await addTask('Inside');
    await deleteProject(lead, key);
    await expect(getProject(lead, key)).rejects.toMatchObject({ code: 'not_found' });
    await expect(getTask(lead, task.key)).rejects.toMatchObject({ code: 'not_found' });
    expect((await listTrashedProjects(lead)).map((project) => project.key)).toEqual([key]);
    expect(await listTrashedProjects(viewer)).toEqual([]);

    await restoreProject(lead, key);
    expect((await getTask(lead, task.key)).title).toBe('Inside');
  });
});
