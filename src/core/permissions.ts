export const permissions = {
  usersRead: 'users:read',
  usersWrite: 'users:write',
  rolesRead: 'roles:read',
  rolesWrite: 'roles:write',
  auditRead: 'audit:read',
  approvalsRead: 'approvals:read',
  approvalsWrite: 'approvals:write',
  announcementsRead: 'announcements:read',
  announcementsWrite: 'announcements:write',
  organizationRead: 'organization:read',
  organizationWrite: 'organization:write',
  sessionsRead: 'sessions:read',
  sessionsWrite: 'sessions:write',
  navigationRead: 'navigation:read',
  navigationWrite: 'navigation:write',
  operationsRead: 'operations:read',
  operationsWrite: 'operations:write',
} as const;

export type Permission = (typeof permissions)[keyof typeof permissions];

type PermissionGroup = {
  label: string;
  read: Permission;
  write?: Permission;
};

export const permissionGroups: readonly PermissionGroup[] = [
  { label: '用户管理', read: permissions.usersRead, write: permissions.usersWrite },
  { label: '角色权限', read: permissions.rolesRead, write: permissions.rolesWrite },
  { label: '操作日志', read: permissions.auditRead },
  { label: '审批管理', read: permissions.approvalsRead, write: permissions.approvalsWrite },
  { label: '公告管理', read: permissions.announcementsRead, write: permissions.announcementsWrite },
  { label: '组织与岗位', read: permissions.organizationRead, write: permissions.organizationWrite },
  { label: '在线会话', read: permissions.sessionsRead, write: permissions.sessionsWrite },
  { label: '菜单配置', read: permissions.navigationRead, write: permissions.navigationWrite },
  { label: '任务与监控', read: permissions.operationsRead, write: permissions.operationsWrite },
];

export const allPermissions = Object.values(permissions);

export function hasPermission(grants: readonly Permission[], required?: Permission): boolean {
  return required === undefined || grants.includes(required);
}

export function normalizePermissions(input: readonly unknown[]): Permission[] {
  const selected = new Set(input);
  for (const { read, write } of permissionGroups) {
    if (write && selected.has(write)) selected.add(read);
  }
  return allPermissions.filter((permission) => selected.has(permission));
}
