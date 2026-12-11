import { useEffect, useState } from 'react';
import { Button, Dropdown } from 'antd';
import { CloseOutlined, DownOutlined } from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { usePreferences } from '@/core/preferences';
import { locationUrl } from '@/core/navigation';
import { homePath, moduleForPath } from './modules';
import type { AdminModule } from './modules';

type Tab = { module: AdminModule; path: string; url: string };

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

export function PageTabs({ menu }: { menu: readonly AdminModule[] }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { settings } = usePreferences();
  const [history, setHistory] = useState<Tab[]>([]);
  const current = moduleForPath(location.pathname);
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const url = locationUrl(location);
  const tabs = reconcile(history, menu, current, path, url);
  const active = tabs.find((entry) => entry.path === path);

  useEffect(() => {
    setHistory((previous) => reconcile(previous, menu, current, path, url));
  }, [menu, current, path, url]);

  if (!settings.showTabs) return null;

  function close(target: string) {
    const remaining = tabs.filter((tab) => tab.path !== target);
    setHistory(remaining);
    if (active?.path === target) {
      const before = tabs.findIndex((tab) => tab.path === target) - 1;
      void navigate(remaining[Math.max(0, before)]?.url ?? homePath, { replace: true });
    }
  }

  return (
    <nav className="qa-tabs" aria-label="页面标签">
      <div className="qa-tab-list">
        {tabs.map(({ module, path: tabPath, url: target }) => {
          const title = module.path === tabPath ? module.title : `${module.title} · ${tabPath.split('/').at(-1)}`;
          return (
            <div className={`qa-tab${tabPath === active?.path ? ' is-active' : ''}`} key={tabPath}>
              <Link to={target} aria-current={tabPath === active?.path ? 'page' : undefined} title={title}>
                {module.pinned ? <module.icon aria-hidden="true" /> : <i aria-hidden="true" />}
                <span className="qa-tab-label">{title}</span>
              </Link>
              {!module.pinned && (
                <button type="button" className="qa-tab-close" aria-label={`关闭${title}标签`} onClick={() => close(tabPath)}>
                  <CloseOutlined />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <Dropdown menu={{
        items: [
          { key: 'others', label: '关闭其他标签', disabled: !tabs.some((tab) => !tab.module.pinned && tab.path !== active?.path) },
          { key: 'all', label: '关闭所有非固定标签', disabled: tabs.every(({ module }) => module.pinned) },
        ],
        onClick: ({ key }) => {
          setHistory(tabs.filter((tab) => tab.module.pinned || (key === 'others' && tab.path === active?.path)));
          if (key === 'all' && active && !active.module.pinned) void navigate(homePath, { replace: true });
        },
      }} trigger={['click']}>
        <Button type="text" size="small" aria-label="标签操作" icon={<DownOutlined />} />
      </Dropdown>
    </nav>
  );
}
