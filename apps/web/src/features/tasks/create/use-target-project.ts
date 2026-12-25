/** Decides in which project a new task goes: the one on screen, or the one used last. */
import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { projectQuery, projectsQuery } from '../../../api/projects.ts';

const LAST_PROJECT_KEY = 'zensuite.last-project';

export function useTargetProject(defaultKey: string | undefined) {
  const { projectKey: shownKey } = useParams({ strict: false });
  const [chosenKey, setChosenKey] = useState(defaultKey ?? shownKey);
  const { data: projects } = useQuery(projectsQuery);

  const wantedKey = chosenKey ?? localStorage.getItem(LAST_PROJECT_KEY);
  const projectKey = (projects?.find(({ key }) => key === wantedKey) ?? projects?.[0])?.key;
  const { data: project } = useQuery({
    ...projectQuery(projectKey ?? ''),
    enabled: projectKey !== undefined,
  });

  return {
    projects,
    project,
    choose: setChosenKey,
    remember: () => {
      if (projectKey) localStorage.setItem(LAST_PROJECT_KEY, projectKey);
    },
  };
}
