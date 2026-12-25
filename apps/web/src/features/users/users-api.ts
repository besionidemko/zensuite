/** Reads and changes accounts, keeping every cached list up to date. */
import {
  useMutation,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import type { ElevatedRole, ManagedUser, Page, UserStatus } from '@zensuite/contracts';
import { fetchData, sendCommand } from '../../api/api-client.ts';
import { usePagedList } from '../../api/use-paged-list.ts';

const USERS_KEY = ['users'];

export type UserFilters = {
  search?: string | undefined;
  role?: ElevatedRole | undefined;
  status?: UserStatus | undefined;
};

export function useUsers(filters: UserFilters) {
  return usePagedList({
    queryKey: [...USERS_KEY, filters],
    loadPage: (cursor, signal) =>
      fetchData<Page<ManagedUser>>('/users', { query: { ...filters, cursor }, signal }),
  });
}

function replaceCachedUser(queryClient: QueryClient, changed: ManagedUser) {
  queryClient.setQueriesData<InfiniteData<Page<ManagedUser>>>({ queryKey: USERS_KEY }, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((user) => (user.id === changed.id ? changed : user)),
          })),
        }
      : data,
  );
}

/** After any change, or a refusal because the data was outdated, lists show the server's state. */
function useUserMutation<Input>(change: (input: Input) => Promise<ManagedUser>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: (user) => replaceCachedUser(queryClient, user),
    onSettled: () => queryClient.invalidateQueries({ queryKey: USERS_KEY }),
  });
}

type RolesChange = Pick<ManagedUser, 'id' | 'version' | 'roles'>;
type StatusChange = Pick<ManagedUser, 'id' | 'version' | 'status'>;

export function useChangeRoles() {
  return useUserMutation(({ id, version, roles }: RolesChange) =>
    fetchData<ManagedUser>(`/users/${id}/roles`, { method: 'PUT', body: { version, roles } }),
  );
}

export function useChangeStatus() {
  return useUserMutation(({ id, version, status }: StatusChange) =>
    fetchData<ManagedUser>(`/users/${id}/status`, {
      method: 'PUT',
      body: { version, status },
    }),
  );
}

export function useEndSessions() {
  return useMutation({
    mutationFn: (userId: string) => sendCommand(`/users/${userId}/sessions`, { method: 'DELETE' }),
  });
}
