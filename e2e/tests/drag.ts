/** Drags with real mouse movements, the way people do. */
import type { Locator, Page } from '@playwright/test';

export const DRAG_STEPS = 12;

export async function centerOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('The target of a drag is not on screen');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export async function drag(page: Page, from: Locator, to: { x: number; y: number }) {
  const start = await centerOf(from);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: DRAG_STEPS });
  await page.mouse.up();
}
