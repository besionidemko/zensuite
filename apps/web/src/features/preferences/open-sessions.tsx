/** Lists the devices where the person is signed in and lets them sign out of each. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { OpenSession } from '@zensuite/contracts';
import { Badge, Button, Skeleton, useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { PageError } from '../../components/page-error.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { describeDevice } from './describe-device.ts';

const SESSIONS_KEY = ['open-sessions'];

function SessionRow({ session }: { session: OpenSession }) {
  const { t } = useTranslation();
  const { timeAgo } = useFormatters();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const parts = describeDevice(session.userAgent);
  const device = parts ? t('preferences.deviceOn', parts) : t('preferences.unknownDevice');

  const endSession = useMutation({
    mutationFn: () => sendCommand(`/me/sessions/${session.id}`, { method: 'DELETE' }),
    onSuccess: () => showToast({ text: t('preferences.sessionEnded', { device }) }),
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: SESSIONS_KEY }),
  });

  return (
    <li className="flex min-h-row items-center justify-between gap-3 border-b border-line py-2">
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">{device}</span>
        <span className="text-sm text-ink-muted">
          {t('preferences.lastSeen', { time: timeAgo(session.lastSeenAt) })}
        </span>
      </span>
      {session.isCurrent ? (
        <Badge tone="success">{t('preferences.currentSession')}</Badge>
      ) : (
        <Button
          aria-label={t('preferences.endSessionOn', { device })}
          isBusy={endSession.isPending}
          onClick={() => endSession.mutate()}
        >
          {t('preferences.endSession')}
        </Button>
      )}
    </li>
  );
}

export function OpenSessions() {
  const sessions = useQuery({
    queryKey: SESSIONS_KEY,
    queryFn: ({ signal }) => fetchData<{ items: OpenSession[] }>('/me/sessions', { signal }),
  });
  if (sessions.error) {
    return <PageError error={sessions.error} reset={() => void sessions.refetch()} />;
  }
  if (!sessions.data) return <Skeleton className="h-row w-full" />;
  return (
    <ul>
      {sessions.data.items.map((session) => (
        <SessionRow key={session.id} session={session} />
      ))}
    </ul>
  );
}
