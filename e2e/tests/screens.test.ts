/**
 * Opens every screen in both themes on a desktop and a phone. Checks
 * accessibility and overflow, and saves a screenshot to look at.
 */
import { join } from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { signedInAs } from './people.ts';
import { screens } from './screen-list.ts';
import { sizes, type Screen } from './screen.ts';

const screenshotDirectory = join(import.meta.dirname, '../screenshots');

const signedInFor = ({ as = 'administrator' }: Screen) =>
  as === 'nobody' ? undefined : signedInAs[as];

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
