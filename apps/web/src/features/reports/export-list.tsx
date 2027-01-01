/** The person's exports of the last days. */
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EXPORT_KEPT_DAYS, type ExportStatus, type ReportExport } from '@zensuite/contracts';
import { Badge, iconButtonClasses, iconSize } from '@zensuite/ui';
import { exportsQuery } from '../../api/reports.ts';
import { PageError } from '../../components/page-error.tsx';
import { useFormatters } from '../../i18n/use-formatters.ts';
import { exportAddress } from './export-address.ts';

const tones = {
  waiting: 'accent',
  ready: 'success',
  failed: 'danger',
} as const satisfies Record<ExportStatus, string>;

function ExportLine({ file }: { file: ReportExport }) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { id, format: type, report, status, createdAt } = file;
  const name = t('reports.exportName', {
    report: t(`reports.kinds.${report.kind}`),
    from: format.shortDay(report.from),
    to: format.day(report.to),
  });
  return (
    <li className="flex min-h-row flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-1.5">
      <span className="min-w-0 flex-1">{name}</span>
      <span className="text-sm text-ink-muted uppercase">{type}</span>
      <Badge tone={tones[status]}>{t(`reports.exportStatuses.${status}`)}</Badge>
      <span className="text-sm text-ink-muted">{format.timeAgo(createdAt)}</span>
      <span className="size-control">
        {status === 'ready' && (
          <a
            href={exportAddress(id)}
            aria-label={t('reports.download', { name: `${name}, ${type.toUpperCase()}` })}
            className={iconButtonClasses()}
          >
            <Download aria-hidden size={iconSize.small} />
          </a>
        )}
      </span>
    </li>
  );
}

export function ExportList() {
  const { t } = useTranslation();
  const { data: files, error, refetch } = useQuery(exportsQuery);
  if (error && !files) return <PageError error={error} reset={() => void refetch()} />;
  if (!files || files.length === 0) return null;
  return (
    <section className="pt-10">
      <h2 className="text-lg font-semibold">{t('reports.exports')}</h2>
      <p className="pb-2 text-ink-muted">{t('reports.exportsHelp', { days: EXPORT_KEPT_DAYS })}</p>
      <ul aria-label={t('reports.exports')} className="border-t border-line">
        {files.map((file) => (
          <ExportLine key={file.id} file={file} />
        ))}
      </ul>
    </section>
  );
}
