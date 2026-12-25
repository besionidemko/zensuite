/** Moves tasks on the board by dragging, with the menu and with the keyboard. */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { signedInAs } from './people.ts';
import { column, createTestProject, messages, titlesIn } from './test-project.ts';

const DRAG_STEPS = 12;
const PASSES = 6;

const cardOf = (page: Page, title: string) => page.getByRole('article').filter({ hasText: title });

async function centerOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('The target of a drag is not on screen');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const start = await centerOf(from);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: DRAG_STEPS });
  await page.mouse.up();
}

test.describe('planner', () => {
  test.use({ storageState: signedInAs.planner });

  test('drags a task to another column, where it stays', async ({ page }) => {
    const { key } = await createTestProject(page, ['First', 'Second', 'Third']);
    await page.goto(`/projects/${key}/board`);

    await drag(page, cardOf(page, 'Second'), await centerOf(column(page, 'In progress')));
    await expect(titlesIn(page, 'In progress')).toHaveText(['Second']);
    await expect(titlesIn(page, 'To do')).toHaveText(['First', 'Third']);

    // A click on the card would have opened it.
    await expect(page).not.toHaveURL(/task=/);
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expect(titlesIn(page, 'In progress')).toHaveText(['Second']);
  });

  test('scrolls the board only for a task held at its edge', async ({ page }) => {
    const { key } = await createTestProject(page, ['First']);
    await page.goto(`/projects/${key}/board`);
    const start = await centerOf(cardOf(page, 'First'));
    const next = await centerOf(column(page, 'In progress'));

    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    for (let pass = 0; pass < PASSES; pass += 1) {
      await page.mouse.move(next.x, start.y, { steps: DRAG_STEPS * 2 });
      await page.mouse.move(start.x, start.y, { steps: DRAG_STEPS });
    }
    expect(await centerOf(column(page, 'In progress'))).toEqual(next);

    const rightEdge = (page.viewportSize()?.width ?? 0) - 5;
    await page.mouse.move(rightEdge, start.y, { steps: DRAG_STEPS });
    await expect
      .poll(async () => (await centerOf(column(page, 'In progress'))).x)
      .toBeLessThan(next.x);
    await page.mouse.up();
  });

  test('drags a task to another place in its column', async ({ page }) => {
    const { key } = await createTestProject(page, ['First', 'Second', 'Third']);
    await page.goto(`/projects/${key}/board`);
    await expect(titlesIn(page, 'To do')).toHaveText(['First', 'Second', 'Third']);

    const box = await cardOf(page, 'Third').boundingBox();
    const belowLast = { x: (box?.x ?? 0) + 50, y: (box?.y ?? 0) + (box?.height ?? 0) - 5 };
    await drag(page, cardOf(page, 'First'), belowLast);
    await expect(titlesIn(page, 'To do')).toHaveText(['Second', 'Third', 'First']);
    await page.waitForLoadState('networkidle');
    await page.reload();
    await expect(titlesIn(page, 'To do')).toHaveText(['Second', 'Third', 'First']);
  });

  test('moves tasks with the menu and announces it', async ({ page }) => {
    const { key, taskKeys } = await createTestProject(page, ['First', 'Second']);
    const [firstKey = ''] = taskKeys;
    await page.goto(`/projects/${key}/board`);

    await page.getByRole('button', { name: `Actions for ${firstKey}` }).click();
    await page.getByRole('menuitem', { name: 'Move down' }).click();
    await expect(titlesIn(page, 'To do')).toHaveText(['Second', 'First']);

    await page.getByRole('button', { name: `Actions for ${firstKey}` }).click();
    await page.getByRole('menuitem', { name: 'Move to', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await expect(titlesIn(page, 'Done')).toHaveText(['First']);
    await expect(page.getByText(`${firstKey} moved to Done`)).toBeAttached();
  });

  test('walks through tasks with the arrow keys and opens one', async ({ page }) => {
    const { key, taskKeys } = await createTestProject(page, ['First', 'Second']);
    await page.goto(`/projects/${key}/board`);
    await page.getByRole('link', { name: 'First' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('link', { name: 'Second' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: `Task ${taskKeys[1] ?? ''}` })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('link', { name: 'Second' })).toBeFocused();
  });

  test('changes the priority by dragging to another lane', async ({ page }) => {
    const { key } = await createTestProject(page, ['First', 'Second']);
    await page.goto(`/projects/${key}/board?lanes=priority`);
    await page.getByRole('link', { name: 'First' }).click();
    await page.getByRole('button', { name: 'Priority: Medium' }).click();
    await page.getByRole('option', { name: 'High' }).click();
    await page.keyboard.press('Escape');

    const highToDo = column(page, 'To do').first();
    await expect(highToDo.getByRole('link')).toHaveText(['First']);
    await drag(page, cardOf(page, 'Second'), await centerOf(highToDo));
    await expect(highToDo.getByRole('link')).toHaveCount(2);
  });

  test('puts a task back when the server does not accept the move', async ({ page }) => {
    const { key, taskKeys } = await createTestProject(page, ['First']);
    await page.goto(`/projects/${key}/board`);
    await page.route('**/api/tasks/**', (route) =>
      route.request().method() === 'GET' ? route.continue() : route.abort(),
    );
    await drag(page, cardOf(page, 'First'), await centerOf(column(page, 'In progress')));
    await expect(messages(page)).toContainText(`${taskKeys[0] ?? ''} was not saved`);
    await expect(titlesIn(page, 'To do')).toHaveText(['First']);
  });
});

test('a viewer reads the board but cannot change it', async ({ browser }) => {
  const planner = await browser.newContext({ storageState: signedInAs.planner });
  const { key } = await createTestProject(await planner.newPage(), ['First'], {
    roles: { colleague: 'viewer' },
  });
  await planner.close();

  const viewer = await browser.newContext({ storageState: signedInAs.colleague });
  const page = await viewer.newPage();
  await page.goto(`/projects/${key}/board`);
  await drag(page, cardOf(page, 'First'), await centerOf(column(page, 'In progress')));
  await expect(titlesIn(page, 'To do')).toHaveText(['First']);
  await expect(page.getByRole('button', { name: 'Create task in' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Actions for' }).click();
  await expect(page.getByRole('menuitem', { name: 'Copy link' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Move to' })).toHaveCount(0);
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toHaveCount(0);
  await viewer.close();
});
