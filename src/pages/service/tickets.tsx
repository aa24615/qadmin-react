import { useState } from 'react';
import { Button, Drawer, Dropdown, Form, Popconfirm, Select, Space } from 'antd';
import type { TableColumnsType } from 'antd';
import { ApartmentOutlined, PlusOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { DirectorySearch, DirectoryTable } from '@/components/directory';
import { PageHeading } from '@/components/page';
import { matchKeyword } from '@/core/format';
import { useListUrl } from '@/core/list-url';
import { addTickets, defaultTicket, deleteTickets, editTicket, moveTickets } from '@/examples/model';
import type { Ticket, TicketInput, TicketStatus } from '@/examples/model';
import { boardPath, importPath } from '@/examples/paths';
import { ExampleTag, useExampleData } from '@/examples/store';
import { PriorityTag, statusOptions, StatusTag, TicketBasics, TicketLink, TicketSchedule } from '@/examples/ticket-fields';

function TicketEditor({ ticket, onClose }: { ticket?: Ticket; onClose: () => void }) {
  const [form] = Form.useForm<TicketInput>();
  const { data, run } = useExampleData();
  return (
    <Drawer title={ticket ? '编辑工单' : '新增工单'} size={550} open onClose={onClose} footer={
      <div className="qa-editor-footer"><Button onClick={onClose}>取消</Button><Button type="primary" onClick={() => form.submit()}>保存工单</Button></div>
    }>
      <Form<TicketInput>
        name="ticket-editor"
        form={form}
        layout="vertical"
        initialValues={ticket ?? defaultTicket(data)}
        onFinish={(input) => {
          if (run((current) => ticket ? editTicket(current, ticket.id, input) : addTickets(current, [input]), '工单已保存')) onClose();
        }}
      >
        <TicketBasics data={data} ticket={ticket} />
        <TicketSchedule data={data} />
      </Form>
    </Drawer>
  );
}

export default function TicketListPage() {
  const { data, run } = useExampleData();
  const navigate = useNavigate();
  const { params, keyword, filter, pagination } = useListUrl();
  const [editor, setEditor] = useState<{ ticket?: Ticket } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const status = statusOptions.find(({ value }) => value === params.get('status'))?.value;
  const team = data.departments.find(({ id }) => id === params.get('team'))?.id;
  const rows = data.tickets.filter((item) => (!status || item.status === status) && (!team || item.teamId === team)
    && matchKeyword(keyword, item.number, item.title, item.requester));
  const selectedIds = rows.filter(({ id }) => selected.includes(id)).map(({ id }) => id);
  const departments = new Map(data.departments.map(({ id, name }) => [id, name]));
  const columns: TableColumnsType<Ticket> = [
    { title: '工单', key: 'ticket', width: 230, render: (_, ticket) => <div className="qa-stack-label"><TicketLink ticket={ticket} /><small>{ticket.number} · {ticket.requester}</small></div> },
    { title: '负责部门', key: 'team', width: 124, render: (_, item) => departments.get(item.teamId) ?? '—' },
    { title: '优先级', key: 'priority', width: 82, render: (_, item) => <PriorityTag priority={item.priority} /> },
    { title: '状态', key: 'status', width: 94, render: (_, item) => <StatusTag status={item.status} /> },
    { title: '截止日期', dataIndex: 'dueOn', width: 110 },
    { title: '操作', key: 'actions', width: 82, render: (_, ticket) => <Button type="link" size="small" aria-label={`编辑 ${ticket.number}`} onClick={() => setEditor({ ticket })}>编辑</Button> },
  ];

  function setFilter(changes: Record<string, string | undefined>) {
    setSelected([]);
    filter(changes);
  }

  return (
    <div className="qa-page">
      <PageHeading title="工单列表" description="体验查询、分页、批量处理和抽屉编辑；记录与看板、日程同步。" actions={
        <><ExampleTag /><Button icon={<ApartmentOutlined />} onClick={() => void navigate(boardPath)}>打开看板</Button><Button icon={<UploadOutlined />} onClick={() => void navigate(importPath)}>导入</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => setEditor({})}>新增工单</Button></>
      } />
      <section className="qa-panel qa-directory" aria-label="工单记录">
        <div className="qa-directory-toolbar">
          <DirectorySearch label="搜索单号、标题或申请人" value={keyword} onChange={(q) => setFilter({ q })} />
          <Select<TicketStatus> className="qa-directory-filter" aria-label="筛选工单状态" value={status} options={statusOptions} placeholder="全部状态" allowClear onChange={(value) => setFilter({ status: value })} />
          <Select<string> className="qa-directory-filter" aria-label="筛选负责部门" value={team} options={data.departments.map(({ id, name }) => ({ value: id, label: name }))} placeholder="全部部门" allowClear onChange={(value) => setFilter({ team: value })} />
          <Button icon={<ReloadOutlined />} onClick={() => setFilter({ q: undefined, status: undefined, team: undefined })}>重置</Button>
        </div>
        {selectedIds.length > 0 && (
          <div className="qa-batch-bar">
            <span>已选 {selectedIds.length} 条</span>
            <Space wrap>
              <Dropdown trigger={['click']} menu={{
                items: statusOptions.map(({ value, label }) => ({ key: value, label })),
                onClick: ({ key }) => {
                  if (run((current) => moveTickets(current, selectedIds, key as TicketStatus), '已更新所选工单')) setSelected([]);
                },
              }}><Button size="small">批量调整状态</Button></Dropdown>
              <Popconfirm title={`删除这 ${selectedIds.length} 条工单？`} okButtonProps={{ danger: true, 'aria-label': '确认批量删除工单' }}
                onConfirm={() => { if (run((current) => deleteTickets(current, selectedIds), '已删除所选工单')) setSelected([]); }}>
                <Button size="small" danger>删除所选</Button>
              </Popconfirm>
            </Space>
          </div>
        )}
        <DirectoryTable rows={rows} columns={columns} pagination={pagination(rows.length)} width={780} empty="没有符合条件的工单"
          rowSelection={{ selectedRowKeys: selectedIds, preserveSelectedRowKeys: true, onChange: (keys) => setSelected(keys.map(String)) }} />
      </section>
      {editor && <TicketEditor ticket={editor.ticket} onClose={() => setEditor(null)} />}
    </div>
  );
}
