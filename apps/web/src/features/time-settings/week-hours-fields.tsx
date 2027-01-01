/** One short field for the working hours of each weekday. */
import { useTranslation } from 'react-i18next';
import { DAYS_PER_WEEK, formatDuration } from '@zensuite/contracts';
import { TextInput } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { daysFrom } from '../../plan-dates.ts';
import { readDayHours, readWeekHours, sumOf } from './day-hours.ts';

/** Any Monday works. It only gives the weekdays their names. */
const SOME_MONDAY = '2024-01-01';

type WeekHoursFieldsProps = { texts: readonly string[]; onChange: (texts: string[]) => void };

export function WeekHoursFields({ texts, onChange }: WeekHoursFieldsProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const minutes = readWeekHours(texts);
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="pb-1.5 font-medium">{t('timeSettings.workingHours')}</legend>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {daysFrom(SOME_MONDAY, DAYS_PER_WEEK).map((day, index) => {
          const text = texts[index] ?? '';
          const name = format.weekday(day);
          return (
            <label key={day} className="flex min-w-0 flex-col gap-1 text-sm text-ink-muted">
              <span aria-hidden>{name}</span>
              <TextInput
                aria-label={t('timeSettings.hoursOn', { day: name })}
                aria-invalid={readDayHours(text) === undefined}
                autoComplete="off"
                value={text}
                onChange={(event) => onChange(texts.with(index, event.target.value))}
              />
            </label>
          );
        })}
      </div>
      {minutes ? (
        <p className="text-sm text-ink-muted">
          {t('timeSettings.perWeek', { time: formatDuration(sumOf(minutes)) })}
        </p>
      ) : (
        <p role="alert" className="text-sm text-danger-ink">
          {t('time.durationWrong')}
        </p>
      )}
    </fieldset>
  );
}
