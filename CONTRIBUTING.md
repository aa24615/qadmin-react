# 贡献指南

欢迎提交问题、修复和新场景。开始之前可以查看[开发文档](docs/README.md)和[现有场景](docs/scenarios.md)。

## 开发流程

1. 在本地签出一个分支，使用 `pnpm install --frozen-lockfile` 安装依赖，执行 `pnpm dev`。
2. 功能按页面、领域数据和框架接口分别组织；现有组件能表达需求时，优先使用 Ant Design、`PageHeading`、`DirectoryTable` 和 `LoadError`。
3. 更新受影响的行为、路由、权限或 API 文档。新场景要有可试用的操作，并处理适用的加载、失败和空数据状态。
4. 提交前运行 `pnpm lint`、`pnpm test`、`pnpm test:e2e` 和 `pnpm build`。测试浏览器安装方式见[测试与部署](docs/testing-deployment.md)。

提交说明建议简短具体，例如 `feat: add ticket board filters` 或 `fix: preserve filters across tab switches`。变更描述可以包含使用场景、验证命令和可见变化。涉及依赖变化时同时提交 `pnpm-lock.yaml`。

## 报告问题

请附版本、系统与浏览器、可公开的复现步骤、预期和实际结果。不提交 `.env.local`、Cookie、访问令牌、生产日志或含有用户数据的截图。可能涉及权限绕过、会话或数据泄露的问题，请走[安全报告流程](SECURITY.md)。

项目以 [MIT](LICENSE) 分发；请仅提交自己有权贡献的代码、图片与文档。
