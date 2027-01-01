/** Compares what someone recorded with what their working hours expect. */
import type { HoursBalance, TimesheetDay } from '@zensuite/contracts';

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Working hours that fall on a holiday count as worked, also when someone works that day. */
export function balanceOf(
  days: readonly TimesheetDay[],
  recorded: number,
  overtimeAfterMinutes: number,
): HoursBalance {
  const expected = sum(days.map(({ expectedMinutes }) => expectedMinutes));
  const holidays = sum(days.map((day) => (day.holiday === null ? 0 : day.expectedMinutes)));
  return {
    expected,
    holidays,
    recorded,
    missing: Math.max(0, expected - holidays - recorded),
    overtime: Math.max(0, recorded + holidays - overtimeAfterMinutes),
  };
}

/** The time someone is there to work. */
export const availableMinutesOf = (days: readonly TimesheetDay[]) =>
  sum(days.map((day) => (day.holiday === null ? day.expectedMinutes : 0)));
