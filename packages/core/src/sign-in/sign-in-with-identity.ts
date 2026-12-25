/**
 * Finds or creates the account behind a verified external identity
 * and opens a session, or refuses and records why.
 */
import { and, eq } from 'drizzle-orm';
import type { ErrorCode, VerifiedIdentity } from '@zensuite/contracts';
import { userIdentities, userRoles, users, type Database } from '@zensuite/db';
import { recordAuditEvent } from '../audit/record-audit-event.ts';
import type { AnonymousContext } from '../context.ts';
import { DomainError } from '../domain-error.ts';
import { isAllowedEmail, type SignInPolicy } from './sign-in-policy.ts';
import { startSession, type StartedSession } from './start-session.ts';

type Account = { id: string; status: 'active' | 'deactivated' };

const accountColumns = { id: users.id, status: users.status };

const refusalMessages = {
  domain_not_allowed: 'Sign in with your company account.',
  account_deactivated: 'This account has been deactivated. Contact an administrator.',
  sign_in_failed: 'This email address already belongs to a different account.',
} satisfies Partial<Record<ErrorCode, string>>;

async function findByIdentity(database: Database, identity: VerifiedIdentity) {
  const [account] = await database
    .select(accountColumns)
    .from(userIdentities)
    .innerJoin(users, eq(users.id, userIdentities.userId))
    .where(
      and(
        eq(userIdentities.provider, identity.provider),
        eq(userIdentities.subject, identity.subject),
      ),
    );
  return account;
}

async function createAccount(
  { database, requestId }: AnonymousContext,
  identity: VerifiedIdentity,
  policy: SignInPolicy,
): Promise<Account | undefined> {
  const [account] = await database
    .insert(users)
    .values({ email: identity.email, fullName: identity.fullName })
    .onConflictDoNothing({ target: users.email })
    .returning(accountColumns);
  if (!account) return undefined;

  const isFirstAdmin = policy.bootstrapAdminEmails.includes(identity.email);
  if (isFirstAdmin) {
    await database.insert(userRoles).values({ userId: account.id, role: 'admin' });
  }
  await recordAuditEvent(database, {
    action: 'user.created',
    requestId,
    actorId: account.id,
    targetUserId: account.id,
    after: { email: identity.email, roles: isFirstAdmin ? ['admin'] : [] },
  });
  return account;
}

/** Links a new identity to the account with the same email, creating the account if needed. */
async function linkIdentity(
  context: AnonymousContext,
  identity: VerifiedIdentity,
  policy: SignInPolicy,
): Promise<Account | undefined> {
  const { database } = context;
  const created = await createAccount(context, identity, policy);
  const [existing] = created
    ? [created]
    : await database.select(accountColumns).from(users).where(eq(users.email, identity.email));
  if (!existing) return undefined;

  await database
    .insert(userIdentities)
    .values({ provider: identity.provider, subject: identity.subject, userId: existing.id })
    .onConflictDoNothing();
  // Nothing is found when the account already has another identity from this provider,
  // for example because the email address was given to a new employee.
  return findByIdentity(database, identity);
}

export async function signInWithIdentity(
  context: AnonymousContext,
  verifiedIdentity: VerifiedIdentity,
  policy: SignInPolicy,
  userAgent: string | undefined,
): Promise<StartedSession> {
  const identity = { ...verifiedIdentity, email: verifiedIdentity.email.toLowerCase() };

  async function refuse(code: keyof typeof refusalMessages, account?: Account): Promise<never> {
    await recordAuditEvent(context.database, {
      action: 'sign_in.refused',
      requestId: context.requestId,
      ...(account && { targetUserId: account.id }),
      after: { email: identity.email, method: identity.provider, code },
    });
    throw new DomainError(code, refusalMessages[code]);
  }

  if (!isAllowedEmail(policy, identity.email)) return refuse('domain_not_allowed');

  const account = await context.database.transaction(async (database) => {
    const known = await findByIdentity(database, identity);
    return known ?? (await linkIdentity({ ...context, database }, identity, policy));
  });
  if (!account) return refuse('sign_in_failed');
  if (account.status === 'deactivated') return refuse('account_deactivated', account);

  return startSession(context, { userId: account.id, method: identity.provider, userAgent });
}
