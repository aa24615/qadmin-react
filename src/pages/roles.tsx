import { useState } from 'react';
import { App, Button, Checkbox, Drawer, Form, Input, Popconfirm, Space, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined, SafetyCertificateOutlined, SettingOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/api/client';
import { useRefreshConsole, useRoles } from '@/api/queries';
import { errorMessage } from '@/api/types';
import type { RoleInput, RoleRow } from '@/api/types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { LoadError, Loading, PageHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { useCan, useIdentity } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { normalizePermissions, permissionGroups, permissions } from '@/core/permissions';
import type { Permission } from '@/core/permissions';

function PermissionMatrix({ id, value = [], onChange }: { id?: string; value?: Permission[]; onChange?: (value: Permission[]) => void }) {
  const { permissions: allowed } = useIdentity();
  function toggle(code: Permission, checked: boolean, dependent?: Permission) {
    const next = checked ? [...value, code] : value.filter((item) => item !== code && item !== dependent);
    onChange?.(normalizePermissions(next));
  }
  return (
    <div id={id} role="group" aria-label="权限矩阵" className="qa-permission-matrix">
      <div className="qa-permission-row qa-permission-head"><span>功能模块</span><span>查看</span><span>管理</span></div>
      {permissionGroups.map(({ label, read, write }) => (
        <div className="qa-permission-row" key={read}>
          <strong>{label}</strong>
          <Checkbox aria-label={`查看${label}`} checked={value.includes(read)} disabled={!allowed.includes(read)} onChange={(event) => toggle(read, event.target.checked, write)} />
          {write ? <Checkbox aria-label={`管理${label}`} checked={value.includes(write)} disabled={!allowed.includes(write)} onChange={(event) => toggle(write, event.target.checked)} /> : <span className="qa-muted">—</span>}
        </div>
      ))}
    </div>
  );
}

function RoleEditor({ role, onClose }: { role?: RoleRow; onClose: () => void }) {
  const [form] = Form.useForm<RoleInput>();
  const { message } = App.useApp();
  const refresh = useRefreshConsole();
  const mutation = useMutation({
    mutationFn: (input: RoleInput) => api.saveRole(input, role?.id),
    onSuccess: async () => {
      void message.success(role ? '角色已更新' : '角色已新增');
      onClose();
      await refresh();
    },
    onError: (error) => { void message.error(errorMessage(error)); },
  });

  return (
    <Drawer
      title={role ? '配置角色权限' : '新增角色'}
      size={480}
      open
      onClose={() => !mutation.isPending && onClose()}
      footer={<div className="qa-editor-footer"><Button disabled={mutation.isPending} onClick={onClose}>取消</Button><Button type="primary" loading={mutation.isPending} onClick={() => form.submit()}>保存角色</Button></div>}
    >
      <Form<RoleInput> name="role-editor" layout="vertical" form={form} initialValues={role ?? { description: '', permissions: [] }} onFinish={(input) => mutation.mutate(input)}>
        <Form.Item name="name" label="角色名称" rules={[{ required: true, whitespace: true, message: '请输入角色名称' }, { max: 24 }]}>
          <Input maxLength={24} placeholder="例如 客服主管" />
        </Form.Item>
        <Form.Item name="description" label="角色说明" rules={[{ max: 160 }]}>
          <Input.TextArea rows={3} maxLength={160} showCount placeholder="描述角色的使用范围" />
        </Form.Item>
        <Form.Item name="permissions" label="模块权限" extra="勾选管理会同时授予查看权限；运营概览和个人功能对所有已登录账号开放。">
          <PermissionMatrix />
        </Form.Item>
      </Form>
    </Drawer>
  );
}

export default function RolesPage() {
  const query = useRoles();
  const canEdit = useCan(permissions.rolesWrite);
  const { message } = App.useApp();
  const refresh = useRefreshConsole();
  const { keyword, filter, pagination } = useListUrl();
  const [editor, setEditor] = useState<{ role?: RoleRow } | null>(null);
  const remove = useMutation({
    mutationFn: api.deleteRole,
    onSuccess: async () => { void message.success('角色已删除'); await refresh(); },
    onError: (error) => { void message.error(errorMessage(error)); },
  });
  const roles = (query.data ?? []).filter(({ name, description }) => matchKeyword(keyword, name, description));
  const columns: TableColumnsType<RoleRow> = [
    { title: '角色', key: 'name', width: 184, render: (_, item) => (
      <div className="qa-user-cell"><span className="qa-role-icon"><SafetyCertificateOutlined /></span><span><strong>{item.name}</strong><small>{item.locked ? '内置角色' : '可配置角色'}</small></span></div>
    ) },
    { title: '说明', dataIndex: 'description', width: 190, ellipsis: true, render: (value: string) => value || '—' },
    {
      title: '已授权模块', key: 'permissions', width: 230, render: (_, item) => (
        <Space size={[0, 5]} wrap>
          {permissionGroups.filter(({ read }) => item.permissions.includes(read)).map(({ label, read, write }) => (
            <Tag className={write && item.permissions.includes(write) ? 'qa-brand-tag' : undefined} variant="filled" key={read}>{label}{write && item.permissions.includes(write) ? ' · 管理' : ' · 查看'}</Tag>
          ))}
          {item.permissions.length === 0 && <span className="qa-muted">仅基础访问</span>}
        </Space>
      ),
    },
    { title: '成员数', dataIndex: 'memberCount', width: 86, align: 'center' },
  ];
  if (canEdit) columns.push({
    title: '操作', key: 'actions', width: 144,
    render: (_, item) => item.manageable ? (
      <Space size={2}>
        <Button type="link" size="small" icon={<SettingOutlined />} aria-label={`配置 ${item.name}`} onClick={() => setEditor({ role: item })}>配置</Button>
        <Popconfirm title="删除该角色？" description="此操作不可撤销。" okText="删除" okButtonProps={{ danger: true }} onConfirm={() => remove.mutateAsync(item.id).catch(() => undefined)}>
          <Button type="link" size="small" danger title={item.memberCount ? '请先移除该角色的成员' : undefined} disabled={remove.isPending || item.memberCount > 0} aria-label={`删除 ${item.name}`}>删除</Button>
        </Popconfirm>
      </Space>
    ) : <span className="qa-muted">{item.locked ? '内置角色' : '不可配置'}</span>,
  });

  return (
    <div className="qa-page">
      <PageHeading title="角色权限" description="按岗位分配访问权限，分别控制页面查看和管理操作。" actions={canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({})}>新增角色</Button>} />
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && (
        <section className="qa-panel qa-directory" aria-label="角色列表">
          <div className="qa-directory-toolbar">
            <DirectorySearch label="搜索角色名称或说明" value={keyword} onChange={(q) => filter({ q })} />
            <span className="qa-muted qa-toolbar-note">用户可访问的菜单会随角色权限更新。</span>
          </div>
          <DirectoryTable rows={roles} columns={columns} pagination={pagination(roles.length)} width={canEdit ? 834 : 690} empty="没有符合条件的角色" />
        </section>
      )}
      {editor && canEdit && <RoleEditor role={editor.role} onClose={() => setEditor(null)} />}
    </div>
  );
}
