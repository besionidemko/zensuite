/** Dialog for choosing a person's roles, explaining what each one allows. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { elevatedRoles, type ElevatedRole, type ManagedUser } from '@zensuite/contracts';
import { Button, Checkbox, Dialog, DialogActions, Notice, useToast } from '@zensuite/ui';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { useChangeRoles } from './users-api.ts';

type RolesDialogProps = { user: ManagedUser; onClose: () => void };

export function RolesDialog({ user, onClose }: RolesDialogProps) {
  const { t } = useTranslation();
  const showToast = useToast();
  const changeRoles = useChangeRoles();
  const [roles, setRoles] = useState<ElevatedRole[]>(user.roles);
  const names = { name: user.fullName };

  const showFailure = (error: Error) =>
    showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });

  async function save() {
    const changed = await changeRoles.mutateAsync({ ...user, roles });
    onClose();
    showToast({
      text: t('users.rolesSaved', names),
      action: {
        label: t('common.undo'),
        onSelect: () =>
          changeRoles.mutate({ ...changed, roles: user.roles }, { onError: showFailure }),
      },
    });
  }

  function toggle(role: ElevatedRole, isChosen: boolean) {
    setRoles(isChosen ? [...roles, role] : roles.filter((chosen) => chosen !== role));
  }

  return (
    <Dialog
      title={t('users.rolesDialogTitle', names)}
      description={t('users.rolesDialogDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          // The mutation keeps the error, which is shown below.
          save().catch(() => undefined);
        }}
      >
        <div className="flex flex-col gap-1">
          {elevatedRoles.map((role) => (
            <Checkbox
              key={role}
              label={t(`roles.${role}`)}
              description={t(`users.${role}Description`)}
              checked={roles.includes(role)}
              onCheckedChange={(isChosen) => toggle(role, isChosen)}
            />
          ))}
        </div>
        {changeRoles.error && (
          <Notice tone="danger">{t(`errors.${apiErrorCodeOf(changeRoles.error)}`)}</Notice>
        )}
        <DialogActions>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" isBusy={changeRoles.isPending}>
            {t('common.save')}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
