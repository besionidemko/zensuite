/** An amount of work as its three measures side by side. */
import { useTranslation } from 'react-i18next';
import type { WorkAmount } from '@zensuite/contracts';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { hoursText } from './measures.ts';
import { StatList } from './stat-list.tsx';

export function WorkFigures({ work }: { work: WorkAmount }) {
  const { t } = useTranslation();
  const format = useFormatters();
  return (
    <StatList
      stats={[
        { label: t('sprints.measures.tasks'), value: format.number(work.tasks) },
        { label: t('sprints.measures.points'), value: format.number(work.points) },
        { label: t('sprints.measures.minutes'), value: hoursText(work.minutes) },
      ]}
    />
  );
}
