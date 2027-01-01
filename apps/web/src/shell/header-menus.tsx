/** Menus of the header. They load just after the page itself, which makes that appear sooner. */
import { NotificationBell } from '../features/notifications/notification-bell.tsx';
import { TimerButton } from '../features/timer/timer-button.tsx';
import { UserMenu } from './user-menu.tsx';

export function HeaderMenus() {
  return (
    <>
      <TimerButton />
      <NotificationBell />
      <UserMenu />
    </>
  );
}
