/** Describes one screen to look at, and the sizes it is looked at in. */
import type { Page } from '@playwright/test';
import type { signedInAs } from './people.ts';

export const sizes = {
  desktop: { width: 1440, height: 900 },
  phone: { width: 390, height: 844 },
};

export type Screen = {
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
