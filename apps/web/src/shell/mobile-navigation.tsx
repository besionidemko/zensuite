/** Button and drawer that hold the navigation on phones. */
import { Menu as MenuIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Drawer, IconButton, iconSize } from '@zensuite/ui';
import { Navigation } from './navigation.tsx';

export function MobileNavigation() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex items-center gap-1 md:hidden">
      <IconButton
        label={t('shell.openNavigation')}
        icon={<MenuIcon aria-hidden size={iconSize.medium} />}
        onClick={() => setIsOpen(true)}
      />
      <span className="hidden text-lg font-semibold sm:inline">ZenSuite</span>
      {isOpen && (
        <Drawer title="ZenSuite" closeLabel={t('common.close')} onClose={() => setIsOpen(false)}>
          <Navigation onNavigate={() => setIsOpen(false)} />
        </Drawer>
      )}
    </div>
  );
}
