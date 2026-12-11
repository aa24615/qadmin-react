import { Button, Drawer, Empty, Segmented, Tag } from 'antd';
import { CheckCircleOutlined, NotificationOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { AnnouncementNotice } from '@/api/management-types';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { ManagementData, useManagementCommand } from '@/management/components';

type Filter = 'all' | 'unread' | 'read';

function NoticeList({ items }: { items: AnnouncementNotice[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string>();
  const { pending, run } = useManagementCommand();
  const notice = items.find(({ id }) => id === selected);
  const unread = items.filter(({ read }) => !read).length;
  const visible = items.filter(({ read }) => filter === 'all' || read === (filter === 'read'));
  return <>
    <PageHeading title="系统公告" description="查看向当前角色发布的公告。公告已读状态按账号保存。" actions={
      <Button icon={<CheckCircleOutlined />} disabled={unread === 0} loading={pending} onClick={() => void run({ type: 'announcement.readAll' }, '公告已全部标为已读')}>全部标为已读</Button>
    } />
    <section className="qa-panel qa-example-panel">
      <PanelHeading title="公告收件箱" description={`${unread} 条未读`} extra={<Segmented<Filter> aria-label="公告筛选" value={filter} onChange={setFilter} options={[
        { value: 'all', label: '全部' }, { value: 'unread', label: '未读' }, { value: 'read', label: '已读' },
      ]} />} />
      {visible.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有符合条件的公告" /> : <ul className="qa-example-list">
        {visible.map((item) => <li key={item.id}>
          <span className="qa-recent-icon"><NotificationOutlined /></span>
          <button type="button" className="qa-notice-button qa-stack-label" aria-label={`查看 ${item.title}`} onClick={() => {
            setSelected(item.id);
            if (!item.read) void run({ type: 'announcement.read', id: item.id });
          }}><strong>{item.title}</strong><small>{item.author} · {formatDateTime(item.publishedAt ?? '')}</small></button>
          {!item.read && <Tag className="qa-brand-tag" variant="filled">未读</Tag>}
        </li>)}
      </ul>}
    </section>
    {notice && <Drawer title={notice.title} size={560} open onClose={() => setSelected(undefined)}>
      <p className="qa-muted">{notice.author} · {formatDateTime(notice.publishedAt ?? '')}</p>
      <div className="qa-example-prose">{notice.body}</div>
    </Drawer>}
  </>;
}

export default function ManagementNoticesPage() {
  return <div className="qa-page"><ManagementData>{({ notices }) => <NoticeList items={notices} />}</ManagementData></div>;
}
