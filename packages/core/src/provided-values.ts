/** Drops fields a request left out, so an update touches only what was sent. */
type Provided<Values> = { [Key in keyof Values]?: Exclude<Values[Key], undefined> };

export function providedValues<Values extends Record<string, unknown>>(values: Values) {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Provided<Values>;
}
