import { Form, Input, Select } from 'antd';
import type { TableColumnsType } from 'antd';
import { Link } from 'react-router-dom';
import { approvalStages, requestKinds } from '@/api/management-types';
import type { Approval, RequestInput } from '@/api/management-types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useListUrl } from '@/core/list-url';
import { ApprovalTag, ManagedEditor, useManagementCommand } from './components';
import { approvalPath } from './paths';

const stages = Object.entries(approvalStages).map(([value, label]) => ({ value, label }));
const kinds = Object.entries(requestKinds).map(([value, label]) => ({ value, label }));

export function RequestEditor({ item, onClose }: { item?: Approval; onClose: () => void }) {
  const [form] = Form.useForm<RequestInput>();
  const { pending, run } = useManagementCommand();
  return (
    <ManagedEditor title={item ? '编辑申请草稿' : '新建申请'} form={form} name="approval-request" initialValues={item} pending={pending} onClose={onClose}
      onSave={async (input) => { if (await run({ type: 'request.save', id: item?.id, input }, '申请草稿已保存')) onClose(); }}>
      <Form.Item name="title" label="申请标题" rules={[{ required: true, whitespace: true, message: '请填写申请标题' }, { max: 80 }]}>
        <Input maxLength={80} placeholder="例如：申请项目工作区访问权限" />
      </Form.Item>
      <Form.Item name="kind" label="申请类型" rules={[{ required: true, message: '请选择申请类型' }]}><Select options={kinds} placeholder="选择类型" /></Form.Item>
      <Form.Item name="detail" label="申请说明" rules={[{ required: true, whitespace: true, message: '请填写申请说明' }, { max: 1000 }]}>
        <Input.TextArea rows={5} maxLength={1000} showCount />
      </Form.Item>
    </ManagedEditor>
  );
}

export function ApprovalDirectory({ items, reviewing }: { items: Approval[]; reviewing?: boolean }) {
  const { params, keyword, filter, pagination } = useListUrl();
  const stage = stages.find(({ value }) => value === params.get('stage'))?.value;
  const kind = kinds.find(({ value }) => value === params.get('kind'))?.value;
  const rows = [...items].filter((item) => (!stage || item.stage === stage) && (!kind || item.kind === kind)
    && matchKeyword(keyword, item.number, item.title, item.applicantName)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const columns: TableColumnsType<Approval> = [
    { title: '申请', key: 'name', width: 220, render: (_, item) => <div className="qa-stack-label"><Link className="qa-text-link qa-wrap-link" to={approvalPath(item.id, reviewing)}>{item.title}</Link><small>{item.number}</small></div> },
    { title: '类型', key: 'kind', width: 110, render: (_, item) => requestKinds[item.kind] },
    { title: '申请人', dataIndex: 'applicantName', width: 110, ellipsis: true },
    { title: '状态', key: 'stage', width: 110, render: (_, item) => <ApprovalTag stage={item.stage} /> },
    { title: '更新时间', dataIndex: 'updatedAt', width: 165, render: formatDateTime },
  ];
  return (
    <section className="qa-panel qa-directory" aria-label="申请列表">
      <div className="qa-directory-toolbar">
        <DirectorySearch label="搜索单号、标题或申请人" value={keyword} onChange={(q) => filter({ q })} />
        <Select className="qa-directory-filter" aria-label="筛选审批状态" allowClear value={stage} options={reviewing ? stages.filter(({ value }) => value !== 'draft') : stages} placeholder="全部状态" onChange={(value) => filter({ stage: value })} />
        <Select className="qa-directory-filter" aria-label="筛选申请类型" allowClear value={kind} options={kinds} placeholder="全部类型" onChange={(value) => filter({ kind: value })} />
      </div>
      <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={715} empty="没有符合条件的申请" />
    </section>
  );
}
