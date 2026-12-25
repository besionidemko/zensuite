/** Page where people choose how to sign in and see why an earlier attempt failed. */
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { ErrorCode, SignInOptions } from '@zensuite/contracts';
import { buttonClasses, Notice, Skeleton } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { PageError } from '../../components/page-error.tsx';

const DevelopmentSignIn = import.meta.env.DEV
  ? lazy(async () => ({
      default: (await import('./development-sign-in.tsx')).DevelopmentSignIn,
    }))
  : undefined;

type SignInPageProps = { returnTo: string; error: ErrorCode | undefined };

function ProviderList({ returnTo }: { returnTo: string }) {
  const { t } = useTranslation();
  const options = useQuery({
    queryKey: ['sign-in-options'],
    queryFn: ({ signal }) => fetchData<SignInOptions>('/auth/providers', { signal }),
  });

  if (options.error) {
    return <PageError error={options.error} reset={() => void options.refetch()} />;
  }
  if (!options.data) return <Skeleton className="h-control w-full" />;
  if (options.data.providers.length === 0 && !DevelopmentSignIn) {
    return <Notice tone="warning">{t('signIn.notConfigured')}</Notice>;
  }
  return options.data.providers.map((provider) => (
    <a
      key={provider}
      href={`/api/auth/${provider}/start?${new URLSearchParams({ returnTo }).toString()}`}
      className={buttonClasses('secondary', 'w-full')}
    >
      {t(`signIn.${provider}`)}
    </a>
  ));
}

export function SignInPage({ returnTo, error }: SignInPageProps) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = t('signIn.title');
  }, [t]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">{t('signIn.title')}</h1>
        <p className="text-ink-muted">{t('signIn.description')}</p>
      </header>
      {error && <Notice tone="danger">{t(`errors.${error}`)}</Notice>}
      <div className="flex flex-col gap-2">
        <ProviderList returnTo={returnTo} />
      </div>
      {DevelopmentSignIn && (
        <Suspense>
          <DevelopmentSignIn returnTo={returnTo} />
        </Suspense>
      )}
    </main>
  );
}
