/** Two people work on the same board and see each other's changes without loading again. */
import { expect, test, type Browser } from '@playwright/test';
import { signedInAs } from './people.ts';
import { column, createTestProject, titlesIn } from './test-project.ts';

/** The promise of the product: a colleague's change is on screen within a second. */
const PROPAGATION_LIMIT = 1000;

async function openForBoth(browser: Browser, titles: string[]) {
  const contexts = await Promise.all(
    [signedInAs.planner, signedInAs.colleague].map((storageState) =>
      browser.newContext({ storageState }),
    ),
  );
  const [planner, colleague] = await Promise.all(contexts.map((context) => context.newPage()));
  if (!planner || !colleague) throw new Error('Both pages are needed');
  const project = await createTestProject(planner, titles, { roles: { colleague: 'contributor' } });

  const isListening = Promise.all(
    [planner, colleague].map((page) =>
      page.waitForEvent('websocket', (socket) => socket.url().endsWith('/api/live')),
    ),
  );
  await Promise.all(
    [planner, colleague].map((page) => page.goto(`/projects/${project.key}/board`)),
  );
  await isListening;
  await Promise.all(
    [planner, colleague].map((page) => expect(titlesIn(page, 'To do')).toHaveText(titles)),
  );
  return { planner, colleague, project, close: () => Promise.all(contexts.map((c) => c.close())) };
}

test('a moved task appears in the other browser within a second', async ({ browser }) => {
  const { planner, colleague, project, close } = await openForBoth(browser, ['First', 'Second']);
  await planner.getByRole('button', { name: `Actions for ${project.taskKeys[0] ?? ''}` }).click();
  await planner.getByRole('menuitem', { name: 'Move to', exact: true }).click();
  await planner.getByRole('menuitem', { name: 'In progress' }).click();
  await expect(titlesIn(colleague, 'In progress')).toHaveText(['First'], {
    timeout: PROPAGATION_LIMIT,
  });
  await close();
});

test('new and deleted tasks follow as well', async ({ browser }) => {
  const { planner, colleague, project, close } = await openForBoth(browser, ['First']);
  await colleague.getByRole('button', { name: 'Create task in Backlog' }).click();
  await colleague.getByRole('textbox', { name: 'Title' }).fill('From a colleague');
  await colleague.getByRole('dialog').getByRole('button', { name: 'Create task' }).click();
  await expect(titlesIn(planner, 'Backlog')).toHaveText(['From a colleague']);

  await planner.getByRole('button', { name: `Actions for ${project.taskKeys[0] ?? ''}` }).click();
  await planner.getByRole('menuitem', { name: 'Delete' }).click();
  await expect(column(colleague, 'To do').getByRole('link')).toHaveCount(0);
  await planner.getByRole('button', { name: 'Undo' }).click();
  await expect(titlesIn(colleague, 'To do')).toHaveText(['First']);
  await close();
});

test('changes to different fields of one task are both kept', async ({ browser }) => {
  const { planner, colleague, close } = await openForBoth(browser, ['Shared task']);
  for (const page of [planner, colleague]) {
    await page.getByRole('link', { name: 'Shared task' }).click();
  }
  await planner.getByRole('button', { name: 'Priority: Medium' }).click();
  await planner.getByRole('option', { name: 'Urgent' }).click();
  await colleague.getByRole('spinbutton', { name: 'Points' }).fill('5');
  await colleague.keyboard.press('Enter');

  for (const page of [planner, colleague]) {
    await expect(page.getByRole('button', { name: 'Priority: Urgent' })).toBeVisible();
    await expect(page.getByRole('spinbutton', { name: 'Points' })).toHaveValue('5');
  }
  await close();
});
