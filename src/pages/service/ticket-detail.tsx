import { Alert, Button, Descriptions, Select, Timeline } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { moveTickets } from '@/examples/model';
import { ticketsPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';
import { PriorityTag, statusOptions, StatusTag } from '@/examples/ticket-fields';

export default function TicketDetailPage() {
  const { ticketId } = useParams();
  const { data, run } = useExampleData();
  const navigate = useNavigate();
  const ticket = data.tickets.find(({ id }) => id === ticketId);
  if (!ticket) return (
    <div className="qa-page">
      <PageHeading title="工单不存在" description="记录可能已经删除，或链接不属于当前演示账号。" />
      <Alert type="warning" showIcon title="无法加载工单" action={<Link to={ticketsPath}>返回工单列表</Link>} />
    </div>
  );
  const lookup = (id: string) => data.dictionary.find((item) => item.id === id)?.label ?? '—';

  return (
    <div className="qa-page">
      <PageHeading title={ticket.title} description={`${ticket.number} · 工单详情`} actions={
        <><ExampleTag /><Button icon={<ArrowLeftOutlined />} onClick={() => void navigate(ticketsPath)}>返回工单列表</Button></>
      } />
      <div className="qa-overview-grid">
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="基本资料" description="从动态路由读取单条工单数据" extra={<StatusTag status={ticket.status} />} />
          <Descriptions className="qa-section-body" column={{ xs: 1, sm: 2 }} items={[
            { key: 'name', label: '申请人', children: ticket.requester },
            { key: 'department', label: '负责部门', children: data.departments.find(({ id }) => id === ticket.teamId)?.name ?? '—' },
            { key: 'type', label: '工单分类', children: lookup(ticket.categoryId) },
            { key: 'channel', label: '来源渠道', children: lookup(ticket.channelId) },
            { key: 'priority', label: '优先级', children: <PriorityTag priority={ticket.priority} /> },
            { key: 'date', label: '截止日期', children: ticket.dueOn },
          ]} />
          <div className="qa-example-prose"><strong>问题说明</strong><p>{ticket.description || '未填写说明'}</p></div>
        </section>
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="处理进度" description="状态变化会写入时间线" />
          <Select aria-label="工单处理状态" className="qa-full-width qa-section-body" value={ticket.status} options={statusOptions}
            onChange={(status) => run((current) => moveTickets(current, [ticket.id], status), '状态已更新')} />
          <Timeline className="qa-section-body" items={ticket.history.map(({ text, at }) => ({
            content: <div className="qa-stack-label"><strong>{text}</strong><time dateTime={at}>{formatDateTime(at)}</time></div>,
          }))} />
        </section>
      </div>
    </div>
  );
}
