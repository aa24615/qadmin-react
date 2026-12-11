import { useState } from 'react';
import { Button, Drawer, Empty, Segmented, Tag } from 'antd';
import { CheckCircleOutlined, MailOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { ticketPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';

type Filter = 'all' | 'unread' | 'read';

export default function InboxPage() {
  const { data, run } = useExampleData();
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string>();
  const unread = data.notices.filter(({ read }) => !read).length;
  const visible = data.notices.filter(({ read }) => filter === 'all' || read === (filter === 'read'));
  const notice = data.notices.find(({ id }) => id === selected);

  function readOne(id: string) {
    setSelected(id);
    run((current) => ({ ...current, notices: current.notices.map((item) => item.id === id ? { ...item, read: true } : item) }));
  }

  return (
    <div className="qa-page">
      <PageHeading title="消息通知" description="工单创建和状态变化时可收到示例通知；点击查看并标记为已读。" actions={
        <><ExampleTag /><Button icon={<CheckCircleOutlined />} disabled={unread === 0} onClick={() => run((current) => ({
          ...current, notices: current.notices.map((item) => ({ ...item, read: true })),
        }), '通知已全部标记为已读')}>全部标为已读</Button></>
      } />
      <section className="qa-panel qa-example-panel">
        <PanelHeading title="收件箱" description={`${unread} 条未读`} extra={<Segmented<Filter> aria-label="通知筛选" value={filter} onChange={setFilter} options={[
          { value: 'all', label: '全部' }, { value: 'unread', label: '未读' }, { value: 'read', label: '已读' },
        ]} />} />
        {visible.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有符合条件的通知" /> : (
          <ul className="qa-example-list">
            {visible.map((item) => <li key={item.id}>
              <span className="qa-recent-icon"><MailOutlined /></span>
              <button type="button" className="qa-notice-button qa-stack-label" onClick={() => readOne(item.id)}>
                <strong>{item.title}</strong><small>{item.detail}</small>
              </button>
              {!item.read && <Tag className="qa-brand-tag" variant="filled">未读</Tag>}
              <time className="qa-notice-time qa-muted" dateTime={item.at}>{formatDateTime(item.at)}</time>
            </li>)}
          </ul>
        )}
      </section>
      {notice && <Drawer title={notice.title} size={460} open onClose={() => setSelected(undefined)}>
        <p className="qa-example-prose">{notice.detail}</p>
        <p className="qa-muted">{formatDateTime(notice.at)}</p>
        {notice.ticketId && <Link className="qa-text-link" to={ticketPath(notice.ticketId)}>查看关联工单</Link>}
      </Drawer>}
    </div>
  );
}
