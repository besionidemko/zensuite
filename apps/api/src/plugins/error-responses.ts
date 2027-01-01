/** Turns every failure into the one error format, hiding details of unexpected errors. */
import type { FastifyError, FastifyInstance, FastifyReply } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import type { ErrorCode, ErrorResponse } from '@zensuite/contracts';
import { DomainError } from '@zensuite/core';

const statusByCode: Record<ErrorCode, number> = {
  invalid_request: 400,
  unauthenticated: 401,
  sign_in_failed: 401,
  forbidden: 403,
  untrusted_origin: 403,
  domain_not_allowed: 403,
  account_deactivated: 403,
  not_found: 404,
  stale_version: 409,
  sprint_already_active: 409,
  sprint_completed: 409,
  own_account_locked: 409,
  last_admin: 409,
  has_direct_reports: 409,
  project_key_taken: 409,
  lead_required: 409,
  not_a_member: 409,
  invalid_parent: 409,
  upload_incomplete: 409,
  timesheet_locked: 409,
  day_too_long: 409,
  future_time: 409,
  timer_running: 409,
  no_approver: 409,
  correction_pending: 409,
  week_start_in_use: 409,
  export_too_large: 409,
  rate_limited: 429,
  internal: 500,
};

function sendError(
  reply: FastifyReply,
  code: ErrorCode,
  message: string,
  fields?: ErrorResponse['error']['fields'],
) {
  const body: ErrorResponse = {
    error: { code, message, requestId: reply.request.id, ...(fields && { fields }) },
  };
  // Error bodies are not described by route schemas, so they are serialized here.
  return reply
    .code(statusByCode[code])
    .type('application/json; charset=utf-8')
    .serializer(JSON.stringify)
    .send(body);
}

function isClientError(error: FastifyError) {
  return error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 500;
}

export function registerErrorResponses(server: FastifyInstance) {
  server.setErrorHandler<FastifyError | DomainError>((error, request, reply) => {
    if (error instanceof DomainError) return sendError(reply, error.code, error.message);

    if (hasZodFastifySchemaValidationErrors(error)) {
      const fields = error.validation.map((issue) => ({
        path: issue.instancePath.replace(/^\//, '').replaceAll('/', '.'),
        message: issue.message ?? 'Not valid',
      }));
      return sendError(reply, 'invalid_request', 'Some values are not valid.', fields);
    }
    if (isClientError(error)) {
      return sendError(reply, 'invalid_request', 'The request could not be read.');
    }

    request.log.error({ err: error }, 'Unexpected error');
    return sendError(reply, 'internal', 'Something went wrong on our side. Try again.');
  });

  server.setNotFoundHandler((_request, reply) =>
    sendError(reply, 'not_found', 'This address does not exist.'),
  );
}
