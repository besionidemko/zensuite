/** Estimate typed as people say it: `2h`, `90m` or `1h 30m`. */
import { useTranslation } from 'react-i18next';
import { formatDuration, parseDuration } from '@zensuite/contracts';
import { useInlineEdit } from '../../../use-inline-edit.ts';
import { inlineFieldClasses } from '../components/inline-classes.ts';

const MAXIMUM_MINUTES = 600_000;

type DurationFieldProps = {
  label: string;
  minutes: number | null;
  onSave: (minutes: number | null) => void;
};

export function DurationField({ label, minutes, onSave }: DurationFieldProps) {
  const { t } = useTranslation();
  const { fieldProps, isRefused } = useInlineEdit({
    value: minutes === null ? '' : formatDuration(minutes),
    accepts: (text) => text.trim() === '' || (parseDuration(text) ?? Infinity) <= MAXIMUM_MINUTES,
    onSave: (text) => {
      const next = parseDuration(text);
      const isNothing = next === undefined || next === 0;
      if ((isNothing ? null : next) !== minutes) onSave(isNothing ? null : next);
    },
  });

  return (
    <input
      type="text"
      {...fieldProps}
      aria-label={label}
      aria-invalid={isRefused || undefined}
      title={t('tasks.estimateHelp')}
      placeholder={t('tasks.estimateHelp')}
      className={inlineFieldClasses()}
    />
  );
}
