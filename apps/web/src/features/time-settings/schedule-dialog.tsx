/** Gives one person working hours or holidays that differ from the company's. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { HolidayCalendar, PersonSchedule, TimeSettings } from '@zensuite/contracts';
import { Button, Checkbox, Dialog, DialogActions } from '@zensuite/ui';
import { CalendarField } from './calendar-field.tsx';
import { readWeekHours, writeDayHours } from './day-hours.ts';
import { useSaveSchedule } from './time-settings-api.ts';
import { WeekHoursFields } from './week-hours-fields.tsx';

type ScheduleDialogProps = {
  person: PersonSchedule;
  settings: TimeSettings;
  calendars: readonly HolidayCalendar[];
  onClose: () => void;
};

export function ScheduleDialog({ person, settings, calendars, onClose }: ScheduleDialogProps) {
  const { t } = useTranslation();
  const save = useSaveSchedule();
  const [hasOwnHours, setHasOwnHours] = useState(person.minutesByWeekday !== null);
  const [hours, setHours] = useState(() =>
    writeDayHours(person.minutesByWeekday ?? settings.minutesByWeekday),
  );
  const [holidayCalendarId, setCalendarId] = useState(person.holidayCalendarId);
  const minutesByWeekday = hasOwnHours ? readWeekHours(hours) : null;

  return (
    <Dialog
      title={t('timeSettings.scheduleOf', { name: person.fullName })}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (minutesByWeekday === undefined) return;
          save.mutate(
            { personId: person.id, minutesByWeekday, holidayCalendarId },
            { onSuccess: onClose },
          );
        }}
      >
        <Checkbox
          label={t('timeSettings.ownHours')}
          checked={hasOwnHours}
          onCheckedChange={setHasOwnHours}
        />
        {hasOwnHours && <WeekHoursFields texts={hours} onChange={setHours} />}
        <CalendarField
          calendars={calendars}
          calendarId={holidayCalendarId}
          noneLabel={t('timeSettings.companyCalendar')}
          onChange={setCalendarId}
        />
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button
            type="submit"
            variant="primary"
            disabled={minutesByWeekday === undefined}
            isBusy={save.isPending}
          >
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
