/** Realistic sample data for local development. Safe to run more than once. */
import type { Database } from '../client.ts';
import { addSamplePeople } from './sample-people.ts';
import { addSampleProject } from './add-sample-project.ts';
import { addSampleTime } from './add-sample-time.ts';
import { sampleProjects } from './sample-projects/index.ts';

export { sampleEmail, samplePeople } from './sample-people.ts';
export { sampleProjects } from './sample-projects/index.ts';

/** Returns how much was added. Whatever already exists is left untouched. */
export async function seedDatabase(database: Database) {
  const people = await addSamplePeople(database);
  let projects = 0;
  for (const project of sampleProjects) {
    if (await addSampleProject(database, project)) projects += 1;
  }
  return { people, projects, weeks: await addSampleTime(database) };
}
