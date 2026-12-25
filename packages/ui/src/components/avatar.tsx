/** Initials of a person. Decorative, because the full name is always written next to it. */
import clsx from 'clsx';

function initialsOf(fullName: string) {
  const words = fullName.trim().split(/\s+/);
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? (words.at(-1)?.charAt(0) ?? '') : '';
  return (first + last).toLocaleUpperCase();
}

type AvatarProps = { fullName: string; size?: 'small' | 'medium' };

export function Avatar({ fullName, size = 'medium' }: AvatarProps) {
  return (
    <span
      aria-hidden
      // Drawn by the stylesheet, so nothing mistakes the initials for the name of a control.
      data-initials={initialsOf(fullName)}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-surface-selected font-medium text-accent-ink before:content-[attr(data-initials)]',
        size === 'small' ? 'size-6 text-xs' : 'size-8 text-sm',
      )}
    />
  );
}
