/** What a sample project is made of. */
import type { ColorName, StatusCategory, TaskPriority, TaskType } from '@zensuite/contracts';

/** Days are counted from the day the data is created, so there is always something due soon. */
type Schedule = { startsIn?: number; dueIn?: number };

export type SampleTask = Schedule & {
  title: string;
  type?: TaskType;
  status: StatusCategory;
  priority?: TaskPriority;
  assignee?: string;
  points?: number;
  estimateHours?: number;
  label?: string;
  component?: string;
  milestone?: string;
  description?: string;
  checklist?: string[];
  comments?: { author: string; text: string }[];
  children?: SampleTask[];
};

export type SampleProject = {
  key: string;
  name: string;
  description: string;
  color: ColorName;
  client?: string;
  lead: string;
  contributors: string[];
  viewers: string[];
  labels: { name: string; color: ColorName }[];
  components: string[];
  milestones: { name: string; dueIn: number }[];
  tasks: SampleTask[];
};
