/** Working hours and holidays of people who differ from the company's rules. */
import { and, eq } from 'drizzle-orm';
import type { Page, PeopleQuery, PersonSchedule, WorkSchedule } from '@zensuite/contracts';
import { holidayCalendars, users, workSchedules } from '@zensuite/db';
import { requirePermission } from '../access/is-permitted.ts';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import { commitAndPublish } from '../commit-and-publish.ts';
import type { ActorContext } from '../context.ts';
import { encodeCursor, toPage } from '../cursor.ts';
import { DomainError } from '../domain-error.ts';
import { afterNameCursor, byName, matchesNameOrEmail } from '../users/name-order.ts';

export async function listWorkSchedules(
  { database, actor }: ActorContext,
  { search, cursor, limit }: PeopleQuery,
): Promise<Page<PersonSchedule>> {
  requirePermission(actor, 'manage_time_settings');
  const rows = await database
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      minutesByWeekday: workSchedules.minutesByWeekday,
      holidayCalendarId: workSchedules.holidayCalendarId,
    })
    .from(users)
    .leftJoin(workSchedules, eq(workSchedules.userId, users.id))
    .where(and(eq(users.status, 'active'), matchesNameOrEmail(search), afterNameCursor(cursor)))
    .orderBy(...byName)
    .limit(limit + 1);
  return toPage(
    rows,
    limit,
    (row) => row,
    (row) => encodeCursor([row.fullName, row.id]),
  );
}

export async function saveWorkSchedule(
  context: ActorContext,
  personId: string,
  { minutesByWeekday, holidayCalendarId }: WorkSchedule,
) {
  const { actor, requestId } = context;
  requirePermission(actor, 'manage_time_settings');
  await commitAndPublish(context, async (transaction, announce) => {
    if ((await transaction.$count(users, eq(users.id, personId))) === 0) {
      throw new DomainError('not_found', 'This person does not exist.');
    }
    const isCalendar = eq(holidayCalendars.id, holidayCalendarId ?? '');
    if (holidayCalendarId && (await transaction.$count(holidayCalendars, isCalendar)) === 0) {
      throw new DomainError('invalid_request', 'This holiday calendar does not exist anymore.');
    }
    const values = { minutesByWeekday, holidayCalendarId };
    const [before] = await transaction
      .select()
      .from(workSchedules)
      .where(eq(workSchedules.userId, personId))
      .for('update');
    await transaction
      .insert(workSchedules)
      .values({ ...values, userId: personId })
      .onConflictDoUpdate({ target: workSchedules.userId, set: values });
    await recordAuditEvent(transaction, {
      action: 'work_schedule.changed',
      requestId,
      actorId: actor.userId,
      targetUserId: personId,
      ...(before && {
        before: {
          minutesByWeekday: before.minutesByWeekday,
          holidayCalendarId: before.holidayCalendarId,
        },
      }),
      after: values,
    });
    announce({ audience: { userId: personId }, event: { type: 'time.changed' } });
  });
}
