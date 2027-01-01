/** Adds rows to the week: a chosen one, or those of the week before. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { addDays } from '@zensuite/contracts';
import { Button, iconSize, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { ownWeekQuery } from '../../api/time.ts';
import { WorkPicker } from '../time/work-picker.tsx';
import { buildRows, rowKeyOf, type RowWork, type WeekRow } from './week-rows.ts';

type RowActionsProps = {
  weekStart: string;
  rows: readonly WeekRow[];
  isBillableByDefault: boolean;
  onAdd: (rows: RowWork[]) => void;
};

export function RowActions({ weekStart, rows, isBillableByDefault, onAdd }: RowActionsProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const copy = useMutation({
    mutationFn: () => queryClient.query(ownWeekQuery(addDays(weekStart, -1))),
    onSuccess: ({ entries }) => {
      const shown = new Set(rows.map(rowKeyOf));
      const added = buildRows(entries).filter((row) => !shown.has(row.key));
      onAdd(added);
      showToast({
        text:
          added.length > 0
            ? t('timesheet.rowsCopied', { count: added.length })
            : t('timesheet.nothingToCopy'),
      });
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
  });

  return (
    <div className="flex flex-wrap gap-2">
      <WorkPicker
        label={t('timesheet.addRow')}
        onChoose={(work) => onAdd([{ ...work, isBillable: isBillableByDefault }])}
        trigger={
          <Button icon={<Plus aria-hidden size={iconSize.small} />}>{t('timesheet.addRow')}</Button>
        }
      />
      <Button
        variant="quiet"
        icon={<Copy aria-hidden size={iconSize.small} />}
        isBusy={copy.isPending}
        onClick={() => copy.mutate()}
      >
        {t('timesheet.copyRows')}
      </Button>
    </div>
  );
}
