import { describe, expect, it } from 'vitest';
import { parseCsv, prepareImport, ticketCsvHeaders } from './import-csv';
import { addTickets, deleteDepartment, deleteDictionary, deleteTickets, editTicket, moveTickets, saveDepartment, saveDictionary, saveExampleSettings, seedExamples } from './model';
import type { TicketInput } from './model';

const now = new Date(2026, 0, 15, 12);
const ticket: TicketInput = { title: '回归检查', requester: '测试', teamId: 'tech', categoryId: 'system', channelId: 'web', priority: 'normal', dueOn: '2026-01-16', description: '' };
const headers = ticketCsvHeaders.join(',');

describe('本地业务场景', () => {
  it('原子创建、流转通知和删除工单关联', () => {
    const seed = seedExamples(now);
    expect(() => addTickets(seed, [ticket, { ...ticket, dueOn: '2026-02-31' }], now)).toThrow('截止日期');
    expect(seed.tickets).toHaveLength(6);
    const added = addTickets(seed, [ticket], now);
    const id = added.tickets[0].id;
    expect(added.tickets[0]).toMatchObject({ title: ticket.title, number: 'QA-0007', status: 'open' });
    const moved = moveTickets(added, [id], 'active', now);
    expect(moved.tickets[0].history).toHaveLength(2);
    expect(moved.notices[0]).toMatchObject({ ticketId: id, title: '工单状态更新' });
    expect(deleteTickets(moved, [id]).notices.some(({ ticketId }) => ticketId === id)).toBe(false);
  });

  it('组织树防止循环，不能删除被引用的组织或字典值', () => {
    const seed = seedExamples(now);
    expect(() => saveDepartment(seed, { name: '运营中心', owner: '', parentId: 'tech' }, 'ops')).toThrow('自身或下级');
    expect(() => deleteDepartment(seed, 'tech')).toThrow('关联工单');
    expect(() => deleteDictionary(seed, 'system')).toThrow('仍被工单使用');
    const department = saveDepartment(seed, { name: '财务部', owner: '', parentId: null }, 'finance');
    expect(deleteDepartment(department, 'finance').departments).toEqual(seed.departments);
  });

  it('停用字典值只限制新选项，既有工单可保留原值', () => {
    const seed = seedExamples(now);
    const entry = seed.dictionary.find(({ id }) => id === 'system')!;
    const disabled = saveDictionary(seed, { ...entry, enabled: false }, entry.id);
    expect(() => addTickets(disabled, [ticket], now)).toThrow('工单分类');
    const old = disabled.tickets.find(({ categoryId }) => categoryId === entry.id)!;
    expect(editTicket(disabled, old.id, { ...old, title: '仍可编辑' }).tickets.find(({ id }) => id === old.id)?.title).toBe('仍可编辑');
    const quiet = saveExampleSettings(seed, { ...seed.settings, notifyOnChange: false });
    expect(addTickets(quiet, [ticket], now).notices).toEqual(seed.notices);
  });

  it('CSV 支持 BOM、引号、逗号和跨行说明，并保留错误行号', () => {
    const source = `\uFEFF${headers}\r\n"检查 ""A,B""",李明,tech,system,web,normal,2026-01-30,"说明第一行\r\n第二行"\r\n异常行,李明,none,system,web,high,2026-01-30,`;
    const rows = prepareImport(source, seedExamples(now));
    expect(rows[0]).toMatchObject({ line: 2, input: { title: '检查 "A,B"', description: '说明第一行\n第二行' } });
    expect(rows[1]).toMatchObject({ line: 4, error: '请选择有效的负责部门。' });
    expect(() => parseCsv('x,"no end')).toThrow('未闭合');
    expect(() => prepareImport('title,requester\n一,二', seedExamples(now))).toThrow('列标题');
  });
});
