/** Reads and validates the environment variables the worker uses. */
import * as z from 'zod';
import { storageEnvironment, toStorageOptions } from '@zensuite/integrations/storage';

const environmentSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
  ...storageEnvironment,
});

export function readConfiguration(environment: NodeJS.ProcessEnv) {
  const result = environmentSchema.safeParse(environment);
  if (!result.success) {
    throw new Error(`The configuration is not valid.\n${z.prettifyError(result.error)}`);
  }
  return {
    databaseUrl: result.data.DATABASE_URL,
    redisUrl: result.data.REDIS_URL,
    logLevel: result.data.LOG_LEVEL,
    storage: toStorageOptions(result.data),
  };
}
