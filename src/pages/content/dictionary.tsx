import { useState } from 'react';
import { Button, Drawer, Form, Input, Popconfirm, Segmented, Space, Switch } from 'antd';
import type { TableColumnsType } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { useListUrl } from '@/core/list-url';
import { deleteDictionary, dictionaryGroups, saveDictionary } from '@/examples/model';
import type { DictionaryEntry, DictionaryGroup } from '@/examples/model';
import { ExampleTag, useExampleData } from '@/examples/store';

type EntryInput = Omit<DictionaryEntry, 'id'>;
const groups = (Object.keys(dictionaryGroups) as DictionaryGroup[]).map((value) => ({ value, label: dictionaryGroups[value] }));

function EntryEditor({ entry, group, onClose }: { entry?: DictionaryEntry; group: DictionaryGroup; onClose: () => void }) {
  const [form] = Form.useForm<EntryInput>();
  const { run } = useExampleData();
  return (
    <Drawer title={entry ? '编辑字典值' : '新增字典值'} size={430} open onClose={onClose} footer={
      <div className="qa-editor-footer"><Button onClick={onClose}>取消</Button><Button type="primary" onClick={() => form.submit()}>保存字典值</Button></div>
    }>
      <Form<EntryInput> name="dictionary-editor" form={form} layout="vertical" initialValues={entry ?? { group, enabled: true }} onFinish={(input) => {
        if (run((current) => saveDictionary(current, { ...input, group }, entry?.id), '字典值已保存')) onClose();
      }}>
        <Form.Item label="所属分组"><Input value={dictionaryGroups[group]} readOnly /></Form.Item>
        <Form.Item name="label" label="显示名称" rules={[{ required: true, whitespace: true, message: '请填写显示名称' }, { max: 32 }]}>
          <Input maxLength={32} placeholder="例如：内部服务" />
        </Form.Item>
        <Form.Item name="code" label="编码" rules={[{ required: true, message: '请填写编码' }, { pattern: /^[a-z][a-z0-9_-]{1,39}$/i, message: '编码须以字母开头，长度 2–40' }]}>
          <Input maxLength={40} placeholder="例如：internal-service" />
        </Form.Item>
        <Form.Item name="enabled" label="启用" valuePropName="checked"><Switch aria-label="启用字典值" /></Form.Item>
      </Form>
    </Drawer>
  );
}

export default function DictionaryPage() {
  const { data, run } = useExampleData();
  const { params, keyword, filter, pagination } = useListUrl();
  const [editor, setEditor] = useState<{ entry?: DictionaryEntry } | null>(null);
  const group = groups.find(({ value }) => value === params.get('group'))?.value ?? 'category';
  const rows = data.dictionary.filter((entry) => entry.group === group && matchKeyword(keyword, entry.label, entry.code));
  const counts = new Map<string, number>();
  data.tickets.forEach(({ categoryId, channelId }) => {
    counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
    counts.set(channelId, (counts.get(channelId) ?? 0) + 1);
  });
  const columns: TableColumnsType<DictionaryEntry> = [
    { title: '显示名称', dataIndex: 'label', width: 170 },
    { title: '编码', dataIndex: 'code', width: 155, render: (code: string) => <code>{code}</code> },
    { title: '启用', key: 'enabled', width: 90, render: (_, entry) => <Switch aria-label={`启用 ${entry.label}`} checked={entry.enabled}
      onChange={(enabled) => run((current) => saveDictionary(current, { ...entry, enabled }, entry.id))} /> },
    { title: '引用工单', key: 'count', width: 90, render: (_, { id }) => counts.get(id) ?? 0 },
    { title: '操作', key: 'actions', width: 130, render: (_, entry) => (
      <Space size={2}>
        <Button type="link" size="small" aria-label={`编辑 ${entry.label}`} onClick={() => setEditor({ entry })}>编辑</Button>
        <Popconfirm title="删除该字典值？" okButtonProps={{ danger: true, 'aria-label': '确认删除字典值' }} onConfirm={() => run((current) => deleteDictionary(current, entry.id), '字典值已删除')}>
          <Button type="link" size="small" danger disabled={Boolean(counts.get(entry.id))} aria-label={`删除 ${entry.label}`}>删除</Button>
        </Popconfirm>
      </Space>
    ) },
  ];

  return (
    <div className="qa-page">
      <PageHeading title="数据字典" description="集中维护工单表单选项；停用影响新选择，不会抹掉已有工单的值。" actions={
        <><ExampleTag /><Button icon={<PlusOutlined />} type="primary" onClick={() => setEditor({})}>新增字典值</Button></>
      } />
      <section className="qa-panel qa-directory">
        <div className="qa-directory-toolbar">
          <Segmented<DictionaryGroup> aria-label="字典分组" value={group} options={groups} onChange={(value) => filter({ group: value, q: undefined })} />
          <DirectorySearch label="搜索字典名或编码" value={keyword} onChange={(q) => filter({ q })} />
        </div>
        <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={640} />
      </section>
      {editor && <EntryEditor entry={editor.entry} group={group} onClose={() => setEditor(null)} />}
    </div>
  );
}
