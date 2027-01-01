/** Names a holiday calendar and lists its days. */
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Holiday, HolidayCalendar } from '@zensuite/contracts';
import {
  Button,
  Dialog,
  DialogActions,
  Field,
  IconButton,
  iconSize,
  TextInput,
} from '@zensuite/ui';
import { useSaveCalendar } from './time-settings-api.ts';

const MAXIMUM_NAME_LENGTH = 100;

type HolidayFieldsProps = {
  holiday: Holiday;
  onChange: (holiday: Holiday) => void;
  onRemove: () => void;
};

function HolidayFields({ holiday, onChange, onRemove }: HolidayFieldsProps) {
  const { t } = useTranslation();
  const { day, name } = holiday;
  return (
    <li className="flex items-center gap-2">
      <div className="w-36 shrink-0">
        <TextInput
          type="date"
          required
          aria-label={t('time.date')}
          value={day}
          onChange={(event) => onChange({ name, day: event.target.value })}
        />
      </div>
      <TextInput
        required
        maxLength={MAXIMUM_NAME_LENGTH}
        aria-label={t('timeSettings.holidayName')}
        value={name}
        onChange={(event) => onChange({ day, name: event.target.value })}
      />
      <IconButton
        label={t('timeSettings.removeHoliday', { name: name || day })}
        icon={<Trash2 aria-hidden size={iconSize.small} />}
        onClick={onRemove}
      />
    </li>
  );
}

type CalendarDialogProps = {
  /** Left out for a new calendar. */
  calendar?: HolidayCalendar | undefined;
  onClose: () => void;
};

export function CalendarDialog({ calendar, onClose }: CalendarDialogProps) {
  const { t } = useTranslation();
  const save = useSaveCalendar();
  const [name, setName] = useState(calendar?.name ?? '');
  const [holidays, setHolidays] = useState<readonly Holiday[]>(calendar?.holidays ?? []);
  const isRepeated = new Set(holidays.map(({ day }) => day)).size < holidays.length;

  return (
    <Dialog
      title={
        calendar
          ? t('timeSettings.editCalendar', { name: calendar.name })
          : t('timeSettings.addCalendar')
      }
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(
            {
              ...(calendar && { id: calendar.id, version: calendar.version }),
              ...{ name, holidays: [...holidays] },
            },
            { onSuccess: onClose },
          );
        }}
      >
        <Field label={t('common.name')}>
          {(control) => (
            <TextInput
              {...control}
              required
              maxLength={MAXIMUM_NAME_LENGTH}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </Field>
        {holidays.length > 0 && (
          <ul className="flex flex-col gap-2">
            {holidays.map((holiday, index) => (
              <HolidayFields
                key={index}
                holiday={holiday}
                onChange={(changed) => setHolidays(holidays.with(index, changed))}
                onRemove={() => setHolidays(holidays.toSpliced(index, 1))}
              />
            ))}
          </ul>
        )}
        {isRepeated && (
          <p role="alert" className="text-sm text-danger-ink">
            {t('timeSettings.holidayRepeated')}
          </p>
        )}
        <Button
          variant="quiet"
          className="self-start"
          icon={<Plus aria-hidden size={iconSize.small} />}
          onClick={() => setHolidays([...holidays, { day: '', name: '' }])}
        >
          {t('timeSettings.addHoliday')}
        </Button>
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" disabled={isRepeated} isBusy={save.isPending}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
