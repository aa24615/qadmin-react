import { useState } from 'react';
import { Button, Descriptions, Drawer, Empty, Form, Input, Popconfirm, Select, Tree } from 'antd';
import type { TreeDataNode } from 'antd';
import { ApartmentOutlined, PlusOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { DirectorySearch } from '@/components/directory';
import { PageHeading, PanelHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { deleteDepartment, saveDepartment } from '@/examples/model';
import type { Department } from '@/examples/model';
import { ticketsPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';

type DepartmentInput = Omit<Department, 'id'>;

function isDescendant(items: Department[], candidate: Department, ancestor: string) {
  let cursor: Department | undefined = candidate;
  const seen = new Set<string>();
  while (cursor && !seen.has(cursor.id)) {
    if (cursor.id === ancestor) return true;
    seen.add(cursor.id);
    cursor = items.find(({ id }) => id === cursor?.parentId);
  }
  return false;
}

function createTree(items: Department[], keyword: string, parent: string | null = null, parents = new Set<string>()): TreeDataNode[] {
  return items.filter((item) => item.parentId === parent && !parents.has(item.id)).flatMap((item) => {
    const children = createTree(items, keyword, item.id, new Set([...parents, item.id]));
    return children.length || matchKeyword(keyword, item.name, item.owner)
      ? [{ key: item.id, title: item.name, children }]
      : [];
  });
}

function DepartmentEditor({ department, parentId, onClose }: { department?: Department; parentId: string | null; onClose: () => void }) {
  const [form] = Form.useForm<DepartmentInput>();
  const { data, run } = useExampleData();
  return (
    <Drawer title={department ? '编辑部门' : '新增部门'} size={420} open onClose={onClose} footer={
      <div className="qa-editor-footer"><Button onClick={onClose}>取消</Button><Button type="primary" onClick={() => form.submit()}>保存部门</Button></div>
    }>
      <Form<DepartmentInput> form={form} name="department-editor" layout="vertical" initialValues={{
        name: department?.name ?? '', owner: department?.owner ?? '', parentId: parentId ?? '',
      }} onFinish={(input) => {
        if (run((current) => saveDepartment(current, { ...input, parentId: input.parentId || null }, department?.id), '部门已保存')) onClose();
      }}>
        <Form.Item name="name" label="部门名称" rules={[{ required: true, whitespace: true, message: '请填写部门名称' }, { max: 32 }]}>
          <Input maxLength={32} placeholder="例如：业务支持组" />
        </Form.Item>
        <Form.Item name="owner" label="负责人"><Input maxLength={32} placeholder="选填，部门的主要联系人" /></Form.Item>
        <Form.Item name="parentId" label="上级部门">
          <Select options={[{ value: '', label: '无（顶级部门）' }, ...data.departments.filter((item) => !department || !isDescendant(data.departments, item, department.id)).map(({ id, name }) => ({ value: id, label: name }))]} />
        </Form.Item>
      </Form>
    </Drawer>
  );
}

export default function DepartmentsPage() {
  const { data, run } = useExampleData();
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  const [expanded, setExpanded] = useState(() => data.departments.filter(({ parentId }) => parentId === null).map(({ id }) => id));
  const [editor, setEditor] = useState<{ parentId: string | null; department?: Department } | null>(null);
  const selected = data.departments.find(({ id }) => id === selectedId) ?? data.departments[0];
  const childCount = data.departments.filter(({ parentId }) => parentId === selected?.id).length;
  const ticketCount = data.tickets.filter(({ teamId }) => teamId === selected?.id).length;
  const tree = createTree(data.departments, keyword);

  return (
    <div className="qa-page">
      <PageHeading title="组织架构" description="编辑部门层级，并从当前部门查看关联工单。" actions={
        <><ExampleTag /><Button icon={<PlusOutlined />} type="primary" onClick={() => setEditor({ parentId: null })}>新增顶级部门</Button></>
      } />
      <div className="qa-tree-layout">
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="部门树" description={`${data.departments.length} 个部门`} />
          <div className="qa-section-body"><DirectorySearch label="搜索部门或负责人" value={keyword} onChange={setKeyword} /></div>
          {tree.length ? <Tree className="qa-section-body" blockNode showLine treeData={tree} selectedKeys={selected ? [selected.id] : []}
            autoExpandParent={Boolean(keyword.trim())} expandedKeys={keyword.trim() ? data.departments.map(({ id }) => id) : expanded}
            onExpand={(keys) => setExpanded(keys.map(String))} onSelect={(keys) => { if (keys[0]) setSelectedId(String(keys[0])); }} />
            : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配的部门" />}
        </section>
        <section className="qa-panel qa-example-panel">
          {selected ? (
            <>
              <PanelHeading title={selected.name} description="部门详情" extra={<ApartmentOutlined />} />
              <Descriptions className="qa-section-body" column={{ xs: 1, sm: 2 }} items={[
                { key: 'id', label: '部门标识', children: <code>{selected.id}</code> },
                { key: 'owner', label: '负责人', children: selected.owner || '未指定' },
                { key: 'parent', label: '上级部门', children: data.departments.find(({ id }) => id === selected.parentId)?.name ?? '无（顶级部门）' },
                { key: 'count', label: '下级部门', children: `${childCount} 个` },
                { key: 'ticket', label: '关联工单', children: <Link className="qa-text-link" to={`${ticketsPath}?team=${encodeURIComponent(selected.id)}`}>查看 {ticketCount} 条</Link> },
              ]} />
              <div className="qa-inline-actions qa-section-body">
                <Button type="primary" onClick={() => setEditor({ department: selected, parentId: selected.parentId })}>编辑部门</Button>
                <Button onClick={() => { setExpanded((keys) => [...new Set([...keys, selected.id])]); setEditor({ parentId: selected.id }); }}>新增下级</Button>
                <Popconfirm title="删除该部门？" description="有子部门或工单时不能删除。" okButtonProps={{ danger: true, 'aria-label': '确认删除部门' }} onConfirm={() => run((current) => deleteDepartment(current, selected.id), '部门已删除')}>
                  <Button danger disabled={childCount + ticketCount > 0}>删除部门</Button>
                </Popconfirm>
              </div>
            </>
          ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="请先新增一个部门" />}
        </section>
      </div>
      {editor && <DepartmentEditor {...editor} onClose={() => setEditor(null)} />}
    </div>
  );
}
