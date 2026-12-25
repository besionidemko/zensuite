/** Signing in, returning to the requested page, and signing out. */
import { expect, test } from '@playwright/test';
import { people, signIn } from './people.ts';

test('returns to the page that asked for a sign-in, and signs out', async ({ page }) => {
  await signIn(page, people.signsInAndOut, '/settings/preferences');
  await expect(page).toHaveURL('/settings/preferences');
  await expect(page.getByRole('heading', { name: 'Preferences', level: 1 })).toBeVisible();

  await page.getByRole('button', { name: `Account menu for ${people.signsInAndOut}` }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to ZenSuite' })).toBeVisible();

  await page.goto('/people');
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByRole('heading', { name: 'Sign in to ZenSuite' })).toBeVisible();
  await expect(page.getByText('Your session has ended.')).toHaveCount(0);
});

test('explains why a sign-in was refused', async ({ page }) => {
  await page.goto('/sign-in?error=domain_not_allowed');
  await expect(page.getByText('That account does not belong to the company.')).toBeVisible();
});

test('never sends anyone to another site after signing in', async ({ page }) => {
  await signIn(page, people.signsInAndOut, '/sign-in?returnTo=//other.example/people');
  await expect(page).toHaveURL(/^http:\/\/localhost:4400\//);
});
