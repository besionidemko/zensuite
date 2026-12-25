/** Links to every area the person can use; shows only icons when the sidebar is collapsed. */
import { Link } from '@tanstack/react-router';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import { iconSize, Tooltip } from '@zensuite/ui';
import { useCurrentUser } from '../api/current-user.ts';
import { navigationFor, type NavigationItem } from './navigation-items.ts';

type NavigationProps = { isCollapsed?: boolean; onNavigate?: () => void };

function NavigationLink({
  item,
  isCollapsed = false,
  onNavigate,
}: NavigationProps & { item: NavigationItem }) {
  const { t } = useTranslation();
  const label = t(`navigation.${item.labelKey}`);
  const link = (
    <Link
      to={item.to}
      // Home is the start of every address, so only an exact match counts for it.
      activeOptions={{ exact: item.to === '/', includeSearch: false }}
      {...(onNavigate && { onClick: onNavigate })}
      {...(isCollapsed && { 'aria-label': label })}
      className={clsx(
        'flex h-control items-center gap-3 rounded-md px-2.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink',
        'aria-[current=page]:bg-surface-selected aria-[current=page]:font-medium aria-[current=page]:text-accent-ink',
      )}
    >
      <item.icon aria-hidden size={iconSize.medium} className="shrink-0" />
      {!isCollapsed && <span className="truncate">{label}</span>}
    </Link>
  );
  return isCollapsed ? (
    <Tooltip label={label} side="right">
      {link}
    </Tooltip>
  ) : (
    link
  );
}

export function Navigation({ isCollapsed = false, ...linkProps }: NavigationProps) {
  const { t } = useTranslation();
  const { work, settings } = navigationFor(useCurrentUser().capabilities);

  return (
    <nav
      aria-label={t('shell.mainNavigation')}
      className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2"
    >
      {work.map((item) => (
        <NavigationLink key={item.to} item={item} isCollapsed={isCollapsed} {...linkProps} />
      ))}
      {isCollapsed ? (
        <hr className="my-2 border-line" />
      ) : (
        <h2 className="px-2.5 pt-5 pb-1 text-xs font-medium text-ink-muted">
          {t('navigation.settings')}
        </h2>
      )}
      {settings.map((item) => (
        <NavigationLink key={item.to} item={item} isCollapsed={isCollapsed} {...linkProps} />
      ))}
    </nav>
  );
}
