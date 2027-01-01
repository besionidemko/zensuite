/** Chooses the kind of report, its period, and whose and which time it is about. */
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { reportGroupings, reportKinds, type ReportQuery } from '@zensuite/contracts';
import { Field, Select, TextInput } from '@zensuite/ui';
import { useCurrentUser } from '../../api/current-user.ts';
import { projectsQuery } from '../../api/projects.ts';
import { ownWeekQuery } from '../../api/time.ts';
import { PersonField } from '../../components/person-field.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { startOfWeek } from '../../plan-dates.ts';
import { periodNames, periodsAt, type ReportSearch } from './report-search.ts';

type ReportFiltersProps = {
  query: ReportQuery;
  personName: string | undefined;
  onChange: (changes: ReportSearch) => void;
};
type PartProps = Pick<ReportFiltersProps, 'query' | 'onChange'>;

const ALL = '';

function PeriodFields({ query, onChange }: PartProps) {
  const { t } = useTranslation();
  const today = useFormatters().today();
  // The company decides on which day weeks start, and the current week tells.
  const { data: week } = useQuery(ownWeekQuery());
  const periods = periodsAt(today, week?.weekStart ?? startOfWeek(today));
  const { from, to } = query;
  const chosen = periodNames.find((name) => periods[name].from === from && periods[name].to === to);
  const values = [...periodNames, 'custom'] as const;
  return (
    <>
      <Field label={t('reports.period')}>
        {(control) => (
          <Select
            {...control}
            value={chosen ?? 'custom'}
            options={values.map((value) => ({ value, label: t(`reports.periods.${value}`) }))}
            onValueChange={(name) => {
              if (name !== 'custom') onChange(periods[name]);
            }}
          />
        )}
      </Field>
      {(['from', 'to'] as const).map((end) => (
        <Field key={end} label={t(`reports.${end}`)}>
          {(control) => (
            <TextInput
              {...control}
              type="date"
              value={query[end]}
              onChange={(event) => {
                if (event.target.value) onChange({ from, to, [end]: event.target.value });
              }}
            />
          )}
        </Field>
      ))}
    </>
  );
}

function WorkFields({ query, onChange }: PartProps) {
  const { t } = useTranslation();
  const { data: projects = [] } = useQuery(projectsQuery);
  const clients = [...new Set(projects.flatMap(({ client }) => client ?? []))].sort();
  return (
    <>
      <Field label={t('reports.project')}>
        {(control) => (
          <Select
            {...control}
            value={query.projectKey ?? ALL}
            options={[
              { value: ALL, label: t('reports.allProjects') },
              ...projects.map(({ key, name }) => ({ value: key, label: name })),
            ]}
            onValueChange={(project) => onChange({ project: project || undefined })}
          />
        )}
      </Field>
      {clients.length > 0 && (
        <Field label={t('reports.client')}>
          {(control) => (
            <Select
              {...control}
              value={query.client ?? ALL}
              options={[
                { value: ALL, label: t('reports.allClients') },
                ...clients.map((client) => ({ value: client, label: client })),
              ]}
              onValueChange={(client) => onChange({ client: client || undefined })}
            />
          )}
        </Field>
      )}
    </>
  );
}

/** Members without a team or project of their own only ever see their own time. */
function useSeesOthers() {
  const { id, roles } = useCurrentUser();
  const { data: projects = [] } = useQuery(projectsQuery);
  return roles.some((role) => role !== 'member') || projects.some(({ lead }) => lead.id === id);
}

export function ReportFilters({ query, personName, onChange }: ReportFiltersProps) {
  const { t } = useTranslation();
  const { kind, groupBy, personId } = query;
  const seesOthers = useSeesOthers();
  return (
    <div className="grid grid-cols-2 gap-4 pb-6 md:grid-cols-4">
      <Field label={t('reports.kind')}>
        {(control) => (
          <Select
            {...control}
            value={kind}
            options={reportKinds.map((value) => ({ value, label: t(`reports.kinds.${value}`) }))}
            onValueChange={(value) => onChange({ kind: value })}
          />
        )}
      </Field>
      <PeriodFields query={query} onChange={onChange} />
      {kind === 'time' && (
        <Field label={t('reports.groupBy')}>
          {(control) => (
            <Select
              {...control}
              value={groupBy}
              options={reportGroupings.map((value) => ({
                value,
                label: t(`reports.columns.${value}`),
              }))}
              onValueChange={(value) => onChange({ groupBy: value })}
            />
          )}
        </Field>
      )}
      {kind !== 'hours' && <WorkFields query={query} onChange={onChange} />}
      {seesOthers && (
        <PersonField
          label={t('reports.person')}
          placeholder={t('reports.everyone')}
          person={personId ? { id: personId, fullName: personName ?? personId } : undefined}
          onChange={({ id, fullName }) => onChange({ person: id, personName: fullName })}
          onClear={() => onChange({ person: undefined, personName: undefined })}
        />
      )}
    </div>
  );
}
