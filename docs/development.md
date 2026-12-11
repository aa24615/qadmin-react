<p align="center">
  <img src="brand/mark.svg" width="64" alt="QAdmin 标志" />
</p>

# 扩展业务模块

## 添加新页面

例如要增加一个「资源清单」，在 `src/pages/resources.tsx` 创建默认导出：

```tsx
import { Alert } from 'antd';
import { PageHeading } from '@/components/page';

export default function ResourcesPage() {
  return (
    <div className="qa-page">
      <PageHeading title="资源清单" description="查看当前工作空间的资源。" />
      <Alert type="info" showIcon title="资源清单模块已注册" />
    </div>
  );
}
```

在 [`src/app/modules.ts`](../src/app/modules.ts) 中导入 `UnorderedListOutlined`，并在 `modules` 增加：

```ts
{
  path: '/resources',
  title: '资源清单',
  description: '查看和检索工作空间资源。',
  group: 'workspace',
  icon: UnorderedListOutlined,
  page: lazy(() => import('@/pages/resources')),
}
```

登录后访问 `/resources`。无需额外修改路由、侧栏或搜索。详情可以另设 `/resources/:resourceId`，配置 `hidden: true` 和 `activeMenu: '/resources'`，在页面用 `useParams()` 读取 ID、用 `Link` 从列表跳转，并处理记录不存在的情况。

## 权限

- 在 [`src/core/permissions.ts`](../src/core/permissions.ts) 登记 `resourcesRead: 'resources:read'`、`resourcesWrite: 'resources:write'`，并将它们添加到对应的 `permissionGroups`。管理权限应有明确的查看权限。
- 在模块配置中设置 `permission: permissions.resourcesRead`。在受保护页面里用 `useCan` 决定批量操作、整列操作等逻辑；少数按钮可直接用 `Can` 包裹。
- 让后端会话返回新权限码，并在所有相关 API 中校验资源与操作权限。仅隐藏按钮不等于限制请求。
- 演示数据已初始化时，新增权限不会自动写进已有角色。开发时可以删除 `qadmin.demo.db.v1` 和 `qadmin.demo.session.v1` 后重新登录，用新种子数据验证；或写版本迁移并测试旧数据。

参见[会话与权限](permissions.md)了解内置账号、失败跳转和权限边界。

## 添加数据与表单

1. 在 [`src/api/types.ts`](../src/api/types.ts) 定义输入、返回记录和 `AdminApi` 方法。真实业务为 HTTP 适配器实现对应路由；如果演示也支持该功能，同步添加本地实现及校验。
2. 在 [`src/api/queries.ts`](../src/api/queries.ts) 定义读取 Hook，查询键形如 `['console', user.id, 'resources', filters]`。将 `queryFn` 的 `signal` 交给适配器。写操作通过 `useMutation`，成功后刷新受影响的查询；权限改变时重查会话。
3. 使用 `PageHeading`、`Loading`、`LoadError` 和 `DirectoryTable` 搭建列表。行需要稳定的 `id`；在移动端保留表格的横向滚动，交互控件要有可访问名称。
4. 用 `useListUrl` 管理筛选和分页。它让列表在刷新和切换标签时恢复查询条件。大数据集应由服务端返回 `items` 和 `total`，前端不应为了筛选一次加载全量记录。
5. 抽屉表单把校验规则放在 `Form.Item`，提交按钮调用 `form.submit()`。页面用 `App.useApp()` 推送主题一致的消息；写操作失败保留数据和用户输入。

可以直接阅读[用户列表](../src/pages/users.tsx)和[角色配置](../src/pages/roles.tsx)看 CRUD、权限和错误分支；[工单列表](../src/pages/service/tickets.tsx)展示 URL 筛选和批量操作；[分步申请](../src/pages/service/request.tsx)展示分步校验、草稿和提交。

## 主题与样式

在 [`src/core/preferences.tsx`](../src/core/preferences.tsx) 集中维护可持久化的主题和布局偏好；在 [`src/app/providers.tsx`](../src/app/providers.tsx) 设置 Ant Design token。自定义布局使用 [`src/styles/base.css`](../src/styles/base.css) 中的 `--qa-panel`、`--qa-text`、`--qa-muted`、`--qa-border` 和 `--qa-accent`，避免把浅色颜色写死到业务组件。

某个列表如果要单独记住列显示和密度，使用 [`src/core/table-view.ts`](../src/core/table-view.ts)。存储键是 `qadmin.table.<标识>.v1`，标识只含小写字母、数字和连字符。用户管理是目前接入的列表；其他表仍跟随偏好里的「紧凑表格」。

`--qa-accent` 用于主色，`--qa-accent-text` 用于高亮文字并随明暗模式调整。Logo、横幅和插画使用 `--qa-brand-*` 色阶，品牌标签使用 `.qa-brand-tag`。成功、警告和失败等状态保留各自的语义颜色。

用共享的 `.qa-page`、`.qa-panel` 和 `.qa-inline-actions` 组织间距，在窄屏测试长标题、筛选器、表格和抽屉。Ant Design 的 `Form`、`Table`、`Drawer`、`Modal` 等已由根 Provider 设置主题和中文语言包。

## 交付检查

- 页面能通过侧栏、搜索、深链接和浏览器刷新到达；隐藏详情页与列表的高亮对应正确。
- 用管理员、只读账号及无权限账号验证菜单、路由、操作按钮和后端接口。
- 测试空结果、加载失败、重复提交、过期会话和分页记录减少。
- 新路由和权限更新[场景手册](scenarios.md)，接口改动同步[契约](api.md)，然后执行[测试](testing-deployment.md)。
