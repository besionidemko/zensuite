/** Shows that a short action is running. Decorative: the control around it says what is happening. */
import { LoaderCircle } from 'lucide-react';
import { iconSize } from '../icon-size.ts';

export function Spinner() {
  return <LoaderCircle aria-hidden size={iconSize.small} className="animate-spin" />;
}
