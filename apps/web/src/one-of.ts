/** Accepts a value from outside, such as the address bar, only when it is one of the known values. */
export function oneOf<Value extends string>(
  values: readonly Value[],
  candidate: unknown,
): Value | undefined {
  return values.find((value) => value === candidate);
}

/** Accepts any text except an empty one. */
export function textOrNothing(candidate: unknown): string | undefined {
  // Numbers in the address bar arrive as numbers, although people typed them as text.
  if (typeof candidate === 'number') return String(candidate);
  return typeof candidate === 'string' && candidate !== '' ? candidate : undefined;
}

const PLAN_DATE = /^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/;

export function planDateOrNothing(candidate: unknown): string | undefined {
  return typeof candidate === 'string' && PLAN_DATE.test(candidate) ? candidate : undefined;
}
