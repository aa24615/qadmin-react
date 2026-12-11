import { useEffect, useMemo, useState } from 'react';
import { Drawer } from 'antd';
import { Outlet, useLocation } from 'react-router-dom';
import { isDemo } from '@/api/client';
import { useIdentity } from '@/core/identity';
import { usePreferences } from '@/core/preferences';
import { ExampleProvider } from '@/examples/store';
import { CommandSearch } from './command-search';
import { Header } from './header';
import { accessibleModules, moduleForPath } from './modules';
import { PageTabs } from './page-tabs';
import { Sidebar } from './sidebar';

export function ConsoleShell() {
  return isDemo ? <ExampleProvider><ConsoleLayout /></ExampleProvider> : <ConsoleLayout />;
}

function ConsoleLayout() {
  const { pathname } = useLocation();
  const { permissions, navigation } = useIdentity();
  const { settings, update } = usePreferences();
  const [drawer, setDrawer] = useState(false);
  const [command, setCommand] = useState(false);
  const allowed = useMemo(() => accessibleModules(permissions, navigation), [permissions, navigation]);
  const menu = useMemo(() => allowed.filter(({ hidden }) => !hidden), [allowed]);
  const matched = moduleForPath(pathname);
  const current = allowed.find(({ path }) => path === matched?.path) ?? matched;

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !event.isComposing) {
        event.preventDefault();
        setCommand(true);
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);

  useEffect(() => {
    document.title = current ? `${current.title} · QAdmin` : 'QAdmin 后台管理';
    window.scrollTo(0, 0);
  }, [current, pathname]);

  function toggleNav() {
    if (window.matchMedia('(max-width: 860px)').matches) setDrawer(true);
    else update({ compactNav: !settings.compactNav });
  }

  return (
    <div className={`qa-shell${settings.compactNav ? ' qa-shell-compact' : ''}`}>
      <a className="qa-skip-link" href="#qa-main">跳至主要内容</a>
      <aside className="qa-aside"><Sidebar menu={menu} compact={settings.compactNav} activeMenu={current?.activeMenu} /></aside>
      <Drawer
        title="工作空间导航"
        size={250}
        placement="left"
        className="qa-mobile-drawer"
        open={drawer}
        onClose={() => setDrawer(false)}
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
      >
        <Sidebar menu={menu} compact={false} activeMenu={current?.activeMenu} onNavigate={() => setDrawer(false)} />
      </Drawer>
      <div className="qa-shell-body">
        <div className="qa-shell-top">
          <Header current={current} onMenu={toggleNav} onSearch={() => setCommand(true)} />
          <PageTabs menu={allowed} />
        </div>
        <main className="qa-main" id="qa-main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <CommandSearch menu={menu} open={command} onClose={() => setCommand(false)} />
    </div>
  );
}
