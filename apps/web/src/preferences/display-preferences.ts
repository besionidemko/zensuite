/** Applies theme and density to the page and remembers the theme for the next visit. */
import type { Density, Theme } from '@zensuite/contracts';

/** Also read by public/theme.js before the app starts. */
const THEME_STORAGE_KEY = 'zensuite.theme';
const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');

/** Returns a function that stops following the system theme. */
export function applyTheme(theme: Theme) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  const apply = () => {
    const isDark = theme === 'dark' || (theme === 'system' && darkModeQuery.matches);
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  };
  apply();
  darkModeQuery.addEventListener('change', apply);
  return () => darkModeQuery.removeEventListener('change', apply);
}

export function applyDensity(density: Density) {
  document.documentElement.dataset.density = density;
}
