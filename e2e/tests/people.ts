/** Sample people the tests act as, and how to sign in as one of them. */
import { join } from 'node:path';
import type { Page } from '@playwright/test';

/** Each name is used by one test file only, so tests can run at the same time. */
export const people = {
  administrator: 'Ilir Krasniqi',
  member: 'Fatos Lika',
  lead: 'Mira Leka',
  planner: 'Besnik Shehu',
  colleague: 'Ana Prifti',
  gainsRole: 'Sara Kola',
  losesAccess: 'Luan Meta',
  changesPreferences: 'Nora Zeka',
  signsInAndOut: 'Vesa Morina',
  recordsTime: 'Dritan Basha',
  fillsWeeks: 'Çlirim Duka',
  setsRules: 'Teuta Gashi',
} as const;

/** Where the setup keeps the signed-in browser state of the shared people. */
export const signedInAs = {
  administrator: join(import.meta.dirname, '../test-results/administrator.json'),
  member: join(import.meta.dirname, '../test-results/member.json'),
  lead: join(import.meta.dirname, '../test-results/lead.json'),
  planner: join(import.meta.dirname, '../test-results/planner.json'),
  colleague: join(import.meta.dirname, '../test-results/colleague.json'),
};

export async function signIn(page: Page, fullName: string, path = '/people') {
  await page.goto(path);
  await page.getByRole('button', { name: fullName }).click();
  await page.waitForURL((url) => url.pathname !== '/sign-in');
}
