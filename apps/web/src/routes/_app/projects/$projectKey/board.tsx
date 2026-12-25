/** Board view of a project. */
import { createFileRoute } from '@tanstack/react-router';
import { BoardPage } from '../../../../features/tasks/board/board-page.tsx';

export const Route = createFileRoute('/_app/projects/$projectKey/board')({ component: BoardPage });
