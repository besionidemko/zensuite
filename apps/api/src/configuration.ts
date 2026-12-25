/** Reads and validates every environment variable the API uses, failing at startup when one is wrong. */
import * as z from 'zod';
import { storageEnvironment, toStorageOptions } from '@zensuite/integrations/storage';

const commaSeparated = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter((item) => item !== ''),
  );

const optionalText = z
  .string()
  .optional()
  .transform((value) => (value === '' ? undefined : value));

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().default(4310),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
  PUBLIC_URL: z.url({ protocol: /^https?$/ }),
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(0).default(0),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  ALLOWED_EMAIL_DOMAINS: commaSeparated.refine((domains) => domains.length > 0, {
    error: 'Name at least one company domain',
  }),
  BOOTSTRAP_ADMIN_EMAILS: commaSeparated,
  GOOGLE_CLIENT_ID: optionalText,
  GOOGLE_CLIENT_SECRET: optionalText,
  MICROSOFT_TENANT_ID: optionalText,
  MICROSOFT_CLIENT_ID: optionalText,
  MICROSOFT_CLIENT_SECRET: optionalText,
  DEVELOPMENT_SIGN_IN: z.stringbool().default(false),
  ...storageEnvironment,
});

const consistentEnvironmentSchema = environmentSchema.superRefine((environment, context) => {
  if (environment.NODE_ENV !== 'production') return;
  if (environment.DEVELOPMENT_SIGN_IN) {
    context.addIssue({
      code: 'custom',
      path: ['DEVELOPMENT_SIGN_IN'],
      message: 'Development sign-in cannot be enabled in production',
    });
  }
  if (!environment.PUBLIC_URL.startsWith('https://')) {
    context.addIssue({
      code: 'custom',
      path: ['PUBLIC_URL'],
      message: 'Production must be served over https',
    });
  }
});

export type Configuration = ReturnType<typeof readConfiguration>;

export function readConfiguration(environment: NodeJS.ProcessEnv) {
  const result = consistentEnvironmentSchema.safeParse(environment);
  if (!result.success) {
    throw new Error(`The configuration is not valid.\n${z.prettifyError(result.error)}`);
  }
  const values = result.data;
  const publicUrl = new URL(values.PUBLIC_URL);

  return {
    environment: values.NODE_ENV,
    host: values.HOST,
    port: values.PORT,
    logLevel: values.LOG_LEVEL,
    publicOrigin: publicUrl.origin,
    usesHttps: publicUrl.protocol === 'https:',
    trustedProxyCount: values.TRUSTED_PROXY_COUNT,
    databaseUrl: values.DATABASE_URL,
    redisUrl: values.REDIS_URL,
    signInPolicy: {
      allowedEmailDomains: values.ALLOWED_EMAIL_DOMAINS,
      bootstrapAdminEmails: values.BOOTSTRAP_ADMIN_EMAILS,
    },
    google:
      values.GOOGLE_CLIENT_ID && values.GOOGLE_CLIENT_SECRET
        ? { clientId: values.GOOGLE_CLIENT_ID, clientSecret: values.GOOGLE_CLIENT_SECRET }
        : undefined,
    microsoft:
      values.MICROSOFT_TENANT_ID && values.MICROSOFT_CLIENT_ID && values.MICROSOFT_CLIENT_SECRET
        ? {
            tenantId: values.MICROSOFT_TENANT_ID,
            clientId: values.MICROSOFT_CLIENT_ID,
            clientSecret: values.MICROSOFT_CLIENT_SECRET,
          }
        : undefined,
    developmentSignIn: values.DEVELOPMENT_SIGN_IN,
    storage: toStorageOptions(values),
  };
}
