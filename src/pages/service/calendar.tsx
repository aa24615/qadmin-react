import { useState } from 'react';
import { Badge, Calendar, Empty } from 'antd';
import { PageHeading, PanelHeading } from '@/components/page';
import { localDay } from '@/examples/model';
import { ExampleTag, useExampleData } from '@/examples/store';
import { StatusTag, TicketLink } from '@/examples/ticket-fields';

export default function TicketCalendarPage() {
  const [selected, setSelected] = useState(localDay);
  const { data } = useExampleData();
  const daily = new Map<string, number>();
  data.tickets.forEach(({ dueOn }) => daily.set(dueOn, (daily.get(dueOn) ?? 0) + 1));
  const tickets = data.tickets.filter(({ dueOn }) => dueOn === selected);

  return (
    <div className="qa-page">
      <PageHeading title="工单日程" description="按日期查看到期的工单，点击日历上的日期打开当天的任务列表。" actions={<ExampleTag />} />
      <div className="qa-overview-grid">
        <section className="qa-panel qa-example-panel qa-calendar">
          <Calendar fullscreen={false}
            onSelect={(value) => setSelected(value.format('YYYY-MM-DD'))}
            cellRender={(value, info) => {
              const count = info.type === 'date' ? daily.get(value.format('YYYY-MM-DD')) : undefined;
              return count ? <Badge color="var(--qa-accent)" text={String(count)} title={`${count} 条工单`} /> : null;
            }}
          />
        </section>
        <section className="qa-panel qa-example-panel">
          <PanelHeading title={selected} description={`共 ${tickets.length} 条到期工单`} />
          {tickets.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当天没有到期工单" /> : (
            <ul className="qa-example-list">
              {tickets.map((ticket) => <li key={ticket.id}><span className="qa-stack-label"><TicketLink ticket={ticket} /><small>{ticket.number}</small></span><StatusTag status={ticket.status} /></li>)}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
