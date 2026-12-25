/** Lets people mention a colleague by typing @, and tells the editor's owner what to suggest. */
import Mention from '@tiptap/extension-mention';
import type { SuggestionKeyDownProps, SuggestionProps } from '@tiptap/suggestion';
import type { PersonReference } from '@zensuite/contracts';

const MAXIMUM_SUGGESTIONS = 6;
const DISTANCE_BELOW = 4;

export type MentionRequest = {
  people: PersonReference[];
  /** Just below the typed @, measured from the box around the editor. */
  position: { top: number; left: number };
  choose: (person: PersonReference) => void;
};

export type MentionHandlers = {
  onRequest: (request: MentionRequest | undefined) => void;
  /** Returns whether the key was meant for the suggestions. */
  onKeyDown: (event: KeyboardEvent) => boolean;
};

const simplify = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase();

function positionBelow({ clientRect, editor }: SuggestionProps<PersonReference>) {
  const typed = clientRect?.();
  const box = editor.view.dom.parentElement?.parentElement?.getBoundingClientRect();
  if (!typed || !box) return { top: 0, left: 0 };
  return { top: typed.bottom - box.top + DISTANCE_BELOW, left: typed.left - box.left };
}

function findPeople(people: readonly PersonReference[], query: string) {
  const wanted = simplify(query);
  return people
    .filter(({ fullName }) => simplify(fullName).includes(wanted))
    .slice(0, MAXIMUM_SUGGESTIONS);
}

export function createMentionExtension(
  getPeople: () => readonly PersonReference[],
  { onRequest, onKeyDown }: MentionHandlers,
) {
  const showRequest = (suggestion: SuggestionProps<PersonReference>) => {
    onRequest({
      people: suggestion.items,
      position: positionBelow(suggestion),
      choose: ({ id, fullName }) => suggestion.command({ id, label: fullName }),
    });
  };
  return Mention.configure({
    deleteTriggerWithBackspace: true,
    suggestion: {
      items: ({ query }) => findPeople(getPeople(), query),
      render: () => ({
        onStart: showRequest,
        onUpdate: showRequest,
        onKeyDown: ({ event }: SuggestionKeyDownProps) => onKeyDown(event),
        onExit: () => onRequest(undefined),
      }),
    },
  });
}
