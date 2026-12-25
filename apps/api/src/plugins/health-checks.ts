/** Liveness and readiness endpoints for the container platform. */
import { sql } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ServerDependencies } from '../server-dependencies.ts';

async function isWorking(check: () => Promise<unknown>) {
  try {
    await check();
    return true;
  } catch {
    // The failure itself is the answer; readiness reports it by name.
    return false;
  }
}

export function registerHealthChecks(
  server: FastifyInstance,
  { database, redis }: Pick<ServerDependencies, 'database' | 'redis'>,
) {
  server.get('/health/live', { logLevel: 'warn', schema: { hide: true } }, () => ({
    status: 'ok',
  }));

  server.get(
    '/health/ready',
    { logLevel: 'warn', schema: { hide: true } },
    async (_request, reply) => {
      const [databaseWorks, redisWorks] = await Promise.all([
        isWorking(() => database.execute(sql`SELECT 1`)),
        isWorking(() => redis.ping()),
      ]);
      return reply
        .code(databaseWorks && redisWorks ? 200 : 503)
        .send({ database: databaseWorks, redis: redisWorks });
    },
  );
}
