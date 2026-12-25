/** An administrator manages roles and access; everyone else is kept out. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { people, signedInAs, signIn } from './people.ts';

async function openAccount(page: Page, fullName: string) {
  await page.goto('/settings/users');
  await page.getByRole('searchbox').fill(fullName);
  const row = page.getByRole('row', { name: fullName });
  await expect(row).toHaveCount(1);
  return row;
}

/** Rows hold a second copy of some values for phones, which is hidden on this screen size. */
const visibleText = (row: Locator, text: string) =>
  row.getByText(text, { exact: true }).filter({ visible: true });

test.describe('administrator', () => {
  test.use({ storageState: signedInAs.administrator });

  test('gives a role, sees it recorded, and takes it back with undo', async ({ page }) => {
    const row = await openAccount(page, people.gainsRole);
    await row.getByRole('button', { name: 'Actions for' }).click();
    await page.getByRole('menuitem', { name: 'Change roles' }).click();
    await page.getByRole('checkbox', { name: 'HR' }).check();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(visibleText(row, 'HR')).toBeVisible();

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(visibleText(row, 'HR')).toBeHidden();

    await page.goto('/settings/audit-log?action=user.roles_changed');
    await expect(page.getByText('From Member to HR')).toBeVisible();
    await expect(page.getByText('From HR to Member')).toBeVisible();
  });

  test('ends all access of a person at once', async ({ page, browser }) => {
    const theirBrowser = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const theirPage = await theirBrowser.newPage();
    await signIn(theirPage, people.losesAccess);

    const row = await openAccount(page, people.losesAccess);
    await row.getByRole('button', { name: 'Actions for' }).click();
    await page.getByRole('menuitem', { name: 'Deactivate' }).click();
    await expect(visibleText(row, 'Deactivated')).toBeVisible();

    // Their page is open and hears at once that the session is gone, without a click.
    await expect(theirPage.getByText('Your session has ended. Sign in again.')).toBeVisible();
    await expect(theirPage).toHaveURL(/\/sign-in/);
    await theirBrowser.close();
  });

  test('cannot change their own account', async ({ page }) => {
    const row = await openAccount(page, people.administrator);
    await expect(visibleText(row, 'You')).toBeVisible();
    await expect(row.getByRole('button', { name: 'Actions for' })).toHaveCount(0);
  });
});

test.describe('member', () => {
  test.use({ storageState: signedInAs.member });

  test('does not see administration, and is stopped when opening it directly', async ({ page }) => {
    await page.goto('/people');
    await expect(page.getByRole('link', { name: 'Preferences' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Accounts and roles' })).toHaveCount(0);

    for (const path of ['/settings/users', '/settings/audit-log']) {
      await page.goto(path);
      await expect(page.getByText('You do not have access to this page')).toBeVisible();
    }
  });

  test('is refused by the server as well', async ({ page }) => {
    await page.goto('/people');
    for (const path of ['/api/users', '/api/audit-events']) {
      expect((await page.request.get(path)).status()).toBe(403);
    }
  });
});
