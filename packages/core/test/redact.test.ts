/** Checks that sensitive values never reach the audit log. */
import { expect, it } from 'vitest';
import { redactSensitive } from '../src/audit/redact.ts';

it('redacts sensitive keys at any depth and keeps the rest', () => {
  expect(
    redactSensitive({
      jobTitle: 'Engineer',
      salary: 1000,
      contract: { type: 'permanent' },
      changes: [{ leaveReason: 'private', days: 2 }],
    }),
  ).toEqual({
    jobTitle: 'Engineer',
    salary: '[redacted]',
    contract: '[redacted]',
    changes: [{ leaveReason: '[redacted]', days: 2 }],
  });
});
