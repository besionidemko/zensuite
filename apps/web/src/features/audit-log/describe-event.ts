/** Turns the stored details of an audit entry into one readable line. */
import type { TFunction } from 'i18next';
import { elevatedRoles, errorCodes, type AuditEvent } from '@zensuite/contracts';
import { oneOf, textOrNothing } from '../../one-of.ts';

type DescribeOptions = { t: TFunction; list: (items: string[]) => string };

function nameRoles(values: AuditEvent['before'], { t, list }: DescribeOptions) {
  const stored = Array.isArray(values?.roles) ? values.roles : [];
  const names = stored.flatMap((value: unknown) => {
    const role = oneOf(elevatedRoles, value);
    return role ? [t(`roles.${role}`)] : [];
  });
  return names.length === 0 ? t('roles.member') : list(names);
}

export function describeEvent(event: AuditEvent, options: DescribeOptions) {
  const { t } = options;
  if (event.action === 'user.roles_changed') {
    return t('audit.rolesFromTo', {
      before: nameRoles(event.before, options),
      after: nameRoles(event.after, options),
    });
  }
  if (event.action === 'sign_in.refused') {
    const code = oneOf(errorCodes, event.after?.code) ?? 'sign_in_failed';
    return t('audit.refusedDetail', {
      email: textOrNothing(event.after?.email) ?? t('audit.unknownPerson'),
      reason: t(`errors.${code}`),
    });
  }
  return undefined;
}
