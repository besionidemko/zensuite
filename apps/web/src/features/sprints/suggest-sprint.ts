/** Proposes a name and dates for the next sprint, following the ones before it. */
import { isWorkday, type SaveSprint, type SprintReference } from '@zensuite/contracts';
import { addDays, daysBetween } from '../../plan-dates.ts';

/** Longer sprints are refused. */
export const MAXIMUM_LENGTH_IN_DAYS = 91;

/** From a Monday to the Friday of the week after. */
const USUAL_LENGTH = 11;
const LAST_NUMBER = /\d+(?=\D*$)/;

function nextName(sprints: readonly SprintReference[], latest: SprintReference | undefined) {
  if (!latest) return 'Sprint 1';
  return LAST_NUMBER.test(latest.name)
    ? latest.name.replace(LAST_NUMBER, (number) => String(Number(number) + 1))
    : `Sprint ${String(sprints.length + 1)}`;
}

function firstWorkdayFrom(day: string): string {
  return isWorkday(day) ? day : firstWorkdayFrom(addDays(day, 1));
}

export function suggestSprint(sprints: readonly SprintReference[], today: string): SaveSprint {
  const latest = sprints.toSorted((a, b) => b.endDate.localeCompare(a.endDate))[0];
  const isAfterLatest = latest !== undefined && latest.endDate >= today;
  const startDate = firstWorkdayFrom(isAfterLatest ? addDays(latest.endDate, 1) : today);
  const length = latest ? daysBetween(latest.startDate, latest.endDate) : USUAL_LENGTH;
  return {
    name: nextName(sprints, latest),
    goal: '',
    startDate,
    endDate: addDays(startDate, length),
  };
}
