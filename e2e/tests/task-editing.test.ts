/** Creates a task and works on everything inside it: fields, text, discussion and files. */
import { expect, test, type Page } from '@playwright/test';
import { people, signedInAs } from './people.ts';
import { createTestProject, messages, titlesIn } from './test-project.ts';

const panelOf = (page: Page) => page.getByRole('dialog', { name: /^Task T/ });

/** Opens the only task of a new project. */
async function openNewTask(page: Page, options?: Parameters<typeof createTestProject>[2]) {
  const project = await createTestProject(page, ['A task'], options);
  await page.goto(`/projects/${project.key}/board`);
  await page.getByRole('link', { name: 'A task' }).click();
  await expect(panelOf(page)).toBeVisible();
  return { panel: panelOf(page), taskKey: project.taskKeys[0] ?? '' };
}

test.describe('planner', () => {
  test.use({ storageState: signedInAs.planner });

  test('creates a task with a shortcut and does not lose what was typed', async ({ page }) => {
    const { key } = await createTestProject(page, ['A task']);
    await page.goto(`/projects/${key}/board`);
    await expect(titlesIn(page, 'To do')).toHaveCount(1);

    await page.keyboard.press('c');
    const title = page.getByRole('textbox', { name: 'Title' });
    await title.fill('Half a thought');
    await page.keyboard.press('Escape');
    await expect(title).toHaveCount(0);

    await page.reload();
    await page.getByRole('button', { name: 'Create task', exact: true }).click();
    await expect(title).toHaveValue('Half a thought');
    await title.fill('A whole thought');
    await page.getByRole('dialog').getByRole('button', { name: 'Assignee' }).click();
    await page.getByRole('option', { name: people.planner }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Create task' }).click();
    await expect(titlesIn(page, 'To do')).toHaveText(['A whole thought', 'A task']);

    await messages(page).getByRole('button', { name: 'Open' }).click();
    await expect(panelOf(page).getByRole('button', { name: 'Assignee: Besnik' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('c');
    await expect(title).toHaveValue('');
  });

  test('changes fields in place and keeps them', async ({ page }) => {
    const { panel, taskKey } = await openNewTask(page);
    await panel.getByRole('textbox', { name: 'Title' }).fill('A better title');
    await page.keyboard.press('Enter');
    await panel.getByRole('textbox', { name: 'Estimate' }).fill('90m');
    await page.keyboard.press('Enter');
    await expect(panel.getByRole('textbox', { name: 'Estimate' })).toHaveValue('1h 30m');
    await panel.getByRole('button', { name: 'Status: To do' }).click();
    await page.getByRole('option', { name: 'In review' }).click();
    await expect(titlesIn(page, 'In review')).toHaveText(['A better title']);

    await page.waitForLoadState('networkidle');
    await page.goto(`/tasks/${taskKey}`);
    await expect(page.getByRole('textbox', { name: 'Title' })).toHaveValue('A better title');
    await expect(page.getByRole('textbox', { name: 'Estimate' })).toHaveValue('1h 30m');
    await page.getByText('Activity', { exact: true }).click();
    await expect(page.getByText('changed status from To do to In review')).toBeVisible();
  });

  test('refuses an estimate it does not understand and keeps the old one', async ({ page }) => {
    const { panel } = await openNewTask(page);
    const estimate = panel.getByRole('textbox', { name: 'Estimate' });
    await estimate.fill('soon');
    await page.keyboard.press('Enter');
    await expect(estimate).toHaveAttribute('aria-invalid', 'true');
    await page.keyboard.press('Escape');
    await expect(estimate).toHaveValue('');
    await expect(panel).toBeVisible();
  });

  test('writes a description with formatting', async ({ page }) => {
    const { panel } = await openNewTask(page);
    await panel.getByRole('button', { name: 'Edit' }).click();
    const editor = panel.getByRole('textbox', { name: 'Description' });
    await editor.pressSequentially('Steps to follow');
    await page.keyboard.press('ControlOrMeta+a');
    await panel.getByRole('button', { name: 'Bold' }).click();
    await page.keyboard.press('ControlOrMeta+Enter');
    await expect(editor).toHaveCount(0);
    await expect(panel.locator('strong')).toHaveText('Steps to follow');
  });

  test('works through a checklist', async ({ page }) => {
    const { panel } = await openNewTask(page);
    const newStep = panel.getByRole('textbox', { name: 'Add step' });
    for (const step of ['Write it', 'Test it']) {
      await newStep.fill(step);
      await page.keyboard.press('Enter');
      await expect(panel.getByRole('checkbox', { name: step })).toBeVisible();
    }
    await panel.getByRole('checkbox', { name: 'Write it' }).check();
    await expect(page.getByRole('article').getByText('1/2')).toBeVisible();
  });

  test('adds a file, opens it and deletes it for good', async ({ page }) => {
    const { panel } = await openNewTask(page);
    const content = 'Notes from the meeting';
    await panel.locator('input[type=file]').setInputFiles([
      { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from(content) },
      { name: 'setup.exe', mimeType: 'application/x-msdownload', buffer: Buffer.from('MZ') },
    ]);
    const file = panel.getByRole('link', { name: 'notes.txt' });
    await expect(file).toBeVisible();
    await expect(messages(page)).toContainText('setup.exe was not added');

    const answer = await page.request.get((await file.getAttribute('href')) ?? '');
    expect(await answer.text()).toBe(content);

    await panel.getByRole('button', { name: 'Delete notes.txt' }).click();
    await page
      .getByRole('dialog', { name: 'Delete notes.txt?' })
      .getByText('Delete')
      .last()
      .click();
    await expect(file).toHaveCount(0);
  });

  test('mentions a colleague, who hears about it at once', async ({ page, browser }) => {
    const theirBrowser = await browser.newContext({ storageState: signedInAs.colleague });
    const theirPage = await theirBrowser.newPage();
    const { panel, taskKey } = await openNewTask(page, { roles: { colleague: 'contributor' } });
    const isListening = theirPage.waitForEvent('websocket');
    await theirPage.goto('/people');
    await isListening;

    await panel.getByRole('button', { name: 'Write a comment' }).click();
    const editor = panel.getByRole('textbox', { name: 'Write a comment' });
    await editor.pressSequentially('Please look, @ana');
    await expect(panel.getByRole('option', { name: people.colleague })).toBeVisible();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ControlOrMeta+Enter');
    const comments = panel.getByRole('list', { name: 'Comments' });
    await expect(comments).toContainText(`Please look, @${people.colleague}`);

    await theirPage.getByRole('button', { name: /^Notifications, [1-9]/ }).click();
    await theirPage.getByRole('link', { name: `mentioned you in ${taskKey}` }).click();
    await expect(panelOf(theirPage).getByText('Please look')).toBeVisible();
    await theirBrowser.close();
  });
});
