import { Alert, Button, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { maintenanceJobs } from '@/api/management-types';
import type { MaintenanceJob, MaintenanceRun } from '@/api/management-types';
import { DirectoryTable } from '@/components/directory';
import { PageHeading, PanelHeading } from '@/components/page';
import { formatDateTime } from '@/core/format';
import { useCan } from '@/core/identity';
import { permissions } from '@/core/permissions';
import { ManagementData, useManagementCommand } from '@/management/components';

const columns: TableColumnsType<MaintenanceRun> = [
  { title: '时间', dataIndex: 'at', width: 170, render: formatDateTime },
  { title: '任务', dataIndex: 'job', width: 150, render: (job: MaintenanceJob) => maintenanceJobs[job] },
  { title: '执行人', dataIndex: 'actor', width: 120 },
  { title: '结果', dataIndex: 'status', width: 100, render: (status: MaintenanceRun['status']) => <Tag color={status === 'done' ? 'green' : 'orange'} variant="filled">{status === 'done' ? '完成' : '需关注'}</Tag> },
  { title: '说明', dataIndex: 'detail', ellipsis: true },
];

export default function JobsPage() {
  const editable = useCan(permissions.operationsWrite);
  const { pending, run } = useManagementCommand();
  return (
    <div className="qa-page">
      <PageHeading title="维护任务" description="检查组织与公告引用，或清理已结束超过 7 天的会话记录。" />
      <ManagementData>{({ operations }) => operations ? <>
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="可执行任务" />
          <div className="qa-inline-actions qa-section-body">
            {(Object.keys(maintenanceJobs) as MaintenanceJob[]).map((job) => (
              <Button key={job} type="primary" disabled={!editable} loading={pending} onClick={() => void run({ type: 'maintenance.run', job }, '维护任务已完成')}>{maintenanceJobs[job]}</Button>
            ))}
          </div>
          {!editable && <p className="qa-muted">当前角色只能查看运行记录。</p>}
        </section>
        <section className="qa-panel qa-directory">
          <div className="qa-section-body"><DirectoryTable rows={operations.runs} columns={columns} pagination={operations.runs.length > 8 ? { pageSize: 8 } : false} width={760} empty="还没有维护记录" /></div>
        </section>
      </> : <Alert type="warning" showIcon title="服务未返回维护任务。" />}</ManagementData>
    </div>
  );
}
