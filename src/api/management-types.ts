import type { RoleOption, User } from './types';

export const requestKinds = { access: '权限申请', resource: '资源申请', purchase: '采购申请', other: '其他事项' } as const;
export const approvalStages = { draft: '草稿', pending: '待审批', approved: '已通过', rejected: '已驳回', withdrawn: '已撤回' } as const;
export const announcementStages = { draft: '草稿', published: '已发布', withdrawn: '已撤下' } as const;
export const maintenanceJobs = { directory: '检查目录引用', sessions: '清理历史会话' } as const;

export type RequestKind = keyof typeof requestKinds;
export type ApprovalStage = keyof typeof approvalStages;
export type AnnouncementStage = keyof typeof announcementStages;
export type MaintenanceJob = keyof typeof maintenanceJobs;

export type RequestInput = { title: string; kind: RequestKind; detail: string };
export type Approval = RequestInput & {
  id: string;
  number: string;
  applicantId: string;
  applicantName: string;
  stage: ApprovalStage;
  updatedAt: string;
  history: { label: string; actor: string; at: string; note?: string }[];
};

export type AnnouncementInput = { title: string; body: string; roleIds: string[] };
export type Announcement = AnnouncementInput & {
  id: string;
  stage: AnnouncementStage;
  author: string;
  updatedAt: string;
  publishedAt?: string;
};
export type AnnouncementNotice = Pick<Announcement, 'id' | 'title' | 'body' | 'author' | 'publishedAt'> & { read: boolean };
export type AnnouncementDirectory = { items: Announcement[]; roles: RoleOption[] };

export type OrgUnit = { id: string; name: string; parentId: string | null };
export type Position = { id: string; title: string; code: string; description: string };
export type Assignment = { unitId: string | null; positionId: string | null };
export type OrgMember = { id: string; name: string; username: string; assignment: Assignment };
export type Organization = { units: OrgUnit[]; positions: Position[]; members: OrgMember[] };

export type SessionRow = {
  id: string;
  userId: string;
  username: string;
  userName: string;
  agent: string;
  createdAt: string;
  expiresAt: string;
  endedAt?: string;
  active: boolean;
  current: boolean;
  revocable: boolean;
};

export type NavigationRule = { path: string; title: string; hidden: boolean; order: number };
export type MaintenanceRun = { id: string; job: MaintenanceJob; at: string; actor: string; status: 'done' | 'attention'; detail: string };

export type ManagementSnapshot = {
  profile: { user: User; roleName: string; unit: string | null; position: string | null; sessions: SessionRow[] };
  myRequests: Approval[];
  approvals: Approval[] | null;
  notices: AnnouncementNotice[];
  announcements: AnnouncementDirectory | null;
  organization: Organization | null;
  sessions: SessionRow[] | null;
  navigation: NavigationRule[] | null;
  operations: {
    checkedAt: string;
    adapter: string;
    users: number;
    activeSessions: number;
    pendingApprovals: number;
    runs: MaintenanceRun[];
  } | null;
};

export type ManagementCommand =
  | { type: 'profile.update'; name: string; email: string }
  | { type: 'session.revoke'; id: string }
  | { type: 'request.save'; id?: string; input: RequestInput }
  | { type: 'request.submit' | 'request.withdraw'; id: string }
  | { type: 'request.review'; id: string; outcome: 'approved' | 'rejected'; note: string }
  | { type: 'announcement.save'; id?: string; input: AnnouncementInput }
  | { type: 'announcement.publish' | 'announcement.withdraw' | 'announcement.remove' | 'announcement.read'; id: string }
  | { type: 'announcement.readAll' }
  | { type: 'organization.save'; id?: string; input: Omit<OrgUnit, 'id'> }
  | { type: 'organization.remove'; id: string }
  | { type: 'position.save'; id?: string; input: Omit<Position, 'id'> }
  | { type: 'position.remove'; id: string }
  | { type: 'member.assign'; userId: string; assignment: Assignment }
  | { type: 'navigation.save'; rule: NavigationRule }
  | { type: 'navigation.reset'; path: string }
  | { type: 'maintenance.run'; job: MaintenanceJob };
