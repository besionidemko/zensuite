/** Starts the API and shuts it down cleanly when the platform asks. */
import { Redis } from 'ioredis';
import { connectDatabase } from '@zensuite/db';
import { S3Storage } from '@zensuite/integrations/storage';
import { buildServer } from './build-server.ts';
import { readConfiguration } from './configuration.ts';
import { createIdentityProviders } from './features/sign-in/create-identity-providers.ts';
import type { ServerDependencies } from './server-dependencies.ts';

async function loadDevelopmentRoutes(dependencies: ServerDependencies) {
  // The production build replaces NODE_ENV with a constant, which removes this import.
  if (process.env.NODE_ENV !== 'production' && dependencies.configuration.developmentSignIn) {
    const { developmentSignInRoutes } = await import('./development/sign-in-routes.ts');
    return { developmentRoutes: developmentSignInRoutes(dependencies) };
  }
  return {};
}

const configuration = readConfiguration(process.env);
const redis = new Redis(configuration.redisUrl, { maxRetriesPerRequest: 1 });
const connection = connectDatabase({
  url: configuration.databaseUrl,
  onIdleClientError: (error) => server.log.error({ err: error }, 'Database connection lost'),
});
const dependencies: ServerDependencies = {
  configuration,
  redis,
  database: connection.database,
  identityProviders: createIdentityProviders(configuration),
  storage: new S3Storage(configuration.storage),
};
const server = await buildServer(dependencies, await loadDevelopmentRoutes(dependencies));
redis.on('error', (error) => server.log.error({ err: error }, 'Redis connection problem'));

async function shutDown() {
  await server.close();
  await connection.close();
  redis.disconnect();
}
process.once('SIGTERM', () => void shutDown());
process.once('SIGINT', () => void shutDown());

await server.listen({ host: configuration.host, port: configuration.port });
