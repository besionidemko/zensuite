/** Assembles the Fastify server: safety plugins first, then public and signed-in routes. */
import { randomUUID } from 'node:crypto';
import cookie from '@fastify/cookie';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance, type FastifyPluginAsync } from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { DomainError } from '@zensuite/core';
import { auditRoutes } from './features/audit/routes.ts';
import { meRoutes } from './features/me/routes.ts';
import { peopleRoutes } from './features/people/routes.ts';
import { signInRoutes } from './features/sign-in/routes.ts';
import { usersRoutes } from './features/users/routes.ts';
import { registerApiDocumentation } from './plugins/api-documentation.ts';
import { registerAuthentication } from './plugins/authentication.ts';
import { registerErrorResponses } from './plugins/error-responses.ts';
import { registerHealthChecks } from './plugins/health-checks.ts';
import { loggerOptions } from './plugins/logger-options.ts';
import { registerMetrics } from './plugins/metrics.ts';
import { registerOriginCheck } from './plugins/origin-check.ts';
import type { ServerDependencies } from './server-dependencies.ts';

/** High because a whole office can share one address; it stops floods, not people. */
const REQUESTS_PER_MINUTE_PER_ADDRESS = 3000;

type ServerOptions = {
  /** Extra public routes, used only for development sign-in. */
  developmentRoutes?: FastifyPluginAsync;
};

async function registerSafety(server: FastifyInstance, { redis }: ServerDependencies) {
  await server.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    },
  });
  await server.register(rateLimit, {
    max: REQUESTS_PER_MINUTE_PER_ADDRESS,
    timeWindow: '1 minute',
    redis,
    nameSpace: 'rate-limit:',
    skipOnError: true,
    allowList: (request) => !request.url.startsWith('/api/'),
    errorResponseBuilder: () =>
      new DomainError('rate_limited', 'Too many requests. Wait a minute and try again.'),
  });
  await server.register(cookie);
}

export async function buildServer(dependencies: ServerDependencies, options: ServerOptions = {}) {
  const { configuration } = dependencies;
  const server = Fastify({
    logger: loggerOptions(configuration),
    genReqId: () => randomUUID(),
    trustProxy: (_address, hop) => hop < configuration.trustedProxyCount,
  });
  server.setValidatorCompiler(validatorCompiler);
  server.setSerializerCompiler(serializerCompiler);

  registerErrorResponses(server);
  registerMetrics(server);
  registerHealthChecks(server, dependencies);
  await registerSafety(server, dependencies);
  await registerApiDocumentation(server);

  await server.register(
    async (api) => {
      registerOriginCheck(api, configuration.publicOrigin);
      api.addHook('onSend', async (_request, reply) => {
        reply.header('cache-control', 'no-store');
      });

      await api.register(signInRoutes(dependencies), { prefix: '/auth' });
      if (options.developmentRoutes) {
        await api.register(options.developmentRoutes, { prefix: '/auth/development' });
      }

      await api.register(async (signedIn) => {
        registerAuthentication(signedIn, dependencies);
        await signedIn.register(meRoutes(configuration), { prefix: '/me' });
        await signedIn.register(peopleRoutes, { prefix: '/people' });
        await signedIn.register(usersRoutes, { prefix: '/users' });
        await signedIn.register(auditRoutes, { prefix: '/audit-events' });
        signedIn.get('/openapi.json', { schema: { hide: true } }, () => server.swagger());
      });
    },
    { prefix: '/api' },
  );
  return server;
}
