/** Button for actions. Use one primary button per screen. */
import clsx from 'clsx';
import type { ComponentProps, ReactNode } from 'react';
import { Spinner } from './spinner.tsx';

type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-ink-on-accent hover:bg-accent-hover',
  secondary: 'border border-line-control bg-surface-raised text-ink hover:bg-surface-hover',
  quiet: 'text-ink hover:bg-surface-hover',
  danger: 'bg-danger text-ink-on-accent hover:bg-danger-hover',
};

export function buttonClasses(variant: ButtonVariant = 'secondary', className?: string) {
  return clsx(
    'inline-flex h-control shrink-0 items-center justify-center gap-2 rounded-md px-3 font-medium whitespace-nowrap transition-colors',
    'disabled:pointer-events-none disabled:opacity-50',
    variantClasses[variant],
    className,
  );
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant;
  icon?: ReactNode;
  /** Shows a spinner and blocks repeated clicks while keeping keyboard focus. */
  isBusy?: boolean;
};

export function Button({
  variant,
  icon,
  isBusy = false,
  className,
  children,
  onClick,
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      type="button"
      {...buttonProps}
      aria-busy={isBusy || undefined}
      aria-disabled={isBusy || undefined}
      onClick={(event) => {
        if (isBusy) event.preventDefault();
        else onClick?.(event);
      }}
      className={buttonClasses(variant, className)}
    >
      {isBusy ? <Spinner /> : icon}
      {children}
    </button>
  );
}
