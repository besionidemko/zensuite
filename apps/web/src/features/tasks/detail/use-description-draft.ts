/** Draft of a description, together with the text it started from, to notice changes by others. */
import type { TaskDetail } from '@zensuite/contracts';
import { useDraft } from '../../../use-draft.ts';

type DescriptionDraft = { text: string; startedFrom: string };

function readDraft(stored: string | undefined): DescriptionDraft | undefined {
  if (stored === undefined) return undefined;
  const value: unknown = JSON.parse(stored);
  if (typeof value !== 'object' || value === null) return undefined;
  if (!('text' in value && 'startedFrom' in value)) return undefined;
  const { text, startedFrom } = value;
  if (typeof text !== 'string' || typeof startedFrom !== 'string') return undefined;
  return { text, startedFrom };
}

export function useDescriptionDraft(task: Pick<TaskDetail, 'id' | 'description'>) {
  const [stored, save] = useDraft(`description:${task.id}`);
  const draft = readDraft(stored);
  return {
    draft,
    isChangedByOthers: draft !== undefined && draft.startedFrom !== task.description,
    write: (text: string) => {
      save(JSON.stringify({ text, startedFrom: draft?.startedFrom ?? task.description }));
    },
    discard: () => save(undefined),
    restore: (lost: DescriptionDraft) => save(JSON.stringify(lost)),
  };
}
