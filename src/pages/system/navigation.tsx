import { Alert, Select, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { Link } from 'react-router-dom';
import { enabledModules, moduleGroups } from '@/app/modules';
import type { AdminModule } from '@/app/modules';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { useIdentity } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { hasPermission } from '@/core/permissions';

type ModuleRow = AdminModule & { id: string };
const groups = Object.entries(moduleGroups).map(([value, label]) => ({ value, label }));

export default function NavigationPage() {
  const { permissions } = useIdentity();
  const { params, keyword, filter, pagination } = useListUrl();
  const group = groups.find(({ value }) => value === params.get('group'))?.value;
  const rows = enabledModules.filter((item) => (!group || item.group === group)
    && matchKeyword(keyword, item.title, item.path, item.permission ?? '')).map((item) => ({ ...item, id: item.path }));
  const columns: TableColumnsType<ModuleRow> = [
    { title: '模块', key: 'name', width: 145, render: (_, { title, icon: Icon }) => <span className="qa-inline-actions"><Icon />{title}</span> },
    { title: '分组', key: 'group', width: 105, render: (_, item) => moduleGroups[item.group] },
    { title: '页面路径', dataIndex: 'path', width: 180, render: (path: string) => <code>{path}</code> },
    { title: '查看权限', key: 'permission', width: 115, render: (_, item) => item.permission ? <code>{item.permission}</code> : '登录后开放' },
    { title: '菜单显示', key: 'visibility', width: 105, render: (_, item) => <Tag className={item.hidden ? undefined : 'qa-brand-tag'} variant="filled">{item.hidden ? '隐藏' : '显示'}</Tag> },
    { title: '当前可访问', key: 'action', width: 110, render: (_, item) => hasPermission(permissions, item.permission)
      ? item.path.includes(':') ? '需页面参数' : <Link className="qa-text-link" to={item.path}>打开页面</Link>
      : <Tag color="orange" variant="filled">无权限</Tag> },
  ];

  return (
    <div className="qa-page">
      <PageHeading title="菜单目录" description="查看当前运行模式加载的路由、侧栏规则与权限码。" />
      <Alert type="info" showIcon title="目录来自项目的模块注册表。" description="要调整菜单标题、图标、顺序或路由，请修改 src/app/modules.ts。授权由角色权限控制。" />
      <section className="qa-panel qa-directory">
        <div className="qa-directory-toolbar">
          <DirectorySearch label="搜索模块、路径或权限码" value={keyword} onChange={(q) => filter({ q })} />
          <Select className="qa-directory-filter" aria-label="筛选菜单分组" placeholder="全部分组" allowClear value={group} options={groups} onChange={(value) => filter({ group: value })} />
        </div>
        <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={780} />
      </section>
    </div>
  );
}
