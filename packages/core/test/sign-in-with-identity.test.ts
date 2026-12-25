/** Checks account creation, linking and every reason a sign-in is refused. */
import { randomUUID } from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';
import type { VerifiedIdentity } from '@zensuite/contracts';
import { auditEvents, users, type DatabaseConnection } from '@zensuite/db';
import { createTestDatabase } from '@zensuite/db/testing';
import { authenticateSession, signInWithIdentity } from '../src/index.ts';

const policy = {
  allowedEmailDomains: ['zentech.example'],
  bootstrapAdminEmails: ['first.admin@zentech.example'],
};

let connection: DatabaseConnection;

beforeAll(async () => {
  connection = await createTestDatabase(inject('postgresUrl'));
});
afterAll(() => connection.close());

function identityOf(changes: Partial<VerifiedIdentity> = {}): VerifiedIdentity {
  return {
    provider: 'google',
    subject: randomUUID(),
    email: `${randomUUID()}@zentech.example`,
    fullName: 'New Colleague',
    ...changes,
  };
}

async function signIn(identity: VerifiedIdentity) {
  const context = { database: connection.database, requestId: 'request' };
  const { token } = await signInWithIdentity(context, identity, policy, undefined);
  const session = await authenticateSession(connection.database, token);
  if (!session) throw new Error('The new session is not valid.');
  return session.actor;
}

async function latestAuditEvent() {
  const [event] = await connection.database
    .select()
    .from(auditEvents)
    .orderBy(desc(auditEvents.id))
    .limit(1);
  return event;
}

describe('accepted sign-ins', () => {
  it('creates a Member on first sign-in and recognises them afterwards', async () => {
    const identity = identityOf();
    const first = await signIn(identity);
    expect(first.roles).toEqual(['member']);
    expect(await signIn(identity)).toEqual(first);
  });

  it('makes a configured email the first Admin', async () => {
    const actor = await signIn(identityOf({ email: 'First.Admin@zentech.example' }));
    expect(actor.roles).toEqual(['admin', 'member']);
  });

  it('links a second provider to the same account by email', async () => {
    const google = identityOf();
    const first = await signIn(google);
    const microsoft = identityOf({ provider: 'microsoft', email: google.email });
    expect((await signIn(microsoft)).userId).toBe(first.userId);
  });

  it('recognises a person whose email address changed', async () => {
    const identity = identityOf();
    const first = await signIn(identity);
    const renamed = { ...identity, email: `${randomUUID()}@zentech.example` };
    expect((await signIn(renamed)).userId).toBe(first.userId);
  });

  it('creates one account when the first sign-in happens twice at once', async () => {
    const identity = identityOf();
    const [first, second] = await Promise.all([signIn(identity), signIn(identity)]);
    expect(first.userId).toBe(second.userId);
  });
});

describe('refused sign-ins', () => {
  it.each(['outsider@gmail.com', 'x@evil-zentech.example', 'x@zentech.example.evil.com', 'none'])(
    'refuses %s and records it',
    async (email) => {
      await expect(signIn(identityOf({ email }))).rejects.toMatchObject({
        code: 'domain_not_allowed',
      });
      expect(await latestAuditEvent()).toMatchObject({
        action: 'sign_in.refused',
        after: { email, code: 'domain_not_allowed' },
      });
    },
  );

  it('refuses a deactivated person', async () => {
    const identity = identityOf();
    const { userId } = await signIn(identity);
    await connection.database
      .update(users)
      .set({ status: 'deactivated' })
      .where(eq(users.id, userId));
    await expect(signIn(identity)).rejects.toMatchObject({ code: 'account_deactivated' });
    expect(await latestAuditEvent()).toMatchObject({ targetUserId: userId });
  });

  it('refuses a new identity that reuses the email of an existing one', async () => {
    const original = identityOf();
    await signIn(original);
    await expect(signIn(identityOf({ email: original.email }))).rejects.toMatchObject({
      code: 'sign_in_failed',
    });
  });
});
