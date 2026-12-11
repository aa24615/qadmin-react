import { Alert, Button, Form, Input, InputNumber, Switch } from 'antd';
import type { TableColumnsType } from 'antd';
import { useState } from 'react';
import { defaultMenuOrder, enabledModules, moduleGroups } from '@/app/modules';
import type { NavigationRule } from '@/api/management-types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { fixedNavigation } from '@/core/navigation';
import { useCan } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { permissions } from '@/core/permissions';
import { ManagedEditor, ManagementData, useManagementCommand } from '@/management/components';

type MenuRow = NavigationRule & { id: string; group: string; locked: boolean };

function MenuEditor({ item, onClose }: { item: MenuRow; onClose: () => void }) {
  const [form] = Form.useForm<NavigationRule>();
  const { pending, run } = useManagementCommand();
  return (
    <ManagedEditor title={`配置 ${item.title || item.path}`} form={form} name="menu-rule" initialValues={item} pending={pending} onClose={onClose}
      onSave={async (rule) => { if (await run({ type: 'navigation.save', rule: { ...rule, path: item.path } }, '菜单已更新')) onClose(); }}>
      <Form.Item name="title" label="导航名称" extra="留空则使用默认名称。" rules={[{ max: 24 }]}><Input maxLength={24} /></Form.Item>
      <Form.Item name="order" label="排序" rules={[{ required: true, type: 'number', min: 0, max: 9999 }]}><InputNumber min={0} max={9999} precision={0} className="qa-full-width" /></Form.Item>
      <Form.Item name="hidden" label="在菜单中隐藏" valuePropName="checked" extra={item.locked ? '此入口必须保留。' : undefined}><Switch aria-label="隐藏菜单" disabled={item.locked} /></Form.Item>
    </ManagedEditor>
  );
}

function MenuIndex({ rules }: { rules: NavigationRule[] }) {
  const editable = useCan(permissions.navigationWrite);
  const [selected, setSelected] = useState<MenuRow>();
  const { keyword, filter, pagination } = useListUrl();
  const { pending, run } = useManagementCommand();
  const saved = new Map(rules.map((rule) => [rule.path, rule]));
  const rows = enabledModules.filter(({ hidden, path }) => !hidden && !path.includes(':')).map((item): MenuRow => {
    const rule = saved.get(item.path);
    return { id: item.path, path: item.path, title: rule?.title ?? '', hidden: rule?.hidden ?? false, order: rule?.order ?? defaultMenuOrder(item.path), group: moduleGroups[item.group], locked: fixedNavigation.has(item.path) };
  }).filter((item) => matchKeyword(keyword, item.title, item.path, item.group));
  const columns: TableColumnsType<MenuRow> = [
    { title: '默认路径', dataIndex: 'path', width: 190, render: (path: string) => <code>{path}</code> },
    { title: '分组', dataIndex: 'group', width: 110 },
    { title: '自定义名称', dataIndex: 'title', width: 140, render: (title: string) => title || '默认' },
    { title: '排序', dataIndex: 'order', width: 80 },
    { title: '菜单', key: 'hidden', width: 90, render: (_, item) => item.hidden ? '隐藏' : '显示' },
  ];
  if (editable) columns.push({ title: '操作', key: 'actions', width: 140, render: (_, item) => (
    <>
      <Button type="link" size="small" onClick={() => setSelected(item)}>配置</Button>
      <Button type="link" size="small" disabled={pending || !saved.has(item.path)} onClick={() => void run({ type: 'navigation.reset', path: item.path }, '已恢复默认菜单')}>恢复</Button>
    </>
  ) });
  return <>
    <PageHeading title="菜单配置" description="调整名称、顺序和显示。隐藏菜单不会取消页面权限，直接访问仍会校验角色。" />
    <section className="qa-panel qa-directory">
      <div className="qa-directory-toolbar"><DirectorySearch label="搜索路径、名称或分组" value={keyword} onChange={(q) => filter({ q })} /></div>
      <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={750} />
    </section>
    {selected && editable && <MenuEditor item={selected} onClose={() => setSelected(undefined)} />}
  </>;
}

export default function MenuSettingsPage() {
  return <div className="qa-page"><ManagementData>{({ navigation }) => navigation ? <MenuIndex rules={navigation} /> : <Alert type="warning" showIcon title="服务未返回菜单配置。" />}</ManagementData></div>;
}
