/** Creates a project with a lead, a contributor and a viewer, and tasks inside it, for tests. */
import type { CreateTask, LiveMessage, StatusCategory } from '@zensuite/contracts';
import { projectMembers, type Database } from '@zensuite/db';
import { createProject, createTask, type ActorContext } from '../src/index.ts';
import { addPerson, contextOf } from './people-factory.ts';

let projectCount = 0;

export async function addProject(database: Database, key = `T${String((projectCount += 1))}X`) {
  const published: LiveMessage[] = [];
  const publish = (message: LiveMessage) => {
    published.push(message);
  };
  const contextFor = async (fullName: string, roles: Parameters<typeof contextOf>[2] = []) => {
    const person = await addPerson(database, { fullName, roles });
    return contextOf(database, person.id, roles, publish);
  };

  const lead = await contextFor('Lena Lead', ['manager']);
  const contributor = await contextFor('Cara Contributor');
  const viewer = await contextFor('Vera Viewer');
  const stranger = await contextFor('Stan Stranger', ['hr']);
  const project = await createProject(lead, {
    key,
    name: `Project ${key}`,
    description: '',
    color: 'blue',
  });
  await database.insert(projectMembers).values([
    { projectId: project.id, userId: contributor.actor.userId, role: 'contributor' },
    { projectId: project.id, userId: viewer.actor.userId, role: 'viewer' },
  ]);
  published.length = 0;

  const statusId = (category: StatusCategory) => {
    const status = project.statuses.find((candidate) => candidate.category === category);
    if (!status) throw new Error(`The project has no ${category} status.`);
    return status.id;
  };
  const addTask = (
    title: string,
    values: Omit<CreateTask, 'title'> = {},
    by: ActorContext = lead,
  ) => createTask(by, key, { title, ...values });

  return { key, project, lead, contributor, viewer, stranger, published, statusId, addTask };
}
