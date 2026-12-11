import { Select, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import { useActivity } from '@/api/queries';
import { activityAreas } from '@/api/types';
import type { Activity } from '@/api/types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { LoadError, Loading, PageHeading } from '@/components/page';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useListUrl } from '@/core/list-url';

const columns: TableColumnsType<Activity> = [
  { title: '时间', dataIndex: 'at', width: 170, render: formatDateTime },
  { title: '账号', dataIndex: 'actor', width: 140 },
  { title: '事件', dataIndex: 'detail', ellipsis: true },
  { title: '结果', dataIndex: 'result', width: 90, render: (result: Activity['result']) => <Tag color={result === 'success' ? 'green' : 'red'} variant="filled">{result === 'success' ? '成功' : '失败'}</Tag> },
];

export default function LoginLogsPage() {
  const query = useActivity();
  const { params, keyword, filter, pagination } = useListUrl();
  const result = params.get('result') === 'success' || params.get('result') === 'failure' ? params.get('result') : undefined;
  const rows = (query.data ?? []).filter((item) => item.area === 'session' && (!result || item.result === result) && matchKeyword(keyword, item.actor, item.detail));
  return (
    <div className="qa-page">
      <PageHeading title="登录日志" description={`记录登录、退出和会话结束。模块标识为「${activityAreas.session}」。`} />
      {query.isPending && <div className="qa-panel"><Loading /></div>}
      {query.isError && <LoadError error={query.error} retry={() => void query.refetch()} />}
      {query.data && <section className="qa-panel qa-directory">
        <div className="qa-directory-toolbar">
          <DirectorySearch label="搜索账号或事件" value={keyword} onChange={(q) => filter({ q })} />
          <Select className="qa-directory-filter" aria-label="筛选登录结果" allowClear placeholder="全部结果" value={result} options={[{ value: 'success', label: '成功' }, { value: 'failure', label: '失败' }]} onChange={(value) => filter({ result: value })} />
        </div>
        <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={620} />
      </section>}
    </div>
  );
}
