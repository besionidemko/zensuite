/** Builds a complete server with its own database and lets tests act as any person. */
import { randomUUID } from 'node:crypto';
import type { InjectOptions } from 'fastify';
import { Redis } from 'ioredis';
import { inject } from 'vitest';
import type { ElevatedRole, FileStorage, StoredFile } from '@zensuite/contracts';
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
  STORAGE_ENDPOINT: 'http://storage.internal',
  STORAGE_PUBLIC_URL: 'https://files.example',
  STORAGE_BUCKET: 'zensuite',
  STORAGE_ACCESS_KEY: 'key',
  STORAGE_SECRET_KEY: 'secret',
};

/** Behaves as if every upload arrives. The real storage has its own tests. */
function createMemoryStorage(): FileStorage {
  const files = new Map<string, StoredFile>();
  return {
    createUpload: (storageKey, file) => {
      files.set(storageKey, file);
      return Promise.resolve({ url: `https://files.example/${storageKey}`, headers: {} });
    },
    createDownload: (storageKey) => Promise.resolve(`https://files.example/${storageKey}`),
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
}

export async function startTestServer(identityProviders: IdentityProvider[] = []) {
  const connection = await createTestDatabase(inject('postgresUrl'));
  // Each test file gets its own keys, so rate limits do not leak between files.
  const redis = new Redis(inject('redisUrl'), { keyPrefix: `${randomUUID()}:` });
  const server = await buildServer({
    configuration: readConfiguration(validEnvironment),
    database: connection.database,
    redis,
    identityProviders,
    storage: createMemoryStorage(),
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
    return { person, request, token };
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
