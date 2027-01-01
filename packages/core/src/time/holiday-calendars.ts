/** Lists of public holidays, one for each country or region the company works in. */
import { asc, eq } from 'drizzle-orm';
import type {
  Holiday,
  HolidayCalendar,
  SaveHolidayCalendar,
  UpdateHolidayCalendar,
} from '@zensuite/contracts';
import { holidayCalendars, holidays, type Database } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { ActorContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';

const calendarNotFound = () =>
  new DomainError('not_found', 'This holiday calendar does not exist anymore.');

async function readHolidays(database: Database, calendarId: string): Promise<Holiday[]> {
  return database
    .select({ day: holidays.day, name: holidays.name })
    .from(holidays)
    .where(eq(holidays.calendarId, calendarId))
    .orderBy(asc(holidays.day));
}

export async function listHolidayCalendars(context: ActorContext): Promise<HolidayCalendar[]> {
  const { database, actor } = context;
  requirePermission(actor, 'manage_time_settings');
  const calendars = await database
    .select()
    .from(holidayCalendars)
    .orderBy(asc(holidayCalendars.name));
  const rows = await database.select().from(holidays).orderBy(asc(holidays.day));
  return calendars.map((calendar) => ({
    ...calendar,
    holidays: rows.flatMap(({ calendarId, day, name }) =>
      calendarId === calendar.id ? [{ day, name }] : [],
    ),
  }));
}

async function requireFreeName(transaction: Database, name: string, ownId?: string) {
  const [other] = await transaction
    .select({ id: holidayCalendars.id })
    .from(holidayCalendars)
    .where(eq(holidayCalendars.name, name));
  if (other && other.id !== ownId) {
    throw new DomainError('invalid_request', 'Another holiday calendar already has this name.');
  }
}

async function replaceHolidays(transaction: Database, calendarId: string, days: Holiday[]) {
  await transaction.delete(holidays).where(eq(holidays.calendarId, calendarId));
  if (days.length > 0) {
    await transaction.insert(holidays).values(days.map((day) => ({ ...day, calendarId })));
  }
}

async function lockCalendar(transaction: Database, calendarId: string) {
  const [calendar] = await transaction
    .select()
    .from(holidayCalendars)
    .where(eq(holidayCalendars.id, calendarId))
    .for('update');
  if (!calendar) throw calendarNotFound();
  return { ...calendar, holidays: await readHolidays(transaction, calendarId) };
}

type CalendarValues = SaveHolidayCalendar & { id: string };

function recordChange(
  transaction: Database,
  { actor, requestId }: ActorContext,
  values: { before?: CalendarValues; after?: CalendarValues },
) {
  const action = 'holiday_calendar.changed';
  return recordAuditEvent(transaction, { action, requestId, actorId: actor.userId, ...values });
}

export async function createHolidayCalendar(
  context: ActorContext,
  { name, holidays: days }: SaveHolidayCalendar,
): Promise<HolidayCalendar> {
  requirePermission(context.actor, 'manage_time_settings');
  return context.database.transaction(async (transaction) => {
    await requireFreeName(transaction, name);
    const [calendar] = await transaction.insert(holidayCalendars).values({ name }).returning();
    if (!calendar) throw new Error('The holiday calendar was not created.');
    await replaceHolidays(transaction, calendar.id, days);
    await recordChange(transaction, context, { after: { id: calendar.id, name, holidays: days } });
    return { ...calendar, holidays: await readHolidays(transaction, calendar.id) };
  });
}

export async function updateHolidayCalendar(
  context: ActorContext,
  calendarId: string,
  { version, name, holidays: days }: UpdateHolidayCalendar,
): Promise<HolidayCalendar> {
  requirePermission(context.actor, 'manage_time_settings');
  return context.database.transaction(async (transaction) => {
    const before = await lockCalendar(transaction, calendarId);
    if (before.version !== version) {
      throw new DomainError('stale_version', 'Someone else changed this calendar. Check it again.');
    }
    await requireFreeName(transaction, name, calendarId);
    await transaction
      .update(holidayCalendars)
      .set({ name, version: version + 1 })
      .where(eq(holidayCalendars.id, calendarId));
    await replaceHolidays(transaction, calendarId, days);
    const after = { id: calendarId, name, holidays: days };
    await recordChange(transaction, context, { before, after });
    const stored = await readHolidays(transaction, calendarId);
    return { ...after, holidays: stored, version: version + 1 };
  });
}

/** People who used it follow the company's calendar again. */
export async function deleteHolidayCalendar(context: ActorContext, calendarId: string) {
  requirePermission(context.actor, 'manage_time_settings');
  await context.database.transaction(async (transaction) => {
    const before = await lockCalendar(transaction, calendarId);
    await transaction.delete(holidayCalendars).where(eq(holidayCalendars.id, calendarId));
    await recordChange(transaction, context, { before });
  });
}
