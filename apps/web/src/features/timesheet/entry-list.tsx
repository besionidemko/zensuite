/** Every single entry of a week, day by day, with its note and the times of its timer. */
import { useTranslation } from 'react-i18next';
import { formatDuration, type TimeEntry } from '@zensuite/contracts';
import { Badge } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { WorkLabel } from '../time/work-label.tsx';

type EntryListProps = {
  entries: readonly TimeEntry[];
  /** Left out when the week can only be read. */
  onOpen?: (entry: TimeEntry) => void;
};

function EntryLine({ entry, onOpen }: { entry: TimeEntry } & Pick<EntryListProps, 'onOpen'>) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { note, minutes, isBillable, startedAt, endedAt } = entry;
  const content = (
    <>
      <span className="min-w-0 flex-1 text-left">
        <WorkLabel work={entry} />
      </span>
      <span className="order-last w-full text-left text-ink-muted empty:hidden md:order-none md:w-2/5">
        {note}
      </span>
      {!isBillable && <Badge>{t('time.notBillable')}</Badge>}
      {startedAt && endedAt && (
        <span className="hidden text-sm text-ink-muted tabular-nums sm:inline">
          {t('timesheet.entryAt', { start: format.time(startedAt), end: format.time(endedAt) })}
        </span>
      )}
      <span className="w-16 text-right tabular-nums">{formatDuration(minutes)}</span>
    </>
  );
  const classes = 'flex min-h-row w-full flex-wrap items-center gap-x-4 gap-y-1 px-2 py-1.5';
  return onOpen ? (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className={`${classes} transition-colors hover:bg-surface-hover`}
    >
      {content}
    </button>
  ) : (
    <div className={classes}>{content}</div>
  );
}

export function EntryList({ entries, onOpen }: EntryListProps) {
  const format = useFormatters();
  const byDay = Map.groupBy(entries, ({ day }) => day);
  const days = [...byDay].sort(([one], [other]) => one.localeCompare(other));
  return days.map(([day, list]) => (
    <section key={day} className="pt-3">
      <h3 className="px-2 pb-1 text-sm font-medium text-ink-muted">{format.longDay(day)}</h3>
      <ul className="border-t border-line">
        {list.map((entry) => (
          <li key={entry.id} className="border-b border-line">
            <EntryLine entry={entry} {...(onOpen && { onOpen })} />
          </li>
        ))}
      </ul>
    </section>
  ));
}
