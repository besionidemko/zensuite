/** The statuses every new project starts with. Projects can change them afterwards. */
import type { StatusCategory } from '@zensuite/contracts';

export const defaultWorkflow: readonly { name: string; category: StatusCategory }[] = [
  { name: 'Backlog', category: 'backlog' },
  { name: 'To do', category: 'to_do' },
  { name: 'In progress', category: 'in_progress' },
  { name: 'In review', category: 'in_review' },
  { name: 'Done', category: 'done' },
  { name: 'Cancelled', category: 'cancelled' },
];
