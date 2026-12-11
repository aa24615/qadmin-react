import { Alert, Button, Form, Input, Popconfirm, Space } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { Organization, Position } from '@/api/management-types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { useCan } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { permissions } from '@/core/permissions';
import { ManagedEditor, ManagementData, useManagementCommand } from '@/management/components';

type PositionInput = Omit<Position, 'id'>;

function PositionEditor({ item, onClose }: { item?: Position; onClose: () => void }) {
  const [form] = Form.useForm<PositionInput>();
  const { pending, run } = useManagementCommand();
  return (
    <ManagedEditor title={item ? '编辑岗位' : '新增岗位'} form={form} name="position" initialValues={item} pending={pending} onClose={onClose}
      onSave={async (input) => { if (await run({ type: 'position.save', id: item?.id, input }, '岗位已保存')) onClose(); }}>
      <Form.Item name="title" label="岗位名称" rules={[{ required: true, whitespace: true, max: 36 }]}><Input maxLength={36} /></Form.Item>
      <Form.Item name="code" label="岗位编码" rules={[{ required: true, pattern: /^[a-z][a-z0-9_-]+$/i, message: '以字母开头，可含数字、_ 和 -' }]}><Input maxLength={32} /></Form.Item>
      <Form.Item name="description" label="说明" rules={[{ max: 200 }]}><Input.TextArea rows={3} maxLength={200} /></Form.Item>
    </ManagedEditor>
  );
}

function PositionIndex({ organization }: { organization: Organization }) {
  const editable = useCan(permissions.organizationWrite);
  const [editor, setEditor] = useState<{ item?: Position }>();
  const { keyword, filter, pagination } = useListUrl();
  const { pending, run } = useManagementCommand();
  const counts = new Map<string, number>();
  organization.members.forEach(({ assignment }) => { if (assignment.positionId) counts.set(assignment.positionId, (counts.get(assignment.positionId) ?? 0) + 1); });
  const rows = organization.positions.filter(({ title, code }) => matchKeyword(keyword, title, code));
  const columns: TableColumnsType<Position> = [
    { title: '岗位', dataIndex: 'title', width: 150 },
    { title: '编码', dataIndex: 'code', width: 130, render: (code: string) => <code>{code}</code> },
    { title: '说明', dataIndex: 'description', ellipsis: true, render: (value: string) => value || '—' },
    { title: '成员', key: 'count', width: 80, render: (_, item) => counts.get(item.id) ?? 0 },
  ];
  if (editable) columns.push({ title: '操作', key: 'actions', width: 130, render: (_, item) => (
    <Space size={2}>
      <Button type="link" size="small" aria-label={`编辑 ${item.title}`} onClick={() => setEditor({ item })}>编辑</Button>
      <Popconfirm title="删除该岗位？" okButtonProps={{ danger: true, 'aria-label': '确认删除岗位' }} onConfirm={() => run({ type: 'position.remove', id: item.id }, '岗位已删除')}>
        <Button type="link" size="small" danger disabled={pending || Boolean(counts.get(item.id))} aria-label={`删除 ${item.title}`}>删除</Button>
      </Popconfirm>
    </Space>
  ) });
  return <>
    <PageHeading title="岗位管理" description="岗位编码用于区分职责；仍有成员时不能删除。" actions={editable && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({})}>新增岗位</Button>} />
    <section className="qa-panel qa-directory">
      <div className="qa-directory-toolbar"><DirectorySearch label="搜索岗位或编码" value={keyword} onChange={(q) => filter({ q })} /></div>
      <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={700} />
    </section>
    {editor && editable && <PositionEditor item={editor.item} onClose={() => setEditor(undefined)} />}
  </>;
}

export default function PositionsPage() {
  return <div className="qa-page"><ManagementData>{({ organization }) => organization ? <PositionIndex organization={organization} /> : <Alert type="warning" showIcon title="服务未返回岗位数据。" />}</ManagementData></div>;
}
