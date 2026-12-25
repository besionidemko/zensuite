/** Lets developers sign in as any sample person. Left out of production builds, so not translated. */
import { useMutation, useQuery } from '@tanstack/react-query';
import { Avatar, Notice } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../api/api-client.ts';

type SamplePerson = { id: string; fullName: string; jobTitle: string | null };

export function DevelopmentSignIn({ returnTo }: { returnTo: string }) {
  const people = useQuery({
    queryKey: ['development-people'],
    queryFn: ({ signal }) => fetchData<SamplePerson[]>('/auth/development/people', { signal }),
  });
  const signIn = useMutation({
    mutationFn: (userId: string) =>
      sendCommand('/auth/development/sign-in', { method: 'POST', body: { userId } }),
    onSuccess: () => window.location.assign(returnTo),
  });

  return (
    <section className="flex flex-col gap-2 border-t border-line pt-5">
      <h2 className="font-medium">Development sign-in</h2>
      {(people.error ?? signIn.error) && (
        <Notice tone="danger">
          Development sign-in is not available. Set DEVELOPMENT_SIGN_IN=true for the API.
        </Notice>
      )}
      {people.data?.length === 0 && <Notice>No people yet. Run pnpm db:seed.</Notice>}
      <ul className="-mx-2 max-h-80 overflow-y-auto">
        {people.data?.map((person) => (
          <li key={person.id}>
            <button
              type="button"
              disabled={signIn.isPending}
              onClick={() => signIn.mutate(person.id)}
              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-surface-hover"
            >
              <Avatar fullName={person.fullName} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{person.fullName}</span>
                <span className="truncate text-sm text-ink-muted">{person.jobTitle}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
