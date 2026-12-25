/** Where a project stands, in words. */
import { useTranslation } from 'react-i18next';
import type { ProjectStatus } from '@zensuite/contracts';
import { Badge } from '@zensuite/ui';

const tones = {
  planned: 'neutral',
  active: 'accent',
  on_hold: 'warning',
  completed: 'success',
} as const satisfies Record<ProjectStatus, unknown>;

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const { t } = useTranslation();
  return <Badge tone={tones[status]}>{t(`projects.statuses.${status}`)}</Badge>;
}
