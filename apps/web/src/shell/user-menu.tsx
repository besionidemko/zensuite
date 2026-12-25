/** Menu of the signed-in person: preferences and sign-out. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { LogOut, SlidersHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, iconSize, Menu, MenuItem, MenuLabel, MenuSeparator, useToast } from '@zensuite/ui';
import { sendCommand } from '../api/api-client.ts';
import { apiErrorCodeOf } from '../api/api-error.ts';
import { useCurrentUser } from '../api/current-user.ts';

export function UserMenu() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const signOut = useMutation({
    mutationFn: () => sendCommand('/me/sign-out', { method: 'POST' }),
    onSuccess: async () => {
      await navigate({ to: '/sign-in' });
      queryClient.clear();
    },
    onError: (error) => showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) }),
  });

  return (
    <Menu
      trigger={
        <button
          type="button"
          aria-label={t('shell.accountMenu', { name: user.fullName })}
          className="flex size-control items-center justify-center rounded-full"
        >
          <Avatar fullName={user.fullName} />
        </button>
      }
    >
      <MenuLabel>
        <span className="block max-w-64 truncate font-medium">{user.fullName}</span>
        <span className="block max-w-64 truncate text-sm text-ink-muted">{user.email}</span>
      </MenuLabel>
      <MenuSeparator />
      <MenuItem
        icon={<SlidersHorizontal aria-hidden size={iconSize.small} />}
        onSelect={() => void navigate({ to: '/settings/preferences' })}
      >
        {t('navigation.preferences')}
      </MenuItem>
      <MenuItem
        icon={<LogOut aria-hidden size={iconSize.small} />}
        onSelect={() => signOut.mutate()}
      >
        {t('shell.signOut')}
      </MenuItem>
    </Menu>
  );
}
