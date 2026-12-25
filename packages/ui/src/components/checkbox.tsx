/** Checkbox with a label and an optional line explaining the choice. */
import { useId } from 'react';

type CheckboxProps = {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
};

export function Checkbox({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: CheckboxProps) {
  const descriptionId = useId();
  return (
    <label className="flex items-start gap-3 rounded-md py-1.5 has-disabled:opacity-50">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={description ? descriptionId : undefined}
        onChange={(event) => onCheckedChange(event.target.checked)}
        className="mt-0.5 size-4 shrink-0 accent-accent"
      />
      <span className="flex flex-col">
        <span className="font-medium">{label}</span>
        {description && (
          <span id={descriptionId} className="text-sm text-ink-muted">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
