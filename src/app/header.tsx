import { App, Avatar, Badge, Breadcrumb, Button, Dropdown, Tooltip } from 'antd';
import {
  ApartmentOutlined, BellOutlined, DownOutlined, LogoutOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
  MoonOutlined, SearchOutlined, SettingOutlined, SunOutlined, UserOutlined,
} from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api, isDemo, isManagementEnabled } from '@/api/client';
import { setSession } from '@/api/queries';
import { errorMessage } from '@/api/types';
import { useIdentity } from '@/core/identity';
import { usePreferences } from '@/core/preferences';
import { inboxPath } from '@/examples/paths';
import { useExampleData } from '@/examples/store';
import { managementPaths } from '@/management/paths';
import { moduleGroups, preferencesPath } from './modules';
import type { AdminModule } from './modules';

function InboxAction() {
  const { data } = useExampleData();
  const navigate = useNavigate();
  const unread = data.notices.filter(({ read }) => !read).length;
  return (
    <Badge count={unread} size="small" offset={[-4, 5]}>
      <Button type="text" className="qa-icon-button" aria-label="消息通知" icon={<BellOutlined />} onClick={() => void navigate(inboxPath)} />
    </Badge>
  );
}

export function Header({ current, onMenu, onSearch }: { current?: AdminModule; onMenu: () => void; onSearch: () => void }) {
  const { user, role } = useIdentity();
  const { settings, dark, update } = usePreferences();
  const navigate = useNavigate();
  const { message } = App.useApp();
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => setSession(null),
    onError: (error) => { void message.error(errorMessage(error)); },
  });
  const themeToggle = dark ? '切换到浅色主题' : '切换到深色主题';

  return (
    <header className="qa-header">
      <Button
        type="text"
        className="qa-icon-button"
        aria-label="切换侧边导航"
        icon={settings.compactNav ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        onClick={onMenu}
      />
      <Breadcrumb className="qa-breadcrumb" items={[
        { title: <span className="qa-crumb-root"><ApartmentOutlined />{current ? moduleGroups[current.group] : '控制台'}</span> },
        { title: current?.title ?? '页面' },
      ]} />
      <div className="qa-header-actions">
        <button type="button" className="qa-search-button" aria-label="搜索功能" onClick={onSearch}>
          <SearchOutlined />
          <span>搜索功能</span>
          <kbd>Ctrl / ⌘ K</kbd>
        </button>
        {isDemo && <InboxAction />}
        <Tooltip title={themeToggle}>
          <Button
            type="text"
            className="qa-icon-button"
            aria-label={themeToggle}
            icon={dark ? <SunOutlined /> : <MoonOutlined />}
            onClick={() => update({ scheme: dark ? 'light' : 'dark' })}
          />
        </Tooltip>
        <span className="qa-header-divider" />
        <Dropdown
          placement="bottomRight"
          trigger={['click']}
          menu={{
            items: [
              ...(isManagementEnabled ? [{ key: 'profile', label: '个人中心', icon: <UserOutlined /> }] : []),
              { key: 'preferences', label: '界面偏好', icon: <SettingOutlined /> },
              { type: 'divider' },
              { key: 'logout', label: '退出登录', icon: <LogoutOutlined />, danger: true, disabled: logout.isPending },
            ],
            onClick: ({ key }) => {
              if (key === 'logout') logout.mutate();
              if (key === 'preferences') void navigate(preferencesPath);
              if (key === 'profile') void navigate(managementPaths.profile);
            },
          }}
        >
          <button type="button" className="qa-profile-button" aria-label="账户菜单">
            <Avatar size={34} className="qa-avatar">{Array.from(user.name)[0] ?? 'Q'}</Avatar>
            <span className="qa-profile-copy"><strong>{user.name}</strong><small>{role.name}</small></span>
            <DownOutlined className="qa-profile-chevron" />
          </button>
        </Dropdown>
      </div>
    </header>
  );
}
