/** Everything that waits for the person's approval, with exceptions first. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { MessageState } from '@zensuite/ui';
import { approvalsQuery } from '../../api/time.ts';
import { LinesSkeleton } from '../../components/lines-skeleton.tsx';
import { PageError } from '../../components/page-error.tsx';
import { PageHeader } from '../../components/page-header.tsx';
import { WaitingCorrections } from './waiting-corrections.tsx';
import { WaitingWeeks } from './waiting-weeks.tsx';

export function ApprovalsPage() {
  const { t } = useTranslation();
  const { data, error, refetch } = useQuery(approvalsQuery);

  function renderContent() {
    if (error && !data) return <PageError error={error} reset={() => void refetch()} />;
    if (!data) return <LinesSkeleton />;
    const { timesheets, corrections } = data;
    if (timesheets.length + corrections.length === 0) {
      return (
        <MessageState
          title={t('approvals.emptyTitle')}
          description={t('approvals.emptyDescription')}
        />
      );
    }
    return (
      <div className="flex flex-col gap-8">
        {timesheets.length > 0 && <WaitingWeeks weeks={timesheets} />}
        {corrections.length > 0 && <WaitingCorrections corrections={corrections} />}
      </div>
    );
  }
  return (
    <>
      <PageHeader title={t('approvals.title')} description={t('approvals.description')} />
      {renderContent()}
    </>
  );
}
