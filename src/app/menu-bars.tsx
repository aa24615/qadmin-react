import { Dropdown } from 'antd';
import { useNavigate } from 'react-router-dom';
import { menuGroups } from './nav-groups';
import type { AdminModule } from './modules';

export function TopNav({ menu, activePath }: { menu: readonly AdminModule[]; activePath?: string }) {
  const navigate = useNavigate();
  return (
    <nav className="qa-top-nav" aria-label="顶部导航">
      {menuGroups(menu).map((group) => {
        const active = group.items.some((item) => item.path === activePath);
        return (
          <Dropdown
            key={group.key}
            trigger={['click']}
            destroyOnHidden
            menu={{
              items: group.items.map((item) => ({ key: item.path, label: item.title })),
              onClick: ({ key }) => void navigate(key),
            }}
          >
            <button type="button" className={`qa-nav-chip${active ? ' is-active' : ''}`} aria-haspopup="menu">
              {group.label}
            </button>
          </Dropdown>
        );
      })}
    </nav>
  );
}

export function MixNav({ menu, activeGroup, onPick }: {
  menu: readonly AdminModule[];
  activeGroup?: AdminModule['group'];
  onPick: (group: AdminModule['group'], path?: string) => void;
}) {
  return (
    <nav className="qa-mix-nav" aria-label="导航分组">
      {menuGroups(menu).map((group) => (
        <button
          key={group.key}
          type="button"
          className={`qa-nav-chip${group.key === activeGroup ? ' is-active' : ''}`}
          aria-pressed={group.key === activeGroup}
          onClick={() => onPick(group.key, group.items[0]?.path)}
        >
          {group.label}
        </button>
      ))}
    </nav>
  );
}
