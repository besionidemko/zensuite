/** Saves a project's details, members and lists. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type {
  ProjectDetail,
  ProjectRole,
  SaveComponents,
  SaveLabels,
  SaveMilestones,
  SaveWorkflow,
  UpdateProject,
} from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData, sendCommand } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { projectQuery, projectsQuery } from '../../api/projects.ts';
import { TASK_LISTS_KEY } from '../tasks/data/task-queries.ts';

type SettingsLists = {
  workflow: SaveWorkflow;
  labels: SaveLabels;
  components: SaveComponents;
  milestones: SaveMilestones;
};

/** Most changes answer with the whole project, which then replaces the cached one. */
function useProjectMutation<Input>(
  projectKey: string,
  send: (input: Input) => Promise<ProjectDetail | undefined>,
) {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const { queryKey } = projectQuery(projectKey);
  return useMutation({
    mutationFn: send,
    onSuccess: (project) => {
      if (project) queryClient.setQueryData(queryKey, project);
      else void queryClient.invalidateQueries({ queryKey });
      showToast({ text: t('projectSettings.saved') });
      void queryClient.invalidateQueries({ queryKey: projectsQuery.queryKey });
      // Renamed statuses, labels and people also appear inside tasks.
      void queryClient.invalidateQueries({ queryKey: TASK_LISTS_KEY });
    },
    onError: (error) => {
      showToast({ tone: 'danger', text: t(`errors.${apiErrorCodeOf(error)}`) });
      void queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useUpdateProject(projectKey: string) {
  return useProjectMutation(projectKey, (changes: UpdateProject) =>
    fetchData<ProjectDetail>(`/projects/${projectKey}`, { method: 'PATCH', body: changes }),
  );
}

export function useSaveSettingsList<Name extends keyof SettingsLists>(
  projectKey: string,
  name: Name,
) {
  return useProjectMutation(projectKey, (body: SettingsLists[Name]) =>
    fetchData<ProjectDetail>(`/projects/${projectKey}/${name}`, { method: 'PUT', body }),
  );
}

export function useProjectMembers(projectKey: string) {
  const path = `/projects/${projectKey}/members`;
  const setRole = useProjectMutation(
    projectKey,
    ({ userId, role }: { userId: string; role: ProjectRole }) =>
      fetchData<ProjectDetail>(`${path}/${userId}`, { method: 'PUT', body: { role } }),
  );
  const remove = useProjectMutation(projectKey, async (userId: string) => {
    await sendCommand(`${path}/${userId}`, { method: 'DELETE' });
    return undefined;
  });
  return { setRole, remove };
}
