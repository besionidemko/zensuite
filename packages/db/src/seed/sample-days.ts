/** Days counted from the moment the sample data is created. */
const DAY = 24 * 60 * 60 * 1000;

export const momentInDays = (days: number) => new Date(Date.now() + days * DAY);
export const dayInDays = (days: number) => momentInDays(days).toISOString().slice(0, 10);
