import { useEffect, useState } from 'react';
import { Avatar, Button, Checkbox, Empty, Input, Segmented, Tag } from 'antd';
import { CheckSquareOutlined, CloseOutlined, PlusOutlined } from '@ant-design/icons';
import { PageHeading, PanelHeading } from '@/components/page';
import { QuickLinks } from '@/components/quick-links';
import { useIdentity } from '@/core/identity';
import { browserStorage, readJson } from '@/core/storage';

type Task = { id: string; title: string; done: boolean };
type Filter = 'all' | 'open' | 'done';

function isTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false;
  const task = value as Partial<Task>;
  return typeof task.id === 'string' && typeof task.title === 'string' && typeof task.done === 'boolean';
}

export default function WorkspacePage() {
  const { user, role } = useIdentity();
  const key = `qadmin.tasks.v1.${user.id}`;
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = readJson(browserStorage, key);
    return Array.isArray(saved) ? saved.filter(isTask) : [];
  });
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const pending = tasks.filter(({ done }) => !done).length;
  const shown = tasks.filter(({ done }) => filter === 'all' || (filter === 'done' ? done : !done));

  useEffect(() => {
    browserStorage.setItem(key, JSON.stringify(tasks));
  }, [key, tasks]);

  function addTask() {
    const title = draft.trim();
    if (!title) return;
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    setTasks((current) => [{ id, title, done: false }, ...current]);
    setDraft('');
    if (filter === 'done') setFilter('all');
  }

  return (
    <div className="qa-page">
      <PageHeading title="个人工作台" description="把个人待办与管理入口放在同一个工作空间。" />
      <section className="qa-panel qa-workspace-profile">
        <Avatar className="qa-avatar" size={58}>{Array.from(user.name)[0] ?? 'Q'}</Avatar>
        <div><h2>{user.name}的工作台</h2><p>{user.email}</p></div>
        <Tag className="qa-brand-tag" variant="filled">{role.name}</Tag>
      </section>
      <div className="qa-overview-grid">
        <section className="qa-panel qa-task-panel">
          <PanelHeading title="个人待办" description="只保存在当前浏览器，不会同步到服务端。" extra={<Tag variant="filled" icon={<CheckSquareOutlined />}>{pending} 项待完成</Tag>} />
          <form className="qa-task-input" onSubmit={(event) => { event.preventDefault(); addTask(); }}>
            <Input aria-label="待办内容" placeholder="记录一件待办事项…" maxLength={100} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <Button type="primary" icon={<PlusOutlined />} htmlType="submit" disabled={!draft.trim()}>添加待办</Button>
          </form>
          <Segmented<Filter> aria-label="筛选待办" value={filter} onChange={setFilter} options={[
            { label: '全部', value: 'all' }, { label: '待完成', value: 'open' }, { label: '已完成', value: 'done' },
          ]} />
          {shown.length === 0 ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有符合条件的待办" /> : (
            <ul className="qa-task-list">
              {shown.map(({ id, title, done }) => (
                <li key={id}>
                  <Checkbox checked={done} onChange={(event) => setTasks((current) => current.map((task) => task.id === id ? { ...task, done: event.target.checked } : task))}>
                    <span className={done ? 'qa-task-done' : undefined}>{title}</span>
                  </Checkbox>
                  <Button aria-label={`删除待办：${title}`} type="text" size="small" icon={<CloseOutlined />} onClick={() => setTasks((current) => current.filter((task) => task.id !== id))} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <QuickLinks />
      </div>
    </div>
  );
}
