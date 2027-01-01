/** The company's holiday calendars. */
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { HolidayCalendar } from '@zensuite/contracts';
import { Button, Dialog, DialogActions, IconButton, iconSize } from '@zensuite/ui';
import { CalendarDialog } from './calendar-dialog.tsx';
import { useDeleteCalendar } from './time-settings-api.ts';

type CalendarProps = { calendar: HolidayCalendar; onClose: () => void };

function DeleteCalendarDialog({ calendar: { id, name }, onClose }: CalendarProps) {
  const { t } = useTranslation();
  const remove = useDeleteCalendar();
  return (
    <Dialog
      title={t('timeSettings.deleteCalendarTitle', { name })}
      description={t('timeSettings.deleteCalendarDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="danger"
          isBusy={remove.isPending}
          onClick={() => remove.mutate(id, { onSuccess: onClose })}
        >
          {t('timeSettings.deleteCalendar')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

type OpenDialog = { type: 'edit' | 'delete'; calendar: HolidayCalendar };

export function CalendarList({ calendars }: { calendars: readonly HolidayCalendar[] }) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<OpenDialog>();
  const close = () => setDialog(undefined);
  if (calendars.length === 0) {
    return <p className="py-3 text-ink-muted">{t('timeSettings.noCalendars')}</p>;
  }
  return (
    <>
      <ul aria-label={t('timeSettings.calendars')} className="border-t border-line">
        {calendars.map((calendar) => (
          <li
            key={calendar.id}
            className="flex min-h-row items-center gap-2 border-b border-line px-3"
          >
            <span className="min-w-0 flex-1 truncate font-medium">{calendar.name}</span>
            <span className="text-sm text-ink-muted">
              {t('timeSettings.holidayCount', { count: calendar.holidays.length })}
            </span>
            <IconButton
              label={t('timeSettings.editCalendar', { name: calendar.name })}
              icon={<Pencil aria-hidden size={iconSize.small} />}
              onClick={() => setDialog({ type: 'edit', calendar })}
            />
            <IconButton
              label={t('timeSettings.deleteNamedCalendar', { name: calendar.name })}
              icon={<Trash2 aria-hidden size={iconSize.small} />}
              onClick={() => setDialog({ type: 'delete', calendar })}
            />
          </li>
        ))}
      </ul>
      {dialog?.type === 'edit' && <CalendarDialog calendar={dialog.calendar} onClose={close} />}
      {dialog?.type === 'delete' && (
        <DeleteCalendarDialog calendar={dialog.calendar} onClose={close} />
      )}
    </>
  );
}
