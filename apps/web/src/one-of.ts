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
