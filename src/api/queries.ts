import { MutationCache, QueryCache, QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useIdentity } from '@/core/identity';
import { api } from './client';
import { ApiError } from './types';
import type { DashboardRange, Session } from './types';

export const sessionKey = ['session'] as const;
export const consoleKey = ['console'] as const;
const scopedKey = (userId: string) => [...consoleKey, userId] as const;

type SessionState = { identity: Session | null; signedOut?: boolean };

function refreshOnDenied(error: Error) {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    void queryClient.invalidateQueries({ queryKey: sessionKey });
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.queryKey[0] !== sessionKey[0]) refreshOnDenied(error);
    },
  }),
  mutationCache: new MutationCache({ onError: refreshOnDenied }),
  defaultOptions: { queries: { staleTime: 15_000, retry: false } },
});

export function useSession() {
  return useQuery<SessionState>({
    queryKey: sessionKey,
    queryFn: async ({ signal }) => ({ identity: await api.getSession(signal) }),
    refetchOnWindowFocus: 'always',
  });
}

export async function setSession(session: Session | null) {
  await Promise.all([
    queryClient.cancelQueries({ queryKey: sessionKey }),
    queryClient.cancelQueries({ queryKey: consoleKey }),
  ]);
  queryClient.removeQueries({ queryKey: consoleKey });
  queryClient.setQueryData<SessionState>(sessionKey, session ? { identity: session } : { identity: null, signedOut: true });
}

export function useRefreshConsole() {
  const { user } = useIdentity();
  const client = useQueryClient();
  return async () => {
    await client.invalidateQueries({ queryKey: sessionKey });
    await client.invalidateQueries({ queryKey: scopedKey(user.id) });
  };
}

export function useDashboard(range: DashboardRange) {
  const { user } = useIdentity();
  return useQuery({
    queryKey: [...scopedKey(user.id), 'dashboard', range],
    queryFn: ({ signal }) => api.getDashboard(range, signal),
  });
}

export function useUsers() {
  const { user } = useIdentity();
  return useQuery({
    queryKey: [...scopedKey(user.id), 'users'],
    queryFn: ({ signal }) => api.listUsers(signal),
  });
}

export function useRoles() {
  const { user } = useIdentity();
  return useQuery({
    queryKey: [...scopedKey(user.id), 'roles'],
    queryFn: ({ signal }) => api.listRoles(signal),
  });
}

export function useActivity() {
  const { user } = useIdentity();
  return useQuery({
    queryKey: [...scopedKey(user.id), 'activity'],
    queryFn: ({ signal }) => api.listActivity(signal),
  });
}

export function useManagement() {
  const { user } = useIdentity();
  return useQuery({
    queryKey: [...scopedKey(user.id), 'management'],
    queryFn: ({ signal }) => api.getManagement(signal),
  });
}
