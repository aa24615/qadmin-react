import { Alert, Button, Form, Input, Popconfirm, Select, Space } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { Announcement, AnnouncementDirectory, AnnouncementInput } from '@/api/management-types';
import { announcementStages } from '@/api/management-types';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { formatDateTime, matchKeyword } from '@/core/format';
import { useCan } from '@/core/identity';
import { useListUrl } from '@/core/list-url';
import { permissions } from '@/core/permissions';
import { AnnouncementTag, ManagedEditor, ManagementData, useManagementCommand } from '@/management/components';

const stages = Object.entries(announcementStages).map(([value, label]) => ({ value, label }));

function AnnouncementEditor({ item, roles, onClose }: { item?: Announcement; roles: AnnouncementDirectory['roles']; onClose: () => void }) {
  const [form] = Form.useForm<AnnouncementInput>();
  const { pending, run } = useManagementCommand();
  return (
    <ManagedEditor title={item ? '编辑公告' : '新增公告'} name="announcement" form={form} initialValues={item ?? { roleIds: [] }} pending={pending} onClose={onClose}
      onSave={async (input) => { if (await run({ type: 'announcement.save', input, id: item?.id }, '公告草稿已保存')) onClose(); }}>
      <Form.Item name="title" label="公告标题" rules={[{ required: true, whitespace: true, message: '请填写公告标题' }, { max: 80 }]}><Input maxLength={80} /></Form.Item>
      <Form.Item name="roleIds" label="可见角色" extra="不选择角色时，所有已登录账号均可看到。">
        <Select mode="multiple" options={roles.map(({ id, name }) => ({ label: name, value: id }))} placeholder="所有角色" />
      </Form.Item>
      <Form.Item name="body" label="公告内容" rules={[{ required: true, whitespace: true, message: '请填写公告内容' }, { max: 2400 }]}><Input.TextArea rows={7} maxLength={2400} showCount /></Form.Item>
    </ManagedEditor>
  );
}

function AnnouncementIndex({ items, roles }: AnnouncementDirectory) {
  const editable = useCan(permissions.announcementsWrite);
  const [editor, setEditor] = useState<{ item?: Announcement }>();
  const { params, keyword, filter, pagination } = useListUrl();
  const { pending, run } = useManagementCommand();
  const stage = stages.find(({ value }) => value === params.get('stage'))?.value;
  const roleById = new Map(roles.map(({ id, name }) => [id, name]));
  const rows = [...items].filter((item) => (!stage || item.stage === stage) && matchKeyword(keyword, item.title, item.author))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const columns: TableColumnsType<Announcement> = [
    { title: '公告', dataIndex: 'title', width: 185, ellipsis: true },
    { title: '投放范围', key: 'audience', width: 150, ellipsis: true, render: (_, item) => item.roleIds.length ? item.roleIds.map((id) => roleById.get(id) ?? '已删除角色').join('、') : '所有角色' },
    { title: '发布人', dataIndex: 'author', width: 105 },
    { title: '状态', key: 'stage', width: 92, render: (_, item) => <AnnouncementTag stage={item.stage} /> },
    { title: '更新时间', dataIndex: 'updatedAt', width: 155, render: formatDateTime },
  ];
  if (editable) columns.push({ title: '操作', key: 'actions', width: 155, render: (_, item) => item.stage === 'published' ? (
    <Button size="small" type="link" disabled={pending} aria-label={`撤下 ${item.title}`} onClick={() => void run({ type: 'announcement.withdraw', id: item.id }, '公告已撤下')}>撤下</Button>
  ) : (
    <Space size={2}>
      <Button size="small" type="link" aria-label={`编辑 ${item.title}`} onClick={() => setEditor({ item })}>编辑</Button>
      <Button size="small" type="link" disabled={pending} aria-label={`发布 ${item.title}`} onClick={() => void run({ type: 'announcement.publish', id: item.id }, '公告已发布')}>发布</Button>
      <Popconfirm title="删除该公告？" okButtonProps={{ danger: true, 'aria-label': '确认删除公告' }} onConfirm={() => run({ type: 'announcement.remove', id: item.id }, '公告已删除')}>
        <Button size="small" type="link" danger disabled={pending} aria-label={`删除 ${item.title}`}>删除</Button>
      </Popconfirm>
    </Space>
  ) });
  return <>
    <PageHeading title="公告管理" description="将公告发布到全体成员或指定角色；发布中的公告可以撤下后再编辑。" actions={
      editable && <Button icon={<PlusOutlined />} type="primary" onClick={() => setEditor({})}>新增公告</Button>
    } />
    <section className="qa-panel qa-directory">
      <div className="qa-directory-toolbar">
        <DirectorySearch label="搜索公告或发布人" value={keyword} onChange={(q) => filter({ q })} />
        <Select className="qa-directory-filter" aria-label="筛选公告状态" placeholder="全部状态" allowClear value={stage} options={stages} onChange={(value) => filter({ stage: value })} />
      </div>
      <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={editable ? 842 : 690} />
    </section>
    {editor && editable && <AnnouncementEditor item={editor.item} roles={roles} onClose={() => setEditor(undefined)} />}
  </>;
}

export default function AnnouncementsPage() {
  return <div className="qa-page"><ManagementData>{({ announcements }) => announcements ? <AnnouncementIndex {...announcements} /> : <Alert type="warning" showIcon title="服务未返回公告管理数据。" />}</ManagementData></div>;
}
