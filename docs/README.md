<p align="center">
  <img src="brand/mark.svg" width="72" alt="QAdmin 标志" />
</p>

# QAdmin 开发文档

这套文档按使用顺序排。先看界面怎么分成区，再决定是本地试用、加页面，还是接自己的接口。

![QAdmin 封面](images/cover.png)

## 阅读顺序

1. [使用手册](guide.md)：标志、导航、截图和每块区域负责什么。
2. [启动与故障排查](getting-started.md)：安装、三个账号、演示模式和 HTTP 模式。
3. [页面与场景手册](scenarios.md)：全部路径、截图和演示数据的限制。
4. [项目架构与路由](architecture.md)：启动过程、模块表、缓存和浏览器存储。
5. [扩展业务模块](development.md)：加页面、权限码、表格和主题色。
6. [会话与权限](permissions.md)：权限码、角色边界和 401/403。
7. [HTTP API 契约](api.md)：会话、用户、角色、日志和管理命令。
8. [测试与部署](testing-deployment.md)：命令、静态站点和子路径。

## 按问题查找

| 问题 | 文档 |
| --- | --- |
| 页面打不开，或 `5173` 被占用 | [启动与故障排查](getting-started.md) |
| 想知道一张截图里的数字和按钮从哪来 | [使用手册](guide.md) |
| 访客为什么看不到用户管理 | [会话与权限](permissions.md) |
| 工单导入的 CSV 列怎么填 | [页面与场景手册](scenarios.md) |
| 新增一个带权限的列表页 | [扩展业务模块](development.md) |
| 后端要返回什么 JSON | [HTTP API 契约](api.md) |

[返回项目首页](../README.md) · [贡献指南](../CONTRIBUTING.md) · [变更日志](../CHANGELOG.md)
