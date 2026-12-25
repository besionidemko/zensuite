/** Keeps the page's theme, density and language equal to the person's saved preferences. */
import { useEffect } from 'react';
import type { Preferences } from '@zensuite/contracts';
import { changeLanguage } from '../i18n/index.ts';
import { applyDensity, applyTheme } from './display-preferences.ts';

export function useApplyPreferences({ theme, density, locale }: Preferences) {
  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => applyDensity(density), [density]);
  useEffect(() => void changeLanguage(locale), [locale]);
}
