/** Sets up translations. Each language is downloaded only when someone uses it. */
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { locales, type Locale } from '@zensuite/contracts';
import { oneOf } from '../one-of.ts';
import type english from './en.json';

const LOCALE_STORAGE_KEY = 'zensuite.locale';
const NAMESPACE = 'translation';

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof english };
  }
}

const languageLoaders: Record<Locale, () => Promise<{ default: typeof english }>> = {
  en: () => import('./en.json'),
  sq: () => import('./sq.json'),
};

function initialLocale(): Locale {
  const remembered = oneOf(locales, localStorage.getItem(LOCALE_STORAGE_KEY));
  return remembered ?? (navigator.language.startsWith('sq') ? 'sq' : 'en');
}

export async function changeLanguage(locale: Locale) {
  if (!i18next.hasResourceBundle(locale, NAMESPACE)) {
    const { default: texts } = await languageLoaders[locale]();
    i18next.addResourceBundle(locale, NAMESPACE, texts);
  }
  await i18next.changeLanguage(locale);
  document.documentElement.lang = locale;
  localStorage.setItem(LOCALE_STORAGE_KEY, locale);
}

export async function startTranslations() {
  await i18next.use(initReactI18next).init({
    resources: {},
    // React already escapes every value it renders.
    interpolation: { escapeValue: false },
  });
  await changeLanguage(initialLocale());
}
