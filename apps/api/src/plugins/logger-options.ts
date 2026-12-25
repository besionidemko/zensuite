/** Structured JSON logs that leave out query strings, which can hold sign-in codes. */
import type { FastifyRequest, FastifyServerOptions } from 'fastify';
import type { Configuration } from '../configuration.ts';

function pathOf(url: string) {
  return url.split('?', 1)[0] ?? url;
}

type LoggerOptions = NonNullable<FastifyServerOptions['logger']>;

export function loggerOptions(configuration: Configuration): LoggerOptions {
  return {
    level: configuration.logLevel,
    serializers: {
      req: (request: FastifyRequest) => ({
        method: request.method,
        path: pathOf(request.url),
        address: request.ip,
      }),
    },
    ...(configuration.environment === 'development' && {
      transport: { target: 'pino-pretty', options: { ignore: 'pid,hostname' } },
    }),
  };
}
