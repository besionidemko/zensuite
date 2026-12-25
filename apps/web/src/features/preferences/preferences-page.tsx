/** Personal settings, saved as soon as they change. */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { densities, themes } from '@zensuite/contracts';
import { Field, SegmentedControl, Select } from '@zensuite/ui';
import { useCurrentUser } from '../../api/current-user.ts';
import { PageHeader } from '../../components/page-header.tsx';
import { OpenSessions } from './open-sessions.tsx';
import { useUpdatePreferences } from './use-update-preferences.ts';

/** Languages are listed in their own language, so people can always find theirs. */
const languages = [
  { value: 'en', label: 'English' },
  { value: 'sq', label: 'Shqip' },
] as const;

/** Browsers leave out UTC, and a saved zone can be missing from this browser's list. */
function timeZoneOptions(current: string) {
  const zones = new Set([...Intl.supportedValuesOf('timeZone'), 'UTC', current]);
  return [...zones].sort().map((zone) => ({ value: zone, label: zone.replaceAll('_', ' ') }));
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t border-line py-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function PreferencesPage() {
  const { t } = useTranslation();
  const { theme, density, locale, timeZone } = useCurrentUser().preferences;
  const { mutate: update } = useUpdatePreferences();

  return (
    <div className="max-w-2xl">
      <PageHeader title={t('preferences.title')} />
      <Section title={t('preferences.display')}>
        <SegmentedControl
          label={t('preferences.theme')}
          value={theme}
          options={themes.map((value) => ({
            value,
            label: t(`preferences.${value}`),
          }))}
          onValueChange={(chosen) => update({ theme: chosen })}
        />
        <SegmentedControl
          label={t('preferences.density')}
          value={density}
          options={densities.map((value) => ({
            value,
            label: t(`preferences.${value}`),
          }))}
          onValueChange={(chosen) => update({ density: chosen })}
        />
      </Section>
      <Section title={t('preferences.region')}>
        <div className="flex max-w-sm flex-col gap-5">
          <Field label={t('preferences.language')}>
            {(control) => (
              <Select
                {...control}
                value={locale}
                options={languages}
                onValueChange={(chosen) => update({ locale: chosen })}
              />
            )}
          </Field>
          <Field label={t('preferences.timeZone')} help={t('preferences.timeZoneHelp')}>
            {(control) => (
              <Select
                {...control}
                value={timeZone}
                options={timeZoneOptions(timeZone)}
                onValueChange={(chosen) => update({ timeZone: chosen })}
              />
            )}
          </Field>
        </div>
      </Section>
      <Section title={t('preferences.sessions')}>
        <OpenSessions />
      </Section>
    </div>
  );
}
