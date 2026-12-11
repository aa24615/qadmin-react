import { lazy } from 'react';
import {
  ApartmentOutlined, AuditOutlined, BellOutlined, ClusterOutlined, FileDoneOutlined, FileTextOutlined,
  IdcardOutlined, LogoutOutlined, ProfileOutlined, ReadOutlined, ToolOutlined, UserOutlined,
} from '@ant-design/icons';
import { permissions } from '@/core/permissions';
import { managementPaths as path } from '@/management/paths';
import type { AdminModule } from './modules';

export const managementModules: readonly AdminModule[] = [
  {
    path: path.hub, title: '管理中心', description: '按模块浏览管理功能，查看申请与公告状态。',
    group: 'workspace', icon: ClusterOutlined, managed: true, page: lazy(() => import('@/pages/management/hub')),
  },
  {
    path: path.requests, title: '我的申请', description: '创建申请草稿、提交、撤回并跟进进度。',
    group: 'workflow', icon: FileTextOutlined, managed: true, page: lazy(() => import('@/pages/management/requests')),
  },
  {
    path: `${path.requests}/:requestId`, title: '申请详情', description: '查看申请资料、状态和流转记录。',
    group: 'workflow', icon: ProfileOutlined, managed: true, hidden: true, activeMenu: path.requests,
    page: lazy(() => import('@/pages/management/approval-detail')),
  },
  {
    path: path.review, title: '审批管理', description: '处理待审批事项，查询历史审批结果。',
    group: 'workflow', icon: AuditOutlined, managed: true, permission: permissions.approvalsRead,
    page: lazy(() => import('@/pages/management/review')),
  },
  {
    path: `${path.review}/:requestId`, title: '审批详情', description: '查看申请并填写审批意见。',
    group: 'workflow', icon: FileDoneOutlined, managed: true, hidden: true, activeMenu: path.review, permission: permissions.approvalsRead,
    page: lazy(() => import('@/pages/management/approval-detail')),
  },
  {
    path: path.organization, title: '成员组织', description: '维护账号的部门层级与岗位归属。',
    group: 'system', icon: ApartmentOutlined, managed: true, permission: permissions.organizationRead,
    page: lazy(() => import('@/pages/management/organization')),
  },
  {
    path: path.positions, title: '岗位管理', description: '维护岗位编码、说明及成员归属。',
    group: 'system', icon: IdcardOutlined, managed: true, permission: permissions.organizationRead,
    page: lazy(() => import('@/pages/management/positions')),
  },
  {
    path: path.menu, title: '菜单配置', description: '调整导航名称、顺序及显示，查看权限仍独立生效。',
    group: 'system', icon: ApartmentOutlined, managed: true, permission: permissions.navigationRead,
    page: lazy(() => import('@/pages/management/menu-settings')),
  },
  {
    path: path.announcements, title: '公告管理', description: '编辑、定向发布和撤下系统公告。',
    group: 'system', icon: BellOutlined, managed: true, permission: permissions.announcementsRead,
    page: lazy(() => import('@/pages/management/announcements')),
  },
  {
    path: path.notices, title: '系统公告', description: '查看向当前角色发布的公告及已读状态。',
    group: 'content', icon: ReadOutlined, managed: true, page: lazy(() => import('@/pages/management/notices')),
  },
  {
    path: path.sessions, title: '在线会话', description: '检查有效登录并结束指定会话。',
    group: 'operations', icon: UserOutlined, managed: true, permission: permissions.sessionsRead,
    page: lazy(() => import('@/pages/management/sessions')),
  },
  {
    path: path.logins, title: '登录日志', description: '查询登录、退出和会话结束记录。',
    group: 'operations', icon: LogoutOutlined, managed: true, permission: permissions.auditRead,
    page: lazy(() => import('@/pages/management/login-logs')),
  },
  {
    path: path.health, title: '系统监控', description: '检查会话、管理接口及工作区计数。',
    group: 'operations', icon: ClusterOutlined, managed: true, permission: permissions.operationsRead,
    page: lazy(() => import('@/pages/management/health')),
  },
  {
    path: path.jobs, title: '维护任务', description: '执行引用检查、清理历史会话并查看运行结果。',
    group: 'operations', icon: ToolOutlined, managed: true, permission: permissions.operationsRead,
    page: lazy(() => import('@/pages/management/jobs')),
  },
  {
    path: path.profile, title: '个人中心', description: '维护个人资料、查看组织与当前账号会话。',
    group: 'personal', icon: IdcardOutlined, managed: true, page: lazy(() => import('@/pages/management/profile')),
  },
];
