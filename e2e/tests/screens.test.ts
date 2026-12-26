/**
 * Opens every screen in both themes on a desktop and a phone. Checks
 * accessibility and overflow, and saves a screenshot to look at.
 */
import { join } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs } from './people.ts';

const screenshotDirectory = join(import.meta.dirname, '../screenshots');

const sizes = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
};

const signedInFor = ({ as = 'administrator' }: Screen) =>
  as === 'nobody' ? undefined : signedInAs[as];

type Screen = {
  name: string;
  path: string;
  /** Left out where the page behind it is hidden from screen readers. */
  heading?: string;
  /** Nobody is signed in on public pages. */
  as?: keyof typeof signedInAs | 'nobody';
  /** Opens something on top of the page before looking at it. */
  open?: (page: Page) => Promise<void>;
  onlyOn?: keyof typeof sizes;
};

const screens: Screen[] = [
  { name: 'sign-in', path: '/sign-in', heading: 'Sign in to ZenSuite', as: 'nobody' },
  { name: 'home', path: '/', heading: 'Hello, Mira', as: 'lead' },
  { name: 'home-empty', path: '/', heading: 'Hello, Ilir', as: 'administrator' },
  { name: 'my-work', path: '/my-work', heading: 'My Work', as: 'lead' },
  { name: 'projects', path: '/projects', heading: 'Projects', as: 'lead' },
  {
    name: 'projects-no-match',
    path: '/projects?search=nothing-like-this',
    heading: 'Projects',
    as: 'lead',
  },
  { name: 'board', path: '/projects/ZEN/board', heading: 'ZenSuite', as: 'lead' },
  {
    name: 'board-lanes',
    path: '/projects/ZEN/board?lanes=assignee',
    heading: 'ZenSuite',
    as: 'lead',
  },
  {
    name: 'board-no-match',
    path: '/projects/ZEN/board?search=nothing-like-this',
    heading: 'ZenSuite',
    as: 'lead',
  },
  { name: 'list', path: '/projects/ZEN/list?group=status', heading: 'ZenSuite', as: 'lead' },
  { name: 'backlog', path: '/projects/ZEN/backlog', heading: 'ZenSuite', as: 'lead' },
  { name: 'timeline', path: '/projects/ZEN/timeline', heading: 'ZenSuite', as: 'lead' },
  { name: 'calendar', path: '/projects/ZEN/calendar', heading: 'ZenSuite', as: 'lead' },
  {
    name: 'board-sprint',
    path: '/projects/ZEN/board',
    heading: 'Sprint 4',
    as: 'lead',
    open: (page) => page.getByRole('button', { name: 'Active sprint' }).click(),
  },
  { name: 'sprints', path: '/projects/ZEN/sprints', heading: 'Sprint 5', as: 'planner' },
  {
    name: 'sprints-empty',
    path: '/projects/SHOP/sprints',
    heading: 'Adriatic Retail online shop',
    as: 'lead',
  },
  {
    name: 'create-sprint',
    path: '/projects/ZEN/sprints',
    heading: 'Create sprint',
    as: 'planner',
    open: (page) => page.getByRole('button', { name: 'Create sprint' }).click(),
  },
  {
    name: 'close-sprint',
    path: '/projects/ZEN/sprints',
    heading: 'Close Sprint 4?',
    as: 'planner',
    open: (page) => page.getByRole('button', { name: 'Close sprint' }).click(),
  },
  {
    name: 'sprint-charts',
    path: '/projects/ZEN/sprints',
    heading: 'Burndown',
    as: 'lead',
    open: (page) => page.getByRole('link', { name: 'Charts' }).click(),
  },
  {
    name: 'sprints-completed',
    path: '/projects/ZEN/sprints/completed',
    heading: 'Velocity',
    as: 'lead',
  },
  {
    name: 'sprint-report',
    path: '/projects/ZEN/sprints/completed',
    heading: 'Burndown',
    as: 'lead',
    open: (page) => page.getByRole('link', { name: 'Sprint 3' }).click(),
  },
  {
    name: 'project-settings',
    path: '/projects/SHOP/settings',
    heading: 'Adriatic Retail online shop',
    as: 'lead',
  },
  {
    name: 'task-page',
    path: '/tasks/ZEN-2',
    heading: 'See the state of a project on one board',
    as: 'lead',
  },
  {
    name: 'task-panel',
    path: '/projects/ZEN/board?task=ZEN-2',
    heading: 'See the state of a project on one board',
    as: 'lead',
  },
  {
    name: 'project-not-found',
    path: '/projects/NOPE/board',
    heading: 'Page not found',
    as: 'lead',
  },
  {
    name: 'create-task',
    path: '/projects/ZEN/board',
    heading: 'Create task',
    as: 'lead',
    open: async (page) => {
      await page.getByRole('button', { name: 'Create task', exact: true }).click();
      await page.getByRole('textbox', { name: 'Description' }).waitFor();
    },
  },
  {
    name: 'create-project',
    path: '/projects',
    heading: 'Create project',
    as: 'lead',
    open: (page) => page.getByRole('button', { name: 'Create project' }).click(),
  },
  {
    name: 'filters',
    path: '/projects/ZEN/list',
    heading: 'Filters',
    as: 'lead',
    open: (page) => page.getByRole('button', { name: 'All filters' }).click(),
  },
  {
    name: 'command-palette',
    path: '/my-work',
    as: 'lead',
    open: async (page) => {
      await page.getByRole('button', { name: 'Search or jump to' }).click();
      await page.getByRole('combobox').fill('session');
      await page.getByRole('option', { name: 'ZEN-' }).first().waitFor();
    },
  },
  {
    name: 'keyboard-shortcuts',
    path: '/my-work',
    heading: 'Keyboard shortcuts',
    as: 'lead',
    open: async (page) => {
      await page.getByRole('heading', { name: 'My Work' }).waitFor();
      await page.keyboard.press('?');
    },
  },
  { name: 'people', path: '/people', heading: 'People' },
  { name: 'people-empty', path: '/people?search=nobody-has-this-name', heading: 'People' },
  { name: 'preferences', path: '/settings/preferences', heading: 'Preferences' },
  { name: 'accounts', path: '/settings/users', heading: 'Accounts and roles' },
  {
    name: 'roles-dialog',
    path: '/settings/users?search=papadimitriou',
    heading: 'Roles of Alexandros Papadimitriou-Konstantinidis',
    open: async (page) => {
      await page.getByRole('button', { name: 'Actions for' }).click();
      await page.getByRole('menuitem', { name: 'Change roles' }).click();
    },
  },
  {
    name: 'navigation-drawer',
    path: '/people',
    heading: 'Settings',
    open: (page) => page.getByRole('button', { name: 'Open navigation' }).click(),
    onlyOn: 'phone',
  },
  { name: 'audit-log', path: '/settings/audit-log', heading: 'Audit log' },
  { name: 'not-found', path: '/no-such-page', heading: 'Page not found' },
  { name: 'components', path: '/components', heading: 'ZenSuite components', as: 'nobody' },
];

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const summary = violations.map(({ id, nodes }) => ({
    id,
    elements: nodes.map((node) => node.html),
  }));
  expect(summary).toEqual([]);
}

async function expectNoSidewaysScrolling(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

const variants = screens.flatMap((screen) =>
  (['light', 'dark'] as const).flatMap((theme) =>
    (['desktop', 'phone'] as const)
      .filter((size) => !screen.onlyOn || screen.onlyOn === size)
      .map((size) => ({ screen, theme, size, name: `${screen.name}-${size}-${theme}` })),
  ),
);

for (const { screen, theme, size, name } of variants) {
  test.describe(name, () => {
    test.use({
      colorScheme: theme,
      viewport: sizes[size],
      contextOptions: { reducedMotion: 'reduce' },
      storageState: signedInFor(screen),
    });

    test('is accessible and fits the screen', async ({ page }) => {
      await page.goto(screen.path);
      await screen.open?.(page);
      if (screen.heading) {
        await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible();
      }
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: join(screenshotDirectory, `${name}.png`) });
      await expectNoSidewaysScrolling(page);
      await expectAccessible(page);
    });
  });
}
