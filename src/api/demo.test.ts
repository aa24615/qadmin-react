import { describe, expect, it } from 'vitest';
import { permissions } from '@/core/permissions';
import type { StoragePort } from '@/core/storage';
import { createDemoApi, demoDataKey } from './demo';
import { demoPassword } from './demo-data';
import type { AdminApi, UserInput } from './types';

function setup() {
  const data = new Map<string, string>();
  const storage: StoragePort = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
  };
  const clock = () => new Date('2026-01-15T10:00:00Z');
  return { api: createDemoApi(storage, clock), storage, clock };
}

const signIn = (api: AdminApi, username = 'admin') => api.login({ username, password: demoPassword });
const userInput: UserInput = { username: 'qtest', name: '测试成员', email: 'qtest@example.com', roleId: 'viewer', status: 'enabled' };

describe('本地演示接口', () => {
  it('隔离未登录、只读访客、运营员和管理员', async () => {
    const { api } = setup();
    expect(await api.getSession()).toBeNull();
    await expect(api.listUsers()).rejects.toMatchObject({ status: 401 });
    await expect(api.login({ username: 'admin', password: 'bad' })).rejects.toMatchObject({ status: 401 });
    await signIn(api, 'viewer');
    await expect(api.getDashboard(7)).resolves.toMatchObject({ range: 7 });
    await expect(api.listUsers()).rejects.toMatchObject({ status: 403 });
    await expect(api.listActivity()).rejects.toMatchObject({ status: 403 });
    await signIn(api, 'operator');
    expect((await api.listUsers()).items.length).toBeGreaterThan(0);
    await expect(api.saveUser(userInput)).rejects.toMatchObject({ status: 403 });
    await expect(api.listRoles()).rejects.toMatchObject({ status: 403 });
    await signIn(api);
    expect(await api.listActivity()).toEqual(expect.arrayContaining([expect.objectContaining({ result: 'failure' })]));
    await api.logout();
    expect(await api.getSession()).toBeNull();
  });

  it('支持角色、用户、审计的完整工作流和重载持久化', async () => {
    const { api, storage, clock } = setup();
    await signIn(api);
    const role = await api.saveRole({ name: '审阅者', description: '', permissions: [permissions.auditRead] });
    const user = await api.saveUser({ ...userInput, roleId: role.id });
    await expect(api.saveUser({ ...userInput, username: ' QTEST ' })).rejects.toMatchObject({ status: 409 });
    await expect(api.deleteRole(role.id)).rejects.toMatchObject({ status: 409 });
    await expect(api.deleteUser('u-admin')).rejects.toMatchObject({ status: 403 });
    await expect(api.deleteRole('admin')).rejects.toMatchObject({ status: 403 });

    const reloaded = createDemoApi(storage, clock);
    expect((await reloaded.getSession())?.user.username).toBe('admin');
    expect((await reloaded.listUsers()).items).toContainEqual(user);
    expect((await signIn(reloaded, 'qtest')).permissions).toEqual([permissions.auditRead]);
    await expect(reloaded.listUsers()).rejects.toMatchObject({ status: 403 });
    expect(await reloaded.listActivity()).toEqual(expect.arrayContaining([expect.objectContaining({ detail: '新增了成员 测试成员' })]));

    await signIn(reloaded);
    await reloaded.saveUser({ ...userInput, roleId: role.id, status: 'disabled' }, user.id);
    await expect(signIn(reloaded, 'qtest')).rejects.toMatchObject({ status: 401 });
    await reloaded.deleteUser(user.id);
    await reloaded.deleteRole(role.id);
    expect((await reloaded.listRoles()).some(({ id }) => id === role.id)).toBe(false);
  });

  it('自动补充查看权限，限制越出自身权限范围的授权', async () => {
    const { api } = setup();
    await signIn(api);
    const manager = await api.saveRole({ name: '有限管理', description: '', permissions: [permissions.usersWrite, permissions.rolesWrite] });
    expect(manager.permissions).toEqual([permissions.usersRead, permissions.usersWrite, permissions.rolesRead, permissions.rolesWrite]);
    await api.saveUser({ ...userInput, roleId: manager.id });
    const session = await signIn(api, 'qtest');
    expect((await api.listUsers()).roleOptions.find(({ id }) => id === 'admin')?.assignable).toBe(false);
    await expect(api.saveUser({ ...userInput, username: 'new-admin', roleId: 'admin' })).rejects.toMatchObject({ status: 403 });
    await expect(api.saveRole({ name: '越级角色', description: '', permissions: [permissions.auditRead] })).rejects.toMatchObject({ status: 403 });
    await expect(api.saveRole({ name: '改写运营员', description: '', permissions: [] }, 'operator')).rejects.toMatchObject({ status: 403 });
    await expect(api.saveUser({ ...userInput, roleId: 'viewer' }, session.user.id)).rejects.toMatchObject({ status: 403 });
  });

  it('恢复无效的本地数据，并保持仪表盘汇总与明细一致', async () => {
    const { api, storage } = setup();
    storage.setItem(demoDataKey, '{');
    await signIn(api);
    const week = await api.getDashboard(7);
    const month = await api.getDashboard(30);
    expect(week.trend).toHaveLength(7);
    expect(month.trend.slice(-7)).toEqual(week.trend);
    expect(week.sources.reduce((total, item) => total + item.visits, 0)).toEqual(week.trend.reduce((total, item) => total + item.visits, 0));
    expect(week.enabledUsers).toBeLessThan(week.totalUsers);
  });

  it('串起申请审批、定向公告、会话结束和组织约束', async () => {
    const { api, storage, clock } = setup();
    const viewer = await signIn(api, 'viewer');
    const mine = (await api.getManagement()).myRequests.find(({ stage }) => stage === 'pending');
    if (!mine) throw new Error('缺少待审批申请');
    await api.runManagement({ type: 'request.save', input: { title: '补充后的申请', kind: 'access', detail: '需要查看共享资料。' } });
    await expect(api.runManagement({ type: 'request.review', id: mine.id, outcome: 'approved', note: '' })).rejects.toMatchObject({ status: 403 });

    await signIn(api, 'operator');
    const queue = (await api.getManagement()).approvals ?? [];
    expect(queue.some(({ id }) => id === mine.id)).toBe(true);
    await api.runManagement({ type: 'request.review', id: mine.id, outcome: 'approved', note: '同意开通' });
    await signIn(api);
    await api.runManagement({ type: 'announcement.save', input: { title: '仅管理员可见', body: '内部通知', roleIds: ['admin'] } });
    const announcement = (await api.getManagement()).announcements?.items.find(({ title }) => title === '仅管理员可见');
    if (!announcement) throw new Error('公告未创建');
    await api.runManagement({ type: 'announcement.publish', id: announcement.id });
    await signIn(api, 'viewer');
    expect((await api.getManagement()).notices.some(({ id }) => id === announcement.id)).toBe(false);
    await signIn(api);
    expect((await api.getManagement()).notices.some(({ title }) => title === '仅管理员可见')).toBe(true);
    expect((await api.getManagement()).approvals?.find(({ id }) => id === mine.id)?.stage).toBe('approved');
    await expect(api.runManagement({ type: 'navigation.save', rule: { path: '/overview', title: '', hidden: true, order: 1 } })).rejects.toMatchObject({ status: 422 });
    await api.runManagement({ type: 'navigation.save', rule: { path: '/reports', title: '流量报表', hidden: false, order: 1 } });
    expect((await api.getSession())?.navigation).toEqual(expect.arrayContaining([expect.objectContaining({ path: '/reports', title: '流量报表' })]));

    const current = (await api.getManagement()).sessions?.find(({ current: active }) => active);
    if (!current) throw new Error('缺少当前会话');
    await api.runManagement({ type: 'session.revoke', id: current.id });
    await expect(api.getManagement()).rejects.toMatchObject({ status: 401 });
    const restored = createDemoApi(storage, clock);
    await signIn(restored);
    await expect(restored.runManagement({ type: 'organization.save', id: 'operations', input: { name: '运营中心', parentId: 'support' } })).rejects.toMatchObject({ status: 422 });
    expect(viewer.user.username).toBe('viewer');
  });
});
