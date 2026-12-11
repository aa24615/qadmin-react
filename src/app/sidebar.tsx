import { NavLink } from 'react-router-dom';
import { ApiOutlined, ExperimentOutlined } from '@ant-design/icons';
import { Brand } from '@/components/brand';
import { isDemo } from '@/api/client';
import { homePath, moduleGroups } from './modules';
import type { AdminModule } from './modules';

export function Sidebar({ menu, compact, activeMenu, onNavigate }: {
  menu: readonly AdminModule[]; compact: boolean; activeMenu?: string; onNavigate?: () => void;
}) {
  const grouped = Object.entries(moduleGroups).map(([key, label]) => ({
    key,
    label,
    items: menu.filter((item) => item.group === key),
  })).filter((group) => group.items.length > 0);

  return (
    <div className={`qa-sidebar ${compact ? 'qa-sidebar-compact' : ''}`}>
      <NavLink className="qa-sidebar-brand" to={homePath} aria-label="QAdmin 后台管理首页" onClick={onNavigate}>
        <Brand compact={compact} />
      </NavLink>
      <nav className="qa-side-nav" aria-label="侧边导航">
        {grouped.map(({ key, label, items }) => (
          <div className="qa-nav-group" key={key}>
            {!compact && <div className="qa-nav-group-label">{label}</div>}
            {items.map(({ path, title, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                caseSensitive
                end
                aria-label={title}
                title={compact ? title : undefined}
                className={({ isActive }) => `qa-nav-link${isActive || activeMenu === path ? ' qa-nav-active' : ''}`}
                onClick={onNavigate}
              >
                <Icon />
                {!compact && <span>{title}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="qa-sidebar-footer" title={isDemo ? '本地演示环境' : '已配置 API 接口'}>
        <div className="qa-mode-icon">{isDemo ? <ExperimentOutlined /> : <ApiOutlined />}</div>
        {!compact && <div><strong>{isDemo ? '本地演示环境' : 'API 接入模式'}</strong><small>QADMIN CONSOLE</small></div>}
      </div>
    </div>
  );
}
