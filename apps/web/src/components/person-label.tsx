/** A person's avatar, name and email, shortened gracefully when space is tight. */
import type { ReactNode } from 'react';
import { Avatar } from '@zensuite/ui';

type PersonLabelProps = {
  fullName: string;
  email: string;
  /** Shown next to the name. */
  badge?: ReactNode;
  /** Extra lines shown only on phones, where table columns are hidden. */
  phoneDetails?: ReactNode;
};

export function PersonLabel({ fullName, email, badge, phoneDetails }: PersonLabelProps) {
  return (
    <div className="flex items-center gap-3">
      <Avatar fullName={fullName} />
      <div className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium" title={fullName}>
            {fullName}
          </span>
          {badge}
        </span>
        <span className="truncate text-sm text-ink-muted" title={email}>
          {email}
        </span>
        {phoneDetails && <div className="pt-1 text-sm md:hidden">{phoneDetails}</div>}
      </div>
    </div>
  );
}
