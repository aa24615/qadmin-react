import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, Watermark } from 'antd';
import { FullscreenExitOutlined } from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { isDemo } from '@/api/client';
import { useIdentity } from '@/core/identity';
import { usePreferences } from '@/core/preferences';
import { engageScreenLock, readScreenLock, releaseScreenLock } from '@/core/screen-lock';
import { ExampleProvider } from '@/examples/store';
import { CommandSearch } from './command-search';
import { Header } from './header';
import { LockScreen } from './lock-screen';
import { MixNav, TopNav } from './menu-bars';
import { accessibleModules, moduleForPath, moduleGroups } from './modules';
import { PageTabs } from './page-tabs';
import { Sidebar } from './sidebar';

export function ConsoleShell() {
  return isDemo ? <ExampleProvider><ConsoleLayout /></ExampleProvider> : <ConsoleLayout />;
}

function ConsoleLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { permissions, navigation, user, role } = useIdentity();
  const { settings, dark, update } = usePreferences();
  const [drawer, setDrawer] = useState(false);
  const [command, setCommand] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pageKey, setPageKey] = useState(0);
  const [locked, setLocked] = useState(() => readScreenLock() === user.id);
  const allowed = useMemo(() => accessibleModules(permissions, navigation), [permissions, navigation]);
  const menu = useMemo(() => allowed.filter(({ hidden }) => !hidden), [allowed]);
  const matched = moduleForPath(pathname);
  const current = allowed.find(({ path }) => path === matched?.path) ?? matched;
  const activePath = current?.activeMenu ?? current?.path;
  const sideMenu = settings.layout === 'mix' && current ? menu.filter((item) => item.group === current.group) : menu;
  const shellClass = [
    'qa-shell',
    `qa-layout-${settings.layout}`,
    settings.compactNav ? 'qa-shell-compact' : '',
    focus ? 'qa-shell-focus' : '',
  ].filter(Boolean).join(' ');

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (locked) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !event.isComposing) {
        event.preventDefault();
        setCommand(true);
      }
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [locked]);

  useEffect(() => {
    if (!focus) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFocus(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus]);

  useEffect(() => {
    document.title = current ? `${current.title} · QAdmin` : 'QAdmin 后台管理';
    window.scrollTo(0, 0);
  }, [current, pathname, pageKey]);

  function toggleNav() {
    if (window.matchMedia('(max-width: 860px)').matches) setDrawer(true);
    else if (settings.layout !== 'top') update({ compactNav: !settings.compactNav });
  }

  function lockScreen() {
    engageScreenLock(user.id);
    setCommand(false);
    setDrawer(false);
    setFocus(false);
    setLocked(true);
  }

  const page = (
    <div key={pageKey}>
      <Outlet />
    </div>
  );

  return (
    <>
      <div className={shellClass}>
        <a className="qa-skip-link" href="#qa-main">跳至主要内容</a>
        {settings.layout !== 'top' && (
          <aside className="qa-aside">
            <Sidebar menu={sideMenu} compact={settings.compactNav} activeMenu={current?.activeMenu} />
          </aside>
        )}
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
            <Header current={current} onMenu={toggleNav} onSearch={() => setCommand(true)} onFullscreen={() => setFocus(true)} onLock={lockScreen} />
            {settings.layout === 'top' && <TopNav menu={menu} activePath={activePath} />}
            {settings.layout === 'mix' && (
              <MixNav
                menu={menu}
                activeGroup={current?.group}
                onPick={(group, path) => {
                  if (path && current?.group !== group) void navigate(path);
                }}
              />
            )}
            <PageTabs menu={allowed} onRefresh={() => setPageKey((value) => value + 1)} />
          </div>
          <main className="qa-main" id="qa-main" tabIndex={-1}>
            {settings.showWatermark ? (
              <Watermark
                className="qa-watermark"
                style={{ overflow: 'visible' }}
                zIndex={1}
                gap={[120, 96]}
                content={[user.name, user.username]}
                font={{ color: dark ? 'rgba(236, 242, 251, 0.16)' : 'rgba(25, 41, 67, 0.14)', fontSize: 14 }}
              >
                {page}
              </Watermark>
            ) : page}
          </main>
          {settings.showFooter && (
            <footer className="qa-console-footer" aria-label="控制台页脚">
              <span>QAdmin 后台管理</span>
              <span>{current ? `${moduleGroups[current.group]} · ${current.title}` : '控制台'}</span>
            </footer>
          )}
        </div>
        {focus && <Button className="qa-focus-exit" type="primary" icon={<FullscreenExitOutlined />} onClick={() => setFocus(false)}>退出内容全屏</Button>}
        <CommandSearch menu={menu} open={command} onClose={() => setCommand(false)} />
      </div>
      {locked && <LockScreen user={user} roleName={role.name} onUnlocked={() => { releaseScreenLock(); setLocked(false); }} />}
    </>
  );
}
