import { fixedNavigation } from '@/core/navigation';
import { hasPermission, normalizePermissions, permissions } from '@/core/permissions';
import type { Permission } from '@/core/permissions';
import type { DemoDatabase } from './demo-data';
import { maintenanceJobs, requestKinds } from './management-types';
import type {
  Announcement, Approval, ApprovalStage, Assignment, MaintenanceRun, ManagementCommand, ManagementSnapshot,
  NavigationRule, OrgUnit, Position, SessionRow,
} from './management-types';
import { ApiError } from './types';
import type { Activity, Session } from './types';

type StoredAnnouncement = Announcement & { readers: string[] };
type Event = Pick<Activity, 'actor' | 'area' | 'detail' | 'result'>;
type State = {
  nextRequest: number;
  requests: Approval[];
  announcements: StoredAnnouncement[];
  units: OrgUnit[];
  positions: Position[];
  assignments: Record<string, Assignment>;
  navigation: NavigationRule[];
  runs: MaintenanceRun[];
};

export type BrowserSession = { id: string; token: string; userId: string; agent: string; createdAt: string; expiresAt: string; endedAt?: string };
export type ManagedDatabase = DemoDatabase & { management: State; sessions: BrowserSession[] };
export const makeDemoId = (): string => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const emptyAssignment: Assignment = { unitId: null, positionId: null };
const day = 86_400_000;

export function newBrowserSession(userId: string, now: Date): BrowserSession {
  const platform = typeof navigator === 'undefined' ? '浏览器' : navigator.userAgent;
  const system = /iPhone|iPad/.test(platform) ? 'iOS' : /Android/.test(platform) ? 'Android' : /Macintosh/.test(platform) ? 'macOS'
    : /Windows/.test(platform) ? 'Windows' : /Linux/.test(platform) ? 'Linux' : '浏览器';
  return { id: makeDemoId(), token: makeDemoId(), userId, agent: system, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + day).toISOString() };
}

export function seedManagement(database: DemoDatabase, now: Date): State {
  const at = now.toISOString();
  const applicant = database.users.find(({ id }) => id === 'u-viewer');
  const assignments: Record<string, Assignment> = {};
  for (const [id, unitId, positionId] of [['u-admin', 'operations', 'lead'], ['u-operator', 'support', 'operator'], ['u-viewer', 'support', null]] as const) {
    if (database.users.some((user) => user.id === id)) assignments[id] = { unitId, positionId };
  }
  return {
    nextRequest: applicant ? 2 : 1,
    requests: applicant ? [{
      id: 'approval-example', number: 'AP-0001', applicantId: applicant.id, applicantName: applicant.name,
      title: '申请共享资料的访问权限', kind: 'access', detail: '业务协作需要查看共享资料目录。', stage: 'pending', updatedAt: at,
      history: [{ actor: applicant.name, at, label: '提交审批' }],
    }] : [],
    announcements: [{
      id: 'announcement-start', title: '欢迎使用 QAdmin 管理中心', body: '可以在申请中心提交事项，由具备审批权限的同事处理。系统公告、组织岗位和会话记录供各角色按权限使用。',
      stage: 'published', author: 'QAdmin', updatedAt: at, publishedAt: at, roleIds: [], readers: [],
    }],
    units: [{ id: 'operations', name: '运营中心', parentId: null }, { id: 'support', name: '服务支持组', parentId: 'operations' }],
    positions: [
      { id: 'lead', title: '管理负责人', code: 'manager', description: '协调日常运营与审批。' },
      { id: 'operator', title: '服务运营', code: 'operator', description: '跟进工作空间的各项申请。' },
    ],
    assignments, navigation: [], runs: [],
  };
}

export function isActiveSession(data: ManagedDatabase, login: BrowserSession, now: Date) {
  return !login.endedAt && Date.parse(login.expiresAt) > now.getTime() && data.users.some((user) => user.id === login.userId && user.status === 'enabled');
}

function mayRevoke(data: ManagedDatabase, actor: Session, login: BrowserSession) {
  if (actor.user.id === login.userId) return true;
  if (!hasPermission(actor.permissions, permissions.sessionsWrite)) return false;
  const target = data.users.find(({ id }) => id === login.userId);
  const role = data.roles.find(({ id }) => id === target?.roleId);
  return Boolean(role && normalizePermissions(role.permissions).every((code) => actor.permissions.includes(code)));
}

function visibleNotice(item: StoredAnnouncement, actor: Session) {
  return item.stage === 'published' && (item.roleIds.length === 0 || item.roleIds.includes(actor.role.id));
}

function sessionRows(data: ManagedDatabase, actor: Session, login: BrowserSession, rows: BrowserSession[], now: Date): SessionRow[] {
  return rows.map((row) => {
    const { id, userId, agent, createdAt, expiresAt, endedAt } = row;
    const user = data.users.find((item) => item.id === userId);
    const active = isActiveSession(data, row, now);
    return {
      id, userId, agent, createdAt, expiresAt, endedAt, active, current: login.id === id,
      username: user?.username ?? '已删除账号', userName: user?.name ?? '已删除账号',
      revocable: active && mayRevoke(data, actor, row),
    };
  });
}

export function managementSnapshot(data: ManagedDatabase, actor: Session, login: BrowserSession, now: Date): ManagementSnapshot {
  const state = data.management;
  const allowed = (permission: Permission) => hasPermission(actor.permissions, permission);
  const assignment = state.assignments[actor.user.id];
  return {
    profile: {
      user: actor.user,
      roleName: actor.role.name,
      unit: state.units.find(({ id }) => id === assignment?.unitId)?.name ?? null,
      position: state.positions.find(({ id }) => id === assignment?.positionId)?.title ?? null,
      sessions: sessionRows(data, actor, login, data.sessions.filter(({ userId }) => userId === actor.user.id), now),
    },
    myRequests: state.requests.filter(({ applicantId }) => applicantId === actor.user.id),
    approvals: allowed(permissions.approvalsRead) ? state.requests.filter(({ applicantId, stage }) => applicantId !== actor.user.id && stage !== 'draft') : null,
    notices: state.announcements.filter((item) => visibleNotice(item, actor)).map(({ id, title, body, publishedAt, author, readers }) => ({
      id, title, body, author, publishedAt, read: readers.includes(actor.user.id),
    })).sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')),
    announcements: allowed(permissions.announcementsRead) ? {
      items: state.announcements.map(({ id, title, body, roleIds, author, stage, updatedAt, publishedAt }) => ({ id, title, body, roleIds, author, stage, updatedAt, publishedAt })),
      roles: data.roles.map(({ id, name }) => ({ id, name })),
    } : null,
    organization: allowed(permissions.organizationRead) ? {
      units: state.units, positions: state.positions,
      members: data.users.map(({ id, name, username }) => ({ id, name, username, assignment: state.assignments[id] ?? emptyAssignment })),
    } : null,
    sessions: allowed(permissions.sessionsRead) ? sessionRows(data, actor, login, data.sessions, now) : null,
    navigation: allowed(permissions.navigationRead) ? state.navigation : null,
    operations: allowed(permissions.operationsRead) ? {
      checkedAt: now.toISOString(), adapter: '本地演示',
      users: data.users.length,
      activeSessions: data.sessions.filter((item) => isActiveSession(data, item, now)).length,
      pendingApprovals: state.requests.filter(({ stage }) => stage === 'pending').length,
      runs: state.runs,
    } : null,
  };
}

function clean(value: string, label: string, max: number, optional = false) {
  const result = typeof value === 'string' ? value.trim() : '';
  if ((!optional && !result) || result.length > max) throw new ApiError(`${label}${optional ? '不能超过' : '须为 1–'}${max} 个字符。`, 422);
  return result;
}

function find<T extends { id: string }>(items: T[], id: string, label: string): T {
  const entry = items.find((item) => item.id === id);
  if (!entry) throw new ApiError(`${label}已不存在。`, 404);
  return entry;
}

export function applyManagement(data: ManagedDatabase, actor: Session, command: ManagementCommand, now: Date): Event | undefined {
  const state = data.management;
  const at = now.toISOString();
  const event = (area: Activity['area'], detail: string): Event => ({ area, detail, actor: actor.user.username, result: 'success' });
  function requirePermission(permission: Permission) {
    if (!hasPermission(actor.permissions, permission)) throw new ApiError('当前角色没有执行此操作的权限。', 403);
  }
  function ownRequest(id: string) {
    return find(state.requests.filter(({ applicantId }) => applicantId === actor.user.id), id, '申请');
  }
  function changeStage(item: Approval, stage: ApprovalStage, label: string, note?: string) {
    item.stage = stage;
    item.updatedAt = at;
    item.history.unshift({ label, actor: actor.user.name, at, note });
    return event('workflow', `${label} ${item.number} · ${item.title}`);
  }
  function mutateAnnouncement(id: string) {
    requirePermission(permissions.announcementsWrite);
    return find(state.announcements, id, '公告');
  }
  function cleanMenuPath(path: string) {
    if (!/^\/[a-z][a-z0-9-]*(?:\/[a-z][a-z0-9-]*)*$/.test(path) || path.length > 120) throw new ApiError('菜单路径无效。', 422);
    return path;
  }

  switch (command.type) {
    case 'profile.update': {
      const name = clean(command.name, '显示名称', 32);
      const email = clean(command.email, '邮箱', 100);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError('请输入有效邮箱。', 422);
      Object.assign(find(data.users, actor.user.id, '账号'), { name, email });
      return event('users', '更新了个人资料');
    }
    case 'session.revoke': {
      const login = find(data.sessions, command.id, '会话');
      if (!mayRevoke(data, actor, login)) throw new ApiError('无权结束该会话。', 403);
      if (!isActiveSession(data, login, now)) return;
      login.endedAt = at;
      return event('session', `结束了 ${data.users.find(({ id }) => id === login.userId)?.username ?? '账号'} 的会话`);
    }
    case 'request.save': {
      const { input, id } = command;
      const title = clean(input.title, '申请标题', 80);
      const detail = clean(input.detail, '申请说明', 1000);
      if (!Object.hasOwn(requestKinds, input.kind)) throw new ApiError('请选择适用的申请类型。', 422);
      if (id !== undefined) {
        const request = ownRequest(id);
        if (request.stage !== 'draft') throw new ApiError('只有草稿可以编辑。', 409);
        Object.assign(request, { title, kind: input.kind, detail, updatedAt: at });
        return event('workflow', `更新申请草稿 ${request.number}`);
      }
      if (state.requests.length >= 1000) throw new ApiError('演示库已达到 1000 条申请上限。', 409);
      const number = `AP-${String(state.nextRequest++).padStart(4, '0')}`;
      state.requests.unshift({
        id: makeDemoId(), number, title, kind: input.kind, detail, stage: 'draft', updatedAt: at, applicantId: actor.user.id,
        applicantName: actor.user.name, history: [{ label: '创建草稿', actor: actor.user.name, at }],
      });
      return event('workflow', `创建申请草稿 ${number}`);
    }
    case 'request.submit': {
      const item = ownRequest(command.id);
      if (item.stage !== 'draft') throw new ApiError('只有草稿可以提交。', 409);
      return changeStage(item, 'pending', '提交审批');
    }
    case 'request.withdraw': {
      const item = ownRequest(command.id);
      if (item.stage !== 'pending') throw new ApiError('只有待审批的申请可以撤回。', 409);
      return changeStage(item, 'withdrawn', '撤回申请');
    }
    case 'request.review': {
      requirePermission(permissions.approvalsWrite);
      const item = find(state.requests, command.id, '申请');
      if (item.applicantId === actor.user.id) throw new ApiError('不能审批自己的申请。', 403);
      if (item.stage !== 'pending') throw new ApiError('申请不再处于待审批状态。', 409);
      if (command.outcome !== 'approved' && command.outcome !== 'rejected') throw new ApiError('审批结果无效。', 422);
      const approved = command.outcome === 'approved';
      const note = clean(command.note, '审批意见', 300, approved);
      return changeStage(item, command.outcome, approved ? '通过审批' : '驳回申请', note || undefined);
    }
    case 'announcement.save': {
      requirePermission(permissions.announcementsWrite);
      const { input, id } = command;
      const title = clean(input.title, '公告标题', 80);
      const body = clean(input.body, '公告内容', 2400);
      const roleIds = [...new Set(input.roleIds)];
      if (roleIds.some((roleId) => !data.roles.some(({ id: saved }) => saved === roleId))) throw new ApiError('所选角色中包含不存在的角色。', 422);
      if (id !== undefined) {
        const item = mutateAnnouncement(id);
        if (item.stage === 'published') throw new ApiError('请先撤下公告，再编辑内容。', 409);
        Object.assign(item, { title, body, roleIds, updatedAt: at });
      } else {
        state.announcements.unshift({ id: makeDemoId(), title, body, roleIds, stage: 'draft', author: actor.user.name, updatedAt: at, readers: [] });
      }
      return event('announcement', `保存公告 ${title}`);
    }
    case 'announcement.publish': {
      const item = mutateAnnouncement(command.id);
      if (item.stage === 'published') throw new ApiError('公告已发布。', 409);
      if (item.roleIds.some((id) => !data.roles.some((role) => role.id === id))) throw new ApiError('请重新选择公告可见角色。', 409);
      Object.assign(item, { stage: 'published', publishedAt: at, updatedAt: at, readers: [] });
      return event('announcement', `发布公告 ${item.title}`);
    }
    case 'announcement.withdraw': {
      const item = mutateAnnouncement(command.id);
      if (item.stage !== 'published') throw new ApiError('公告尚未发布。', 409);
      Object.assign(item, { stage: 'withdrawn', updatedAt: at });
      return event('announcement', `撤下公告 ${item.title}`);
    }
    case 'announcement.remove': {
      const item = mutateAnnouncement(command.id);
      if (item.stage === 'published') throw new ApiError('请先撤下公告。', 409);
      state.announcements = state.announcements.filter(({ id }) => id !== item.id);
      return event('announcement', `删除公告 ${item.title}`);
    }
    case 'announcement.read': {
      const item = find(state.announcements.filter((entry) => visibleNotice(entry, actor)), command.id, '公告');
      if (!item.readers.includes(actor.user.id)) item.readers.push(actor.user.id);
      return;
    }
    case 'announcement.readAll': {
      state.announcements.filter((item) => visibleNotice(item, actor) && !item.readers.includes(actor.user.id)).forEach((item) => item.readers.push(actor.user.id));
      return;
    }
    case 'organization.save': {
      requirePermission(permissions.organizationWrite);
      const name = clean(command.input.name, '部门名称', 36);
      const id = command.id ?? makeDemoId();
      const parentId = command.input.parentId;
      if (state.units.some((item) => item.id !== id && item.parentId === parentId && item.name === name)) throw new ApiError('同层级已有同名部门。', 409);
      const seen = new Set([id]);
      for (let parent = parentId; parent !== null;) {
        if (seen.has(parent)) throw new ApiError('不能将部门移动到自身或下级。', 422);
        seen.add(parent);
        parent = find(state.units, parent, '上级部门').parentId;
      }
      if (command.id !== undefined) Object.assign(find(state.units, id, '部门'), { name, parentId });
      else state.units.push({ id, name, parentId });
      return event('organization', `保存部门 ${name}`);
    }
    case 'organization.remove': {
      requirePermission(permissions.organizationWrite);
      const item = find(state.units, command.id, '部门');
      if (state.units.some(({ parentId }) => parentId === item.id) || Object.values(state.assignments).some(({ unitId }) => unitId === item.id)) {
        throw new ApiError('仍有下级部门或成员关联，无法删除。', 409);
      }
      state.units = state.units.filter(({ id }) => id !== item.id);
      return event('organization', `删除部门 ${item.name}`);
    }
    case 'position.save': {
      requirePermission(permissions.organizationWrite);
      const title = clean(command.input.title, '岗位名称', 36);
      const code = clean(command.input.code, '岗位编码', 32).toLowerCase();
      const description = clean(command.input.description, '岗位说明', 200, true);
      if (!/^[a-z][a-z0-9_-]+$/.test(code)) throw new ApiError('岗位编码须以字母开头，至少两位。', 422);
      if (state.positions.some((item) => item.id !== command.id && item.code === code)) throw new ApiError('已有相同岗位编码。', 409);
      if (command.id !== undefined) Object.assign(find(state.positions, command.id, '岗位'), { title, code, description });
      else state.positions.push({ id: makeDemoId(), title, code, description });
      return event('organization', `保存岗位 ${title}`);
    }
    case 'position.remove': {
      requirePermission(permissions.organizationWrite);
      const item = find(state.positions, command.id, '岗位');
      if (Object.values(state.assignments).some(({ positionId }) => positionId === item.id)) throw new ApiError('仍有成员关联，无法删除。', 409);
      state.positions = state.positions.filter(({ id }) => id !== item.id);
      return event('organization', `删除岗位 ${item.title}`);
    }
    case 'member.assign': {
      requirePermission(permissions.organizationWrite);
      const user = find(data.users, command.userId, '成员');
      const { unitId, positionId } = command.assignment;
      if (unitId !== null) find(state.units, unitId, '部门');
      if (positionId !== null) find(state.positions, positionId, '岗位');
      state.assignments[user.id] = { unitId, positionId };
      return event('organization', `调整成员归属 ${user.name}`);
    }
    case 'navigation.save': {
      requirePermission(permissions.navigationWrite);
      const path = cleanMenuPath(command.rule.path);
      const { hidden, order } = command.rule;
      const title = clean(command.rule.title, '导航名称', 24, true);
      if (typeof hidden !== 'boolean' || !Number.isInteger(order) || order < 0 || order > 9999) throw new ApiError('排序须为 0–9999 的整数。', 422);
      if (hidden && fixedNavigation.has(path)) throw new ApiError('此导航入口不能隐藏。', 422);
      state.navigation = [...state.navigation.filter((item) => item.path !== path), { path, hidden, title, order }];
      return event('navigation', `更新菜单 ${path}`);
    }
    case 'navigation.reset': {
      requirePermission(permissions.navigationWrite);
      const path = cleanMenuPath(command.path);
      state.navigation = state.navigation.filter((item) => item.path !== path);
      return event('navigation', `恢复默认菜单 ${path}`);
    }
    case 'maintenance.run': {
      requirePermission(permissions.operationsWrite);
      let detail: string;
      let status: MaintenanceRun['status'] = 'done';
      if (command.job === 'directory') {
        const unitIds = new Set(state.units.map(({ id }) => id));
        const positionIds = new Set(state.positions.map(({ id }) => id));
        const roles = new Set(data.roles.map(({ id }) => id));
        const invalid = state.units.filter(({ parentId }) => parentId !== null && !unitIds.has(parentId)).length
          + Object.values(state.assignments).filter(({ unitId, positionId }) => (unitId !== null && !unitIds.has(unitId)) || (positionId !== null && !positionIds.has(positionId))).length
          + state.announcements.filter(({ roleIds }) => roleIds.some((id) => !roles.has(id))).length;
        status = invalid ? 'attention' : 'done';
        detail = `检查部门、成员归属及公告角色，发现 ${invalid} 条失效引用。`;
      } else if (command.job === 'sessions') {
        const count = data.sessions.length;
        const cutoff = now.getTime() - 7 * day;
        data.sessions = data.sessions.filter(({ expiresAt, endedAt }) => Date.parse(endedAt ?? expiresAt) >= cutoff);
        detail = `清理了 ${count - data.sessions.length} 条已结束超过 7 天的会话。`;
      } else throw new ApiError('维护任务不存在。', 404);
      state.runs.unshift({ id: makeDemoId(), job: command.job, at, actor: actor.user.name, status, detail });
      state.runs = state.runs.slice(0, 100);
      return event('operations', `${maintenanceJobs[command.job]}：${detail}`);
    }
    default:
      throw new ApiError('管理操作不存在。', 404);
  }
}
