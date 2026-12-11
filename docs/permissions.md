<p align="center">
  <img src="brand/mark.svg" width="64" alt="QAdmin 标志" />
</p>

# 会话与权限

QAdmin 将会话、页面访问和操作权限分别校验。同一个权限码用于模块配置和操作入口。

| 权限码 | 用途 |
| --- | --- |
| `users:read` | 查看用户管理页面和列表 |
| `users:write` | 新增、编辑、启停和删除用户 |
| `roles:read` | 查看角色权限和菜单目录 |
| `roles:write` | 配置和删除角色 |
| `audit:read` | 查看和导出日志、在运营概览查看最近动态、查看登录日志 |
| `approvals:read` / `approvals:write` | 查看审批队列 / 通过或驳回他人申请 |
| `announcements:read` / `announcements:write` | 查看公告管理 / 编辑、发布和撤下公告 |
| `organization:read` / `organization:write` | 查看部门与岗位 / 维护组织并调整成员归属 |
| `sessions:read` / `sessions:write` | 查看全部会话 / 结束权限范围内的会话 |
| `navigation:read` / `navigation:write` | 查看菜单配置 / 调整名称、排序和显示 |
| `operations:read` / `operations:write` | 查看监控和维护记录 / 执行维护任务 |

没有设置 `permission` 的模块仍然要求登录。新增工单等演示操作只作用于当前演示账号的浏览器空间，不等同于真实系统的管理员权限。

## 典型流程

1. 登录页发送凭据；会话返回 `user`、`role` 和 `permissions`。会话查询决定控制台是否可达。
2. `accessibleModules` 根据权限过滤模块。`visibleModules` 再排除隐藏模块，用于菜单和搜索。
3. 直接访问受限路径时，路由守卫仍会校验。会话不存在先登录；有会话但缺少权限进入 403。
4. 页面可用 `Can` 或 `useCan` 控制按钮，同时 API 执行实际操作检查。列表可能另外返回 `assignable` 与 `manageable`，表明当前用户能否管理具体角色。
5. 已登录期间收到接口 401/403，客户端重新读取会话。会话若失效会回到登录；若仍有效且权限已变更，菜单和可用操作更新。主动退出则清理缓存并回到登录。

示例：

```tsx
<Can permission={permissions.usersWrite}>
  <Button type="primary" onClick={openEditor}>新增用户</Button>
</Can>
```

`Can` 和 `useCan` 只能在已登录的 `IdentityProvider` 内使用。角色配置中选择管理权限会同时选择相应查看权限；生产会话接口也要明确返回两个权限码。

## 角色规则

- 演示内置管理员账号和角色锁定。当前账号不能自行停用、删除或改变自己的角色。
- 管理账号与角色时，能授予或修改的角色须落在当前账号已有的权限范围内。仍有成员的角色不能直接删除。
- 演示角色和用户支持在浏览器内修改，以演示权限实时变化；同一 origin 的页面会监听演示存储更新。
- 在 HTTP 模式，以上业务规则由服务端实现；前端的显示与路由判断不会代替会话、资源授权或写请求校验。

[返回文档总览](README.md) · [HTTP 接口](api.md)
