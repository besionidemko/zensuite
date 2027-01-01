/** Someone from HR sets holidays and the working hours of one person. */
import { expect, test } from '@playwright/test';
import { people, signIn } from './people.ts';
import { messages } from './test-project.ts';

test('holidays and own working hours are saved', async ({ page }) => {
  await signIn(page, people.setsRules, '/settings/time');
  await page.getByRole('button', { name: 'Add calendar' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Kosovo');
  await dialog.getByRole('button', { name: 'Add holiday' }).click();
  await dialog.getByLabel('Date').fill('2026-02-17');
  await dialog.getByRole('textbox', { name: 'Holiday' }).fill('Independence Day');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(messages(page)).toContainText('Settings saved');
  const calendars = page.getByRole('list', { name: 'Holiday calendars' });
  await expect(calendars.getByRole('listitem').filter({ hasText: 'Kosovo' })).toContainText(
    '1 holiday',
  );

  const person = 'Jonida Marku';
  const row = page
    .getByRole('table', { name: 'Working hours per person' })
    .getByRole('row', { name: person });
  await row.getByRole('button', { name: `Change working hours of ${person}` }).click();
  await dialog.getByRole('checkbox', { name: 'Own working hours' }).check();
  await dialog.getByRole('textbox', { name: 'Hours on Fri' }).fill('4h');
  await expect(dialog).toContainText('36h a week');
  await dialog.getByRole('combobox', { name: 'Holiday calendar' }).selectOption('Kosovo');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(row).toContainText('36h a week');
  await expect(row).toContainText('Kosovo');
});
