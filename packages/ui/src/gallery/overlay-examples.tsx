/** Gallery examples for dialogs, menus, drawers, tooltips and toasts. */
import { useState } from 'react';
import { Button } from '../components/button.tsx';
import { Dialog, DialogActions } from '../components/dialog.tsx';
import { Drawer } from '../components/drawer.tsx';
import { Menu, MenuItem, MenuLabel, MenuSeparator } from '../components/menu.tsx';
import { useToast } from '../components/toast.tsx';
import { Tooltip } from '../components/tooltip.tsx';
import { GallerySection } from './gallery-section.tsx';

export function OverlayExamples() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const showToast = useToast();
  const closeDialog = () => setIsDialogOpen(false);

  return (
    <GallerySection title="Overlays">
      <Button onClick={() => setIsDialogOpen(true)}>Open dialog</Button>
      <Button onClick={() => setIsDrawerOpen(true)}>Open drawer</Button>
      <Menu trigger={<Button>Open menu</Button>}>
        <MenuLabel>Menu label</MenuLabel>
        <MenuItem onSelect={() => showToast({ text: 'First action chosen' })}>
          First action
        </MenuItem>
        <MenuItem disabled onSelect={() => undefined}>
          Disabled action
        </MenuItem>
        <MenuSeparator />
        <MenuItem tone="danger" onSelect={() => showToast({ text: 'Danger action chosen' })}>
          Danger action
        </MenuItem>
      </Menu>
      <Tooltip label="Explains the button">
        <Button>Hover for tooltip</Button>
      </Tooltip>
      <Button
        onClick={() =>
          showToast({
            text: 'Item removed',
            action: { label: 'Undo', onSelect: () => showToast({ text: 'Item restored' }) },
          })
        }
      >
        Show toast
      </Button>

      {isDialogOpen && (
        <Dialog
          title="Dialog title"
          description="One sentence saying what this is for."
          closeLabel="Close"
          onClose={closeDialog}
        >
          <DialogActions>
            <Button onClick={closeDialog}>Cancel</Button>
            <Button variant="primary" onClick={closeDialog}>
              Save
            </Button>
          </DialogActions>
        </Dialog>
      )}
      <Drawer
        title="Drawer title"
        closeLabel="Close"
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
      >
        <p className="p-4">Drawer content</p>
      </Drawer>
    </GallerySection>
  );
}
