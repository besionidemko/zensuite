/** Removes sensitive values before they reach the audit log, keeping the fact that they changed. */
import type { AuditValues } from '@zensuite/db';

const REDACTED = '[redacted]';
const SENSITIVE_KEY =
  /(password|secret|token|salary|contract|document|reason|bankaccount|personalid)/i;

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactValue);
  if (value !== null && typeof value === 'object') return redactSensitive({ ...value });
  return value;
}

export function redactSensitive(values: AuditValues): AuditValues {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      SENSITIVE_KEY.test(key) ? REDACTED : redactValue(value),
    ]),
  );
}
