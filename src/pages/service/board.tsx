import { Button, Dropdown, Empty, Tag } from 'antd';
import { SwapOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { PageHeading } from '@/components/page';
import { moveTickets } from '@/examples/model';
import type { TicketStatus } from '@/examples/model';
import { requestPath, ticketsPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';
import { PriorityTag, statusOptions, TicketLink } from '@/examples/ticket-fields';

export default function TicketBoardPage() {
  const { data, run } = useExampleData();
  return (
    <div className="qa-page">
      <PageHeading title="工单看板" description="按处理阶段分组；在卡片上调整状态后，列表和通知会一起更新。"
        actions={<><ExampleTag /><Link className="qa-text-link" to={ticketsPath}>查看列表</Link><Link className="qa-text-link" to={requestPath}>新建申请</Link></>} />
      <div className="qa-board">
        {statusOptions.map(({ value, label }) => {
          const tickets = data.tickets.filter(({ status }) => status === value);
          return (
            <section className="qa-board-column" aria-label={label} key={value}>
              <div className="qa-board-heading"><h2><i className={`qa-stage-dot qa-stage-${value}`} />{label}</h2><Tag variant="filled">{tickets.length}</Tag></div>
              {tickets.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="此阶段暂无工单" />}
              {tickets.map((ticket) => (
                <article className="qa-panel qa-ticket-card" key={ticket.id}>
                  <div className="qa-ticket-meta"><span>{ticket.number}</span><PriorityTag priority={ticket.priority} /></div>
                  <TicketLink ticket={ticket} />
                  <div className="qa-ticket-bottom">
                    <span>{ticket.requester} · {ticket.dueOn}</span>
                    <Dropdown trigger={['click']} menu={{
                      items: statusOptions.filter((option) => option.value !== value).map(({ label: stage, value: key }) => ({ label: stage, key })),
                      onClick: ({ key }) => run((current) => moveTickets(current, [ticket.id], key as TicketStatus), '已调整工单状态'),
                    }}><Button size="small" type="text" icon={<SwapOutlined />} aria-label={`流转 ${ticket.number}`} /></Dropdown>
                  </div>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
