/** Menus of the header. They load just after the page itself, which makes that appear sooner. */
import { NotificationBell } from '../features/notifications/notification-bell.tsx';
import { UserMenu } from './user-menu.tsx';

export function HeaderMenus() {
  return (
    <>
      <NotificationBell />
      <UserMenu />
    </>
  );
}
