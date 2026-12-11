<p align="center">
  <img src="brand/mark.svg" width="64" alt="QAdmin 标志" />
</p>

# 项目架构与路由

QAdmin 是一个单应用 SPA。React Router 管理页面与深链接；Ant Design 提供界面组件；TanStack Query 管理会话和接口数据。Vite 构建静态文件，TypeScript 描述页面配置和接口契约。

## 目录与职责

| 路径 | 职责 |
| --- | --- |
| [`src/main.tsx`](../src/main.tsx) | 加载重置样式、主题样式和应用 Provider，启动路由 |
| [`src/app`](../src/app) | 路由、控制台外壳、搜索、面包屑、多标签、侧栏和顶栏 |
| [`src/core`](../src/core) | 权限、身份上下文、偏好、浏览器存储、URL 筛选和 CSV 工具 |
| [`src/api`](../src/api) | API 契约、本地与 HTTP 适配器、缓存键与请求刷新 |
| [`src/pages`](../src/pages) | 业务页面。按需加载，不把管理表格和图表塞进入口 |
| [`src/examples`](../src/examples) | 工单等本地试用模型、数据规则、表单字段和 IndexedDB 文件库 |
| [`src/components`](../src/components) | 页面标题、列表工具、数据表、加载和错误状态 |
| [`src/styles`](../src/styles) | 品牌主题变量、控制台布局、页面和示例样式 |
| [`e2e`](../e2e) | 基于生产构建的 Chromium 测试 |

`@/` 指向 `src/`，同时由 [TypeScript](../tsconfig.json) 和 [Vite](../vite.config.ts) 解析。

## 启动与路由

1. `main.tsx` 挂载 `Providers`：查询缓存、界面偏好、Ant Design 主题和中文语言包。
2. `router.tsx` 根据 `/auth/session` 或本地会话决定是否进入控制台。未登录时转到 `/login`，登录后返回原站内地址。
3. [`modules.ts`](../src/app/modules.ts) 提供模块路径、分组、图标、懒加载组件和权限。授权后的模块用于面包屑、侧栏、搜索、快捷入口及标签页。
4. 页面从 `Outlet` 渲染，经路由 `permission` 校验后再加载业务组件。已知路径权限不足显示 403；未配置路径显示 404。

| 模块字段 | 行为 |
| --- | --- |
| `path` / `page` | 唯一路径和 `lazy` 页面组件，可使用 `:ticketId` 等动态参数 |
| `title` / `description` / `icon` / `group` | 导航、搜索和标题说明；菜单按模块注册顺序显示 |
| `permission` | 可选权限码。如果省略，所有已登录用户可访问 |
| `pinned` | 固定标签。用于不含动态参数的主页等页面 |
| `hidden` | 不出现在侧栏和搜索，但路由、权限检查、面包屑与标签仍有效 |
| `activeMenu` | 进入隐藏详情页时高亮对应的列表菜单 |
| `demoOnly` | 只在本地演示模式注册；HTTP 模式打开对应路径会得到 404 |

标签以实际路径标识，同一路径保留最近的查询参数和锚点，动态详情可分别开标签。右键标签或使用标签栏菜单，可以刷新当前页，或关闭左侧、右侧、其他和全部非固定标签。固定标签不会被这些操作关掉。刷新当前页会重新装载页面组件，地址栏里的筛选仍保留。标签属于当前登录页面的内存状态，完整刷新不会恢复之前的标签列表。筛选和分页通过 `useListUrl` 放进 URL，刷新和深链接可恢复筛选。

## 数据与存储

| 状态 | 来源和更新 |
| --- | --- |
| 会话和有权限的系统数据 | `src/api/queries.ts`：查询以用户标识区分；登录和退出清理控制台缓存。修改用户/角色后刷新会话及相关列表 |
| 列表查询条件 | URL 中的 `q`、`page`、`size` 和业务筛选键 |
| 抽屉开关、选中行、分步位置 | 页面内状态 |
| 主题、导航布局、页脚和水印 | Local Storage `qadmin.preferences.v1`，同一浏览器 origin 共享 |
| 用户表列和密度 | Local Storage `qadmin.table.users.v1`。未单独设置时仍跟随偏好里的紧凑表格 |
| 锁屏 | sessionStorage `qadmin.screen-lock`，只记录已锁定的账号，不保存密码 |
| 个人待办 | Local Storage `qadmin.tasks.v1.<userId>` |
| 本地演示账号、角色与日志 | Local Storage `qadmin.demo.db.v1` 和 `qadmin.demo.session.v1`，只在演示模式使用 |
| 工单、组织、字典、参数和通知 | Local Storage `qadmin.examples.v1.<userId>`，演示账号分开存储 |
| 分步申请草稿 | Local Storage `qadmin.examples.draft.v1.<userId>`，成功提交后清理 |
| 示例文件内容 | IndexedDB `qadmin-example-files`，按演示账号筛选 |

HTTP 模式中，个人界面偏好和待办仍在浏览器保存；系统数据走接口。示例存储可随站点数据清理，不是服务端审计、备份或并发数据库。

[返回文档总览](README.md) · [下一步：扩展业务模块](development.md)
