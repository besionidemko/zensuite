/** Makes a file of the report on screen. Small ones download at once, large ones follow later. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  exportFormats,
  type CreateExport,
  type ReportExport,
  type ReportQuery,
} from '@zensuite/contracts';
import { Button, iconSize, Menu, MenuItem, useToast } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { exportsQuery } from '../../api/reports.ts';
import { exportAddress } from './export-address.ts';

export function ExportMenu({ query, isDisabled }: { query: ReportQuery; isDisabled: boolean }) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (body: CreateExport) =>
      fetchData<ReportExport>('/report-exports', { method: 'POST', body }),
    onSuccess: ({ id, status }) => {
      // The answer is a file to keep, so the page stays where it is.
      if (status === 'ready') window.location.assign(exportAddress(id));
      else showToast({ text: t('reports.exportStarted') });
      return queryClient.invalidateQueries({ queryKey: exportsQuery.queryKey });
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
  });
  return (
    <Menu
      trigger={
        <Button
          variant="primary"
          disabled={isDisabled}
          isBusy={create.isPending}
          icon={<Download aria-hidden size={iconSize.small} />}
        >
          {t('reports.export')}
        </Button>
      }
    >
      {exportFormats.map((format) => (
        <MenuItem key={format} onSelect={() => create.mutate({ format, report: query })}>
          {t(`reports.formats.${format}`)}
        </MenuItem>
      ))}
    </Menu>
  );
}
