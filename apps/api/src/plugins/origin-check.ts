/** Blocks cross-site request forgery: changes must come from ZenSuite's own pages. */
import type { FastifyInstance } from 'fastify';
import { DomainError } from '@zensuite/core';

const READ_ONLY_METHODS: ReadonlySet<string> = new Set(['GET', 'HEAD', 'OPTIONS']);

export function registerOriginCheck(server: FastifyInstance, publicOrigin: string) {
  server.addHook('onRequest', async (request) => {
    if (READ_ONLY_METHODS.has(request.method)) return;
    if (request.headers.origin !== publicOrigin) {
      throw new DomainError('untrusted_origin', 'This request did not come from ZenSuite.');
    }
  });
}
