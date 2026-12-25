/** Navigation beside the page on larger screens. Remembers whether it is collapsed. */
import clsx from 'clsx';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, iconSize } from '@zensuite/ui';
import { Navigation } from './navigation.tsx';

const STORAGE_KEY = 'zensuite.sidebar-collapsed';

export function Sidebar() {
  const { t } = useTranslation();
  const [isCollapsed, setIsCollapsed] = useState(
    () => localStorage.getItem(STORAGE_KEY) === 'true',
  );
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  function toggle() {
    localStorage.setItem(STORAGE_KEY, String(!isCollapsed));
    setIsCollapsed(!isCollapsed);
  }

  return (
    <aside
      className={clsx(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface-raised md:flex',
        isCollapsed ? 'w-14' : 'w-60',
      )}
    >
      <div className="flex h-14 items-center justify-between pr-2 pl-4">
        {!isCollapsed && <span className="text-lg font-semibold">ZenSuite</span>}
        <IconButton
          label={t(isCollapsed ? 'shell.expandSidebar' : 'shell.collapseSidebar')}
          icon={<ToggleIcon aria-hidden size={iconSize.medium} />}
          onClick={toggle}
          aria-expanded={!isCollapsed}
          className={clsx(isCollapsed && '-ml-1.5')}
        />
      </div>
      <Navigation isCollapsed={isCollapsed} />
    </aside>
  );
}
