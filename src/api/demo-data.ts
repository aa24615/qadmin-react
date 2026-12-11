import { allPermissions, permissions } from '@/core/permissions';
import type { Activity, DashboardData, DashboardRange, Role, User } from './types';

export const demoPassword = 'qadmin123';

export const demoAccounts = [
  { username: 'admin', label: '管理员', access: '完整的管理和配置权限' },
  { username: 'operator', label: '运营员', access: '只读用户和日志，可处理审批' },
  { username: 'viewer', label: '访客', access: '使用工作台、个人申请和公告' },
] as const;

export interface DemoDatabase {
  version: 1;
  users: User[];
  roles: Role[];
  activities: Activity[];
}

export function seedDatabase(now: Date): DemoDatabase {
  const ago = (days: number, minutes = 0) =>
    new Date(now.getTime() - (days * 24 * 60 + minutes) * 60_000).toISOString();
  const roles: Role[] = [
    { id: 'admin', name: '管理员', description: '管理用户、角色及系统活动。', permissions: allPermissions, locked: true },
    { id: 'operator', name: '运营员', description: '查看成员和操作记录，处理其他人的申请。', permissions: [permissions.usersRead, permissions.auditRead, permissions.approvalsRead, permissions.approvalsWrite], locked: false },
    { id: 'viewer', name: '访客', description: '访问概览和个人工作区。', permissions: [], locked: false },
  ];
  const members: [string, string, string, User['status']][] = [
    ['admin', '管理员', 'admin', 'enabled'],
    ['operator', '林晓', 'operator', 'enabled'],
    ['viewer', '陈一诺', 'viewer', 'enabled'],
    ['linjia', '林佳', 'operator', 'enabled'],
    ['zhouwu', '周雨', 'viewer', 'enabled'],
    ['zhaorui', '赵睿', 'operator', 'disabled'],
    ['shenyi', '沈亦', 'viewer', 'enabled'],
    ['guqing', '顾晴', 'viewer', 'disabled'],
  ];
  return {
    version: 1,
    roles,
    users: members.map(([username, name, roleId, status], index) => ({
      id: `u-${username}`,
      username,
      name,
      roleId,
      status,
      email: `${username}@example.com`,
      createdAt: ago(40 - index * 3),
      locked: username === 'admin',
    })),
    activities: [
      { id: 'a-1', at: ago(0, 38), actor: 'admin', area: 'users', detail: '更新了成员 林佳', result: 'success' },
      { id: 'a-2', at: ago(0, 112), actor: 'operator', area: 'session', detail: '登录 QAdmin', result: 'success' },
      { id: 'a-3', at: ago(0, 184), actor: 'admin', area: 'roles', detail: '更新了角色 运营员', result: 'success' },
      { id: 'a-4', at: ago(1), actor: 'admin', area: 'users', detail: '新增了成员 沈亦', result: 'success' },
      { id: 'a-5', at: ago(1, 120), actor: 'viewer', area: 'session', detail: '登录校验未通过', result: 'failure' },
    ],
  };
}

export function sampleDashboard(range: DashboardRange, now: Date, users: User[]): DashboardData {
  const weekdayVisits = [1260, 1630, 1420, 2160, 1850, 2460, 2070];
  const daily = (age: number) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - age);
    const label = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const visits = Math.round(weekdayVisits[date.getDay()] * (1.1 - age * 0.0105) + ((age * 71) % 161));
    const requests = Math.round(visits * (0.53 + ((age * 3) % 11) / 100));
    return { date: label, visits, requests, failed: 1 + (age * 17) % 6 };
  };
  const trend = Array.from({ length: range }, (_, index) => daily(range - 1 - index));
  const previousVisits = Array.from({ length: range }, (_, index) => daily(range + index))
    .reduce((sum, day) => sum + day.visits, 0);
  const total = trend.reduce((sum, day) => sum + day.visits, 0);
  const direct = Math.round(total * 0.46);
  const internal = Math.round(total * 0.28);
  const external = Math.round(total * 0.16);
  return {
    range,
    trend,
    previousVisits,
    sources: [
      { name: '直接访问', visits: direct },
      { name: '内部跳转', visits: internal },
      { name: '外部链接', visits: external },
      { name: '其他来源', visits: total - direct - internal - external },
    ],
    totalUsers: users.length,
    enabledUsers: users.filter(({ status }) => status === 'enabled').length,
  };
}
