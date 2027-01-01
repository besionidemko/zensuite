/** The company's own rules: its week, working hours, overtime and who approves as a last resort. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DAYS_PER_WEEK,
  formatDuration,
  MAXIMUM_MINUTES_PER_DAY,
  parseDuration,
  weekStarts,
  type HolidayCalendar,
  type TimeSettings,
} from '@zensuite/contracts';
import { Button, Checkbox, Field, Select, TextInput } from '@zensuite/ui';
import { PersonField } from '../../components/person-field.tsx';
import { CalendarField } from './calendar-field.tsx';
import { readWeekHours, writeDayHours } from './day-hours.ts';
import { useSaveTimeSettings } from './time-settings-api.ts';
import { WeekHoursFields } from './week-hours-fields.tsx';

const MAXIMUM_MINUTES_PER_WEEK = DAYS_PER_WEEK * MAXIMUM_MINUTES_PER_DAY;

/** Durations stay text until they are saved, so they can be typed freely. */
type Draft = Omit<TimeSettings, 'minutesByWeekday' | 'overtimeAfterMinutes'> & {
  hours: string[];
  overtimeAfter: string;
};
type PartProps = { draft: Draft; onChange: (changes: Partial<Draft>) => void };

function draftOf({ minutesByWeekday, overtimeAfterMinutes, ...settings }: TimeSettings): Draft {
  return {
    ...settings,
    hours: writeDayHours(minutesByWeekday),
    overtimeAfter: formatDuration(overtimeAfterMinutes),
  };
}

function readOvertime(text: string) {
  const minutes = parseDuration(text);
  return minutes !== undefined && minutes <= MAXIMUM_MINUTES_PER_WEEK ? minutes : undefined;
}

function WeekFields({ draft, onChange }: PartProps) {
  const { t } = useTranslation();
  const isWrong = readOvertime(draft.overtimeAfter) === undefined;
  const dueDays = Array.from({ length: DAYS_PER_WEEK + 1 }, (_, days) => String(days));
  return (
    <>
      <Field
        label={t('timeSettings.weekStartsOn')}
        help={draft.canChangeWeekStart ? undefined : t('timeSettings.weekStartFixed')}
      >
        {(control) => (
          <Select
            {...control}
            disabled={!draft.canChangeWeekStart}
            value={draft.weekStartsOn}
            options={weekStarts.map((value) => ({
              value,
              label: t(`timeSettings.weekStarts.${value}`),
            }))}
            onValueChange={(weekStartsOn) => onChange({ weekStartsOn })}
          />
        )}
      </Field>
      <Field
        label={t('timeSettings.overtimeAfter')}
        help={t('timeSettings.overtimeHelp')}
        error={isWrong ? t('time.durationWrong') : undefined}
      >
        {(control) => (
          <TextInput
            {...control}
            required
            autoComplete="off"
            value={draft.overtimeAfter}
            onChange={(event) => onChange({ overtimeAfter: event.target.value })}
          />
        )}
      </Field>
      <Field label={t('timeSettings.dueDays')} help={t('timeSettings.dueDaysHelp')}>
        {(control) => (
          <Select
            {...control}
            value={String(draft.submissionDueDays)}
            options={dueDays.map((days) => ({ value: days, label: days }))}
            onValueChange={(days) => onChange({ submissionDueDays: Number(days) })}
          />
        )}
      </Field>
    </>
  );
}

type RulesFormProps = { settings: TimeSettings; calendars: readonly HolidayCalendar[] };

export function RulesForm({ settings, calendars }: RulesFormProps) {
  const { t } = useTranslation();
  const save = useSaveTimeSettings();
  const [draft, setDraft] = useState(() => draftOf(settings));
  const change = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });
  const minutesByWeekday = readWeekHours(draft.hours);
  const overtimeAfterMinutes = readOvertime(draft.overtimeAfter);

  function send() {
    if (!minutesByWeekday || overtimeAfterMinutes === undefined) return;
    const { weekStartsOn, isBillableByDefault, submissionDueDays, holidayCalendarId } = draft;
    save.mutate({
      ...{ weekStartsOn, isBillableByDefault, submissionDueDays, holidayCalendarId },
      ...{ minutesByWeekday, overtimeAfterMinutes },
      fallbackApproverId: draft.fallbackApprover?.id ?? null,
      version: settings.version,
    });
  }

  return (
    <form
      aria-label={t('timeSettings.rules')}
      className="grid max-w-2xl gap-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <div className="sm:col-span-2">
        <WeekHoursFields texts={draft.hours} onChange={(hours) => change({ hours })} />
      </div>
      <WeekFields draft={draft} onChange={change} />
      <CalendarField
        calendars={calendars}
        calendarId={draft.holidayCalendarId}
        noneLabel={t('timeSettings.noCalendar')}
        onChange={(holidayCalendarId) => change({ holidayCalendarId })}
      />
      <PersonField
        label={t('timeSettings.fallbackApprover')}
        placeholder={t('timeSettings.nobody')}
        person={draft.fallbackApprover ?? undefined}
        onChange={(fallbackApprover) => change({ fallbackApprover })}
        onClear={() => change({ fallbackApprover: null })}
      />
      <Checkbox
        label={t('timeSettings.billableDefault')}
        description={t('timeSettings.billableHelp')}
        checked={draft.isBillableByDefault}
        onCheckedChange={(isBillableByDefault) => change({ isBillableByDefault })}
      />
      <div className="sm:col-span-2">
        <Button
          type="submit"
          variant="primary"
          disabled={!minutesByWeekday || overtimeAfterMinutes === undefined}
          isBusy={save.isPending}
        >
          {t('common.save')}
        </Button>
      </div>
    </form>
  );
}
