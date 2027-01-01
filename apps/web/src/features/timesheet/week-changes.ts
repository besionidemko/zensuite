/** Sends changes to weeks. Every answer holds the whole week as it is now. */
import {
  useMutation,
  useMutationState,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type {
  CreateTimeEntry,
  RequestCorrection,
  SubmitTimesheet,
  Timesheet,
  UpdateTimeEntry,
} from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { TIME_KEY, WEEKS_KEY } from '../../api/time.ts';
import { targetOf } from '../time/work.ts';
import type { CellChange } from './week-rows.ts';

const CELLS_KEY = [...TIME_KEY, 'cells'];

/** The answer may be about another week, when an entry moved there. */
function useStoreWeek(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  return (week: Timesheet) => {
    const shown = queryClient.getQueryData<Timesheet>(queryKey);
    if (shown && shown.weekStart !== week.weekStart) {
      void queryClient.invalidateQueries({ queryKey: WEEKS_KEY });
    } else {
      queryClient.setQueryData(queryKey, week);
    }
  };
}

function useShowError(queryKey: QueryKey) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  return (error: Error) => {
    showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });
    void queryClient.invalidateQueries({ queryKey });
  };
}

/** One after the other, so quick typing across cells ends with the newest week on screen. */
export function useSetCell(queryKey: QueryKey) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: CELLS_KEY,
    scope: { id: 'week-cells' },
    mutationFn: ({ row, day, minutes }: CellChange) =>
      fetchData<Timesheet>('/timesheets/own/cell', {
        method: 'PUT',
        body: { ...targetOf(row), isBillable: row.isBillable, day, minutes },
      }),
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: useStoreWeek(queryKey),
    onError: useShowError(queryKey),
  });
}

/** Cells on their way to the server, shown as if they were saved. */
export function usePendingCells() {
  return useMutationState({
    filters: { mutationKey: CELLS_KEY, status: 'pending' },
    // Only the mutation above uses this key.
    select: ({ state }) => state.variables as CellChange,
  });
}

type EntryCommand =
  | { type: 'create'; body: CreateTimeEntry }
  | { type: 'update'; id: string; body: UpdateTimeEntry }
  | { type: 'delete'; id: string };

function sendEntry(command: EntryCommand) {
  switch (command.type) {
    case 'create':
      return fetchData<Timesheet>('/time-entries', { method: 'POST', body: command.body });
    case 'update':
      return fetchData<Timesheet>(`/time-entries/${command.id}`, {
        method: 'PATCH',
        body: command.body,
      });
    case 'delete':
      return fetchData<Timesheet>(`/time-entries/${command.id}`, { method: 'DELETE' });
  }
}

/** Errors are shown in the dialog that sends the command. */
export function useEntryCommand(queryKey: QueryKey) {
  return useMutation({ mutationFn: sendEntry, onSuccess: useStoreWeek(queryKey) });
}

export function useSubmitWeek(queryKey: QueryKey) {
  return useMutation({
    mutationFn: (body: SubmitTimesheet) =>
      fetchData<Timesheet>('/timesheets/own/submit', { method: 'POST', body }),
    onSuccess: useStoreWeek(queryKey),
  });
}

export function useRequestCorrection(queryKey: QueryKey) {
  return useMutation({
    mutationFn: (body: RequestCorrection) =>
      fetchData<Timesheet>('/timesheets/own/corrections', { method: 'POST', body }),
    onSuccess: useStoreWeek(queryKey),
  });
}
