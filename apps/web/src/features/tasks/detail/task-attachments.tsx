/** Files of a task: added by dropping or choosing them, opened with a click. */
import clsx from 'clsx';
import { File as FileIcon, FileImage, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { attachmentTypes, type Attachment, type TaskDetail } from '@zensuite/contracts';
import { Button, IconButton, iconSize } from '@zensuite/ui';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { formatFileSize } from './format-file-size.ts';
import { RemoveFileDialog } from './remove-file-dialog.tsx';
import { SectionTitle } from './section-title.tsx';
import { useRemoveAttachment } from './task-parts-api.ts';
import { useUploadFiles } from './upload-files.ts';
import { useFileDrop } from './use-file-drop.ts';

const PREVIEWED_TYPES = 'image/';

type FileRowProps = { taskKey: string; file: Attachment; onRemove?: (() => void) | undefined };

function FileRow({ taskKey, file, onRemove }: FileRowProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const Icon = file.contentType.startsWith(PREVIEWED_TYPES) ? FileImage : FileIcon;
  return (
    <li className="flex min-h-9 items-center gap-2">
      <Icon aria-hidden size={iconSize.small} className="shrink-0 text-ink-muted" />
      <a
        href={`/api/tasks/${taskKey}/attachments/${file.id}/content`}
        target="_blank"
        rel="noreferrer"
        title={file.fileName}
        className="min-w-0 flex-1 truncate hover:underline"
      >
        {file.fileName}
      </a>
      <span
        className="shrink-0 text-sm text-ink-muted tabular-nums"
        title={file.uploadedBy.fullName}
      >
        {formatFileSize(file.size, format.number)}
      </span>
      {onRemove && (
        <IconButton
          label={t('files.delete', { name: file.fileName })}
          icon={<Trash2 aria-hidden size={iconSize.small} />}
          onClick={onRemove}
          className="size-8"
        />
      )}
    </li>
  );
}

export function TaskAttachments({ task, canEdit }: { task: TaskDetail; canEdit: boolean }) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState<Attachment>();
  const uploadFiles = useUploadFiles(task.key);
  const removeAttachment = useRemoveAttachment(task.key);
  const { isDraggedOver, dropHandlers } = useFileDrop(canEdit, addFiles);
  if (!canEdit && task.attachments.length === 0) return null;

  function addFiles(files: FileList | null) {
    if (files && files.length > 0) uploadFiles.mutate([...files]);
  }

  return (
    <section
      {...dropHandlers}
      className={clsx('rounded-md', isDraggedOver && 'outline-2 outline-focus outline-dashed')}
    >
      <SectionTitle
        title={t('tasks.files')}
        action={
          canEdit && (
            <Button
              variant="quiet"
              icon={<Upload aria-hidden size={iconSize.small} />}
              isBusy={uploadFiles.isPending}
              onClick={() => inputRef.current?.click()}
            >
              {t('files.add')}
            </Button>
          )
        }
      />
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={attachmentTypes.join(',')}
        aria-label={t('files.add')}
        onChange={(event) => {
          addFiles(event.target.files);
          // Choosing the same file again must count as a change.
          event.target.value = '';
        }}
      />
      {task.attachments.length === 0 && <p className="text-ink-muted">{t('files.none')}</p>}
      <ul>
        {task.attachments.map((file) => (
          <FileRow
            key={file.id}
            taskKey={task.key}
            file={file}
            onRemove={canEdit ? () => setRemoving(file) : undefined}
          />
        ))}
      </ul>
      {removing && (
        <RemoveFileDialog
          fileName={removing.fileName}
          onRemove={() => removeAttachment.mutate(removing.id)}
          onClose={() => setRemoving(undefined)}
        />
      )}
    </section>
  );
}
