/** Finds the parts of a week on screen, and lets time pass for a running timer. */
import type { Page } from '@playwright/test';
import { eq, sql } from 'drizzle-orm';
import { weekStartOf } from '@zensuite/contracts';
import { connectDatabase, runningTimers, users } from '@zensuite/db';

const LOCALE = 'en';
const longDay = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'full', timeZone: 'UTC' });
const shortDay = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Tirane' });

export const today = () => localDay.format(new Date());
export const weekOf = (day: string) => weekStartOf(day, 'monday');
export const inShort = (day: string) => shortDay.format(new Date(day));

export const grid = (page: Page) => page.getByRole('table', { name: 'Hours of the week' });
export const row = (page: Page, work: string | RegExp) =>
  grid(page).getByRole('row', { name: work });
export const cell = (page: Page, work: string, day: string) =>
  grid(page).getByRole('textbox', { name: `${work}, ${longDay.format(new Date(day))}` });

/** Moves the start of someone's running timer back, instead of waiting for real minutes. */
export async function letTimerRun(fullName: string, minutes: number) {
  const { database, close } = connectDatabase({ url: process.env.DATABASE_URL ?? '' });
  const person = database.select({ id: users.id }).from(users).where(eq(users.fullName, fullName));
  await database
    .update(runningTimers)
    .set({ startedAt: sql`${runningTimers.startedAt} - make_interval(mins => ${minutes})` })
    .where(eq(runningTimers.userId, person));
  await close();
}
