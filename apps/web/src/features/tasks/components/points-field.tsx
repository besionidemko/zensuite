/** Points of a task: a number that can be changed in place, or plain text for viewers. */
import { useTranslation } from 'react-i18next';
import { ValueField } from './value-field.tsx';

const MAXIMUM_POINTS = 1000;

type PointsFieldProps = {
  points: number | null;
  canEdit: boolean;
  onChange: (points: number | null) => void;
  className?: string;
};

export function PointsField({ points, canEdit, onChange, className }: PointsFieldProps) {
  const { t } = useTranslation();
  if (!canEdit) return <span className="px-2 tabular-nums">{points ?? t('tasks.noValue')}</span>;
  return (
    <ValueField
      type="number"
      label={t('tasks.fields.points')}
      value={points === null ? '' : String(points)}
      max={MAXIMUM_POINTS}
      onSave={(value) => onChange(value ? Number(value) : null)}
      {...(className && { className })}
    />
  );
}
