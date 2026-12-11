import { Alert, Button, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import type { SessionRow } from '@/api/management-types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useListUrl } from '@/core/list-url';
import { ManagementData, useManagementCommand } from '@/management/components';

function SessionIndex({ items }: { items: SessionRow[] }) {
  const { keyword, filter, pagination } = useListUrl();
  const { pending, run } = useManagementCommand();
  const rows = items.filter((item) => matchKeyword(keyword, item.username, item.userName, item.agent));
  const columns: TableColumnsType<SessionRow> = [
    { title: '账号', key: 'user', width: 160, render: (_, item) => <div className="qa-stack-label"><strong>{item.userName}</strong><small>@{item.username}</small></div> },
    { title: '设备', dataIndex: 'agent', width: 120 },
    { title: '登录时间', dataIndex: 'createdAt', width: 160, render: formatDateTime },
    { title: '到期时间', dataIndex: 'expiresAt', width: 160, render: formatDateTime },
    { title: '状态', key: 'status', width: 120, render: (_, item) => item.current ? <Tag className="qa-brand-tag" variant="filled">当前会话</Tag> : item.active ? <Tag color="green" variant="filled">有效</Tag> : <Tag variant="filled">已结束</Tag> },
    { title: '操作', key: 'action', width: 90, render: (_, item) => item.revocable ? <Button type="link" size="small" danger disabled={pending} aria-label={`结束 ${item.username} 的会话`} onClick={() => void run({ type: 'session.revoke', id: item.id }, '会话已结束')}>结束</Button> : '—' },
  ];
  return <>
    <PageHeading title="在线会话" description="查看登录设备。结束会话后，对应浏览器的下一次请求会要求重新登录。" />
    <section className="qa-panel qa-directory">
      <div className="qa-directory-toolbar"><DirectorySearch label="搜索账号或设备" value={keyword} onChange={(q) => filter({ q })} /></div>
      <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={810} />
    </section>
  </>;
}

export default function SessionsPage() {
  return <div className="qa-page"><ManagementData>{({ sessions }) => sessions ? <SessionIndex items={sessions} /> : <Alert type="warning" showIcon title="服务未返回会话数据。" />}</ManagementData></div>;
}
