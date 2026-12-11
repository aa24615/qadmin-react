import { useState } from 'react';
import { App, Avatar, Button, Drawer, Form, Input, Popconfirm, Select, Space, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/api/client';
import { useRefreshConsole, useUsers } from '@/api/queries';
import { errorMessage } from '@/api/types';
import type { User, UserDirectory, UserInput, UserStatus } from '@/api/types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { LoadError, Loading, PageHeading } from '@/components/page';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useCan, useIdentity } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { permissions } from '@/core/permissions';

const statuses: { value: UserStatus; label: string }[] = [
  { value: 'enabled', label: '已启用' },
  { value: 'disabled', label: '已停用' },
];

function UserEditor({ user, roles, onClose }: { user?: User; roles: UserDirectory['roleOptions']; onClose: () => void }) {
  const [form] = Form.useForm<UserInput>();
  const { user: actor } = useIdentity();
  const { message } = App.useApp();
  const refresh = useRefreshConsole();
  const ownAccount = user?.id === actor.id;
  const mutation = useMutation({
    mutationFn: (input: UserInput) => api.saveUser(input, user?.id),
    onSuccess: async () => {
      void message.success(user ? '成员已更新' : '成员已新增');
      onClose();
      await refresh();
    },
    onError: (error) => { void message.error(errorMessage(error)); },
  });

  return (
    <Drawer
      title={user ? '编辑用户' : '新增用户'}
      size={450}
      open
      onClose={() => !mutation.isPending && onClose()}
      footer={<div className="qa-editor-footer"><Button disabled={mutation.isPending} onClick={onClose}>取消</Button><Button type="primary" loading={mutation.isPending} onClick={() => form.submit()}>保存用户</Button></div>}
    >
      <Form<UserInput> name="user-editor" layout="vertical" form={form} initialValues={user ?? { status: 'enabled' }} onFinish={(input) => mutation.mutate(input)}>
        <Form.Item name="username" label="登录账号" rules={[{ required: true, message: '请输入登录账号' }, { pattern: /^[a-z0-9][a-z0-9_.-]{2,31}$/i, message: '使用 3–32 位字母、数字或 . _ -，首位为字母或数字' }]}>
          <Input autoComplete="off" maxLength={32} placeholder="例如 qadmin-user" />
        </Form.Item>
        <Form.Item name="name" label="姓名" rules={[{ required: true, whitespace: true, message: '请输入姓名' }, { max: 32 }]}>
          <Input maxLength={32} placeholder="请输入成员姓名" />
        </Form.Item>
        <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email', message: '请输入有效的邮箱地址' }, { max: 100 }]}>
          <Input maxLength={100} type="email" placeholder="name@example.com" />
        </Form.Item>
        <Form.Item name="roleId" label="所属角色" rules={[{ required: true, message: '请选择角色' }]}>
          <Select
            disabled={ownAccount}
            placeholder="选择允许分配的角色"
            options={roles.filter(({ assignable }) => assignable).map(({ id, name }) => ({ value: id, label: name }))}
          />
        </Form.Item>
        <Form.Item name="status" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
          <Select disabled={ownAccount} options={statuses} />
        </Form.Item>
      </Form>
    </Drawer>
  );
}

export default function UsersPage() {
  const query = useUsers();
  const editable = useCan(permissions.usersWrite);
  const { user: actor } = useIdentity();
  const { message } = App.useApp();
  const refresh = useRefreshConsole();
  const { params, keyword, filter, pagination } = useListUrl();
  const [editor, setEditor] = useState<{ user?: User } | null>(null);
  const remove = useMutation({
    mutationFn: api.deleteUser,
    onSuccess: async () => { void message.success('成员已删除'); await refresh(); },
    onError: (error) => { void message.error(errorMessage(error)); },
  });
  const roles = query.data?.roleOptions ?? [];
  const roleFilter = roles.find(({ id }) => id === params.get('role'))?.id;
  const statusFilter = statuses.find(({ value }) => value === params.get('status'))?.value;
  const roleById = new Map(roles.map((item) => [item.id, item]));
  const users = (query.data?.items ?? []).filter((item) => (
    (!roleFilter || item.roleId === roleFilter)
    && (!statusFilter || item.status === statusFilter)
    && matchKeyword(keyword, item.username, item.name, item.email)
  ));

  const columns: TableColumnsType<User> = [
    { title: '成员', key: 'name', width: 194, render: (_, item) => (
      <div className="qa-user-cell"><Avatar className="qa-avatar" size={34}>{Array.from(item.name)[0] ?? 'Q'}</Avatar><span><strong>{item.name}</strong><small>@{item.username}</small></span></div>
    ) },
    { title: '邮箱', dataIndex: 'email', width: 210, ellipsis: true },
    { title: '所属角色', key: 'role', width: 126, render: (_, item) => <Tag className={item.roleId === 'admin' ? 'qa-brand-tag' : undefined} variant="filled">{roleById.get(item.roleId)?.name ?? '未知角色'}</Tag> },
    { title: '状态', key: 'status', width: 100, render: (_, item) => <Tag color={item.status === 'enabled' ? 'green' : 'default'} variant="filled">{item.status === 'enabled' ? '已启用' : '已停用'}</Tag> },
    { title: '创建时间', key: 'createdAt', width: 160, render: (_, item) => formatDateTime(item.createdAt) },
  ];
  if (editable) columns.push({
    title: '操作', key: 'actions', width: 128,
    render: (_, item) => item.locked || !roleById.get(item.roleId)?.assignable
      ? <span className="qa-muted">{item.locked ? '内置账号' : '不可编辑'}</span>
      : (
        <Space size={2}>
          <Button type="link" size="small" aria-label={`编辑 ${item.name}`} onClick={() => setEditor({ user: item })}>编辑</Button>
          {item.id !== actor.id && (
            <Popconfirm
              title="删除该用户？"
              description="删除后该账号不能再登录。"
              okText="删除"
              okButtonProps={{ danger: true, 'aria-label': '确认删除用户' }}
              onConfirm={() => remove.mutateAsync(item.id).catch(() => undefined)}
            >
              <Button type="link" size="small" danger disabled={remove.isPending} aria-label={`删除 ${item.name}`}>删除</Button>
            </Popconfirm>
          )}
        </Space>
      ),
  });

  return (
    <div className="qa-page">
      <PageHeading title="用户管理" description="维护成员账号、所属角色和启用状态。" actions={
        editable && <Button type="primary" icon={<PlusOutlined />} disabled={!roles.some(({ assignable }) => assignable)} onClick={() => setEditor({})}>新增用户</Button>
      } />
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && (
        <section className="qa-panel qa-directory" aria-label="用户列表">
          <div className="qa-directory-toolbar">
            <DirectorySearch label="搜索姓名、账号或邮箱" value={keyword} onChange={(q) => filter({ q })} />
            <Select className="qa-directory-filter" aria-label="筛选角色" placeholder="全部角色" allowClear value={roleFilter} options={roles.map(({ id, name }) => ({ value: id, label: name }))} onChange={(role) => filter({ role })} />
            <Select className="qa-directory-filter" aria-label="筛选状态" placeholder="全部状态" allowClear value={statusFilter} options={statuses} onChange={(status) => filter({ status })} />
            <Button icon={<ReloadOutlined />} onClick={() => filter({ q: undefined, role: undefined, status: undefined })}>重置</Button>
          </div>
          <DirectoryTable rows={users} columns={columns} pagination={pagination(users.length)} width={editable ? 918 : 790} empty="没有符合条件的用户" />
        </section>
      )}
      {editor && editable && <UserEditor user={editor.user} roles={roles} onClose={() => setEditor(null)} />}
    </div>
  );
}
