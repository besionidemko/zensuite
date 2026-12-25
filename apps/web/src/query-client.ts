/** Creates the query cache and sends people to sign-in when their session has ended. */
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from './api/api-error.ts';

const THIRTY_SECONDS = 30_000;
const MAXIMUM_RETRIES = 2;

/** Only failures that may pass on their own are worth repeating. */
function isTemporary(error: Error) {
  return error instanceof ApiError && (error.code === 'network' || error.code === 'internal');
}

export function createQueryClient(onSessionEnded: () => void) {
  const handleError = (error: Error) => {
    if (error instanceof ApiError && error.code === 'unauthenticated') onSessionEnded();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: THIRTY_SECONDS,
        retry: (failureCount, error) => isTemporary(error) && failureCount < MAXIMUM_RETRIES,
      },
    },
  });
}
