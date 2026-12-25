/** Sign-in route. Reads the page to return to and the reason a sign-in failed. */
import { createFileRoute } from '@tanstack/react-router';
import { errorCodes, safeReturnPath, type ErrorCode } from '@zensuite/contracts';
import { SignInPage } from '../features/sign-in/sign-in-page.tsx';
import { oneOf, textOrNothing } from '../one-of.ts';

type SignInSearch = { returnTo?: string | undefined; error?: ErrorCode | undefined };

export const Route = createFileRoute('/sign-in')({
  validateSearch: (search): SignInSearch => ({
    returnTo: textOrNothing(search.returnTo),
    error: oneOf(errorCodes, search.error),
  }),
  component: SignInRoute,
});

function SignInRoute() {
  const { returnTo, error } = Route.useSearch();
  return <SignInPage returnTo={safeReturnPath(returnTo, window.location.origin)} error={error} />;
}
