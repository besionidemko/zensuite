/** Saves a preference at once, showing it immediately and rolling back when saving fails. */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { CurrentUser, Preferences } from '@zensuite/contracts';
import { useToast } from '@zensuite/ui';
import { fetchData } from '../../api/api-client.ts';
import { apiErrorCodeOf } from '../../api/api-error.ts';
import { currentUserQuery } from '../../api/current-user.ts';

export function useUpdatePreferences() {
  const { t } = useTranslation();
  const showToast = useToast();
  const queryClient = useQueryClient();
  const { queryKey } = currentUserQuery;

  return useMutation({
    mutationFn: (changes: Partial<Preferences>) =>
      fetchData<CurrentUser>('/me/preferences', { method: 'PATCH', body: changes }),
    // Saved one after another, so quick changes cannot overtake each other.
    scope: { id: 'preferences' },
    onMutate: async (changes) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (user) =>
        user ? { ...user, preferences: { ...user.preferences, ...changes } } : user,
      );
      return { previous };
    },
    onError: (error, _changes, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      const reason = t(`errors.${apiErrorCodeOf(error)}`);
      showToast({ tone: 'danger', text: t('preferences.notSaved', { reason }) });
    },
  });
}
