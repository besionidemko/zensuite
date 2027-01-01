/** Chooses one of the company's holiday calendars, or none. */
import { useTranslation } from 'react-i18next';
import type { HolidayCalendar } from '@zensuite/contracts';
import { Field, Select } from '@zensuite/ui';

const NONE = '';

type CalendarFieldProps = {
  calendars: readonly HolidayCalendar[];
  calendarId: string | null;
  /** What it means when no calendar is chosen. */
  noneLabel: string;
  onChange: (calendarId: string | null) => void;
};

export function CalendarField({ calendars, calendarId, noneLabel, onChange }: CalendarFieldProps) {
  const { t } = useTranslation();
  return (
    <Field label={t('timeSettings.calendar')}>
      {(control) => (
        <Select
          {...control}
          value={calendarId ?? NONE}
          options={[
            { value: NONE, label: noneLabel },
            ...calendars.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          onValueChange={(id) => onChange(id || null)}
        />
      )}
    </Field>
  );
}
