import { describe, expect, it } from 'vitest';
import { closingPaths, nextTabUrl } from './tab-actions';
import type { TabSnapshot } from './tab-actions';

const tabs: TabSnapshot[] = [
  { path: '/overview', url: '/overview', pinned: true },
  { path: '/system/users', url: '/system/users?q=lin', pinned: false },
  { path: '/system/roles', url: '/system/roles', pinned: false },
  { path: '/system/audit', url: '/system/audit', pinned: false },
];

describe('标签关闭', () => {
  it('关闭一侧或其他标签时保留固定页', () => {
    expect(closingPaths(tabs, 'left', '/system/roles')).toEqual(['/system/users']);
    expect(closingPaths(tabs, 'right', '/system/roles')).toEqual(['/system/audit']);
    expect(closingPaths(tabs, 'others', '/system/roles')).toEqual(['/system/users', '/system/audit']);
    expect(closingPaths(tabs, 'unpinned', '/overview')).toEqual(['/system/users', '/system/roles', '/system/audit']);
    expect(closingPaths(tabs, 'left', '/overview')).toEqual([]);
  });

  it('当前页被关掉时回到锚点，否则留在原地', () => {
    const closedRight = new Set(closingPaths(tabs, 'right', '/system/roles'));
    expect(nextTabUrl(tabs, closedRight, '/system/audit', '/system/roles')).toBe('/system/roles');
    expect(nextTabUrl(tabs, new Set(closingPaths(tabs, 'left', '/system/roles')), '/system/audit', '/system/roles')).toBeNull();
    expect(nextTabUrl(tabs, new Set(closingPaths(tabs, 'unpinned', '/system/audit')), '/system/audit', '/system/audit')).toBe('/overview');
  });
});
