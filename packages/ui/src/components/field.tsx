/** Label, help text and error message wired to one form control. */
import { useId, type ReactNode } from 'react';

export type FieldControlProps = {
  id: string;
  'aria-describedby': string | undefined;
  'aria-invalid': true | undefined;
};

type FieldProps = {
  label: string;
  help?: string | undefined;
  error?: string | undefined;
  children: (controlProps: FieldControlProps) => ReactNode;
};

export function Field({ label, help, error, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? help;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-describedby': message ? messageId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {message && (
        <p id={messageId} className={error ? 'text-sm text-danger-ink' : 'text-sm text-ink-muted'}>
          {message}
        </p>
      )}
    </div>
  );
}
