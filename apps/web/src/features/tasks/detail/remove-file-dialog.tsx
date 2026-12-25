/** Asks before a file is deleted, because that cannot be undone. */
import { useTranslation } from 'react-i18next';
import { Button, Dialog, DialogActions } from '@zensuite/ui';

type RemoveFileDialogProps = { fileName: string; onRemove: () => void; onClose: () => void };

export function RemoveFileDialog({ fileName, onRemove, onClose }: RemoveFileDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      title={t('files.deleteTitle', { name: fileName })}
      description={t('files.deleteDescription')}
      closeLabel={t('common.close')}
      onClose={onClose}
    >
      <DialogActions>
        <Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button
          variant="danger"
          onClick={() => {
            onRemove();
            onClose();
          }}
        >
          {t('common.delete')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
