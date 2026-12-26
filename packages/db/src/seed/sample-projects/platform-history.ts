/** Sample sprints of the ZenSuite project, and the tasks its earlier sprints finished. */
import type { SampleSprint, SampleTask } from './sample-types.ts';

export const platformSprints: SampleSprint[] = [
  {
    name: 'Sprint 1',
    goal: 'People can sign in and see each other.',
    startsIn: -47,
    endsIn: -36,
    carriedOver: ['Show who is a member of a project'],
  },
  {
    name: 'Sprint 2',
    goal: 'Projects and their first tasks are in one place.',
    startsIn: -33,
    endsIn: -22,
    carriedOver: ['Sign in with the company account'],
  },
  {
    name: 'Sprint 3',
    goal: 'The first team can plan its week on the new board.',
    startsIn: -19,
    endsIn: -8,
    carriedOver: [
      'See the state of a project on one board',
      'Session expires while someone is typing a comment',
    ],
  },
  {
    name: 'Sprint 4',
    goal: 'Everyone finds and moves their work without asking for help.',
    startsIn: -6,
    endsIn: 5,
    carriedOver: [],
  },
  {
    name: 'Sprint 5',
    goal: 'Operations run without anyone watching.',
    startsIn: 8,
    endsIn: 19,
    carriedOver: [],
  },
];

type FinishedTask = Pick<
  SampleTask,
  'title' | 'assignee' | 'points' | 'estimateHours' | 'dueIn'
> & {
  sprint: string;
  joinedIn?: number;
};

const finished: FinishedTask[] = [
  {
    title: 'Create accounts at the first sign-in',
    assignee: 'Luan Meta',
    points: 5,
    estimateHours: 16,
    dueIn: -43,
    sprint: 'Sprint 1',
  },
  {
    title: 'List everyone in the company',
    assignee: 'Ana Prifti',
    points: 3,
    estimateHours: 10,
    dueIn: -40,
    sprint: 'Sprint 1',
  },
  {
    title: 'Remember the preferred language',
    assignee: 'Sara Kola',
    points: 2,
    estimateHours: 6,
    dueIn: -38,
    sprint: 'Sprint 1',
  },
  {
    title: 'Show who is a member of a project',
    assignee: 'Ana Prifti',
    points: 3,
    estimateHours: 10,
    dueIn: -30,
    sprint: 'Sprint 2',
  },
  {
    title: 'Give every task a short key',
    assignee: 'Dritan Basha',
    points: 3,
    estimateHours: 8,
    dueIn: -28,
    sprint: 'Sprint 2',
  },
  {
    title: 'Keep deleted tasks for 30 days',
    assignee: 'Gent Bajrami',
    points: 5,
    estimateHours: 14,
    dueIn: -26,
    sprint: 'Sprint 2',
  },
  {
    title: 'Write down who changed what',
    assignee: 'Dritan Basha',
    points: 3,
    estimateHours: 12,
    dueIn: -24,
    sprint: 'Sprint 2',
    joinedIn: -29,
  },
  {
    title: 'Drop files into a comment',
    assignee: 'Vesa Morina',
    points: 5,
    estimateHours: 15,
    dueIn: -13,
    sprint: 'Sprint 3',
  },
  {
    title: 'Save a filter for the whole team',
    assignee: 'Ana Prifti',
    points: 3,
    estimateHours: 9,
    dueIn: -10,
    sprint: 'Sprint 3',
  },
];

export const finishedPlatformTasks: SampleTask[] = finished.map((task) => ({
  ...task,
  status: 'done',
}));
