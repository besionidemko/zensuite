/** Creates, changes, deletes and restores projects. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateProject, ProjectDetail } from '@zensuite/contracts';
import { fetchData, sendCommand } from '../../api/api-client.ts';
import { projectQuery, projectsQuery } from '../../api/projects.ts';

export const trashedProjectsKey = ['trashed-projects'];

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (project: CreateProject) =>
      fetchData<ProjectDetail>('/projects', { method: 'POST', body: project }),
    onSuccess: (project) => {
      queryClient.setQueryData(projectQuery(project.key).queryKey, project);
      return queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey });
    },
  });
}

/** Trash on and off, for one project. */
export function useProjectTrash() {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey }),
      queryClient.invalidateQueries({ queryKey: trashedProjectsKey }),
    ]);
  const deleteProject = useMutation({
    mutationFn: (projectKey: string) =>
      sendCommand(`/projects/${projectKey}`, { method: 'DELETE' }),
    onSuccess: refresh,
  });
  const restoreProject = useMutation({
    mutationFn: (projectKey: string) =>
      sendCommand(`/projects/${projectKey}/restore`, { method: 'POST' }),
    onSuccess: refresh,
  });
  return { deleteProject, restoreProject };
}
