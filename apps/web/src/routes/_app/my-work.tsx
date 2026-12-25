/** My Work route. */
import { createFileRoute } from '@tanstack/react-router';
import { MyWorkPage } from '../../features/my-work/my-work-page.tsx';

export const Route = createFileRoute('/_app/my-work')({ component: MyWorkPage });
