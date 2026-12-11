import { allPermissions, hasPermission, normalizePermissions, permissions } from '@/core/permissions';
import type { Permission } from '@/core/permissions';
import { browserStorage, readJson } from '@/core/storage';
import type { StoragePort } from '@/core/storage';
import { demoPassword, sampleDashboard, seedDatabase } from './demo-data';
import type { DemoDatabase } from './demo-data';
import { applyManagement, isActiveSession, makeDemoId, managementSnapshot, newBrowserSession, seedManagement } from './demo-management';
import type { ManagedDatabase } from './demo-management';
import { ApiError } from './types';
import type { Activity, AdminApi, Role, RoleInput, Session, User, UserInput } from './types';

export const demoDataKey = 'qadmin.demo.db.v1';
export const demoSessionKey = 'qadmin.demo.session.v1';

const newId = makeDemoId;

function isDatabase(value: unknown): value is DemoDatabase {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<DemoDatabase>;
  return data.version === 1 && Array.isArray(data.users) && Array.isArray(data.roles) && Array.isArray(data.activities);
}

function roleOption({ id, name }: Role) {
  return { id, name };
}

function canGrant(actor: Session, requested: readonly Permission[]) {
  return normalizePermissions(requested).every((code) => hasPermission(actor.permissions, code));
}

function assertGrant(actor: Session, requested: readonly Permission[]) {
  if (!canGrant(actor, requested)) throw new ApiError('不能管理或分配超出当前账号权限的角色。', 403);
}

function validateUser(input: UserInput): UserInput {
  const username = input.username.trim().toLowerCase();
  const name = input.name.trim();
  const email = input.email.trim();
  if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/.test(username)) throw new ApiError('账号格式不正确，须为 3–32 位字母、数字或 . _ -。', 422);
  if (!name || name.length > 32) throw new ApiError('姓名须为 1–32 个字符。', 422);
  if (email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('请输入有效邮箱。', 422);
  if (input.status !== 'enabled' && input.status !== 'disabled') throw new ApiError('用户状态无效。', 422);
  return { username, name, email, roleId: input.roleId, status: input.status };
}

function validateRole(input: RoleInput): RoleInput {
  const name = input.name.trim();
  const description = input.description.trim();
  if (!name || name.length > 24) throw new ApiError('角色名称须为 1–24 个字符。', 422);
  if (description.length > 160) throw new ApiError('角色说明不能超过 160 个字符。', 422);
  return { name, description, permissions: normalizePermissions(input.permissions) };
}

export function createDemoApi(storage: StoragePort = browserStorage, clock = () => new Date()): AdminApi {
  const persist = (data: DemoDatabase) => storage.setItem(demoDataKey, JSON.stringify(data));

  function readDatabase(): ManagedDatabase {
    const saved = readJson(storage, demoDataKey);
    const source = (isDatabase(saved) ? saved : seedDatabase(clock())) as DemoDatabase & Partial<ManagedDatabase>;
    const hasSessions = Array.isArray(source.sessions);
    const data: ManagedDatabase = { ...source, management: source.management ?? seedManagement(source, clock()), sessions: source.sessions ?? [] };
    const adminRole = data.roles.find(({ id, locked }) => id === 'admin' && locked);
    const expandAdmin = adminRole && allPermissions.some((code) => !adminRole.permissions.includes(code));
    if (expandAdmin) adminRole.permissions = [...allPermissions];
    if (!hasSessions) {
      data.sessions = [];
      const legacyId = storage.getItem(demoSessionKey);
      if (legacyId && source.users.some(({ id, status }) => id === legacyId && status === 'enabled')) {
        const login = newBrowserSession(legacyId, clock());
        data.sessions.push(login);
        storage.setItem(demoSessionKey, login.token);
      }
    }
    if (!source.management || !hasSessions || expandAdmin) persist(data);
    return data;
  }

  function sessionFor(data: ManagedDatabase, id: string | null): Session | null {
    const user = data.users.find((item) => item.id === id && item.status === 'enabled');
    const role = user && data.roles.find((item) => item.id === user.roleId);
    return user && role ? { user, role: roleOption(role), permissions: normalizePermissions(role.permissions), navigation: data.management.navigation } : null;
  }

  function currentLogin(data: ManagedDatabase) {
    const token = storage.getItem(demoSessionKey);
    const login = data.sessions.find((item) => item.token === token);
    return login && isActiveSession(data, login, clock()) ? login : undefined;
  }

  function currentSession(data: ManagedDatabase) {
    return sessionFor(data, currentLogin(data)?.userId ?? null);
  }

  function authorize(data: ManagedDatabase, ...required: Permission[]) {
    const session = currentSession(data);
    if (!session) throw new ApiError('登录已失效，请重新登录。', 401);
    if (!required.every((permission) => hasPermission(session.permissions, permission))) {
      throw new ApiError('当前角色没有执行此操作的权限。', 403);
    }
    return session;
  }

  function commit(data: DemoDatabase, entry: Pick<Activity, 'actor' | 'area' | 'detail' | 'result'>) {
    data.activities = [{ id: newId(), at: clock().toISOString(), ...entry }, ...data.activities].slice(0, 300);
    persist(data);
  }

  return {
    async getSession() {
      const session = currentSession(readDatabase());
      if (!session) storage.removeItem(demoSessionKey);
      return session;
    },
    async login({ username, password }) {
      const data = readDatabase();
      const account = username.trim().toLowerCase();
      const user = data.users.find((item) => item.username.toLowerCase() === account);
      const session = user && sessionFor(data, user.id);
      if (!session || password !== demoPassword) {
        commit(data, { actor: user?.username ?? '未知账号', area: 'session', detail: '登录校验未通过', result: 'failure' });
        throw new ApiError('账号或密码不正确，或该账号已被停用。', 401);
      }
      const previous = currentLogin(data);
      if (previous) previous.endedAt = clock().toISOString();
      const login = newBrowserSession(session.user.id, clock());
      data.sessions.unshift(login);
      commit(data, { actor: session.user.username, area: 'session', detail: '登录 QAdmin', result: 'success' });
      storage.setItem(demoSessionKey, login.token);
      return session;
    },
    async logout() {
      const data = readDatabase();
      const session = currentSession(data);
      const login = currentLogin(data);
      if (session && login) {
        login.endedAt = clock().toISOString();
        commit(data, { actor: session.user.username, area: 'session', detail: '退出 QAdmin', result: 'success' });
      }
      storage.removeItem(demoSessionKey);
    },
    async getDashboard(range) {
      const data = readDatabase();
      authorize(data);
      return sampleDashboard(range, clock(), data.users);
    },
    async listUsers() {
      const data = readDatabase();
      const session = authorize(data, permissions.usersRead);
      const mayWrite = hasPermission(session.permissions, permissions.usersWrite);
      return {
        items: data.users,
        roleOptions: data.roles.map((role) => ({
          ...roleOption(role),
          assignable: mayWrite && canGrant(session, role.permissions),
        })),
      };
    },
    async saveUser(input, id) {
      const data = readDatabase();
      const session = authorize(data, permissions.usersWrite);
      const actor = session.user;
      const existing = id === undefined ? undefined : data.users.find((item) => item.id === id);
      if (id !== undefined && !existing) throw new ApiError('该用户已不存在。', 404);
      if (existing?.locked) throw new ApiError('内置管理员不可修改。', 403);
      const existingRole = data.roles.find((role) => role.id === existing?.roleId);
      if (existingRole) assertGrant(session, existingRole.permissions);
      const values = validateUser(input);
      const target = data.roles.find((role) => role.id === values.roleId);
      if (!target) throw new ApiError('所选角色已不存在。', 422);
      assertGrant(session, target.permissions);
      if (id === actor.id && (values.status !== 'enabled' || values.roleId !== actor.roleId)) {
        throw new ApiError('不能停用自己或修改自己的角色。', 403);
      }
      if (data.users.some((item) => item.id !== id && item.username.toLowerCase() === values.username)) {
        throw new ApiError('该登录账号已存在。', 409);
      }
      const user: User = { id: newId(), createdAt: clock().toISOString(), locked: false, ...existing, ...values };
      data.users = existing ? data.users.map((item) => item.id === id ? user : item) : [user, ...data.users];
      commit(data, { actor: actor.username, area: 'users', detail: `${existing ? '更新' : '新增'}了成员 ${user.name}`, result: 'success' });
      return user;
    },
    async deleteUser(id) {
      const data = readDatabase();
      const session = authorize(data, permissions.usersWrite);
      const actor = session.user;
      const user = data.users.find((item) => item.id === id);
      if (!user) throw new ApiError('该用户已不存在。', 404);
      if (user.locked || id === actor.id) throw new ApiError('不能删除当前账号或内置管理员。', 403);
      const role = data.roles.find((item) => item.id === user.roleId);
      if (role) assertGrant(session, role.permissions);
      data.users = data.users.filter((item) => item.id !== id);
      delete data.management.assignments[id];
      data.sessions.filter((login) => login.userId === id && !login.endedAt).forEach((login) => { login.endedAt = clock().toISOString(); });
      commit(data, { actor: actor.username, area: 'users', detail: `删除了成员 ${user.name}`, result: 'success' });
    },
    async listRoles() {
      const data = readDatabase();
      const session = authorize(data, permissions.rolesRead);
      return data.roles.map((role) => ({
        ...role,
        memberCount: data.users.filter((user) => user.roleId === role.id).length,
        manageable: !role.locked && hasPermission(session.permissions, permissions.rolesWrite) && canGrant(session, role.permissions),
      }));
    },
    async saveRole(input, id) {
      const data = readDatabase();
      const session = authorize(data, permissions.rolesWrite);
      const actor = session.user;
      const existing = id === undefined ? undefined : data.roles.find((item) => item.id === id);
      if (id !== undefined && !existing) throw new ApiError('该角色已不存在。', 404);
      if (existing?.locked) throw new ApiError('内置管理员角色不可修改。', 403);
      if (existing) assertGrant(session, existing.permissions);
      const values = validateRole(input);
      assertGrant(session, values.permissions);
      if (data.roles.some((item) => item.id !== id && item.name.toLowerCase() === values.name.toLowerCase())) {
        throw new ApiError('该角色名称已存在。', 409);
      }
      const role: Role = { id: newId(), locked: false, ...existing, ...values };
      data.roles = existing ? data.roles.map((item) => item.id === id ? role : item) : [...data.roles, role];
      commit(data, { actor: actor.username, area: 'roles', detail: `${existing ? '更新' : '新增'}了角色 ${role.name}`, result: 'success' });
      return role;
    },
    async deleteRole(id) {
      const data = readDatabase();
      const session = authorize(data, permissions.rolesWrite);
      const actor = session.user;
      const role = data.roles.find((item) => item.id === id);
      if (!role) throw new ApiError('该角色已不存在。', 404);
      if (role.locked) throw new ApiError('内置管理员角色不可删除。', 403);
      assertGrant(session, role.permissions);
      if (data.users.some((user) => user.roleId === id)) throw new ApiError('此角色仍有成员，请先调整成员角色。', 409);
      data.roles = data.roles.filter((item) => item.id !== id);
      commit(data, { actor: actor.username, area: 'roles', detail: `删除了角色 ${role.name}`, result: 'success' });
    },
    async listActivity() {
      const data = readDatabase();
      authorize(data, permissions.auditRead);
      return data.activities;
    },
    async getManagement() {
      const data = readDatabase();
      const actor = authorize(data);
      const login = currentLogin(data);
      if (!login) throw new ApiError('登录已失效，请重新登录。', 401);
      return managementSnapshot(data, actor, login, clock());
    },
    async runManagement(command) {
      const data = readDatabase();
      const actor = authorize(data);
      const activity = applyManagement(data, actor, command, clock());
      if (activity) commit(data, activity);
      else persist(data);
    },
  };
}
