/** Rules, holidays and working hours, for HR and administrators. */
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, iconSize } from '@zensuite/ui';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { CalendarDialog } from './calendar-dialog.tsx';
import { CalendarList } from './calendar-list.tsx';
import { RulesForm } from './rules-form.tsx';
import { ScheduleTable } from './schedule-table.tsx';
import { calendarsQuery, timeSettingsQuery } from './time-settings-api.ts';

type SectionProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
};

function Section({ title, description, action, children }: SectionProps) {
  return (
    <section>
      <header className="flex flex-wrap items-start justify-between gap-3 pb-3">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          {description && <p className="text-ink-muted">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

type TimeSettingsPageProps = {
  search: string | undefined;
  onSearch: (search: string | undefined) => void;
};

export function TimeSettingsPage({ search, onSearch }: TimeSettingsPageProps) {
  const { t } = useTranslation();
  const settings = useQuery(timeSettingsQuery);
  const calendars = useQuery(calendarsQuery);
  const [isAdding, setIsAdding] = useState(false);
  const error = settings.error ?? calendars.error;

  function renderSettings() {
    if (error) {
      const retry = () => void Promise.all([settings.refetch(), calendars.refetch()]);
      return <PageError error={error} reset={retry} />;
    }
    if (!settings.data || !calendars.data) return <LinesSkeleton />;
    return (
      <div className="flex flex-col gap-10">
        <Section title={t('timeSettings.rules')}>
          {/* Saved rules replace what was typed. */}
          <RulesForm
            key={settings.data.version}
            settings={settings.data}
            calendars={calendars.data}
          />
        </Section>
        <Section
          title={t('timeSettings.calendars')}
          description={t('timeSettings.calendarsDescription')}
          action={
            <Button
              icon={<Plus aria-hidden size={iconSize.small} />}
              onClick={() => setIsAdding(true)}
            >
              {t('timeSettings.addCalendar')}
            </Button>
          }
        >
          <CalendarList calendars={calendars.data} />
        </Section>
        <Section
          title={t('timeSettings.schedules')}
          description={t('timeSettings.schedulesDescription')}
        >
          <ScheduleTable
            settings={settings.data}
            calendars={calendars.data}
            search={search}
            onSearch={onSearch}
          />
        </Section>
      </div>
    );
  }
  return (
    <>
      <PageHeader title={t('timeSettings.title')} description={t('timeSettings.description')} />
      {renderSettings()}
      {isAdding && <CalendarDialog onClose={() => setIsAdding(false)} />}
    </>
  );
}
