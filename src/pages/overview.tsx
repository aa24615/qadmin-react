import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import {
  ArrowDownOutlined, ArrowRightOutlined, ArrowUpOutlined, CalendarOutlined, CheckCircleOutlined,
  DeploymentUnitOutlined, EyeOutlined, FileSearchOutlined, TeamOutlined,
} from '@ant-design/icons';
import { Button, Empty, Segmented, Tag } from 'antd';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { isDemo } from '@/api/client';
import { useActivity, useDashboard } from '@/api/queries';
import type { DashboardData, DashboardRange } from '@/api/types';
import { auditPath, workspacePath } from '@/app/modules';
import { OrbitArt } from '@/components/brand';
import { LoadError, Loading, PageHeading, PanelHeading } from '@/components/page';
import { QuickLinks } from '@/components/quick-links';
import { formatDateTime, formatNumber } from '@/core/format';
import { Can, useIdentity } from '@/core/identity';
import { permissions } from '@/core/permissions';
import { palettes, usePreferences } from '@/core/preferences';

const today = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'full' });

function Metric({ label, value, note, icon, tone }: {
  label: string;
  value: string;
  note: ReactNode;
  icon: ReactNode;
  tone: 'blue' | 'teal' | 'violet' | 'amber';
}) {
  return (
    <div className="qa-panel qa-metric">
      <div className="qa-metric-top"><span>{label}</span><span className={`qa-metric-icon qa-tone-${tone}`}>{icon}</span></div>
      <strong className="qa-metric-number">{value}</strong>
      <div className="qa-metric-note">{note}</div>
    </div>
  );
}

function Trend({ data, color }: { data: DashboardData['trend']; color: string }) {
  const fill = useId();
  return (
    <section className="qa-panel qa-chart-panel">
      <PanelHeading title="访问趋势" description="按天查看访问量与操作请求" />
      <div className="qa-chart-legend">
        <span><i style={{ background: color }} />访问量</span>
        <span><i style={{ background: '#2aab9e' }} />操作请求</span>
      </div>
      {data.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无趋势数据" /> : (
        <div className="qa-trend-chart" role="group" aria-label="访问量与操作请求趋势">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={fill} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity={0.24} />
                  <stop offset="100%" stopColor={color} stopOpacity={0.015} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--qa-border)" strokeDasharray="4 5" />
              <XAxis dataKey="date" tickFormatter={(value: string) => value.slice(5).replace('-', '/')} minTickGap={23} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--qa-muted)' }} tickMargin={10} />
              <YAxis width={47} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--qa-muted)' }} tickFormatter={formatNumber} />
              <Tooltip
                contentStyle={{ background: 'var(--qa-panel)', border: '1px solid var(--qa-border)', borderRadius: 10, color: 'var(--qa-text)' }}
                formatter={(value) => typeof value === 'number' ? formatNumber(value) : value}
              />
              <Area type="monotone" dataKey="visits" name="访问量" stroke={color} strokeWidth={2.6} fill={`url(#${fill})`} isAnimationActive={false} />
              <Area type="monotone" dataKey="requests" name="操作请求" stroke="#2aab9e" strokeWidth={2} strokeDasharray="5 4" fill="none" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

function Sources({ data, color }: { data: DashboardData['sources']; color: string }) {
  const colors = [color, '#2eb7a6', '#9c79ec', '#b5c5df'];
  const total = data.reduce((sum, item) => sum + item.visits, 0);
  const chartData = data.map((item, index) => ({ ...item, fill: colors[index % colors.length] }));
  return (
    <section className="qa-panel qa-chart-panel">
      <PanelHeading title="访问来源" description="当前区间的流量构成" />
      {total === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无来源数据" /> : (
        <>
          <div className="qa-donut">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie data={chartData} dataKey="visits" nameKey="name" innerRadius={56} outerRadius={72} paddingAngle={total > 0 && chartData.filter((item) => item.visits > 0).length > 1 ? 4 : 0} stroke="none" isAnimationActive={false} />
              </PieChart>
            </ResponsiveContainer>
            <div className="qa-donut-label"><strong>{formatNumber(total)}</strong><span>访问总量</span></div>
          </div>
          <ul className="qa-source-list">
            {chartData.map(({ name, visits, fill }) => (
              <li key={name}><span><i style={{ background: fill }} />{name}</span><b>{(visits * 100 / total).toFixed(0)}%</b></li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function RecentActivity() {
  const query = useActivity();
  return (
    <section className="qa-panel qa-recent-panel">
      <PanelHeading title="最近动态" description="最新的会话与配置变更" extra={<Link className="qa-text-link" to={auditPath}>全部记录 <ArrowRightOutlined /></Link>} />
      {query.isPending && <Loading />}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data?.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无操作记录" />}
      {query.data && query.data.length > 0 && (
        <ul className="qa-recent-list">
          {query.data.slice(0, 4).map(({ id, at, actor, detail, result }) => (
            <li key={id}>
              <span className={`qa-recent-icon${result === 'failure' ? ' is-failed' : ''}`}><FileSearchOutlined /></span>
              <span><strong>{detail}</strong><small>{actor}</small></span>
              <time dateTime={at}>{formatDateTime(at)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function OverviewData({ data }: { data: DashboardData }) {
  const { settings } = usePreferences();
  const visits = data.trend.reduce((sum, day) => sum + day.visits, 0);
  const requests = data.trend.reduce((sum, day) => sum + day.requests, 0);
  const failed = data.trend.reduce((sum, day) => sum + day.failed, 0);
  const delta = data.previousVisits > 0 ? (visits - data.previousVisits) * 100 / data.previousVisits : undefined;
  const color = palettes[settings.palette].color;

  return (
    <>
      <div className="qa-metric-grid">
        <Metric label="系统访问" value={formatNumber(visits)} icon={<EyeOutlined />} tone="blue" note={delta === undefined ? '暂无上期对比' : (
          <><b className={delta >= 0 ? 'qa-positive' : 'qa-negative'}>{delta >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />} {Math.abs(delta).toFixed(1)}%</b><span>较上一周期</span></>
        )} />
        <Metric label="已启用成员" value={formatNumber(data.enabledUsers)} icon={<TeamOutlined />} tone="teal" note={`共 ${formatNumber(data.totalUsers)} 个成员账号`} />
        <Metric label="操作请求" value={formatNumber(requests)} icon={<DeploymentUnitOutlined />} tone="violet" note={`最近 ${data.range} 天累计`} />
        <Metric label="请求成功率" value={requests ? `${(Math.max(0, requests - failed) * 100 / requests).toFixed(2)}%` : '—'} icon={<CheckCircleOutlined />} tone="amber" note={`${formatNumber(failed)} 次失败请求`} />
      </div>
      <div className="qa-overview-grid">
        <Trend data={data.trend} color={color} />
        <Sources data={data.sources} color={color} />
      </div>
    </>
  );
}

export default function OverviewPage() {
  const { user, role } = useIdentity();
  const [range, setRange] = useState<DashboardRange>(7);
  const query = useDashboard(range);

  return (
    <div className="qa-page">
      <PageHeading
        title="运营概览"
        description="查看系统运行指标和工作空间的最新动态。"
        actions={<>{isDemo && <Tag className="qa-brand-tag" variant="filled">演示数据</Tag>}<Segmented<DashboardRange> aria-label="指标时间范围" options={[{ value: 7, label: '近 7 天' }, { value: 30, label: '近 30 天' }]} value={range} onChange={setRange} /></>}
      />
      <section className="qa-overview-banner">
        <OrbitArt className="qa-banner-art" />
        <div className="qa-banner-copy">
          <div className="qa-overline"><span /> QADMIN CONSOLE</div>
          <h2>你好，{user.name}</h2>
          <p>当前以「{role.name}」身份访问控制台。</p>
          <Link className="qa-banner-link" to={workspacePath}>进入个人工作台 <ArrowRightOutlined /></Link>
        </div>
        <div className="qa-banner-date"><CalendarOutlined /> {today.format(new Date())}</div>
      </section>
      {query.isPending && <div className="qa-panel"><Loading label="正在载入指标" /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && <OverviewData data={query.data} />}
      <div className="qa-overview-grid qa-overview-bottom">
        <Can permission={permissions.auditRead}><RecentActivity /></Can>
        <QuickLinks />
      </div>
      <footer className="qa-page-footer">QAdmin 后台管理 <span>·</span> <Button type="link" size="small" href={undefined} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>返回顶部</Button></footer>
    </div>
  );
}
