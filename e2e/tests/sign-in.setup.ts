/** Signs in the people that several tests share, once. */
import { expect, test } from '@playwright/test';
import { people, signedInAs, signIn } from './people.ts';

for (const person of ['administrator', 'member', 'lead', 'planner', 'colleague'] as const) {
  test(`sign in as ${person}`, async ({ page }) => {
    await signIn(page, people[person]);
    await expect(page.getByRole('heading', { name: 'People' })).toBeVisible();
    await page.context().storageState({ path: signedInAs[person] });
  });
}
