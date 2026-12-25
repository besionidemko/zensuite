/** Icons for the type, status and priority of a task. Each has a shape of its own, not only a color. */
import clsx from 'clsx';
import {
  BookOpen,
  Bug,
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleDotDashed,
  CircleX,
  Equal,
  Layers,
  Puzzle,
  SquareCheck,
  type LucideIcon,
} from 'lucide-react';
import type { StatusCategory, TaskPriority, TaskType } from '@zensuite/contracts';
import { iconSize } from '@zensuite/ui';

type Look = { icon: LucideIcon; color: string };

const typeLooks: Record<TaskType, Look> = {
  epic: { icon: Layers, color: 'text-name-purple' },
  feature: { icon: Puzzle, color: 'text-name-blue' },
  story: { icon: BookOpen, color: 'text-name-green' },
  task: { icon: SquareCheck, color: 'text-ink-muted' },
  bug: { icon: Bug, color: 'text-danger-ink' },
};

const statusLooks: Record<StatusCategory, Look> = {
  backlog: { icon: CircleDashed, color: 'text-ink-muted' },
  to_do: { icon: Circle, color: 'text-ink-muted' },
  in_progress: { icon: CircleDotDashed, color: 'text-accent-ink' },
  in_review: { icon: CircleDot, color: 'text-warning-ink' },
  done: { icon: CircleCheck, color: 'text-success-ink' },
  cancelled: { icon: CircleX, color: 'text-ink-muted' },
};

const priorityLooks: Record<TaskPriority, Look> = {
  urgent: { icon: ChevronsUp, color: 'text-danger-ink' },
  high: { icon: ChevronUp, color: 'text-warning-ink' },
  medium: { icon: Equal, color: 'text-ink-muted' },
  low: { icon: ChevronDown, color: 'text-ink-muted' },
};

/** Without a label the icon is decorative and its meaning must be written next to it. */
function LabelledIcon({ look, label }: { look: Look; label: string | undefined }) {
  const { icon: Icon, color } = look;
  return (
    <span
      {...(label ? { role: 'img', 'aria-label': label, title: label } : { 'aria-hidden': true })}
      className={clsx('inline-flex shrink-0', color)}
    >
      <Icon aria-hidden size={iconSize.small} />
    </span>
  );
}

export function TypeIcon({ type, label }: { type: TaskType; label?: string }) {
  return <LabelledIcon look={typeLooks[type]} label={label} />;
}

export function StatusIcon({ category, label }: { category: StatusCategory; label?: string }) {
  return <LabelledIcon look={statusLooks[category]} label={label} />;
}

export function PriorityIcon({ priority, label }: { priority: TaskPriority; label?: string }) {
  return <LabelledIcon look={priorityLooks[priority]} label={label} />;
}
