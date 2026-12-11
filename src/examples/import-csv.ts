import { defaultTicket, validateTicket } from './model';
import type { ExampleData, Priority, TicketInput } from './model';

export const ticketCsvHeaders = ['title', 'requester', 'department', 'category', 'channel', 'priority', 'dueOn', 'description'] as const;
export const maxImportRows = 200;
export const maxImportBytes = 1024 * 1024;
type Column = typeof ticketCsvHeaders[number];
export type ImportRow = { id: string; line: number; title: string; input?: TicketInput; error?: string };

export function parseCsv(value: string) {
  const csv = value.replace(/^\uFEFF/, '');
  const result: { line: number; columns: string[] }[] = [];
  let columns: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false;
  let line = 1;
  let start = 1;

  function pushField() { columns.push(field); field = ''; closed = false; }
  function pushRow() {
    pushField();
    if (columns.some((item) => item.trim())) result.push({ line: start, columns });
    columns = [];
  }

  for (let i = 0; i < csv.length; i++) {
    const char = csv[i];
    const newline = char === '\n' || char === '\r';
    if (quoted) {
      if (char === '"' && csv[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else if (newline) {
        field += '\n';
        line++;
        if (char === '\r' && csv[i + 1] === '\n') i++;
      } else field += char;
    } else if (char === ',') pushField();
    else if (newline) {
      pushRow();
      start = ++line;
      if (char === '\r' && csv[i + 1] === '\n') i++;
    } else if (char === '"' && !field && !closed) quoted = true;
    else if (char === '"' || closed) throw new Error(`第 ${line} 行的 CSV 引号格式不正确。`);
    else field += char;
  }
  if (quoted) throw new Error(`从第 ${start} 行开始的引号字段未闭合。`);
  if (field || columns.length || closed) pushRow();
  return result;
}

export function prepareImport(value: string, data: ExampleData): ImportRow[] {
  const [header, ...rows] = parseCsv(value);
  if (!header || !rows.length) throw new Error('CSV 至少需要列标题和一条数据。');
  if (rows.length > maxImportRows) throw new Error(`单次最多导入 ${maxImportRows} 条工单。`);
  const keys = header.columns.map((item) => item.trim());
  if (keys.length !== ticketCsvHeaders.length || new Set(keys).size !== ticketCsvHeaders.length
    || !ticketCsvHeaders.every((name) => keys.includes(name))) {
    throw new Error('列标题不匹配。请使用本页的 CSV 模板。');
  }

  return rows.map(({ line, columns }) => {
    const read = (key: Column) => columns[keys.indexOf(key)]?.trim() ?? '';
    const base = { id: `row-${line}`, line, title: read('title') };
    try {
      if (columns.length !== keys.length) throw new Error('该行的列数与表头不一致。');
      const defaults = defaultTicket(data);
      const team = data.departments.find(({ id }) => id === read('department'));
      const category = data.dictionary.find(({ code, group }) => group === 'category' && code === read('category'));
      const channel = data.dictionary.find(({ code, group }) => group === 'channel' && code === read('channel'));
      return { ...base, input: validateTicket(data, {
        title: read('title'), requester: read('requester'), description: read('description'),
        teamId: team?.id ?? '', categoryId: category?.id ?? '', channelId: channel?.id ?? '',
        priority: (read('priority') || defaults.priority) as Priority, dueOn: read('dueOn') || defaults.dueOn,
      }) };
    } catch (error) {
      return { ...base, error: error instanceof Error ? error.message : '该行数据无效。' };
    }
  });
}
