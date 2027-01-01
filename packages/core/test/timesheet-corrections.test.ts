/** Tests how an approved week is corrected, and that nothing else can change it. */
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { auditEvents, timeEntries } from '@zensuite/db';
import {
  decideCorrection,
  listApprovals,
  readOwnTimesheet,
  requestCorrection,
} from '../src/index.ts';
import {
  approveWeek,
  cellOf,
  company,
  connection,
  goTo,
  prepareTimeTests,
  WEEK,
} from './time-factory.ts';

prepareTimeTests();

describe('corrections of an approved week', () => {
  const request = (minutes: number) => ({
    weekStart: WEEK,
    reason: 'I forgot a meeting',
    cells: [cellOf('2026-03-05', minutes), cellOf('2026-03-06', 480)],
  });

  it('changes the week only once approved, and keeps both values', async () => {
    const { member, manager } = company;
    await approveWeek();
    const asked = await requestCorrection(member, request(600));
    const cells = [{ day: '2026-03-05', minutesBefore: 480, minutesAfter: 600 }];
    expect(asked).toMatchObject({
      status: 'approved',
      balance: { recorded: 2400 },
      corrections: [{ status: 'pending', reason: 'I forgot a meeting', cells }],
    });
    expect(asked.corrections[0]?.cells).toHaveLength(1);
    await expect(requestCorrection(member, request(500))).rejects.toMatchObject({
      code: 'correction_pending',
    });

    const correctionId = asked.corrections[0]?.id ?? '';
    await expect(
      decideCorrection(member, correctionId, { decision: 'approve' }),
    ).rejects.toMatchObject({ code: 'not_found' });
    expect((await listApprovals(manager)).corrections).toMatchObject([{ id: correctionId, cells }]);
    await decideCorrection(manager, correctionId, { decision: 'approve' });
    expect(await readOwnTimesheet(member, WEEK)).toMatchObject({
      status: 'approved',
      balance: { recorded: 2520 },
      corrections: [{ status: 'approved', cells, decidedBy: { fullName: 'Mona Manager' } }],
    });
    await expect(
      decideCorrection(manager, correctionId, { decision: 'approve' }),
    ).rejects.toMatchObject({ code: 'stale_version' });

    const [audited] = await connection.database
      .select()
      .from(auditEvents)
      .where(eq(auditEvents.action, 'timesheet.correction_approved'));
    expect(audited).toMatchObject({
      before: { cells: [{ minutes: 480 }] },
      after: { cells: [{ minutes: 600 }] },
    });
  });

  it('leaves the week alone when it is rejected', async () => {
    const { member, manager } = company;
    await approveWeek();
    const { corrections } = await requestCorrection(member, request(600));
    const decision = { decision: 'reject', comment: 'That was unpaid' } as const;
    await decideCorrection(manager, corrections[0]?.id ?? '', decision);
    expect(await readOwnTimesheet(member, WEEK)).toMatchObject({
      balance: { recorded: 2400 },
      corrections: [{ status: 'rejected', comment: 'That was unpaid' }],
    });
  });

  it('refuses corrections that cannot be applied', async () => {
    const { member } = company;
    await expect(requestCorrection(member, request(600))).rejects.toMatchObject({
      code: 'invalid_request',
    });
    await approveWeek();
    const attempts = [
      [[cellOf('2026-03-05', 480)], 'invalid_request'],
      [[cellOf('2026-03-10', 60)], 'invalid_request'],
      [[cellOf('2026-03-07', 60)], 'future_time'],
      [[cellOf('2026-03-05', 1), cellOf('2026-03-05', 2)], 'invalid_request'],
      [[{ ...cellOf('2026-03-05', 1000), isBillable: false }], 'day_too_long'],
    ] as const;
    for (const [cells, code] of attempts) {
      const attempt = requestCorrection(member, { ...request(0), cells: [...cells] });
      await expect(attempt).rejects.toMatchObject({ code });
    }
  });

  it('is the only way in: the database itself refuses other changes', async () => {
    await approveWeek();
    goTo('2026-03-06T17:00:00Z');
    const isOwn = eq(timeEntries.userId, company.member.actor.userId);
    const { database } = connection;
    await expect(database.delete(timeEntries).where(isOwn)).rejects.toThrow();
    await expect(database.update(timeEntries).set({ minutes: 1 }).where(isOwn)).rejects.toThrow();
    expect(await database.$count(timeEntries, isOwn)).toBe(5);
  });
});
