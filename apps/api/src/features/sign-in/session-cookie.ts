/** Reads and writes the session cookie, which scripts can never read. */
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { StartedSession } from '@zensuite/core';
import type { Configuration } from '../../configuration.ts';

type CookieConfiguration = Pick<Configuration, 'usesHttps'>;

/** Browsers accept the `__Host-` prefix only over https and only for this exact host. */
function sessionCookieName({ usesHttps }: CookieConfiguration) {
  return usesHttps ? '__Host-zensuite_session' : 'zensuite_session';
}

function cookieOptions({ usesHttps }: CookieConfiguration) {
  return { path: '/', httpOnly: true, secure: usesHttps, sameSite: 'lax' } as const;
}

export function readSessionToken(request: FastifyRequest, configuration: CookieConfiguration) {
  return request.cookies[sessionCookieName(configuration)];
}

export function setSessionCookie(
  reply: FastifyReply,
  configuration: CookieConfiguration,
  { token, expiresAt }: StartedSession,
) {
  reply.setCookie(sessionCookieName(configuration), token, {
    ...cookieOptions(configuration),
    expires: expiresAt,
  });
}

export function clearSessionCookie(reply: FastifyReply, configuration: CookieConfiguration) {
  reply.clearCookie(sessionCookieName(configuration), cookieOptions(configuration));
}
