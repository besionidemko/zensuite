/** The audit log: who did what to whom, and when. */
import { useTranslation } from 'react-i18next';
import { auditActions, type AuditAction, type AuditEvent, type Page } from '@zensuite/contracts';
import { Button, MessageState, Select } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { usePagedList } from '../../api/use-paged-list.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { PagedTable, type TableColumn } from '../../components/paged-table.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { describeEvent } from './describe-event.ts';

const ANY = 'any';

type AuditLogPageProps = {
  action: AuditAction | undefined;
  onActionChange: (action: AuditAction | undefined) => void;
};

function EventCell({ event }: { event: AuditEvent }) {
  const { t } = useTranslation();
  const { dateTime, list } = useFormatters();
  const details = describeEvent(event, { t, list });
  // Repeating the name adds nothing when people act on their own account.
  const target = event.targetUser?.id === event.actor?.id ? undefined : event.targetUser;

  return (
    <div className="flex min-w-0 flex-col">
      <span className="break-words">
        <span className="font-medium">{t(`audit.actions.${event.action}`)}</span>
        {target && `: ${target.fullName}`}
      </span>
      {details && <span className="text-sm break-words text-ink-muted">{details}</span>}
      <span className="text-sm text-ink-muted md:hidden">
        {event.actor?.fullName ?? t('audit.unknownPerson')}, {dateTime(event.occurredAt)}
      </span>
    </div>
  );
}

export function AuditLogPage({ action, onActionChange }: AuditLogPageProps) {
  const { t } = useTranslation();
  const { dateTime } = useFormatters();
  const events = usePagedList({
    queryKey: ['audit-events', { action }],
    loadPage: (cursor, signal) =>
      fetchData<Page<AuditEvent>>('/audit-events', { query: { action, cursor }, signal }),
  });
  const actionOptions = [
    { value: ANY, label: t('audit.allEvents') },
    ...auditActions.map((value) => ({ value, label: t(`audit.actions.${value}`) })),
  ] as const;

  const columns: TableColumn<AuditEvent>[] = [
    {
      key: 'event',
      header: t('audit.event'),
      className: 'md:w-1/2',
      render: (event) => <EventCell event={event} />,
    },
    {
      key: 'by',
      header: t('audit.by'),
      hiddenOnPhone: true,
      render: (event) => event.actor?.fullName ?? t('audit.unknownPerson'),
    },
    {
      key: 'when',
      header: t('audit.when'),
      hiddenOnPhone: true,
      className: 'w-52 text-ink-muted tabular-nums',
      render: (event) => dateTime(event.occurredAt),
    },
  ];

  return (
    <>
      <PageHeader title={t('audit.title')} description={t('audit.description')} />
      <Select
        aria-label={t('audit.filterByEvent')}
        value={action ?? ANY}
        options={actionOptions}
        onValueChange={(chosen) => onActionChange(chosen === ANY ? undefined : chosen)}
        className="mb-4 md:w-64"
      />
      <PagedTable
        label={t('audit.title')}
        list={events}
        columns={columns}
        empty={
          <MessageState
            title={t('audit.emptyTitle')}
            description={t('audit.emptyDescription')}
            action={
              <Button onClick={() => onActionChange(undefined)}>{t('common.clearFilters')}</Button>
            }
          />
        }
      />
    </>
  );
}
