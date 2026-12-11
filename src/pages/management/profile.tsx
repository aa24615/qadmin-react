import { Alert, Avatar, Button, Descriptions, Form, Input, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { isDemo } from '@/api/client';
import type { SessionRow } from '@/api/management-types';
import { preferencesPath, resultPath } from '@/app/modules';
import { DirectoryTable } from '@/components/directory';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { ManagementData, useManagementCommand } from '@/management/components';
import { managementPaths } from '@/management/paths';

const columns = (pending: boolean, revoke: (id: string) => void): TableColumnsType<SessionRow> => [
  { title: '设备', dataIndex: 'agent', width: 120 },
  { title: '登录时间', dataIndex: 'createdAt', width: 160, render: formatDateTime },
  { title: '状态', key: 'status', width: 110, render: (_, item) => item.current ? <Tag className="qa-brand-tag" variant="filled">当前</Tag> : item.active ? '有效' : '已结束' },
  { title: '操作', key: 'action', width: 90, render: (_, item) => item.revocable && !item.current ? <Button type="link" size="small" danger disabled={pending} onClick={() => revoke(item.id)}>结束</Button> : '—' },
];

export default function ProfilePage() {
  const [form] = Form.useForm<{ name: string; email: string }>();
  const navigate = useNavigate();
  const { pending, run } = useManagementCommand();
  return (
    <div className="qa-page">
      <PageHeading title="个人中心" description="查看账号归属和会话，更新显示名称与邮箱。保存后进入操作结果页。" />
      <ManagementData>{({ profile }) => {
        const current = profile.sessions.find((item) => item.current);
        return (
          <>
            <div className="qa-overview-grid">
              <section className="qa-panel qa-example-panel">
                <div className="qa-profile-hero">
                  <Avatar size={56} className="qa-avatar">{Array.from(profile.user.name)[0] ?? 'Q'}</Avatar>
                  <div>
                    <h2>{profile.user.name}</h2>
                    <p>@{profile.user.username} · {profile.roleName}</p>
                  </div>
                  <Tag color={profile.user.status === 'enabled' ? 'green' : 'default'} variant="filled">{profile.user.status === 'enabled' ? '已启用' : '已停用'}</Tag>
                </div>
                <Descriptions className="qa-section-body" column={1} items={[
                  { key: 'account', label: '登录账号', children: profile.user.username },
                  { key: 'unit', label: '部门', children: profile.unit ?? '未分配' },
                  { key: 'position', label: '岗位', children: profile.position ?? '未分配' },
                  { key: 'created', label: '创建时间', children: formatDateTime(profile.user.createdAt) },
                  ...(current ? [
                    { key: 'signedIn', label: '本次登录', children: formatDateTime(current.createdAt) },
                    { key: 'expires', label: '会话到期', children: formatDateTime(current.expiresAt) },
                  ] : []),
                ]} />
                <Form form={form} layout="vertical" className="qa-section-body" initialValues={{ name: profile.user.name, email: profile.user.email }}
                  onFinish={async (input) => {
                    const saved = await run({ type: 'profile.update', ...input });
                    if (!saved) return;
                    const params = new URLSearchParams({
                      kind: 'success',
                      title: '资料已保存',
                      detail: '显示名称和邮箱已更新。',
                      back: managementPaths.profile,
                      next: '返回个人中心',
                    });
                    void navigate(`${resultPath}?${params.toString()}`);
                  }}>
                  <Form.Item name="name" label="显示名称" rules={[{ required: true, whitespace: true, max: 32 }]}><Input maxLength={32} /></Form.Item>
                  <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email', max: 100 }]}><Input maxLength={100} /></Form.Item>
                  <Button type="primary" htmlType="submit" loading={pending}>保存资料</Button>
                </Form>
                <div className="qa-inline-actions qa-section-body">
                  <Link className="qa-text-link" to={preferencesPath}>界面偏好</Link>
                  <Link className="qa-text-link" to={resultPath}>打开操作结果页</Link>
                </div>
              </section>
              <section className="qa-panel qa-directory">
                <PanelHeading title="我的会话" description="当前会话需从账户菜单或锁屏退出" />
                <div className="qa-section-body"><DirectoryTable rows={profile.sessions} columns={columns(pending, (id) => void run({ type: 'session.revoke', id }, '会话已结束'))} pagination={false} width={500} /></div>
              </section>
            </div>
            <Alert
              type="info"
              showIcon
              title="账号安全"
              description={isDemo
                ? '锁屏和登录使用同一套密码。演示环境沿用登录页上的演示密码，个人中心不能另行设置。'
                : '锁屏会用当前账号重新校验登录密码，不会另设解锁口令。'}
            />
          </>
        );
      }}</ManagementData>
    </div>
  );
}
