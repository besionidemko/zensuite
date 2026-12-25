/** Preferences apply at once and follow the person to another device. */
import { expect, test } from '@playwright/test';
import { people, signIn } from './people.ts';

test('keeps theme and language on another device', async ({ page, browser }) => {
  await signIn(page, people.changesPreferences, '/settings/preferences');
  const root = page.locator('html');

  await page.getByText('Dark', { exact: true }).click();
  await expect(root).toHaveAttribute('data-theme', 'dark');

  await page.getByRole('combobox', { name: 'Language' }).selectOption('Shqip');
  await expect(root).toHaveAttribute('lang', 'sq');

  const otherDevice = await browser.newContext();
  const otherPage = await otherDevice.newPage();
  await signIn(otherPage, people.changesPreferences);
  await expect(otherPage.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(otherPage.locator('html')).toHaveAttribute('lang', 'sq');
  await otherDevice.close();
});
