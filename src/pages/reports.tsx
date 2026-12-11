import { useState } from 'react';
import { Alert, Button, Descriptions, Drawer, Empty, Input, Segmented, Statistic } from 'antd';
import type { TableColumnsType } from 'antd';
import { DownloadOutlined, FilterOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboard } from '@/api/queries';
import type { DashboardData, DashboardRange } from '@/api/types';
import { DirectoryTable } from '@/components/directory';
import { LoadError, Loading, PageHeading, PanelHeading } from '@/components/page';
import { downloadCsv } from '@/core/csv';
import { formatNumber } from '@/core/format';
import { useListUrl } from '@/core/list-url';

type ReportRow = DashboardData['trend'][number] & { id: string };
const successRate = ({ requests, failed }: ReportRow) => requests ? `${(Math.max(0, requests - failed) * 100 / requests).toFixed(2)}%` : '—';

export default function ReportPage() {
  const { params, filter, pagination } = useListUrl();
  const range: DashboardRange = params.get('range') === '30' ? 30 : 7;
  const query = useDashboard(range);
  const [detail, setDetail] = useState<ReportRow>();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const backwards = Boolean(from && to && from > to);
  const rows = backwards ? [] : (query.data?.trend ?? []).filter(({ date }) => (!from || date >= from) && (!to || date <= to))
    .map((item) => ({ id: item.date, ...item }));
  const totals = rows.reduce((result, row) => ({
    visits: result.visits + row.visits, requests: result.requests + row.requests, failed: result.failed + row.failed,
  }), { visits: 0, requests: 0, failed: 0 });
  const columns: TableColumnsType<ReportRow> = [
    { title: '日期', key: 'date', width: 140, render: (_, row) => <Button type="link" onClick={() => setDetail(row)}>{row.date}</Button> },
    { title: '访问量', dataIndex: 'visits', align: 'right', render: formatNumber },
    { title: '操作请求', dataIndex: 'requests', align: 'right', render: formatNumber },
    { title: '失败请求', dataIndex: 'failed', align: 'right', render: formatNumber },
    { title: '成功率', key: 'success', align: 'right', render: (_, row) => successRate(row) },
  ];

  return (
    <div className="qa-page">
      <PageHeading title="运营报表" description="按日查询和导出访问统计。点击表格中的日期可钻取指标明细。" actions={
        <Button disabled={!rows.length} icon={<DownloadOutlined />} onClick={() => downloadCsv('qadmin-traffic-report.csv', [
          ['日期', '访问量', '操作请求', '失败请求', '成功率'],
          ...rows.map((row) => [row.date, String(row.visits), String(row.requests), String(row.failed), successRate(row)]),
        ])}>导出报表</Button>
      } />
      <section className="qa-panel qa-example-panel qa-inline-actions">
        <Segmented<DashboardRange> aria-label="报表数据范围" value={range} options={[{ value: 7, label: '近 7 天' }, { value: 30, label: '近 30 天' }]}
          onChange={(value) => filter({ range: String(value), from: undefined, to: undefined })} />
        <label className="qa-date-filter">起始 <Input type="date" aria-label="报表起始日期" value={from} onChange={(event) => filter({ from: event.target.value })} /></label>
        <label className="qa-date-filter">截止 <Input type="date" aria-label="报表截止日期" value={to} onChange={(event) => filter({ to: event.target.value })} /></label>
        <Button icon={<FilterOutlined />} onClick={() => filter({ from: undefined, to: undefined })}>清空日期</Button>
      </section>
      {backwards && <Alert type="warning" showIcon title="起始日期不能晚于截止日期。" />}
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && <>
        <section className="qa-panel qa-example-panel">
          <div className="qa-report-metrics">
            <Statistic title="访问量" value={totals.visits} />
            <Statistic title="操作请求" value={totals.requests} />
            <Statistic title="失败请求" value={totals.failed} />
          </div>
          {rows.length ? (
            <div className="qa-trend-chart qa-section-body">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--qa-border)" strokeDasharray="4 5" />
                  <XAxis dataKey="date" tickLine={false} axisLine={false} minTickGap={20} tickFormatter={(value: string) => value.slice(5)} tick={{ fontSize: 11, fill: 'var(--qa-muted)' }} />
                  <YAxis width={47} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--qa-muted)' }} />
                  <Tooltip contentStyle={{ background: 'var(--qa-panel)', border: '1px solid var(--qa-border)', color: 'var(--qa-text)' }} />
                  <Bar dataKey="visits" name="访问量" fill="var(--qa-accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} maxBarSize={40} />
                  <Bar dataKey="requests" name="操作请求" fill="#31aa9b" radius={[4, 4, 0, 0]} isAnimationActive={false} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前日期范围无数据" />}
        </section>
        <section className="qa-panel qa-directory">
          <PanelHeading title="日报明细" description={`${rows.length} 天的数据`} />
          <div className="qa-section-body"><DirectoryTable rows={rows} columns={columns} width={600} pagination={pagination(rows.length)} /></div>
        </section>
      </>}
      {detail && <Drawer title={`指标明细 · ${detail.date}`} size={460} open onClose={() => setDetail(undefined)}>
        <Descriptions column={1} items={[
          { key: 'visits', label: '访问量', children: formatNumber(detail.visits) },
          { key: 'request', label: '操作请求', children: formatNumber(detail.requests) },
          { key: 'fail', label: '失败请求', children: formatNumber(detail.failed) },
          { key: 'success', label: '成功率', children: successRate(detail) },
        ]} />
      </Drawer>}
    </div>
  );
}
