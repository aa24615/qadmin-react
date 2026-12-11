import { describe, expect, it, vi } from 'vitest';
import { readResultQuery } from './result-query';
import type { StoragePort } from './storage';
import { readTableView, sanitizeTableView, writeTableView } from './table-view';
import { confirmUnlock } from './unlock';

const columns = ['member', 'email', 'role'];

function memory(): StoragePort {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value); },
    removeItem: (key) => { data.delete(key); },
  };
}

describe('操作结果地址', () => {
  it('只接受站内返回地址，并截断过长文案', () => {
    expect(readResultQuery('?kind=success&title=资料已保存&detail=显示名称和邮箱已更新。&back=/profile&next=返回个人中心', '/overview'))
      .toEqual({
        kind: 'success',
        title: '资料已保存',
        detail: '显示名称和邮箱已更新。',
        back: '/profile',
        next: '返回个人中心',
      });
    const hostile = readResultQuery(`?kind=nope&title=${encodeURIComponent('完成\n<script>')}&back=https://example.com&next=离开`, '/overview');
    expect(hostile.kind).toBe('info');
    expect(hostile.title).toBe('完成<script>');
    expect(hostile.back).toBe('/overview');
    expect(hostile.next).toBe('返回运营概览');
    expect(readResultQuery('', '/overview').title).toBe('操作结果');
    expect(readResultQuery(`?title=${'栏'.repeat(80)}`, '/overview').title).toHaveLength(40);
  });
});

describe('表格显示记忆', () => {
  it('丢掉无效密度和未知列，并至少保留一列', () => {
    expect(sanitizeTableView({ density: 'tiny', hidden: [] }, columns)).toBeNull();
    expect(sanitizeTableView({ density: 'small', hidden: ['email', 'missing', 'email'] }, columns))
      .toEqual({ density: 'small', hidden: ['email'] });
    expect(sanitizeTableView({ density: 'middle', hidden: columns }, columns)?.hidden).toEqual(['email', 'role']);
  });

  it('按表格标识写入并读回', () => {
    const storage = memory();
    writeTableView('users', { density: 'small', hidden: ['role'] }, columns, storage);
    expect(readTableView('users', columns, storage)).toEqual({ density: 'small', hidden: ['role'] });
    expect(readTableView('roles', columns, storage)).toBeNull();
  });
});

describe('锁屏解锁', () => {
  const base = {
    userId: 'u-admin',
    username: 'admin',
    demoPassword: 'qadmin123',
    readSession: async () => ({ user: { id: 'u-admin', name: '管理员' } }),
  };

  it('演示环境只核对现有密码，不发起新的登录', async () => {
    const login = vi.fn();
    await expect(confirmUnlock({ ...base, demo: true, password: 'wrong', login })).resolves.toEqual({ type: 'reject', message: '密码不正确。' });
    await expect(confirmUnlock({ ...base, demo: true, password: 'qadmin123', login })).resolves.toEqual({ type: 'accept' });
    expect(login).not.toHaveBeenCalled();
  });

  it('会话失效时要求重新登录，接入接口时复用登录校验', async () => {
    const login = vi.fn(async () => ({ user: { id: 'u-admin', name: '管理员' } }));
    await expect(confirmUnlock({
      ...base,
      demo: true,
      password: 'qadmin123',
      login,
      readSession: async () => null,
    })).resolves.toEqual({ type: 'expired' });
    await expect(confirmUnlock({
      ...base,
      demo: false,
      password: 'secret',
      login,
    })).resolves.toEqual({ type: 'accept', next: { user: { id: 'u-admin', name: '管理员' } } });
    expect(login).toHaveBeenCalledWith({ username: 'admin', password: 'secret' });
    login.mockResolvedValueOnce({ user: { id: 'someone-else', name: '其他人' } });
    await expect(confirmUnlock({ ...base, demo: false, password: 'secret', login })).resolves.toMatchObject({ type: 'reject', ended: true });
  });
});
