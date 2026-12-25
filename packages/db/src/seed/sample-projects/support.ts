/** Sample project: small requests. Everything in it is invented. */
import type { SampleProject } from './sample-types.ts';

export const support: SampleProject = {
  key: 'HELP',
  name: 'Customer support desk',
  description: 'Questions and problems from customers that need more than an answer by email.',
  color: 'orange',
  lead: 'Mira Leka',
  contributors: ['Fatos Lika', 'Jonida Marku', 'Alexandros Papadimitriou-Konstantinidis'],
  viewers: ['Besnik Shehu'],
  labels: [
    { name: 'Answered', color: 'green' },
    { name: 'Printer', color: 'gray' },
  ],
  components: [],
  milestones: [],
  tasks: [
    {
      title: 'Invoice PDF opens with missing letters',
      type: 'bug',
      status: 'in_progress',
      priority: 'high',
      assignee: 'Fatos Lika',
      dueIn: 0,
    },
    {
      title: 'Explain how to export a yearly report',
      status: 'to_do',
      assignee: 'Fatos Lika',
      dueIn: 2,
    },
    {
      title: 'Collect the ten most common questions',
      status: 'to_do',
      priority: 'low',
      assignee: 'Jonida Marku',
      dueIn: 10,
    },
    {
      title: 'Labels print one line too low',
      type: 'bug',
      status: 'done',
      label: 'Printer',
      assignee: 'Fatos Lika',
      dueIn: -3,
    },
  ],
};
