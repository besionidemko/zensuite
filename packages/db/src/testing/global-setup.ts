/** Starts one PostgreSQL container per test run and prepares a migrated template database. */
import { join } from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
import { migrateDatabase } from '../migrate.ts';
import { TEMPLATE_DATABASE } from './template.ts';

export async function setup(project: TestProject) {
  const container = await new PostgreSqlContainer('postgres:18-alpine')
    .withDatabase(TEMPLATE_DATABASE)
    // Test data is disposable, so durability is traded for speed.
    .withCommand(['postgres', '-c', 'fsync=off', '-c', 'synchronous_commit=off'])
    .start();
  await migrateDatabase(
    container.getConnectionUri(),
    join(import.meta.dirname, '../../migrations'),
  );
  project.provide('postgresUrl', container.getConnectionUri());

  return async () => {
    await container.stop();
  };
}
