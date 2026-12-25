/** Finds tasks with filters, keeps them as a view, and changes many at once. */
import { expect, test, type Page } from '@playwright/test';
import { signedInAs } from './people.ts';
import { createTestProject, messages } from './test-project.ts';

test.use({ storageState: signedInAs.planner });

const titles = ['Fix the login', 'Fix the logout', 'Write the guide'];
const rowOf = (page: Page, title: string) => page.getByRole('row', { name: title });

async function openList(page: Page) {
  const project = await createTestProject(page, titles);
  await page.goto(`/projects/${project.key}/list`);
  await expect(rowOf(page, 'Write the guide')).toBeVisible();
  return project;
}

async function selectBothFixes(page: Page, taskKeys: string[]) {
  await page.getByRole('checkbox', { name: `Select ${taskKeys[0] ?? ''}` }).click();
  const second = page.getByRole('checkbox', { name: `Select ${taskKeys[1] ?? ''}` });
  await second.click({ modifiers: ['Shift'] });
  await expect(page.getByText('2 selected')).toBeVisible();
}

test('filters stay in the address and can be saved as a view', async ({ page }) => {
  const { key } = await openList(page);
  await page.getByRole('searchbox', { name: 'Search tasks' }).fill('fix');
  await expect(rowOf(page, 'Write the guide')).toHaveCount(0);
  await expect(rowOf(page, 'Fix the login')).toBeVisible();
  // The list stays a list: changing a filter must not lead to another view.
  await expect(page).toHaveURL(new RegExp(`/projects/${key}/list\\?search=fix`));

  await page.getByRole('button', { name: 'Saved views' }).click();
  await page.getByRole('button', { name: 'Save this view' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Only fixes');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(messages(page)).toContainText('Only fixes');

  await page.goto(`/projects/${key}/board`);
  await page.getByRole('button', { name: 'Saved views' }).click();
  await page.getByRole('button', { name: 'Only fixes List' }).click();
  await expect(page.getByRole('searchbox', { name: 'Search tasks' })).toHaveValue('fix');
  await expect(rowOf(page, 'Fix the logout')).toBeVisible();
  await expect(rowOf(page, 'Write the guide')).toHaveCount(0);
});

test('choices narrow the list and are cleared together', async ({ page }) => {
  const { key } = await openList(page);
  await page.getByRole('button', { name: 'Priority', exact: true }).click();
  await page.getByRole('option', { name: 'Urgent' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByText('No tasks match')).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: 'Clear filters' }).last().click();
  await expect(rowOf(page, 'Write the guide')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/projects/${key}/list$`));
});

test('changes several tasks at once and takes it back', async ({ page }) => {
  const { taskKeys } = await openList(page);
  await selectBothFixes(page, taskKeys);
  const bulkActions = page.getByRole('region', { name: 'Change selected tasks' });
  await bulkActions.getByRole('button', { name: 'Priority' }).click();
  await page.getByRole('option', { name: 'Urgent' }).click();
  await expect(rowOf(page, 'Fix the login')).toContainText('Urgent');
  await expect(rowOf(page, 'Fix the logout')).toContainText('Urgent');
  await expect(rowOf(page, 'Write the guide')).toContainText('Medium');

  await messages(page).getByRole('button', { name: 'Undo' }).click();
  await expect(rowOf(page, 'Fix the login')).toContainText('Medium');
  await expect(rowOf(page, 'Fix the logout')).toContainText('Medium');
});

test('deletes several tasks and brings them back', async ({ page }) => {
  const { taskKeys } = await openList(page);
  await selectBothFixes(page, taskKeys);
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(rowOf(page, 'Fix the')).toHaveCount(0);
  await messages(page).getByRole('button', { name: 'Undo' }).click();
  await expect(rowOf(page, 'Fix the')).toHaveCount(2);
});

test('groups tasks and changes one in its row', async ({ page }) => {
  await openList(page);
  await rowOf(page, 'Fix the login').getByRole('button', { name: 'Status: To do' }).click();
  await page.getByRole('option', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Group' }).click();
  await page.getByRole('option', { name: 'By status' }).click();
  await expect(page).toHaveURL(/group=status/);
  await expect(page.getByRole('row', { name: 'Done 1' })).toBeVisible();
  await expect(page.getByRole('row', { name: 'To do 2' })).toBeVisible();
});
