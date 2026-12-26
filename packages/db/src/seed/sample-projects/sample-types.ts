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
  sprint?: string;
  /** The day it joined a sprint that was already running. */
  joinedIn?: number;
  description?: string;
  checklist?: string[];
  comments?: { author: string; text: string }[];
  children?: SampleTask[];
};

export type SampleSprint = {
  name: string;
  goal: string;
  startsIn: number;
  endsIn: number;
  /** Titles of tasks that were unfinished at the end and are in a later sprint now. */
  carriedOver: string[];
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
  sprints?: SampleSprint[];
  tasks: SampleTask[];
};
