/** Reactions to a comment, and a menu to add one. */
import clsx from 'clsx';
import { Check, Eye, Heart, PartyPopper, SmilePlus, ThumbsUp, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { reactionNames, type Comment, type ReactionName } from '@zensuite/contracts';
import { IconButton, iconSize, Menu, MenuItem, Tooltip } from '@zensuite/ui';
import { useCurrentUser } from '../../../api/current-user.ts';
import { useFormatters } from '../../../i18n/use-formatters.ts';

const icons: Record<ReactionName, LucideIcon> = {
  thumbs_up: ThumbsUp,
  heart: Heart,
  celebrate: PartyPopper,
  eyes: Eye,
  check: Check,
};

type CommentReactionsProps = {
  reactions: Comment['reactions'];
  onReact: (name: ReactionName, isOn: boolean) => void;
};

export function CommentReactions({ reactions, onReact }: CommentReactionsProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { id: userId } = useCurrentUser();
  const isOwn = (name: ReactionName) =>
    reactions.some((one) => one.name === name && one.people.some(({ id }) => id === userId));

  return (
    <div className="flex flex-wrap items-center gap-1">
      {reactions.map(({ name, people }) => {
        const Icon = icons[name];
        const names = format.list(people.map(({ fullName }) => fullName));
        return (
          <Tooltip key={name} label={names}>
            <button
              type="button"
              aria-pressed={isOwn(name)}
              aria-label={t('comments.reactedBy', {
                reaction: t(`comments.reactions.${name}`),
                names,
              })}
              onClick={() => onReact(name, !isOwn(name))}
              className={clsx(
                'inline-flex h-7 items-center gap-1 rounded-full border px-2 text-sm tabular-nums transition-colors pointer-coarse:h-9',
                isOwn(name)
                  ? 'border-accent bg-surface-selected text-accent-ink'
                  : 'border-line text-ink-muted hover:bg-surface-hover',
              )}
            >
              <Icon aria-hidden size={iconSize.small} />
              {people.length}
            </button>
          </Tooltip>
        );
      })}
      <Menu
        trigger={
          <IconButton
            label={t('comments.react')}
            icon={<SmilePlus aria-hidden size={iconSize.small} />}
            className="size-7 pointer-coarse:size-9"
          />
        }
      >
        {reactionNames.map((name) => {
          const Icon = icons[name];
          return (
            <MenuItem
              key={name}
              icon={<Icon aria-hidden size={iconSize.small} />}
              onSelect={() => onReact(name, !isOwn(name))}
            >
              {t(`comments.reactions.${name}`)}
            </MenuItem>
          );
        })}
      </Menu>
    </div>
  );
}
