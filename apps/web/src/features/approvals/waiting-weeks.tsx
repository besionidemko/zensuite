/** Weeks that wait for approval. Several can be approved at once. */
import { Link } from '@tanstack/react-router';
import { Check } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDuration, type WaitingTimesheet } from '@zensuite/contracts';
import { Button, iconSize } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { BalanceBadges } from '../timesheet/week-status.tsx';
import { useApproveWeeks } from './approvals-api.ts';

type WeekLineProps = {
  week: WaitingTimesheet;
  isSelected: boolean;
  onToggle: () => void;
};

const boxClasses = 'relative z-10 size-4 shrink-0 accent-accent';

function WeekLine({ week, isSelected, onToggle }: WeekLineProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { person, weekStart, balance } = week;
  const from = format.shortDay(weekStart);
  const isAsExpected = balance.missing === 0 && balance.overtime === 0;
  return (
    <li className="relative flex min-h-row flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-2 transition-colors hover:bg-surface-hover">
      <input
        type="checkbox"
        checked={isSelected}
        onChange={onToggle}
        aria-label={t('approvals.select', { name: person.fullName, week: from })}
        className={boxClasses}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to="/approvals/$personId/$day"
          params={{ personId: person.id, day: weekStart }}
          className="truncate font-medium after:absolute after:inset-0"
        >
          {person.fullName}
        </Link>
        <span className="text-sm text-ink-muted">{t('approvals.weekOf', { week: from })}</span>
      </div>
      {isAsExpected ? (
        <span className="text-sm text-ink-muted max-md:hidden">{t('approvals.noException')}</span>
      ) : (
        // Phones have no room beside the name.
        <span className="flex flex-wrap gap-2 max-md:order-last max-md:w-full max-md:pl-8">
          <BalanceBadges balance={balance} />
        </span>
      )}
      <span className="w-32 text-right tabular-nums">
        {t('time.recordedOf', {
          recorded: formatDuration(balance.recorded + balance.holidays),
          expected: formatDuration(balance.expected),
        })}
      </span>
    </li>
  );
}

export function WaitingWeeks({ weeks }: { weeks: readonly WaitingTimesheet[] }) {
  const { t } = useTranslation();
  const approve = useApproveWeeks();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  // Weeks that someone else decided about disappear from the list and so from the selection.
  const selected = weeks.filter(({ id }) => selectedIds.has(id));
  const isAll = selected.length === weeks.length;

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (!next.delete(id)) next.add(id);
    setSelectedIds(next);
  }

  return (
    <section>
      <header className="flex min-h-row flex-wrap items-center gap-3 border-b border-line px-3 py-2">
        <input
          type="checkbox"
          checked={isAll}
          ref={(box) => {
            if (box) box.indeterminate = selected.length > 0 && !isAll;
          }}
          onChange={() => setSelectedIds(new Set(isAll ? [] : weeks.map(({ id }) => id)))}
          aria-label={t('approvals.selectAll')}
          className={boxClasses}
        />
        <h2 className="flex-1 text-lg font-semibold">{t('approvals.weeks')}</h2>
        <Button
          variant="primary"
          disabled={selected.length === 0}
          isBusy={approve.isPending}
          icon={<Check aria-hidden size={iconSize.small} />}
          onClick={() => approve.mutate(selected.map(({ id, version }) => ({ id, version })))}
        >
          {selected.length === 0
            ? t('approvals.approve')
            : t('approvals.approveSelected', { count: selected.length })}
        </Button>
      </header>
      <ul aria-label={t('approvals.weeks')}>
        {weeks.map((week) => (
          <WeekLine
            key={week.id}
            week={week}
            isSelected={selectedIds.has(week.id)}
            onToggle={() => toggle(week.id)}
          />
        ))}
      </ul>
    </section>
  );
}
