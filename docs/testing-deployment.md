<p align="center">
  <img src="brand/mark.svg" width="64" alt="QAdmin 标志" />
</p>

# 测试与部署

## 本地验证

| 命令 | 用途 |
| --- | --- |
| `pnpm lint` | 检查 ESLint 规则和 React Hooks |
| `pnpm typecheck` | 检查 TypeScript、Vite 配置与端到端用例 |
| `pnpm test` | 跑 Vitest 单元测试 |
| `pnpm exec playwright install chromium` | 安装 Chromium 测试浏览器，首次执行即可 |
| `pnpm test:e2e` | 构建并验证真实浏览器操作 |
| `pnpm build` | 完成类型检查并将产物写入 `dist/` |
| `pnpm preview` | 本地预览构建，默认 `http://127.0.0.1:4173` |

单元测试覆盖会话隔离、权限授予、CRUD、HTTP 请求和取消、CSV 导出、工单规则、组织树和导入验证。添加逻辑测试时，可使用 [本地接口测试](../src/api/demo.test.ts) 的隔离存储，或使用固定时间调用 [`seedExamples`](../src/examples/model.ts)。

[Playwright 配置](../playwright.config.ts)在 `127.0.0.1:4176` 启动独立的 `.qadmin-e2e` 构建，强制演示模式，不连接业务后端。测试覆盖登录、只读访问、用户操作、CSV 导出、移动导航、偏好、导航布局、标签、锁屏、工单、文件和报表。执行单个用例可用 `pnpm test:e2e --grep '分步校验'`；失败的上下文和 trace 位于 `test-results/`。

接口、权限或路由改动应至少包含一次成功、一次权限拒绝或失败分支。测试账号、数据与真实环境隔离。

## 部署到静态站点

1. 在构建环境设置 `VITE_API_BASE_URL=/api`（或实际服务地址）。如果要公开演示，将其留空。
2. 执行 `pnpm install --frozen-lockfile` 和 `pnpm build`。
3. 把 `dist/` 部署到站点根目录，为前端页面设置 SPA 回退。静态资源或 API 未找到时仍应返回自身的错误，不能回退到 HTML。

例如 Nginx 将 `/api/auth/session` 转发到后端的 `/auth/session`：

```nginx
server {
    listen 80;
    server_name qadmin.example.com;
    root /srv/qadmin/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /assets/ {
        try_files $uri =404;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

`proxy_pass` 末尾 `/` 会去掉路径前缀 `/api/`。如果后端本身有 `/api/` 前缀，按服务路径调整代理；实际站点应使用 HTTPS 或通过 TLS 入口对外提供服务。生产环境的会话、安全策略和备份由真实服务负责。

本地开发使用 `/api` 时，可以在 [Vite 配置](../vite.config.ts) 的 `server` 下添加 `proxy: { '/api': { target: 'http://127.0.0.1:8080', changeOrigin: true, rewrite: (path) => path.replace(/^\/api/, '') } }`。这只在开发服务生效，生产仍由站点代理完成。

## 发布 GitHub Pages 演示站

公开演示仓库是 [aa24615/qadmin-react](https://github.com/aa24615/qadmin-react)。站点地址是 <https://aa24615.github.io/qadmin-react/>。

[`.github/workflows/pages.yml`](../.github/workflows/pages.yml) 在 `main` 每次推送时运行，也可以在 GitHub 的 Actions 页手动启动。它安装依赖、跑单元测试，再用 Pages 给出的子路径构建。构建时不设置 `VITE_API_BASE_URL`，因此线上是浏览器里的演示数据，不连接业务后端。

产物会复制一份 `404.html`，这样刷新 `/system/users` 这类深链接时，GitHub Pages 仍能把应用交回前端路由。静态资源走正常路径，不会把缺失文件回退成页面。

Pages 的发布来源需要选「GitHub Actions」。第一次成功的工作流会给出 `github-pages` 环境地址。

## 部署到子目录

如果地址以 `/ops/` 开头，执行 `pnpm typecheck && pnpm exec vite build --base=/ops/`，将产物挂到 `/ops/`，SPA 回退到 `/ops/index.html`。前端路由使用 Vite 的 `BASE_URL` 作为 basename；`VITE_API_BASE_URL` 单独决定接口前缀，不随页面前缀变更。

部署后直接打开首页和一个登录后模块深链接，验证刷新、静态资源、会话读取、登录退出、角色访问和至少一个写入流程。

[返回文档总览](README.md) · [接口契约](api.md)
