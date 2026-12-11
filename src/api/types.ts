import type { Permission } from '@/core/permissions';

export type UserStatus = 'enabled' | 'disabled';

export interface UserInput {
  username: string;
  name: string;
  email: string;
  roleId: string;
  status: UserStatus;
}

export interface User extends UserInput {
  id: string;
  createdAt: string;
  locked: boolean;
}

export interface RoleInput {
  name: string;
  description: string;
  permissions: Permission[];
}

export interface Role extends RoleInput {
  id: string;
  locked: boolean;
}

export type RoleOption = Pick<Role, 'id' | 'name'>;
export type RoleRow = Role & { memberCount: number; manageable: boolean };
export type UserDirectory = { items: User[]; roleOptions: (RoleOption & { assignable: boolean })[] };

export interface Session {
  user: User;
  role: RoleOption;
  permissions: Permission[];
}

export interface Credentials {
  username: string;
  password: string;
}

export const activityAreas = {
  session: '会话',
  users: '用户',
  roles: '角色',
} as const;

export interface Activity {
  id: string;
  at: string;
  actor: string;
  area: keyof typeof activityAreas;
  detail: string;
  result: 'success' | 'failure';
}

export type DashboardRange = 7 | 30;

export interface DashboardData {
  range: DashboardRange;
  trend: { date: string; visits: number; requests: number; failed: number }[];
  sources: { name: string; visits: number }[];
  previousVisits: number;
  totalUsers: number;
  enabledUsers: number;
}

export interface AdminApi {
  getSession(signal?: AbortSignal): Promise<Session | null>;
  login(credentials: Credentials): Promise<Session>;
  logout(): Promise<void>;
  getDashboard(range: DashboardRange, signal?: AbortSignal): Promise<DashboardData>;
  listUsers(signal?: AbortSignal): Promise<UserDirectory>;
  saveUser(input: UserInput, id?: string): Promise<User>;
  deleteUser(id: string): Promise<void>;
  listRoles(signal?: AbortSignal): Promise<RoleRow[]>;
  saveRole(input: RoleInput, id?: string): Promise<Role>;
  deleteRole(id: string): Promise<void>;
  listActivity(signal?: AbortSignal): Promise<Activity[]>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '操作未完成，请稍后重试。';
}
