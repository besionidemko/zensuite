/** Everything the server needs from outside, so tests can supply their own. */
import type { Redis } from 'ioredis';
import type { FileStorage } from '@zensuite/contracts';
import type { Database } from '@zensuite/db';
import type { IdentityProvider } from '@zensuite/integrations/identity';
import type { Configuration } from './configuration.ts';

export type ServerDependencies = {
  configuration: Configuration;
  database: Database;
  redis: Redis;
  identityProviders: readonly IdentityProvider[];
  storage: FileStorage;
};
