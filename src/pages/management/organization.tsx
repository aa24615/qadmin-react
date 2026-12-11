import { Alert, Button, Form, Input, Popconfirm, Select, Tree } from 'antd';
import type { TreeDataNode } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useState } from 'react';
import type { Organization, OrgUnit } from '@/api/management-types';
import { DirectorySearch } from '@/components/directory';
import { PageHeading, PanelHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { useCan } from '@/core/identity';
import { permissions } from '@/core/permissions';
import { ManagementData, useManagementCommand } from '@/management/components';

function treeOf(units: OrgUnit[], keyword: string, parent: string | null = null): TreeDataNode[] {
  return units.filter((item) => item.parentId === parent).flatMap((item) => {
    const children = treeOf(units, keyword, item.id);
    return children.length || matchKeyword(keyword, item.name) ? [{ key: item.id, title: item.name, children }] : [];
  });
}

function OrgBoard({ organization }: { organization: Organization }) {
  const editable = useCan(permissions.organizationWrite);
  const { pending, run } = useManagementCommand();
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState(organization.units[0]?.id);
  const [draft, setDraft] = useState<string | null>(null);
  const selected = organization.units.find(({ id }) => id === selectedId) ?? organization.units[0];
  const members = organization.members.filter(({ assignment }) => assignment.unitId === selected?.id);
  const tree = treeOf(organization.units, keyword);

  return (
    <>
      <PageHeading title="成员组织" description="维护部门层级，并把成员分配到部门和岗位。" actions={
        editable && <Button type="primary" icon={<PlusOutlined />} onClick={() => setDraft('')}>新增顶级部门</Button>
      } />
      <div className="qa-tree-layout">
        <section className="qa-panel qa-example-panel">
          <PanelHeading title="部门" description={`${organization.units.length} 个`} />
          <div className="qa-section-body"><DirectorySearch label="搜索部门" value={keyword} onChange={setKeyword} /></div>
          {tree.length ? <Tree className="qa-section-body" blockNode showLine treeData={tree} selectedKeys={selected ? [selected.id] : []} onSelect={(keys) => { if (keys[0]) setSelectedId(String(keys[0])); }} /> : null}
        </section>
        <section className="qa-panel qa-example-panel">
          {selected && <>
            <PanelHeading title={selected.name} description="部门与成员" />
            {editable && <Form className="qa-section-body qa-inline-actions" key={selected.id} initialValues={{ name: selected.name }} onFinish={(values: { name: string }) => void run({ type: 'organization.save', id: selected.id, input: { name: values.name, parentId: selected.parentId } }, '部门已保存')}>
              <Form.Item name="name" rules={[{ required: true, whitespace: true, max: 36 }]} style={{ flex: 1, margin: 0 }}><Input aria-label="部门名称" maxLength={36} /></Form.Item>
              <Button htmlType="submit" type="primary" loading={pending}>保存名称</Button>
              <Button onClick={() => setDraft(selected.id)}>新增下级</Button>
              <Popconfirm title="删除该部门？" okButtonProps={{ danger: true, 'aria-label': '确认删除部门' }} onConfirm={() => run({ type: 'organization.remove', id: selected.id }, '部门已删除')}>
                <Button danger disabled={pending || organization.units.some(({ parentId }) => parentId === selected.id) || members.length > 0}>删除</Button>
              </Popconfirm>
            </Form>}
            <ul className="qa-example-list">
              {members.map((member) => (
                <li key={member.id}>
                  <span className="qa-stack-label"><strong>{member.name}</strong><small>@{member.username}</small></span>
                  <Select aria-label={`${member.name}的岗位`} style={{ width: 160 }} allowClear placeholder="未设岗位" disabled={!editable || pending} value={member.assignment.positionId ?? undefined}
                    options={organization.positions.map(({ id, title }) => ({ value: id, label: title }))}
                    onChange={(positionId) => void run({ type: 'member.assign', userId: member.id, assignment: { unitId: selected.id, positionId: positionId ?? null } }, '成员归属已更新')} />
                </li>
              ))}
              {members.length === 0 && <li className="qa-muted">此部门暂无成员</li>}
            </ul>
            {editable && <Select className="qa-section-body" aria-label="添加成员" placeholder="添加成员到此部门" style={{ width: '100%' }}
              options={organization.members.filter(({ assignment }) => assignment.unitId !== selected.id).map(({ id, name }) => ({ value: id, label: name }))}
              onChange={(userId) => void run({ type: 'member.assign', userId, assignment: { unitId: selected.id, positionId: organization.members.find(({ id }) => id === userId)?.assignment.positionId ?? null } }, '成员已加入部门')} />}
          </>}
        </section>
      </div>
      {draft !== null && editable && <Form className="qa-panel qa-example-panel qa-inline-actions" onFinish={(values: { name: string }) => {
        void run({ type: 'organization.save', input: { name: values.name, parentId: draft || null } }, '部门已新增').then((ok) => { if (ok) setDraft(null); });
      }}>
        <Form.Item name="name" rules={[{ required: true, whitespace: true, message: '请填写部门名称' }, { max: 36 }]} style={{ flex: 1, margin: 0 }}>
          <Input aria-label="新部门名称" maxLength={36} placeholder={draft ? '下级部门名称' : '顶级部门名称'} />
        </Form.Item>
        <Button htmlType="submit" type="primary" loading={pending}>创建</Button>
        <Button onClick={() => setDraft(null)}>取消</Button>
      </Form>}
    </>
  );
}

export default function OrganizationPage() {
  return <div className="qa-page"><ManagementData>{({ organization }) => organization ? <OrgBoard organization={organization} /> : <Alert type="warning" showIcon title="服务未返回组织数据。" />}</ManagementData></div>;
}
