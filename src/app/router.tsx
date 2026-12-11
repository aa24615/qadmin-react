import { lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { Button } from 'antd';
import { createBrowserRouter, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '@/api/queries';
import { Loading, LoadError } from '@/components/page';
import { IdentityProvider, useIdentity } from '@/core/identity';
import { locationUrl } from '@/core/navigation';
import { hasPermission } from '@/core/permissions';
import type { Permission } from '@/core/permissions';
import { enabledModules, homePath } from './modules';

const LoginPage = lazy(() => import('@/pages/login'));
const ConsoleShell = lazy(() => import('./shell').then(({ ConsoleShell: Shell }) => ({ default: Shell })));

function RequireSession() {
  const session = useSession();
  const location = useLocation();
  const identity = session.data?.identity;
  if (identity) {
    return (
      <IdentityProvider session={identity}>
        <Suspense fallback={<div className="qa-full-screen"><Loading /></div>}>
          <ConsoleShell key={identity.user.id} />
        </Suspense>
      </IdentityProvider>
    );
  }
  if (session.isPending) return <div className="qa-full-screen"><Loading label="正在检查会话" /></div>;
  if (session.isError && session.data === undefined) {
    return <div className="qa-full-screen"><LoadError error={session.error} retry={() => void session.refetch()} /></div>;
  }
  return <Navigate to="/login" replace state={session.data?.signedOut ? null : { from: locationUrl(location) }} />;
}

function StatusPage({ code }: { code: 403 | 404 }) {
  const navigate = useNavigate();
  return (
    <section className="qa-panel qa-result">
      <div className="qa-result-code">{code}</div>
      <h1>{code === 403 ? '没有访问权限' : '此页面不存在'}</h1>
      <p>{code === 403 ? '当前角色无法访问该模块。' : '请检查地址，或通过导航打开其他页面。'}</p>
      <Button type="primary" onClick={() => void navigate(homePath, { replace: true })}>返回运营概览</Button>
    </section>
  );
}

function PermissionGate({ permission, children }: { permission?: Permission; children: ReactNode }) {
  const { permissions } = useIdentity();
  return hasPermission(permissions, permission) ? children : <StatusPage code={403} />;
}

function RouteError() {
  return (
    <div className="qa-full-screen">
      <section className="qa-panel qa-result">
        <div className="qa-result-code">!</div>
        <h1>页面未能正常加载</h1>
        <p>请刷新重试。</p>
        <Button type="primary" onClick={() => window.location.reload()}>刷新页面</Button>
      </section>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: '/login',
    caseSensitive: true,
    element: <Suspense fallback={<div className="qa-full-screen"><Loading /></div>}><LoginPage /></Suspense>,
    errorElement: <RouteError />,
  },
  {
    path: '/',
    element: <RequireSession />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to={homePath} replace /> },
      ...enabledModules.map(({ path, page: Page, permission }) => ({
        path,
        caseSensitive: true,
        element: (
          <PermissionGate permission={permission}>
            <Suspense fallback={<Loading />}><Page /></Suspense>
          </PermissionGate>
        ),
      })),
      { path: '*', element: <StatusPage code={404} /> },
    ],
  },
], { basename: import.meta.env.BASE_URL });
