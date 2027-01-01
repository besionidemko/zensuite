/** Translates between instants and the text of date and time fields, in the person's time zone. */
const MINUTES_LENGTH = 'yyyy-mm-ddThh:mm'.length;

/** Such as `2026-03-02T09:30`, which is what `datetime-local` fields hold. */
export function toLocalMoment(instant: Date, timeZone: string) {
  const text = instant.toLocaleString('sv-SE', { timeZone });
  return text.replace(' ', 'T').slice(0, MINUTES_LENGTH);
}

const asIfUtc = (localMoment: string) => Date.parse(`${localMoment}Z`);

export function fromLocalMoment(localMoment: string, timeZone: string) {
  const wanted = asIfUtc(localMoment);
  const offsetAt = (time: number) => asIfUtc(toLocalMoment(new Date(time), timeZone)) - time;
  // The offset can differ close to a change of summer time, so it is looked up twice.
  const near = wanted - offsetAt(wanted);
  return new Date(wanted - offsetAt(near));
}
