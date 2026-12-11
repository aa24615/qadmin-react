import { Form, Input, Select, Tag } from 'antd';
import { Link } from 'react-router-dom';
import { priorities, ticketStatuses } from './model';
import type { ExampleData, Priority, Ticket, TicketStatus } from './model';
import { ticketPath } from './paths';

export const statusOptions = (Object.keys(ticketStatuses) as TicketStatus[]).map((value) => ({ value, label: ticketStatuses[value] }));
export const priorityOptions = (Object.keys(priorities) as Priority[]).map((value) => ({ value, label: priorities[value] }));

export function TicketLink({ ticket }: { ticket: Ticket }) {
  return <Link className="qa-text-link qa-wrap-link" to={ticketPath(ticket.id)}>{ticket.title}</Link>;
}

export function StatusTag({ status }: { status: TicketStatus }) {
  return <Tag color={status === 'closed' ? 'green' : status === 'active' ? 'processing' : 'orange'} variant="filled">{ticketStatuses[status]}</Tag>;
}

export function PriorityTag({ priority }: { priority: Priority }) {
  return <Tag color={priority === 'high' ? 'volcano' : priority === 'normal' ? 'blue' : 'default'} variant="filled">{priorities[priority]}</Tag>;
}

export const basicTicketFields = ['title', 'requester', 'categoryId', 'channelId'] as const;
export const schedulingTicketFields = ['teamId', 'priority', 'dueOn', 'description'] as const;

export function TicketBasics({ data, ticket }: { data: ExampleData; ticket?: Ticket }) {
  return (
    <div className="qa-form-grid">
      <Form.Item className="qa-span-all" name="title" label="工单标题" rules={[{ required: true, whitespace: true, message: '请填写工单标题' }, { max: 80 }]}>
        <Input maxLength={80} placeholder="例如：开通新工作区权限" />
      </Form.Item>
      <Form.Item name="requester" label="申请人" rules={[{ required: true, whitespace: true, message: '请填写申请人' }, { max: 32 }]}>
        <Input maxLength={32} placeholder="填写姓名或团队" />
      </Form.Item>
      <Form.Item name="categoryId" label="工单分类" rules={[{ required: true, message: '请选择分类' }]}>
        <Select placeholder="选择分类" options={data.dictionary.filter((entry) => entry.group === 'category' && (entry.enabled || entry.id === ticket?.categoryId)).map((item) => ({
          value: item.id, label: item.enabled ? item.label : `${item.label}（已停用）`,
        }))} />
      </Form.Item>
      <Form.Item name="channelId" label="来源渠道" rules={[{ required: true, message: '请选择渠道' }]}>
        <Select placeholder="选择渠道" options={data.dictionary.filter((entry) => entry.group === 'channel' && (entry.enabled || entry.id === ticket?.channelId)).map((item) => ({
          value: item.id, label: item.enabled ? item.label : `${item.label}（已停用）`,
        }))} />
      </Form.Item>
    </div>
  );
}

export function TicketSchedule({ data }: { data: ExampleData }) {
  return (
    <div className="qa-form-grid">
      <Form.Item name="teamId" label="负责部门" rules={[{ required: true, message: '请选择负责部门' }]}>
        <Select placeholder="选择部门" options={data.departments.map(({ id, name }) => ({ value: id, label: name }))} />
      </Form.Item>
      <Form.Item name="priority" label="优先级" rules={[{ required: true, message: '请选择优先级' }]}>
        <Select options={priorityOptions} />
      </Form.Item>
      <Form.Item name="dueOn" label="截止日期" rules={[{ required: true, message: '请选择截止日期' }]}>
        <Input type="date" />
      </Form.Item>
      <Form.Item className="qa-span-all" name="description" label="问题说明" rules={[{ max: 500 }]}>
        <Input.TextArea rows={4} maxLength={500} showCount placeholder="补充具体需求或背景" />
      </Form.Item>
    </div>
  );
}
