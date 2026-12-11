import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import {
  ApartmentOutlined, AppstoreOutlined, BarChartOutlined, BellOutlined, CalendarOutlined, CheckCircleOutlined,
  DashboardOutlined, DatabaseOutlined, ExceptionOutlined, FileSearchOutlined, FolderOpenOutlined,
  FormOutlined, OrderedListOutlined, ProfileOutlined, SafetyCertificateOutlined, SettingOutlined,
  SlidersOutlined, TableOutlined, TeamOutlined, UploadOutlined,
} from '@ant-design/icons';
import { matchPath } from 'react-router-dom';
import { isDemo, isManagementEnabled } from '@/api/client';
import type { NavigationRule } from '@/api/management-types';
import { fixedNavigation } from '@/core/navigation';
import { hasPermission, permissions } from '@/core/permissions';
import type { Permission } from '@/core/permissions';
import { boardPath, importPath, inboxPath, requestPath, ticketsPath } from '@/examples/paths';
import { managementModules } from './management-modules';

export const homePath = '/overview';
export const workspacePath = '/workspace';
export const preferencesPath = '/preferences';
export const resultPath = '/result';
export const auditPath = '/system/audit';

export const moduleGroups = {
  workspace: '工作空间',
  service: '业务场景',
  workflow: '审批流程',
  system: '系统管理',
  content: '数据与内容',
  operations: '安全与运维',
  examples: '界面示例',
  personal: '个人',
} as const;

export interface AdminModule {
  path: string;
  title: string;
  description: string;
  group: keyof typeof moduleGroups;
  icon: typeof AppstoreOutlined;
  page: LazyExoticComponent<ComponentType>;
  permission?: Permission;
  pinned?: boolean;
  demoOnly?: boolean;
  managed?: boolean;
  hidden?: boolean;
  activeMenu?: string;
}

export const modules: readonly AdminModule[] = [
  {
    path: homePath, title: '运营概览', description: '掌握系统访问、成员活跃与操作请求。',
    group: 'workspace', icon: DashboardOutlined, pinned: true, page: lazy(() => import('@/pages/overview')),
  },
  {
    path: workspacePath, title: '个人工作台', description: '整理待办事项和常用管理入口。',
    group: 'workspace', icon: AppstoreOutlined, page: lazy(() => import('@/pages/workspace')),
  },
  {
    path: '/reports', title: '运营报表', description: '汇总每日访问量和操作请求，筛选并导出报表。',
    group: 'workspace', icon: BarChartOutlined, page: lazy(() => import('@/pages/reports')),
  },
  {
    path: ticketsPath, title: '工单列表', description: '查看和编辑工单，按状态筛选或批量处理。',
    group: 'service', icon: OrderedListOutlined, demoOnly: true, page: lazy(() => import('@/pages/service/tickets')),
  },
  {
    path: `${ticketsPath}/:ticketId`, title: '工单详情', description: '查看一条工单的资料和状态时间线。',
    group: 'service', icon: ProfileOutlined, demoOnly: true, hidden: true, activeMenu: ticketsPath,
    page: lazy(() => import('@/pages/service/ticket-detail')),
  },
  {
    path: boardPath, title: '工单看板', description: '按阶段查看并流转工单。',
    group: 'service', icon: TableOutlined, demoOnly: true, page: lazy(() => import('@/pages/service/board')),
  },
  {
    path: '/service/calendar', title: '工单日程', description: '按日历查看到期工单。',
    group: 'service', icon: CalendarOutlined, demoOnly: true, page: lazy(() => import('@/pages/service/calendar')),
  },
  {
    path: requestPath, title: '分步申请', description: '逐步校验、暂存草稿并提交新工单。',
    group: 'service', icon: FormOutlined, demoOnly: true, page: lazy(() => import('@/pages/service/request')),
  },
  {
    path: importPath, title: '批量导入', description: '读取 CSV，校验并预览每条记录后批量写入。',
    group: 'service', icon: UploadOutlined, demoOnly: true, page: lazy(() => import('@/pages/service/import')),
  },
  {
    path: '/system/users', title: '用户管理', description: '管理用户账号、所属角色和启用状态。',
    group: 'system', icon: TeamOutlined, permission: permissions.usersRead,
    page: lazy(() => import('@/pages/users')),
  },
  {
    path: '/system/roles', title: '角色权限', description: '为不同岗位配置可访问的模块和操作。',
    group: 'system', icon: SafetyCertificateOutlined, permission: permissions.rolesRead,
    page: lazy(() => import('@/pages/roles')),
  },
  {
    path: auditPath, title: '操作日志', description: '追溯会话、用户和角色的变更记录。',
    group: 'system', icon: FileSearchOutlined, permission: permissions.auditRead,
    page: lazy(() => import('@/pages/audit')),
  },
  {
    path: '/system/navigation', title: '菜单目录', description: '查看路由、权限码和菜单显示规则。',
    group: 'system', icon: ApartmentOutlined, permission: permissions.rolesRead,
    page: lazy(() => import('@/pages/system/navigation')),
  },
  {
    path: '/content/departments', title: '组织架构', description: '使用树形目录管理部门层级和负责人。',
    group: 'content', icon: ApartmentOutlined, demoOnly: true, page: lazy(() => import('@/pages/content/departments')),
  },
  {
    path: '/content/dictionary', title: '数据字典', description: '维护供工单使用的分类和渠道选项。',
    group: 'content', icon: DatabaseOutlined, demoOnly: true, page: lazy(() => import('@/pages/content/dictionary')),
  },
  {
    path: '/content/parameters', title: '系统参数', description: '配置演示工单默认优先级、办理期限和通知。',
    group: 'content', icon: SlidersOutlined, demoOnly: true, page: lazy(() => import('@/pages/content/parameters')),
  },
  {
    path: '/content/files', title: '文件中心', description: '拖拽添加文件，预览、下载和删除。',
    group: 'content', icon: FolderOpenOutlined, demoOnly: true, page: lazy(() => import('@/pages/content/files')),
  },
  {
    path: inboxPath, title: '消息通知', description: '接收工单事件并管理已读和未读。',
    group: 'content', icon: BellOutlined, demoOnly: true, page: lazy(() => import('@/pages/content/inbox')),
  },
  {
    path: '/examples/feedback', title: '状态与反馈', description: '体验加载、空态、错误重试、弹窗和抽屉。',
    group: 'examples', icon: ExceptionOutlined, demoOnly: true, page: lazy(() => import('@/pages/feedback')),
  },
  {
    path: resultPath, title: '操作结果', description: '查看一次操作完成后的说明，并前往下一步。',
    group: 'personal', icon: CheckCircleOutlined, page: lazy(() => import('@/pages/result')),
  },
  {
    path: preferencesPath, title: '界面偏好', description: '自定义主题色、导航布局、页脚和水印。',
    group: 'personal', icon: SettingOutlined, page: lazy(() => import('@/pages/preferences')),
  },
  ...managementModules,
];

export const enabledModules = modules.filter(({ demoOnly, managed }) => (!demoOnly || isDemo) && (!managed || isManagementEnabled));
const defaultsByPath = new Map(modules.map(({ path }, index) => [path, (index + 1) * 10]));
export const defaultMenuOrder = (path: string) => defaultsByPath.get(path) ?? 9999;

export function accessibleModules(grants: readonly Permission[], rules: readonly NavigationRule[] = []) {
  const allowed = enabledModules.filter(({ permission }) => hasPermission(grants, permission));
  if (!isManagementEnabled || rules.length === 0) return allowed;
  const config = new Map(rules.map((rule) => [rule.path, rule]));
  return allowed.map((item) => {
    const rule = config.get(item.path);
    return rule && !item.hidden && !item.path.includes(':') ? {
      ...item, title: rule.title || item.title, hidden: !fixedNavigation.has(item.path) && rule.hidden,
    } : item;
  }).sort((a, b) => (config.get(a.path)?.order ?? defaultMenuOrder(a.path)) - (config.get(b.path)?.order ?? defaultMenuOrder(b.path)));
}

export function visibleModules(grants: readonly Permission[], rules?: readonly NavigationRule[]) {
  return accessibleModules(grants, rules).filter(({ hidden }) => !hidden);
}

export function moduleForPath(path: string) {
  return enabledModules.find((item) => matchPath({ path: item.path, caseSensitive: true, end: true }, path));
}
