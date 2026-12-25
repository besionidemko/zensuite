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

type Screen = {
  name: string;
  path: string;
  heading: string;
  isPublic?: boolean;
  /** Opens something on top of the page before looking at it. */
  open?: (page: Page) => Promise<void>;
  onlyOn?: keyof typeof sizes;
};

const screens: Screen[] = [
  { name: 'sign-in', path: '/sign-in', heading: 'Sign in to ZenSuite', isPublic: true },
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
  { name: 'components', path: '/components', heading: 'ZenSuite components', isPublic: true },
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
      storageState: screen.isPublic ? undefined : signedInAs.administrator,
    });

    test('is accessible and fits the screen', async ({ page }) => {
      await page.goto(screen.path);
      await screen.open?.(page);
      await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await page.screenshot({ path: join(screenshotDirectory, `${name}.png`) });
      await expectNoSidewaysScrolling(page);
      await expectAccessible(page);
    });
  });
}
