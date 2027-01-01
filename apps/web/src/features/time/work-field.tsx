/** The choice of a task or project, as a field of a form. */
import { ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { RecordedWork } from '@zensuite/contracts';
import { Button, iconSize } from '@zensuite/ui';
import { WorkPicker } from './work-picker.tsx';
import { nameOfWork } from './work.ts';

type WorkFieldProps = {
  label: string;
  work: RecordedWork | undefined;
  onChange: (work: RecordedWork) => void;
};

export function WorkField({ label, work, onChange }: WorkFieldProps) {
  const { t } = useTranslation();
  const value = work ? nameOfWork(work) : t('time.chooseWork');
  return (
    <div className="flex flex-col gap-1.5">
      <span aria-hidden className="font-medium">
        {label}
      </span>
      <WorkPicker
        label={label}
        onChoose={onChange}
        trigger={
          <Button
            aria-label={t('tasks.fieldValue', { field: label, value })}
            className="w-full min-w-0"
          >
            <span className="min-w-0 flex-1 truncate text-left font-normal">{value}</span>
            <ChevronDown aria-hidden size={iconSize.small} className="shrink-0 text-ink-muted" />
          </Button>
        }
      />
    </div>
  );
}
