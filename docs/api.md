<p align="center">
  <img src="brand/mark.svg" width="64" alt="QAdmin 标志" />
</p>

# HTTP API 契约

在 `.env.local` 设置 `VITE_API_BASE_URL` 后，[HTTP 适配器](../src/api/http.ts) 会用该地址作为 API 前缀。使用相对 `/api` 时，下面的 `/auth/session` 对应浏览器请求 `/api/auth/session`。不设置则使用统一契约的[本地演示适配器](../src/api/demo.ts)。

完整的数据类型见 [`src/api/types.ts`](../src/api/types.ts)。响应直接返回对应 JSON，不自动解包 `{ code, data }`。普通 JSON 请求使用 `Accept: application/json`、有请求体时使用 `Content-Type: application/json`；所有请求带 `credentials: 'include'`。

## 接口速查

| 方法 | 路径 | 权限 | 请求 / 响应 |
| --- | --- | --- | --- |
| `GET` | `/auth/session` | 无 | `Session`；匿名返回 `null` 或 401 |
| `POST` | `/auth/login` | 无 | `{ username, password }` → `Session`，由服务端建立会话 |
| `POST` | `/auth/logout` | 会话或幂等处理 | 终止会话，返回 204 |
| `GET` | `/dashboard?range=7` | 已登录 | `DashboardData`；`range` 支持 `7` 或 `30` |
| `GET` | `/users` | `users:read` | `UserDirectory`；成员与可选角色 |
| `POST` | `/users` | `users:write` | `UserInput` → `User` |
| `PUT` | `/users/:id` | `users:write` | `UserInput` → 更新后的 `User` |
| `DELETE` | `/users/:id` | `users:write` | 204 |
| `GET` | `/roles` | `roles:read` | `RoleRow[]` |
| `POST` | `/roles` | `roles:write` | `RoleInput` → `Role` |
| `PUT` | `/roles/:id` | `roles:write` | `RoleInput` → 更新后的 `Role` |
| `DELETE` | `/roles/:id` | `roles:write` | 204 |
| `GET` | `/activity` | `audit:read` | `Activity[]`，最近记录优先 |
| `GET` | `/management` | 已登录 | `ManagementSnapshot`；各分区按权限返回或为 `null` |
| `POST` | `/management/actions` | 按操作校验 | `ManagementCommand`，成功返回 204 |

`VITE_API_MANAGEMENT=true` 才会在 HTTP 模式注册管理页面。命令和快照字段见 [`src/api/management-types.ts`](../src/api/management-types.ts)。服务端必须再次校验每个 `type`，不能只信任前端菜单。

## 会话与组织用户

`Session` 响应示例：

```json
{
  "user": {
    "id": "u-42",
    "username": "reviewer",
    "name": "审阅员",
    "email": "reviewer@example.com",
    "roleId": "review",
    "status": "enabled",
    "createdAt": "2026-12-10T09:00:00Z",
    "locked": false
  },
  "role": { "id": "review", "name": "审阅角色" },
  "permissions": ["users:read", "audit:read"]
}
```

`UserInput` 只包含 `username`、`name`、`email`、`roleId` 和 `status`（`enabled` 或 `disabled`）。`User` 另外包含字符串 `id`、ISO 时间 `createdAt` 和布尔 `locked`。这套示例的用户表单不设置生产密码，发放凭据或 SSO 由后端负责。

`GET /users` 返回包含 `items` 和 `roleOptions` 的对象：`items` 是 `User[]`，`roleOptions` 的每项形如 `{ "id": "review", "name": "审阅角色", "assignable": false }`。`assignable` 由服务端基于当前会话计算；不可分配的角色仍可作为既有成员的显示值。

`RoleInput` 包含 `name`、`description` 和 `permissions` 字符串数组。创建/更新返回附加 `id`、`locked` 的 `Role`。角色列表再加 `memberCount`（数字）与 `manageable`（当前会话能否管理该角色）。

## 指标和日志

`DashboardData` 使用：

- `range`：数字 `7` 或 `30`，与请求一致；
- `trend`：按日期升序的 `{ date, visits, requests, failed }`，`date` 为 `YYYY-MM-DD`；
- `sources`：`{ name, visits }[]`，来源访问量应与同一时间范围的趋势合计一致；
- `previousVisits`：等长上一周期的访问总量；`0` 时 UI 不计算百分比；
- `totalUsers` / `enabledUsers`：成员总量与已启用数。

`Activity[]` 中的每项包含 `id`、ISO 时间 `at`、操作者 `actor`、`area`（`session`、`users` 或 `roles`）、`detail` 和 `result`（`success` 或 `failure`）。用户名、操作说明不应含凭据或私密密钥。

## 错误与自定义适配

成功写接口返回响应对象，删除与退出可返回 `204`。失败使用对应 HTTP 状态码和可选的 JSON `message`，例如：

```json
{ "message": "该角色仍有成员，不能删除。" }
```

约定：401 为会话不存在或凭据不正确，403 为权限不足，404 为资源不存在，409 为名称冲突或资源仍被引用，422 为校验错误。网络异常会归为 `ApiError`，取消信号由查询层处理。

推荐用同源代理保持 Cookie 会话。跨源时，服务需允许明确的前端 origin 和凭据，不可将允许来源设为 `*`；应按实际协议配置 Cookie 和写请求的 CSRF 防护。如果服务要求 CSRF token、不同响应包络或分页协议，需在 `src/api/http.ts` 统一处理。示例工单和文件不在这套接口契约内；接入时为自己的业务另定义服务端接口。

[返回文档总览](README.md) · [部署代理](testing-deployment.md)
