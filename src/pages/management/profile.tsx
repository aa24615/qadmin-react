import { Button, Descriptions, Form, Input, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import type { SessionRow } from '@/api/management-types';
import { DirectoryTable } from '@/components/directory';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { ManagementData, useManagementCommand } from '@/management/components';

const columns = (pending: boolean, revoke: (id: string) => void): TableColumnsType<SessionRow> => [
  { title: '设备', dataIndex: 'agent', width: 120 },
  { title: '登录时间', dataIndex: 'createdAt', width: 160, render: formatDateTime },
  { title: '状态', key: 'status', width: 110, render: (_, item) => item.current ? <Tag className="qa-brand-tag" variant="filled">当前</Tag> : item.active ? '有效' : '已结束' },
  { title: '操作', key: 'action', width: 90, render: (_, item) => item.revocable && !item.current ? <Button type="link" size="small" danger disabled={pending} onClick={() => revoke(item.id)}>结束</Button> : '—' },
];

export default function ProfilePage() {
  const [form] = Form.useForm<{ name: string; email: string }>();
  const { pending, run } = useManagementCommand();
  return (
    <div className="qa-page">
      <PageHeading title="个人中心" description="更新显示名称和邮箱，并管理自己的其他登录会话。" />
      <ManagementData>{({ profile }) => (
        <div className="qa-overview-grid">
          <section className="qa-panel qa-example-panel">
            <PanelHeading title="个人资料" />
            <Descriptions className="qa-section-body" column={1} items={[
              { key: 'account', label: '登录账号', children: profile.user.username },
              { key: 'role', label: '角色', children: profile.roleName },
              { key: 'unit', label: '部门', children: profile.unit ?? '未分配' },
              { key: 'position', label: '岗位', children: profile.position ?? '未分配' },
            ]} />
            <Form form={form} layout="vertical" className="qa-section-body" initialValues={{ name: profile.user.name, email: profile.user.email }}
              onFinish={(input) => void run({ type: 'profile.update', ...input }, '个人资料已更新')}>
              <Form.Item name="name" label="显示名称" rules={[{ required: true, whitespace: true, max: 32 }]}><Input maxLength={32} /></Form.Item>
              <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email', max: 100 }]}><Input maxLength={100} /></Form.Item>
              <Button type="primary" htmlType="submit" loading={pending}>保存资料</Button>
            </Form>
          </section>
          <section className="qa-panel qa-directory">
            <PanelHeading title="我的会话" description="当前会话需从账户菜单退出" />
            <div className="qa-section-body"><DirectoryTable rows={profile.sessions} columns={columns(pending, (id) => void run({ type: 'session.revoke', id }, '会话已结束'))} pagination={false} width={500} /></div>
          </section>
        </div>
      )}</ManagementData>
    </div>
  );
}
