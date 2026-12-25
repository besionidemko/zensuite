/** Sets up a project, and finds the way around with the command palette. */
import { randomInt } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { people, signedInAs } from './people.ts';
import { createTestProject, messages } from './test-project.ts';

const PAST_LAST_NUMBER = 1_000_000;

test.describe('planner', () => {
  test.use({ storageState: signedInAs.planner });

  test('creates a project and adds its first task', async ({ page }) => {
    const key = `N${String(randomInt(PAST_LAST_NUMBER))}`;
    await page.goto('/projects');
    await page.getByRole('button', { name: 'Create project' }).click();
    await page.getByRole('textbox', { name: 'Name' }).fill('Client Portal');
    await expect(page.getByRole('textbox', { name: 'Key' })).toHaveValue('CP');
    await page.getByRole('textbox', { name: 'Key' }).fill(key);
    await page.getByRole('dialog').getByRole('button', { name: 'Create project' }).click();

    await expect(page).toHaveURL(new RegExp(`/projects/${key}/board`));
    await expect(page.getByRole('heading', { name: 'Client Portal' })).toBeVisible();
    await expect(page.getByText('No tasks yet')).toBeVisible();
    await page.getByRole('main').getByRole('button', { name: 'Create task' }).last().click();
    await page.getByRole('textbox', { name: 'Title' }).fill('The first task');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('link', { name: 'The first task' })).toBeVisible();
  });

  test('adds a person and a status, and finds both on the board', async ({ page }) => {
    const { key } = await createTestProject(page, ['A task']);
    await page.goto(`/projects/${key}/settings`);
    await page.getByRole('button', { name: 'Add member' }).click();
    await page.getByRole('combobox', { name: 'Add member' }).fill('ana');
    await page.getByRole('option', { name: people.colleague }).click();
    await expect(page.getByRole('combobox', { name: `Role of ${people.colleague}` })).toBeVisible();

    const workflow = page.getByRole('group', { name: 'Workflow' });
    await page.getByRole('button', { name: 'Add status' }).click();
    await workflow.getByRole('textbox', { name: 'Name' }).last().fill('Waiting for client');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(messages(page)).toContainText('Settings saved');

    await page.getByRole('link', { name: 'Board' }).click();
    await expect(page.getByRole('heading', { name: 'Waiting for client' })).toBeVisible();
    await page.getByRole('button', { name: 'Assignee' }).click();
    await expect(page.getByRole('option', { name: people.colleague })).toBeVisible();
  });

  test('jumps to a task and a page from the keyboard', async ({ page }) => {
    const { key } = await createTestProject(page, [`Look at the harbour`]);
    await page.goto('/my-work');
    await expect(page.getByRole('heading', { name: 'My Work' })).toBeVisible();
    const input = page.getByRole('combobox', { name: 'Search and commands' });

    await page.keyboard.press('ControlOrMeta+k');
    await input.fill(`${key}-1`);
    await expect(page.getByRole('option', { name: 'Look at the harbour' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: `Task ${key}-1` })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/my-work\\?task=${key}-1`));
    await page.keyboard.press('Escape');

    await page.keyboard.press('/');
    await input.fill('preferences');
    await expect(page.getByRole('option', { name: 'Preferences' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/settings\/preferences/);
    await page.keyboard.press('?');
    await expect(page.getByRole('dialog', { name: 'Keyboard shortcuts' })).toBeVisible();
  });
});

test('people outside a project do not see that it exists', async ({ browser }) => {
  const planner = await browser.newContext({ storageState: signedInAs.planner });
  const { key, taskKeys } = await createTestProject(await planner.newPage(), ['A secret plan']);
  await planner.close();

  const outsider = await browser.newContext({ storageState: signedInAs.member });
  const page = await outsider.newPage();
  for (const path of [`/projects/${key}/board`, `/tasks/${taskKeys[0] ?? ''}`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  }
  const answer = await page.request.get('/api/search?text=secret');
  expect(await answer.text()).not.toContain('A secret plan');
  await outsider.close();
});
