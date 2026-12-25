/** Generates the OpenAPI document from the same Zod schemas that validate requests. */
import swagger from '@fastify/swagger';
import type { FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

export async function registerApiDocumentation(server: FastifyInstance) {
  await server.register(swagger, {
    openapi: { info: { title: 'ZenSuite API', version: '1' } },
    transform: jsonSchemaTransform,
  });
}
