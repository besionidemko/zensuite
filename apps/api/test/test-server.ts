/** Builds a complete server with its own database and lets tests act as any person. */
import { randomUUID } from 'node:crypto';
import type { InjectOptions } from 'fastify';
import { Redis } from 'ioredis';
import { inject } from 'vitest';
import type { ElevatedRole } from '@zensuite/contracts';
import { startSession } from '@zensuite/core';
import { userRoles, users } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import type { IdentityProvider } from '@zensuite/integrations/identity';
import { buildServer } from '../src/build-server.ts';
import { readConfiguration } from '../src/configuration.ts';

export const PUBLIC_ORIGIN = 'https://zensuite.example';
export const SESSION_COOKIE = '__Host-zensuite_session';

export const validEnvironment = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  PUBLIC_URL: PUBLIC_ORIGIN,
  DATABASE_URL: 'postgres://localhost/unused',
  REDIS_URL: 'redis://localhost',
  ALLOWED_EMAIL_DOMAINS: 'zentech.example',
};

export async function startTestServer(identityProviders: IdentityProvider[] = []) {
  const connection = await createTestDatabase(inject('postgresUrl'));
  // Each test file gets its own keys, so rate limits do not leak between files.
  const redis = new Redis(inject('redisUrl'), { keyPrefix: `${randomUUID()}:` });
  const server = await buildServer({
    configuration: readConfiguration(validEnvironment),
    database: connection.database,
    redis,
    identityProviders,
  });

  async function addPerson(roles: ElevatedRole[] = []) {
    const [person] = await connection.database
      .insert(users)
      .values({ email: `${randomUUID()}@zentech.example`, fullName: 'Test Person' })
      .returning();
    if (!person) throw new Error('The person was not created.');
    if (roles.length > 0) {
      await connection.database
        .insert(userRoles)
        .values(roles.map((role) => ({ userId: person.id, role })));
    }
    return person;
  }

  /** Signs a new person in and returns a function that sends requests as them. */
  async function signInAs(roles: ElevatedRole[] = []) {
    const person = await addPerson(roles);
    const { token } = await startSession(
      { database: connection.database, requestId: 'test' },
      { userId: person.id, method: 'test', userAgent: undefined },
    );
    const request = (options: InjectOptions) =>
      server.inject({
        ...options,
        headers: { origin: PUBLIC_ORIGIN, ...options.headers },
        cookies: { [SESSION_COOKIE]: token },
      });
    return { person, request };
  }

  return {
    server,
    database: connection.database,
    addPerson,
    signInAs,
    async stop() {
      await server.close();
      await connection.close();
      redis.disconnect();
    },
  };
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;
