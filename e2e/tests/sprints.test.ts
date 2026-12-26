/** Plans a sprint, runs it, closes it and reads its report, the way a team does. */
import { expect, test, type Page } from '@playwright/test';
import { centerOf, drag } from './drag.ts';
import { signedInAs } from './people.ts';
import { column, createTestProject, titlesIn } from './test-project.ts';

const rowOf = (page: Page, title: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('link', { name: title, exact: true }) });

async function createSprint(page: Page, name: string) {
  await page.getByRole('button', { name: 'Create sprint' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create sprint' });
  await expect(dialog.getByRole('textbox', { name: 'Name' })).toHaveValue(name);
  await dialog.getByRole('button', { name: 'Create sprint' }).click();
  await expect(page.getByRole('region', { name, exact: true })).toBeVisible();
}

async function moveWithMenu(page: Page, taskKey: string, target: string) {
  await page.getByRole('button', { name: `Actions for ${taskKey}` }).click();
  await page.getByRole('menuitem', { name: 'Move to', exact: true }).click();
  await page.getByRole('menuitem', { name: target, exact: true }).click();
}

test.describe('lead', () => {
  test.use({ storageState: signedInAs.planner });

  test('plans, runs, closes and reports a sprint', async ({ page }) => {
    const titles = ['First', 'Second', 'Third', 'Fourth'];
    const { key, taskKeys } = await createTestProject(page, titles);
    const [firstKey = '', secondKey = '', thirdKey = ''] = taskKeys;
    await page.goto(`/projects/${key}/sprints`);
    await createSprint(page, 'Sprint 1');
    await createSprint(page, 'Sprint 2');

    await drag(page, rowOf(page, 'First'), await centerOf(column(page, 'Sprint 1')));
    await expect(titlesIn(page, 'Sprint 1')).toHaveText(['First']);
    await moveWithMenu(page, secondKey, 'Sprint 1');
    await expect(titlesIn(page, 'Sprint 1')).toHaveCount(2);
    await expect(titlesIn(page, 'Backlog')).toHaveText(['Third', 'Fourth']);

    const sprint = page.getByRole('region', { name: 'Sprint 1', exact: true });
    await sprint.getByRole('button', { name: 'Start sprint' }).click();
    const startDialog = page.getByRole('dialog', { name: 'Start Sprint 1?' });
    await startDialog.getByRole('button', { name: 'Start sprint' }).click();
    await expect(sprint.getByText('Active', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start sprint' })).toHaveCount(0);

    await moveWithMenu(page, thirdKey, 'Sprint 1');
    await expect(rowOf(page, 'Third').getByText('Added later')).toBeVisible();
    await expect(rowOf(page, 'First').getByText('Added later')).toHaveCount(0);

    await sprint.getByRole('link', { name: 'Board' }).click();
    await expect(page.getByRole('region', { name: 'Sprint 1' })).toContainText('0 of 3 tasks');
    await expect(titlesIn(page, 'To do')).toHaveCount(3);
    await moveWithMenu(page, firstKey, 'Done');
    await expect(page.getByRole('region', { name: 'Sprint 1' })).toContainText('1 of 3 tasks');

    await page.getByRole('link', { name: 'Sprints', exact: true }).click();
    await sprint.getByRole('button', { name: 'Close sprint' }).click();
    const closeDialog = page.getByRole('dialog', { name: 'Close Sprint 1?' });
    await expect(closeDialog).toContainText('1 of 3 tasks are finished.');
    await expect(closeDialog.locator('option:checked')).toHaveText('Sprint 2');
    await closeDialog.getByRole('button', { name: 'Close sprint' }).click();

    await expect(page.getByText('Unfinished tasks moved to Sprint 2.')).toBeVisible();
    const report = page.getByRole('table', { name: 'Tasks', exact: true });
    await expect(report.getByRole('row').filter({ hasText: 'First' })).toContainText('Completed');
    await expect(report.getByRole('row').filter({ hasText: 'Second' })).toContainText('Unfinished');
    await expect(report.getByRole('row').filter({ hasText: 'Third' })).toContainText('Added later');

    await page.getByRole('button', { name: 'Measure: Points' }).click();
    await page.getByRole('option', { name: 'Tasks' }).click();
    await page.getByText('Show as table').click();
    const numbers = page.getByRole('table', { name: 'Burndown, Burnup' }).getByRole('row');
    // Two tasks were committed; at the end one of three was finished.
    await expect(numbers.nth(1)).toHaveText('Start202');
    await expect(numbers.last()).toHaveText(/312$/);

    await page.getByRole('link', { name: 'Planning' }).click();
    await expect(titlesIn(page, 'Sprint 2')).toHaveText(['Third', 'Second']);
    await page.getByRole('link', { name: 'Completed', exact: true }).click();
    await expect(page.getByRole('link', { name: /^Sprint 1/ })).toBeVisible();
  });

  test('returns unfinished tasks to the backlog when asked', async ({ page }) => {
    const { key, taskKeys } = await createTestProject(page, ['Only']);
    await page.goto(`/projects/${key}/sprints`);
    await createSprint(page, 'Sprint 1');
    await moveWithMenu(page, taskKeys[0] ?? '', 'Sprint 1');
    await page.getByRole('button', { name: 'Start sprint' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Start sprint' }).click();
    await page.getByRole('button', { name: 'Close sprint' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('option:checked')).toHaveText('Backlog');
    await dialog.getByRole('button', { name: 'Close sprint' }).click();
    await expect(page.getByText('Unfinished tasks moved to Backlog.')).toBeVisible();
    await page.goto(`/projects/${key}/backlog`);
    await expect(page.getByRole('link', { name: 'Only' })).toBeVisible();
  });
});

test.describe('viewer', () => {
  test.use({ storageState: signedInAs.planner });

  test('reads sprints without being offered any change', async ({ page, browser }) => {
    const { key } = await createTestProject(page, ['First'], { roles: { colleague: 'viewer' } });
    await page.goto(`/projects/${key}/sprints`);
    await createSprint(page, 'Sprint 1');

    const context = await browser.newContext({ storageState: signedInAs.colleague });
    const view = await context.newPage();
    await view.goto(new URL(`/projects/${key}/sprints`, page.url()).href);
    await expect(view.getByRole('region', { name: 'Sprint 1', exact: true })).toBeVisible();
    await expect(titlesIn(view, 'Backlog')).toHaveText(['First']);
    for (const name of ['Create sprint', 'Start sprint', 'Actions for Sprint 1']) {
      await expect(view.getByRole('button', { name })).toHaveCount(0);
    }
    await context.close();
  });
});
