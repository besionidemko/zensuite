/** Badges for a person's roles and for whether the account has access. */
import { useTranslation } from 'react-i18next';
import type { ManagedUser } from '@zensuite/contracts';
import { Badge } from '@zensuite/ui';

export function RoleBadges({ roles }: Pick<ManagedUser, 'roles'>) {
  const { t } = useTranslation();
  if (roles.length === 0) return <Badge>{t('roles.member')}</Badge>;
  return (
    <span className="flex flex-wrap gap-1">
      {roles.map((role) => (
        <Badge key={role} tone="accent">
          {t(`roles.${role}`)}
        </Badge>
      ))}
    </span>
  );
}

export function StatusBadge({ status }: Pick<ManagedUser, 'status'>) {
  const { t } = useTranslation();
  return <Badge tone={status === 'active' ? 'success' : 'warning'}>{t(`users.${status}`)}</Badge>;
}
