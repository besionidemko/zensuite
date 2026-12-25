/** Sign-in with an external provider: list providers, start, and handle the return. */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import * as z from 'zod';
import { identityProviderIdSchema, signInOptionsSchema, type ErrorCode } from '@zensuite/contracts';
import { DomainError } from '@zensuite/core';
import { IdentityRejectedError } from '@zensuite/integrations/identity';
import type { ServerDependencies } from '../../server-dependencies.ts';
import { createSignInFlow } from './sign-in-flow.ts';

const SIGN_INS_PER_MINUTE_PER_ADDRESS = 60;

const providerParameters = z.object({ provider: identityProviderIdSchema });

function errorCodeOf(error: unknown): ErrorCode {
  if (error instanceof DomainError) return error.code;
  if (error instanceof IdentityRejectedError) return 'domain_not_allowed';
  return 'sign_in_failed';
}

export function signInRoutes(dependencies: ServerDependencies): FastifyPluginAsyncZod {
  const flow = createSignInFlow(dependencies);
  const providers = dependencies.identityProviders.map((provider) => provider.id);
  const rateLimit = { max: SIGN_INS_PER_MINUTE_PER_ADDRESS, timeWindow: '1 minute' };

  return async (routes) => {
    routes.get('/providers', { schema: { response: { 200: signInOptionsSchema } } }, () => ({
      providers,
    }));

    routes.get(
      '/:provider/start',
      {
        config: { rateLimit },
        schema: {
          params: providerParameters,
          querystring: z.object({ returnTo: z.string().max(2000).optional() }),
        },
      },
      async (request, reply) =>
        reply.redirect(await flow.start(reply, request.params.provider, request.query.returnTo)),
    );

    routes.get(
      '/:provider/callback',
      { config: { rateLimit }, schema: { params: providerParameters } },
      async (request, reply) => {
        try {
          return await reply.redirect(await flow.complete(request, reply, request.params.provider));
        } catch (error) {
          request.log.warn({ err: error }, 'Sign-in did not complete');
          return reply.redirect(`/sign-in?error=${errorCodeOf(error)}`);
        }
      },
    );
  };
}
