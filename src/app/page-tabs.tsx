import { useEffect, useState } from 'react';
import type { MenuProps } from 'antd';
import { Button, Dropdown } from 'antd';
import { CloseOutlined, DownOutlined } from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { usePreferences } from '@/core/preferences';
import { locationUrl } from '@/core/navigation';
import { closingPaths, nextTabUrl } from './tab-actions';
import type { TabAction, TabSnapshot } from './tab-actions';
import { homePath, moduleForPath } from './modules';
import type { AdminModule } from './modules';

type Tab = { module: AdminModule; path: string; url: string };

const tabActions: TabAction[] = ['left', 'right', 'others', 'unpinned'];

function reconcile(tabs: Tab[], menu: readonly AdminModule[], active: AdminModule | undefined, path: string, url: string): Tab[] {
  const allowed = new Map(menu.map((item) => [item.path, item]));
  const entries = new Map<string, Tab>(
    menu.filter((item) => item.pinned).map((item) => [item.path, { module: item, path: item.path, url: item.path }]),
  );
  for (const tab of tabs) {
    const module = allowed.get(tab.module.path);
    if (module) entries.set(tab.path, { ...tab, module });
  }
  const module = active && allowed.get(active.path);
  if (module) entries.set(path, { module, path, url });
  return [...entries.values()];
}

function snapshot(tabs: readonly Tab[]): TabSnapshot[] {
  return tabs.map((tab) => ({ path: tab.path, url: tab.url, pinned: Boolean(tab.module.pinned) }));
}

function isTabAction(key: string): key is TabAction {
  return tabActions.some((action) => action === key);
}

export function PageTabs({ menu, onRefresh }: { menu: readonly AdminModule[]; onRefresh: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = usePreferences();
  const [history, setHistory] = useState<Tab[]>([]);
  const [contextTab, setContextTab] = useState<{ path: string; x: number; y: number } | null>(null);
  const current = moduleForPath(location.pathname);
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const url = locationUrl(location);
  const tabs = reconcile(history, menu, current, path, url);
  const active = tabs.find((entry) => entry.path === path);

  useEffect(() => {
    setHistory((previous) => reconcile(previous, menu, current, path, url));
  }, [menu, current, path, url]);

  useEffect(() => {
    if (!contextTab) return undefined;
    const onPointer = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('.qa-tab-menu')) return;
      setContextTab(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setContextTab(null);
    };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextTab]);

  if (!settings.showTabs) return null;

  function itemsFor(anchor: string): MenuProps['items'] {
    const rows = snapshot(tabs);
    const disabled = (action: TabAction) => closingPaths(rows, action, anchor).length === 0;
    return [
      { key: 'refresh', label: '刷新当前页' },
      { type: 'divider' },
      { key: 'left', label: '关闭左侧', disabled: disabled('left') },
      { key: 'right', label: '关闭右侧', disabled: disabled('right') },
      { key: 'others', label: '关闭其他标签', disabled: disabled('others') },
      { key: 'unpinned', label: '关闭所有非固定标签', disabled: disabled('unpinned') },
    ];
  }

  function run(key: string, anchor: string) {
    setContextTab(null);
    if (key === 'refresh') {
      onRefresh();
      return;
    }
    if (!isTabAction(key)) return;
    const rows = snapshot(tabs);
    const closed = new Set(closingPaths(rows, key, anchor));
    if (closed.size === 0) return;
    const next = nextTabUrl(rows, closed, active?.path, anchor);
    setHistory(tabs.filter((tab) => !closed.has(tab.path)));
    if (next) void navigate(next, { replace: true });
    else if (active && closed.has(active.path)) void navigate(homePath, { replace: true });
  }

  function close(target: string) {
    const remaining = tabs.filter((tab) => tab.path !== target);
    setHistory(remaining);
    if (active?.path === target) {
      const before = tabs.findIndex((tab) => tab.path === target) - 1;
      void navigate(remaining[Math.max(0, before)]?.url ?? homePath, { replace: true });
    }
  }

  const menuAnchor = active?.path ?? tabs[0]?.path;

  return (
    <nav className="qa-tabs" aria-label="页面标签">
      <div className="qa-tab-list">
        {tabs.map((tab) => {
          const title = tab.module.path === tab.path ? tab.module.title : `${tab.module.title} · ${tab.path.split('/').at(-1)}`;
          const currentTab = tab.path === active?.path;
          return (
            <div
              className={`qa-tab${currentTab ? ' is-active' : ''}`}
              key={tab.path}
              onContextMenu={(event) => {
                event.preventDefault();
                setContextTab({
                  path: tab.path,
                  x: Math.max(8, Math.min(event.clientX, window.innerWidth - 196)),
                  y: Math.max(8, Math.min(event.clientY, window.innerHeight - 230)),
                });
              }}
            >
              <Link to={tab.url} aria-current={currentTab ? 'page' : undefined} title={title}>
                {tab.module.pinned ? <tab.module.icon aria-hidden="true" /> : <i aria-hidden="true" />}
                <span className="qa-tab-label">{title}</span>
              </Link>
              {!tab.module.pinned && (
                <button type="button" className="qa-tab-close" aria-label={`关闭${title}标签`} onClick={() => close(tab.path)}>
                  <CloseOutlined />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {menuAnchor && (
        <Dropdown
          destroyOnHidden
          trigger={['click']}
          menu={{ items: itemsFor(menuAnchor), onClick: ({ key }) => run(key, menuAnchor) }}
        >
          <Button type="text" size="small" aria-label="标签操作" icon={<DownOutlined />} onClick={() => setContextTab(null)} />
        </Dropdown>
      )}
      {contextTab && (
        <div className="qa-tab-menu" role="menu" aria-label="标签菜单" style={{ left: contextTab.x, top: contextTab.y }}>
          {itemsFor(contextTab.path)?.map((item) => item && 'type' in item && item.type === 'divider' ? (
            <hr key="divider" />
          ) : item && 'key' in item ? (
            <button
              key={String(item.key)}
              type="button"
              role="menuitem"
              disabled={'disabled' in item ? Boolean(item.disabled) : false}
              onClick={() => run(String(item.key), contextTab.path)}
            >
              {'label' in item ? item.label : ''}
            </button>
          ) : null)}
        </div>
      )}
    </nav>
  );
}
