/** Sends requests to the ZenSuite API and turns every failure into an ApiError. */
import type { ErrorResponse } from '@zensuite/contracts';
import { ApiError } from './api-error.ts';

type ApiRequest = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  signal?: AbortSignal;
};

function buildUrl(path: string, query: ApiRequest['query'] = {}) {
  const parameters = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') parameters.set(name, String(value));
  }
  const suffix = parameters.size > 0 ? `?${parameters.toString()}` : '';
  return `/api${path}${suffix}`;
}

function isErrorResponse(body: unknown): body is ErrorResponse {
  return typeof body === 'object' && body !== null && 'error' in body;
}

async function readError(response: Response) {
  // A proxy in front of the API can answer with something other than JSON.
  const body: unknown = await response.json().catch(() => undefined);
  return isErrorResponse(body)
    ? new ApiError(body.error.code, body.error.message)
    : new ApiError('internal', `Unexpected response with status ${String(response.status)}`);
}

async function send(path: string, { method = 'GET', query, body, signal }: ApiRequest) {
  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      signal: signal ?? null,
      ...(body !== undefined && {
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
      }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('network', 'The server could not be reached.');
  }
  if (!response.ok) throw await readError(response);
  return response;
}

/** For requests that answer with data. */
export async function fetchData<Data>(path: string, request: ApiRequest = {}): Promise<Data> {
  const response = await send(path, request);
  // The API checks every answer against the shared contract before sending it.
  return (await response.json()) as Data;
}

/** For requests that answer without data. */
export async function sendCommand(path: string, request: ApiRequest) {
  await send(path, request);
}
