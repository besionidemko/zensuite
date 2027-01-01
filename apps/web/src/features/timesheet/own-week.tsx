/** The person's own week: filling it, handing it in, and asking for corrections afterwards. */
import type { QueryKey } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { weekEndOf, type TimeEntry, type Timesheet } from '@zensuite/contracts';
import { Button, iconSize, Notice, useToast } from '@zensuite/ui';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { ReasonDialog } from '../time/reason-dialog.tsx';
import { targetOf } from '../time/work.ts';
import { CorrectionList } from './correction-list.tsx';
import { EntryDialog } from './entry-dialog.tsx';
import { EntryList } from './entry-list.tsx';
import { RowActions } from './row-actions.tsx';
import { SubmitWeekDialog } from './submit-week-dialog.tsx';
import { usePendingCells, useRequestCorrection, useSetCell } from './week-changes.ts';
import { WeekGrid } from './week-grid.tsx';
import {
  buildRows,
  cellKeyOf,
  dayToShow,
  rowKeyOf,
  type CellChange,
  type RowWork,
} from './week-rows.ts';
import { BalanceBadges, BalanceMeter, WeekNotice, WeekStatusBadge } from './week-status.tsx';

type OwnWeekProps = { week: Timesheet; weekKey: QueryKey };
type OpenDialog = { type: 'submit' | 'reason' | 'new-entry' } | { type: 'entry'; entry: TimeEntry };

/** Cells typed into an approved week. They stay here until they are sent as a correction. */
function useCorrectionDraft() {
  const [cells, setCells] = useState<ReadonlyMap<string, CellChange>>();
  return {
    isActive: cells !== undefined,
    changes: [...(cells?.values() ?? [])],
    begin: () => setCells(new Map()),
    end: () => setCells(undefined),
    change: (cell: CellChange) => setCells(new Map(cells).set(cellKeyOf(cell), cell)),
  };
}

function CorrectionDialog({
  week,
  weekKey,
  changes,
  onSent,
  onClose,
}: OwnWeekProps & { changes: CellChange[]; onSent: () => void; onClose: () => void }) {
  const { t } = useTranslation();
  const showToast = useToast();
  const request = useRequestCorrection(weekKey);
  const cells = changes.map(({ row, day, minutes }) => ({
    ...targetOf(row),
    ...{ isBillable: row.isBillable, day, minutes },
  }));
  return (
    <ReasonDialog
      title={t('timesheet.correct')}
      question={t('timesheet.correctionReason')}
      actionLabel={t('timesheet.sendCorrection')}
      isPending={request.isPending}
      error={request.error}
      onClose={onClose}
      onSend={(reason) =>
        request.mutate(
          { weekStart: week.weekStart, reason, cells },
          {
            onSuccess: () => {
              showToast({ text: t('timesheet.correctionSent') });
              onSent();
            },
          },
        )
      }
    />
  );
}

function WeekState({ week: { weekStart, status, balance } }: { week: Timesheet }) {
  const today = useFormatters().today();
  // Missing hours mean something only once the week is over or handed in.
  const isOver = weekEndOf(weekStart) < today || status === 'submitted' || status === 'approved';
  return (
    <>
      <WeekStatusBadge status={status} />
      <BalanceMeter balance={balance} />
      {isOver && <BalanceBadges balance={balance} />}
    </>
  );
}

/** What can be done with the week as a whole in its current state. */
function WeekAction({
  week,
  draft,
  onOpen,
}: {
  week: Timesheet;
  draft: ReturnType<typeof useCorrectionDraft>;
  onOpen: (dialog: OpenDialog) => void;
}) {
  const { t } = useTranslation();
  const showToast = useToast();
  if (draft.isActive) {
    // The button is never disabled, since the last cell is only saved by leaving it.
    const send = () =>
      draft.changes.length > 0
        ? onOpen({ type: 'reason' })
        : showToast({ text: t('timesheet.nothingChanged') });
    return (
      <div className="flex gap-2">
        <Button onClick={draft.end}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={send}>
          {t('timesheet.sendCorrection')}
        </Button>
      </div>
    );
  }
  if (week.status === 'approved') {
    const isWaiting = week.corrections.some(({ status }) => status === 'pending');
    return !isWaiting && <Button onClick={draft.begin}>{t('timesheet.correct')}</Button>;
  }
  if (week.status === 'submitted') return null;
  return (
    <Button variant="primary" onClick={() => onOpen({ type: 'submit' })}>
      {t('timesheet.submit')}
    </Button>
  );
}

type EntrySectionProps = {
  entries: readonly TimeEntry[];
  isOpen: boolean;
  onOpen: (dialog: OpenDialog) => void;
};

function EntrySection({ entries, isOpen, onOpen }: EntrySectionProps) {
  const { t } = useTranslation();
  if (entries.length === 0 && !isOpen) return null;
  return (
    <section>
      <header className="flex min-h-control flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{t('timesheet.entries')}</h2>
        {isOpen && (
          <Button
            icon={<Plus aria-hidden size={iconSize.small} />}
            onClick={() => onOpen({ type: 'new-entry' })}
          >
            {t('timesheet.addEntry')}
          </Button>
        )}
      </header>
      <EntryList
        entries={entries}
        {...(isOpen && { onOpen: (entry) => onOpen({ type: 'entry', entry }) })}
      />
    </section>
  );
}

type WeekDialogProps = OwnWeekProps & {
  dialog: OpenDialog;
  changes: CellChange[];
  onCorrected: () => void;
  onClose: () => void;
};

function WeekDialog({ week, weekKey, dialog, changes, onCorrected, onClose }: WeekDialogProps) {
  const today = useFormatters().today();
  if (dialog.type === 'submit') return <SubmitWeekDialog {...{ week, weekKey, onClose }} />;
  if (dialog.type === 'reason') {
    return (
      <CorrectionDialog
        {...{ week, weekKey, changes, onClose }}
        onSent={() => {
          onClose();
          onCorrected();
        }}
      />
    );
  }
  return (
    <EntryDialog
      {...(dialog.type === 'entry' && { entry: dialog.entry })}
      day={dayToShow(week.days, today)}
      isBillableByDefault={week.isBillableByDefault}
      {...{ weekKey, onClose }}
    />
  );
}

export function OwnWeek({ week, weekKey }: OwnWeekProps) {
  const { t } = useTranslation();
  const setCell = useSetCell(weekKey);
  const pending = usePendingCells();
  const draft = useCorrectionDraft();
  const [kept, setKept] = useState<RowWork[]>([]);
  const [dialog, setDialog] = useState<OpenDialog>();

  const { days, entries, status, corrections, isBillableByDefault } = week;
  const isOpen = status === 'draft' || status === 'rejected';
  const isEditing = isOpen || draft.isActive;
  const isInWeek = ({ day }: CellChange) => days.some((each) => each.day === day);
  const changes = draft.isActive ? draft.changes : pending.filter(isInWeek);
  const rows = buildRows(entries, isEditing ? kept : [], changes);

  function change(cell: CellChange) {
    // A row that becomes empty stays, until the person removes it.
    setKept(rows);
    if (draft.isActive) draft.change(cell);
    else setCell.mutate(cell);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <WeekState week={week} />
        <div className="ml-auto">
          <WeekAction week={week} draft={draft} onOpen={setDialog} />
        </div>
      </div>
      {draft.isActive ? <Notice>{t('timesheet.correcting')}</Notice> : <WeekNotice week={week} />}
      <WeekGrid
        days={days}
        rows={rows}
        {...(isEditing && {
          editing: {
            onChange: change,
            onRemove: (removed) => setKept(rows.filter((row) => row.key !== rowKeyOf(removed))),
          },
        })}
      />
      {rows.length === 0 && (
        <p className="text-ink-muted">{t(isOpen ? 'timesheet.empty' : 'timesheet.noTime')}</p>
      )}
      {isEditing && (
        <RowActions
          {...{ rows, isBillableByDefault }}
          weekStart={week.weekStart}
          onAdd={(added) => setKept([...rows, ...added])}
        />
      )}
      <EntrySection entries={entries} isOpen={isOpen} onOpen={setDialog} />
      <CorrectionList corrections={corrections} />
      {dialog && (
        <WeekDialog
          {...{ week, weekKey, dialog }}
          changes={draft.changes}
          onCorrected={draft.end}
          onClose={() => setDialog(undefined)}
        />
      )}
    </div>
  );
}
