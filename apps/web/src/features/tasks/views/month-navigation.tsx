/** Moves a view of dates to earlier or later months, or back to today. */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button, IconButton, iconSize } from '@zensuite/ui';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { addMonths } from '../../../plan-dates.ts';

type MonthNavigationProps = { month: string; onChange: (month: string | undefined) => void };

export function MonthNavigation({ month, onChange }: MonthNavigationProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  return (
    <>
      <span className="font-medium first-letter:uppercase" aria-live="polite">
        {format.month(month)}
      </span>
      <IconButton
        label={t('dates.previousMonth')}
        icon={<ChevronLeft aria-hidden size={iconSize.medium} />}
        onClick={() => onChange(addMonths(month, -1))}
      />
      <IconButton
        label={t('dates.nextMonth')}
        icon={<ChevronRight aria-hidden size={iconSize.medium} />}
        onClick={() => onChange(addMonths(month, 1))}
      />
      <Button onClick={() => onChange(undefined)}>{t('dates.today')}</Button>
    </>
  );
}
