/** Actions an administrator can take on one account. */
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ManagedUser } from '@zensuite/contracts';
import { Button, iconSize, Menu, MenuItem, MenuSeparator, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { EndSessionsDialog } from './end-sessions-dialog.tsx';
import { RolesDialog } from './roles-dialog.tsx';
import { useChangeStatus } from './users-api.ts';

export function UserActions({ user }: { user: ManagedUser }) {
  const { t } = useTranslation();
  const showToast = useToast();
  const changeStatus = useChangeStatus();
  const [openDialog, setOpenDialog] = useState<'roles' | 'sessions'>();
  const closeDialog = () => setOpenDialog(undefined);
  const names = { name: user.fullName };
  const isActive = user.status === 'active';

  const showFailure = (error: Error) =>
    showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });

  function toggleStatus() {
    changeStatus.mutate(
      { ...user, status: isActive ? 'deactivated' : 'active' },
      {
        onError: showFailure,
        onSuccess: (changed) =>
          showToast({
            text: t(isActive ? 'users.deactivatedToast' : 'users.reactivatedToast', names),
            action: {
              label: t('common.undo'),
              onSelect: () =>
                changeStatus.mutate({ ...changed, status: user.status }, { onError: showFailure }),
            },
          }),
      },
    );
  }

  return (
    <>
      <Menu
        trigger={
          <Button
            variant="quiet"
            aria-label={t('users.openActions', names)}
            className="w-control px-0"
          >
            <Ellipsis aria-hidden size={iconSize.medium} />
          </Button>
        }
      >
        <MenuItem onSelect={() => setOpenDialog('roles')}>{t('users.changeRoles')}</MenuItem>
        {isActive && (
          <MenuItem onSelect={() => setOpenDialog('sessions')}>{t('users.endSessions')}</MenuItem>
        )}
        <MenuSeparator />
        <MenuItem tone={isActive ? 'danger' : 'neutral'} onSelect={toggleStatus}>
          {t(isActive ? 'users.deactivate' : 'users.reactivate')}
        </MenuItem>
      </Menu>
      {openDialog === 'roles' && <RolesDialog user={user} onClose={closeDialog} />}
      {openDialog === 'sessions' && <EndSessionsDialog user={user} onClose={closeDialog} />}
    </>
  );
}
