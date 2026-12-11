# QAdmin 后台管理

QAdmin 是一套基于 React、TypeScript、Ant Design 和 Vite 的中文后台管理前端框架。包含权限与管理基础设施、可交互的业务场景，以及无需后端即可运行的本地演示。

![登录页](docs/images/login.png)

![运营概览](docs/images/overview.png)

![管理中心](docs/images/management.png)

更多页面见[场景手册中的界面截图](docs/scenarios.md#界面截图)。

## 快速启动

需要 Node.js 20.19+（20.x）或 22.12+，以及 pnpm 10。在项目根目录执行：

```bash
pnpm install --frozen-lockfile
pnpm dev
```

打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)。本地演示密码为 `qadmin123`，登录页可直接选择身份：

| 账号 | 默认管理权限 |
| --- | --- |
| `admin` | 用户、角色、审批、组织、公告、会话和维护 |
| `operator` | 只读用户和日志，可处理他人的申请 |
| `viewer` | 提交自己的申请并查看公告 |

三个身份都可试用运营概览、个人功能和各自的本地业务示例。要接入自己的服务，将 `.env.local` 中的 `VITE_API_BASE_URL` 设为后端地址或同源 `/api`；真实模式会隐藏本地业务示例。

## 页面与功能

| 场景 | 内置功能 |
| --- | --- |
| 工作空间 | 仪表盘、日报筛选与钻取、CSV 导出、个人待办 |
| 工单流程 | 列表与批量操作、动态详情、状态看板、日程、分步申请与草稿、CSV 校验与导入 |
| 管理流程 | 申请草稿与审批、定向公告、部门岗位、菜单配置、在线会话、登录日志、监控和维护任务 |
| 系统管理 | 用户、角色权限、操作日志、菜单目录 |
| 数据与内容 | 部门树、数据字典、系统参数、文件中心、消息通知 |
| 框架与交互 | 登录、403/404、权限菜单、多标签、全局搜索、适配移动端、可持久化主题布局与状态反馈示例 |

## 文档

- [开发文档总览](docs/README.md) · [启动与故障排查](docs/getting-started.md)
- [项目架构与路由](docs/architecture.md) · [扩展业务模块](docs/development.md)
- [页面与场景手册](docs/scenarios.md) · [会话与权限](docs/permissions.md)
- [HTTP API 契约](docs/api.md) · [测试与部署](docs/testing-deployment.md)
- [贡献指南](CONTRIBUTING.md) · [安全报告](SECURITY.md) · [变更日志](CHANGELOG.md)

QAdmin 采用 [MIT 许可](LICENSE)。演示账号和浏览器内的数据仅用于本地试用，真实服务须独立实现鉴权和业务数据存储。
