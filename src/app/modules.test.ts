import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('路由和菜单注册', () => {
  it('演示模式注册动态详情，但不把详情放进侧栏和搜索', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    const { accessibleModules, enabledModules, moduleForPath, visibleModules } = await import('./modules');
    expect(new Set(enabledModules.map(({ path }) => path)).size).toBe(enabledModules.length);
    const detail = moduleForPath('/service/tickets/ticket-2/');
    expect(detail).toMatchObject({ hidden: true, activeMenu: '/service/tickets' });
    expect(accessibleModules([])).toContain(detail);
    expect(visibleModules([])).not.toContain(detail);
    expect(visibleModules([]).some(({ path }) => path === '/system/users')).toBe(false);
  });

  it('HTTP 模式保留现有页面契约，不注册本地业务样板', async () => {
    vi.stubEnv('VITE_API_BASE_URL', '/api');
    const { enabledModules, moduleForPath } = await import('./modules');
    expect(enabledModules.some(({ demoOnly }) => demoOnly)).toBe(false);
    expect(moduleForPath('/service/tickets/ticket-2')).toBeUndefined();
    expect(moduleForPath('/management')).toBeUndefined();
    expect(moduleForPath('/reports')).toBeDefined();
    expect(moduleForPath('/system/users')).toBeDefined();
  });
});
