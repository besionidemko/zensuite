/** Sends files straight to storage and then tells the API that they arrived. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  attachmentTypes,
  MAXIMUM_ATTACHMENT_BYTES,
  type AttachmentUpload,
} from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../../api/api-client.ts';
import { ApiError, apiErrorCodeOf } from '../../../api/api-error.ts';
import { oneOf } from '../../../one-of.ts';
import { taskKeyOf } from '../data/task-queries.ts';

async function sendToStorage({ url, headers }: AttachmentUpload, file: File) {
  const response = await fetch(url, { method: 'PUT', headers, body: file }).catch(() => undefined);
  if (!response?.ok) throw new ApiError('upload_incomplete', 'Storage did not accept the file.');
}

export function useUploadFiles(taskKey: string) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const path = `/tasks/${taskKey}/attachments`;
  const showProblem = (text: string) => showToast({ tone: 'danger', text });

  async function upload(file: File) {
    const name = file.name;
    const contentType = oneOf(attachmentTypes, file.type);
    if (!contentType) {
      showProblem(t('files.wrongType', { name }));
      return;
    }
    if (file.size > MAXIMUM_ATTACHMENT_BYTES) {
      showProblem(t('files.tooLarge', { name }));
      return;
    }
    if (file.size === 0) {
      showProblem(t('files.empty', { name }));
      return;
    }
    try {
      const target = await fetchData<AttachmentUpload>(path, {
        method: 'POST',
        body: { fileName: name, contentType, size: file.size },
      });
      await sendToStorage(target, file);
      await sendCommand(`${path}/${target.id}/complete`, { method: 'POST' });
    } catch (error) {
      showProblem(t('files.failed', { name, reason: t(`errors.${apiErrorCodeOf(error)}`) }));
    }
  }

  return useMutation({
    // One file that fails does not stop the others.
    mutationFn: (files: File[]) => Promise.all(files.map(upload)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: taskKeyOf(taskKey) }),
  });
}
