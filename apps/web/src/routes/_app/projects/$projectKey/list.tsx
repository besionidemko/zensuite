/** List view of a project. */
import { createFileRoute } from '@tanstack/react-router';
import { ListPage } from '../../../../features/tasks/list/list-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/list')({ component: ListPage });
