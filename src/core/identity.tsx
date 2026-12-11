import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { Session } from '@/api/types';
import { hasPermission } from './permissions';
import type { Permission } from './permissions';

const IdentityContext = createContext<Session | null>(null);

export function IdentityProvider({ session, children }: { session: Session; children: ReactNode }) {
  return <IdentityContext.Provider value={session}>{children}</IdentityContext.Provider>;
}

export function useIdentity() {
  const session = useContext(IdentityContext);
  if (!session) throw new Error('useIdentity 只能在已登录的控制台内使用。');
  return session;
}

export function useCan(permission: Permission) {
  return hasPermission(useIdentity().permissions, permission);
}

export function Can({
  permission,
  children,
  fallback = null,
}: {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  return useCan(permission) ? children : fallback;
}
