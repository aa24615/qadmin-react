export const ticketStatuses = {
  open: '待处理',
  active: '处理中',
  closed: '已完成',
} as const;
export const priorities = { low: '低', normal: '普通', high: '紧急' } as const;
export const dictionaryGroups = { category: '工单分类', channel: '来源渠道' } as const;

export type TicketStatus = keyof typeof ticketStatuses;
export type Priority = keyof typeof priorities;
export type DictionaryGroup = keyof typeof dictionaryGroups;

export type TicketInput = {
  title: string;
  requester: string;
  teamId: string;
  categoryId: string;
  channelId: string;
  priority: Priority;
  dueOn: string;
  description: string;
};

export type Ticket = TicketInput & {
  id: string;
  number: string;
  status: TicketStatus;
  history: { text: string; at: string }[];
};

export type Department = { id: string; name: string; owner: string; parentId: string | null };
export type DictionaryEntry = { id: string; group: DictionaryGroup; label: string; code: string; enabled: boolean };
export type ExampleSettings = { defaultPriority: Priority; dueInDays: number; notifyOnChange: boolean };
export type Notice = { id: string; title: string; detail: string; at: string; read: boolean; ticketId?: string };

export type ExampleData = {
  version: 1;
  sequence: number;
  tickets: Ticket[];
  departments: Department[];
  dictionary: DictionaryEntry[];
  settings: ExampleSettings;
  notices: Notice[];
};

export const defaultExampleSettings: ExampleSettings = { defaultPriority: 'normal', dueInDays: 3, notifyOnChange: true };
const newId = (): string => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function localDay(offset = 0, date = new Date()): string {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}

function isDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(time.getTime()) && time.toISOString().slice(0, 10) === value;
}

function text(value: string, label: string, length: number, optional = false) {
  const clean = value.trim();
  if ((!optional && !clean) || clean.length > length) throw new Error(`${label}${optional ? '不能超过' : '须为 1–'}${length} 个字符。`);
  return clean;
}

export function defaultTicket(data: ExampleData): Pick<TicketInput, 'priority' | 'dueOn'> {
  return { priority: data.settings.defaultPriority, dueOn: localDay(data.settings.dueInDays) };
}

export function validateTicket(data: ExampleData, input: TicketInput, existing?: Ticket): TicketInput {
  const title = text(input.title, '工单标题', 80);
  const requester = text(input.requester, '申请人', 32);
  const description = text(input.description ?? '', '问题说明', 500, true);
  if (!data.departments.some(({ id }) => id === input.teamId)) throw new Error('请选择有效的负责部门。');
  for (const [group, id, unchanged] of [
    ['category', input.categoryId, existing?.categoryId], ['channel', input.channelId, existing?.channelId],
  ] as const) {
    if (!data.dictionary.some((entry) => entry.id === id && entry.group === group && (entry.enabled || id === unchanged))) {
      throw new Error(`请选择可用的${dictionaryGroups[group]}。`);
    }
  }
  if (!Object.hasOwn(priorities, input.priority)) throw new Error('优先级无效。');
  if (!isDay(input.dueOn)) throw new Error('请选择有效的截止日期。');
  return { title, requester, description, teamId: input.teamId, categoryId: input.categoryId, channelId: input.channelId, priority: input.priority, dueOn: input.dueOn };
}

function withNotice(data: ExampleData, notice: Omit<Notice, 'id' | 'read'>): ExampleData {
  return data.settings.notifyOnChange ? {
    ...data, notices: [{ id: newId(), read: false, ...notice }, ...data.notices].slice(0, 100),
  } : data;
}

export function addTickets(data: ExampleData, inputs: TicketInput[], now = new Date()): ExampleData {
  if (inputs.length === 0 || data.tickets.length + inputs.length > 500) throw new Error('一次至少创建 1 条，演示区最多保存 500 条工单。');
  const at = now.toISOString();
  const tickets = inputs.map((input, index): Ticket => {
    const serial = data.sequence + index;
    return {
      ...validateTicket(data, input),
      id: `ticket-${serial}`,
      number: `QA-${String(serial).padStart(4, '0')}`,
      status: 'open',
      history: [{ text: '创建工单', at }],
    };
  });
  return withNotice({ ...data, sequence: data.sequence + tickets.length, tickets: [...tickets, ...data.tickets] }, {
    title: tickets.length === 1 ? '收到一条新工单' : '批量创建工单',
    detail: tickets.length === 1 ? tickets[0].title : `成功导入 ${tickets.length} 条工单。`,
    ticketId: tickets.length === 1 ? tickets[0].id : undefined,
    at,
  });
}

export function editTicket(data: ExampleData, id: string, input: TicketInput, now = new Date()): ExampleData {
  const ticket = data.tickets.find((item) => item.id === id);
  if (!ticket) throw new Error('工单已不存在。');
  const fields = validateTicket(data, input, ticket);
  return {
    ...data, tickets: data.tickets.map((item) => item.id === id
      ? { ...ticket, ...fields, history: [{ text: '更新工单资料', at: now.toISOString() }, ...ticket.history] }
      : item),
  };
}

export function moveTickets(data: ExampleData, ids: readonly string[], status: TicketStatus, now = new Date()): ExampleData {
  if (!Object.hasOwn(ticketStatuses, status)) throw new Error('状态无效。');
  const targets = new Set(ids);
  const changed = data.tickets.filter((ticket) => targets.has(ticket.id) && ticket.status !== status);
  if (!changed.length) return data;
  const at = now.toISOString();
  return withNotice({
    ...data, tickets: data.tickets.map((ticket) => targets.has(ticket.id) && ticket.status !== status
      ? { ...ticket, status, history: [{ text: `状态从「${ticketStatuses[ticket.status]}」改为「${ticketStatuses[status]}」`, at }, ...ticket.history] }
      : ticket),
  }, {
    title: '工单状态更新',
    detail: `${changed.length === 1 ? changed[0].title : `${changed.length} 条工单`} → ${ticketStatuses[status]}`,
    ticketId: changed.length === 1 ? changed[0].id : undefined,
    at,
  });
}

export function deleteTickets(data: ExampleData, ids: readonly string[]): ExampleData {
  const removed = new Set(ids);
  return {
    ...data, tickets: data.tickets.filter(({ id }) => !removed.has(id)),
    notices: data.notices.map((notice) => notice.ticketId && removed.has(notice.ticketId) ? { ...notice, ticketId: undefined } : notice),
  };
}

export function saveDepartment(data: ExampleData, input: Omit<Department, 'id'>, id = newId()): ExampleData {
  const name = text(input.name, '部门名称', 32);
  const owner = text(input.owner ?? '', '负责人', 32, true);
  if (data.departments.some((item) => item.id !== id && item.parentId === input.parentId && item.name === name)) {
    throw new Error('同一层级的部门名称不能重复。');
  }
  const parents = new Set([id]);
  let parent = input.parentId;
  while (parent !== null) {
    if (parents.has(parent)) throw new Error('不能将部门移动到自身或下级。');
    parents.add(parent);
    const found = data.departments.find((item) => item.id === parent);
    if (!found) throw new Error('上级部门已不存在。');
    parent = found.parentId;
  }
  const department = { id, name, owner, parentId: input.parentId };
  const exists = data.departments.some((item) => item.id === id);
  return { ...data, departments: exists ? data.departments.map((item) => item.id === id ? department : item) : [...data.departments, department] };
}

export function deleteDepartment(data: ExampleData, id: string): ExampleData {
  if (data.departments.some(({ parentId }) => parentId === id) || data.tickets.some(({ teamId }) => teamId === id)) {
    throw new Error('该部门仍有子部门或关联工单，无法删除。');
  }
  return { ...data, departments: data.departments.filter((item) => item.id !== id) };
}

export function saveDictionary(data: ExampleData, input: Omit<DictionaryEntry, 'id'>, id = newId()): ExampleData {
  const label = text(input.label, '显示名称', 32);
  const code = input.code.trim().toLowerCase();
  if (!Object.hasOwn(dictionaryGroups, input.group) || !/^[a-z][a-z0-9_-]{1,39}$/.test(code)) throw new Error('请填写有效的字典分组和编码。');
  const existing = data.dictionary.find((entry) => entry.id === id);
  if (existing && existing.group !== input.group) throw new Error('保存后不能切换字典分组。');
  if (data.dictionary.some((entry) => entry.id !== id && entry.group === input.group && (entry.code === code || entry.label === label))) {
    throw new Error('同一分组中编码和名称必须唯一。');
  }
  const entry = { id, ...input, code, label };
  return { ...data, dictionary: existing ? data.dictionary.map((item) => item.id === id ? entry : item) : [...data.dictionary, entry] };
}

export function deleteDictionary(data: ExampleData, id: string): ExampleData {
  if (data.tickets.some(({ categoryId, channelId }) => categoryId === id || channelId === id)) {
    throw new Error('该字典值仍被工单使用，可以停用，但不能删除。');
  }
  return { ...data, dictionary: data.dictionary.filter((entry) => entry.id !== id) };
}

export function saveExampleSettings(data: ExampleData, settings: ExampleSettings): ExampleData {
  if (!Object.hasOwn(priorities, settings.defaultPriority) || !Number.isInteger(settings.dueInDays) || settings.dueInDays < 1 || settings.dueInDays > 90) {
    throw new Error('请选择优先级和 1–90 天范围内的默认期限。');
  }
  return { ...data, settings };
}

export function seedExamples(now = new Date()): ExampleData {
  const departments: Department[] = [
    { id: 'ops', name: '运营中心', owner: '周雨', parentId: null },
    { id: 'service', name: '客户服务组', owner: '顾晴', parentId: 'ops' },
    { id: 'tech', name: '技术支持组', owner: '沈亦', parentId: 'ops' },
    { id: 'fulfillment', name: '业务交付部', owner: '林佳', parentId: null },
  ];
  const dictionary: DictionaryEntry[] = [
    { id: 'account', group: 'category', label: '账号与权限', code: 'account', enabled: true },
    { id: 'system', group: 'category', label: '系统故障', code: 'system', enabled: true },
    { id: 'request', group: 'category', label: '服务申请', code: 'request', enabled: true },
    { id: 'web', group: 'channel', label: '网页提交', code: 'web', enabled: true },
    { id: 'manual', group: 'channel', label: '人工录入', code: 'manual', enabled: true },
    { id: 'email', group: 'channel', label: '邮件', code: 'email', enabled: true },
  ];
  const items = [
    ['开通财务共享工作区', '方辰', 'service', 'account', 'web', 'high', 'open', 0],
    ['处理报表下载超时', '张露', 'tech', 'system', 'email', 'high', 'active', 1],
    ['配置月度运营简报', '周雨', 'fulfillment', 'request', 'web', 'normal', 'active', 2],
    ['更新客服协作成员', '林晓', 'service', 'account', 'manual', 'low', 'closed', -1],
    ['排查数据同步延时', '顾晴', 'tech', 'system', 'email', 'normal', 'open', 1],
    ['新增区域交付通知', '陈一诺', 'fulfillment', 'request', 'web', 'low', 'closed', -2],
  ] as const;
  const tickets = items.map(([title, requester, teamId, categoryId, channelId, priority, status, offset], index): Ticket => ({
    id: `ticket-${index + 1}`, number: `QA-${String(index + 1).padStart(4, '0')}`, title, requester, teamId, categoryId,
    channelId, priority, status, dueOn: localDay(offset, now), description: `跟进「${title}」，完成后在详情确认处理状态。`,
    history: [{ text: status === 'open' ? '创建工单' : `更新状态为「${ticketStatuses[status]}」`, at: now.toISOString() }],
  }));
  return {
    version: 1, sequence: tickets.length + 1, tickets, departments, dictionary, settings: { ...defaultExampleSettings },
    notices: [{ id: 'welcome', title: '欢迎进入业务示例', detail: '工单、日程和通知使用同一份演示数据，可以完整体验业务流转。', at: now.toISOString(), read: false }],
  };
}
