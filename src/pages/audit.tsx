import { Button, Select, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { useActivity } from '@/api/queries';
import { activityAreas } from '@/api/types';
import type { Activity } from '@/api/types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { LoadError, Loading, PageHeading } from '@/components/page';
import { downloadCsv } from '@/core/csv';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useListUrl } from '@/core/list-url';

const areas = Object.entries(activityAreas).map(([value, label]) => ({ value, label }));
const results = [{ value: 'success', label: '成功' }, { value: 'failure', label: '失败' }];
const resultName = (result: Activity['result']) => result === 'success' ? '成功' : '失败';

const columns: TableColumnsType<Activity> = [
  { title: '时间', dataIndex: 'at', width: 172, render: formatDateTime },
  { title: '操作人', dataIndex: 'actor', width: 148, ellipsis: true },
  { title: '模块', dataIndex: 'area', width: 100, render: (area: Activity['area']) => <Tag variant="filled">{activityAreas[area]}</Tag> },
  { title: '操作详情', dataIndex: 'detail', ellipsis: true },
  { title: '结果', dataIndex: 'result', width: 98, render: (result: Activity['result']) => <Tag color={result === 'success' ? 'green' : 'red'} variant="filled">{resultName(result)}</Tag> },
];

export default function AuditPage() {
  const query = useActivity();
  const { params, keyword, filter, pagination } = useListUrl();
  const area = areas.find(({ value }) => value === params.get('area'))?.value;
  const result = results.find(({ value }) => value === params.get('result'))?.value;
  const rows = (query.data ?? []).filter((entry) => (!area || entry.area === area)
    && (!result || entry.result === result) && matchKeyword(keyword, entry.actor, entry.detail));

  function exportRows() {
    downloadCsv(`qadmin-activity-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['时间', '操作人', '模块', '操作详情', '结果'],
      ...rows.map((entry) => [entry.at, entry.actor, activityAreas[entry.area], entry.detail, resultName(entry.result)]),
    ]);
  }

  return (
    <div className="qa-page">
      <PageHeading title="操作日志" description="查询登录会话、成员维护和权限配置的操作记录。" actions={
        <Button icon={<DownloadOutlined />} disabled={rows.length === 0} onClick={exportRows}>导出筛选结果</Button>
      } />
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && (
        <section className="qa-panel qa-directory" aria-label="操作记录">
          <div className="qa-directory-toolbar">
            <DirectorySearch label="搜索操作人或操作详情" value={keyword} onChange={(q) => filter({ q })} />
            <Select className="qa-directory-filter" aria-label="筛选模块" placeholder="全部模块" allowClear value={area} options={areas} onChange={(value) => filter({ area: value })} />
            <Select className="qa-directory-filter" aria-label="筛选结果" placeholder="全部结果" allowClear value={result} options={results} onChange={(value) => filter({ result: value })} />
            <Button icon={<ReloadOutlined />} onClick={() => filter({ q: undefined, area: undefined, result: undefined })}>重置</Button>
          </div>
          <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={725} />
        </section>
      )}
    </div>
  );
}
