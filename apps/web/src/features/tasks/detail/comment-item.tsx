/** One comment, which its author can edit and delete. */
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Comment, PersonReference } from '@zensuite/contracts';
import { Avatar, Button, IconButton, iconSize, Menu, MenuItem } from '@zensuite/ui';
import { useCurrentUser } from '../../../api/current-user.ts';
import { useFormatters } from '../../../i18n/use-formatters.ts';
import { useDraft } from '../../../use-draft.ts';
import { LazyEditor } from '../editor/lazy-editor.tsx';
import { RichText } from '../editor/rich-text.tsx';
import { CommentReactions } from './comment-reactions.tsx';
import type { CommentActions } from './comments-api.ts';

type CommentItemProps = {
  comment: Comment;
  people: readonly PersonReference[];
  actions: CommentActions;
};

function CommentEditor({
  comment,
  people,
  actions,
  onClose,
}: CommentItemProps & { onClose: () => void }) {
  const { t } = useTranslation();
  const [draft, saveDraft] = useDraft(`comment-edit:${comment.id}`);

  function close() {
    saveDraft(undefined);
    onClose();
  }

  function save() {
    if (!draft || draft === comment.body) close();
    else actions.edit.mutate({ id: comment.id, body: draft }, { onSuccess: close });
  }

  return (
    <div className="flex flex-col gap-2 pt-1">
      <LazyEditor
        autoFocus
        label={t('comments.edit')}
        initialHtml={draft ?? comment.body}
        placeholder={t('comments.placeholder')}
        people={people}
        onChange={saveDraft}
        onSubmit={save}
      />
      <div className="flex gap-2">
        <Button variant="primary" isBusy={actions.edit.isPending} onClick={save}>
          {t('common.save')}
        </Button>
        <Button onClick={close}>{t('common.cancel')}</Button>
      </div>
    </div>
  );
}

export function CommentItem({ comment, people, actions }: CommentItemProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const isOwn = useCurrentUser().id === comment.author.id;
  const [isEditing, setIsEditing] = useState(false);

  return (
    <li className="flex gap-3">
      <Avatar fullName={comment.author.fullName} />
      <article className="flex min-w-0 flex-1 flex-col gap-1">
        <header className="flex min-h-8 items-center gap-2">
          <span className="truncate font-medium">{comment.author.fullName}</span>
          <time
            dateTime={comment.createdAt}
            title={format.dateTime(comment.createdAt)}
            className="shrink-0 text-sm text-ink-muted"
          >
            {format.timeAgo(comment.createdAt)}
            {comment.editedAt && ` · ${t('comments.edited')}`}
          </time>
          {isOwn && !isEditing && (
            <div className="ml-auto">
              <Menu
                trigger={
                  <IconButton
                    label={t('comments.actions')}
                    icon={<Ellipsis aria-hidden size={iconSize.small} />}
                    className="size-8"
                  />
                }
              >
                <MenuItem
                  icon={<Pencil aria-hidden size={iconSize.small} />}
                  onSelect={() => setIsEditing(true)}
                >
                  {t('common.edit')}
                </MenuItem>
                <MenuItem
                  tone="danger"
                  icon={<Trash2 aria-hidden size={iconSize.small} />}
                  onSelect={() => actions.remove.mutate(comment.id)}
                >
                  {t('common.delete')}
                </MenuItem>
              </Menu>
            </div>
          )}
        </header>
        {isEditing ? (
          <CommentEditor
            comment={comment}
            people={people}
            actions={actions}
            onClose={() => setIsEditing(false)}
          />
        ) : (
          <>
            <RichText html={comment.body} />
            <CommentReactions
              reactions={comment.reactions}
              onReact={(name, isOn) => actions.react.mutate({ id: comment.id, name, isOn })}
            />
          </>
        )}
      </article>
    </li>
  );
}
