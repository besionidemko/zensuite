/** The sample projects, as plain data. */
import { platform } from './platform.ts';
import type { SampleProject } from './sample-types.ts';
import { shop } from './shop.ts';
import { support } from './support.ts';

export const sampleProjects: SampleProject[] = [platform, shop, support];
