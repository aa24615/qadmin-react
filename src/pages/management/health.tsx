import { Alert, Descriptions } from 'antd';
import { Link } from 'react-router-dom';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { ManagementData } from '@/management/components';
import { managementPaths } from '@/management/paths';

export default function HealthPage() {
  return (
    <div className="qa-page">
      <PageHeading title="系统监控" description="查看当前工作区的账号、会话和待审批数量。" actions={<Link className="qa-text-link" to={managementPaths.jobs}>打开维护任务</Link>} />
      <ManagementData>{({ operations }) => operations ? (
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="运行概况" description={`检查时间 ${formatDateTime(operations.checkedAt)}`} />
          <Descriptions className="qa-section-body" column={{ xs: 1, sm: 2 }} items={[
            { key: 'adapter', label: '数据来源', children: operations.adapter },
            { key: 'users', label: '账号数量', children: operations.users },
            { key: 'sessions', label: '有效会话', children: operations.activeSessions },
            { key: 'pending', label: '待审批', children: operations.pendingApprovals },
            { key: 'runs', label: '最近维护', children: operations.runs[0] ? `${formatDateTime(operations.runs[0].at)} · ${operations.runs[0].detail}` : '尚未执行' },
          ]} />
        </section>
      ) : <Alert type="warning" showIcon title="服务未返回监控数据。" />}
      </ManagementData>
    </div>
  );
}
