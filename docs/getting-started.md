<p align="center">
  <img src="brand/mark.svg" width="64" alt="QAdmin 标志" />
</p>

# 启动与故障排查

## 本地开发

需要 Node.js 20.19+（20.x）或 22.12+，项目锁定 pnpm 10.33.0。用 `node --version` 和 `pnpm --version` 核对版本。第一次获取源码：

```bash
git clone https://cnb.cool/zyan2026/qadmin-react.git
cd qadmin-react
pnpm install --frozen-lockfile
pnpm dev
```

已有工作区时跳过克隆，在包含 `package.json` 的目录执行安装及启动。不要直接双击 `index.html`。打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)，保留启动命令运行。首次访问出现登录页，即说明前端已启动。

![登录页](images/login.png)

| 账号 | 密码 | 演示用途 |
| --- | --- | --- |
| `admin` | `qadmin123` | 用户、角色、审批、组织、公告、会话和维护 |
| `operator` | `qadmin123` | 查看用户和日志，并审批他人申请 |
| `viewer` | `qadmin123` | 概览、工作台、自己的申请和可见公告；打开用户管理会得到 403 |

演示中已启用的新建用户也能使用通用密码登录。新用户的权限来自所分配的角色。

## 切换运行模式

复制 [`.env.example`](../.env.example) 为 `.env.local`，根据需求选择：

| `VITE_API_BASE_URL` | 运行结果 |
| --- | --- |
| 空或未设置 | 浏览器内置演示。无需启动数据库或 Mock 服务 |
| `/api` | 使用同源接口；开发和部署时需要配置代理 |
| `https://api.example.com` | 请求指定服务；按浏览器凭据请求要求配置跨域与 Cookie |

变量更改后重启开发服务；生产环境需要重新构建。`VITE_` 变量会进入浏览器产物，不能存放密钥。

## 常见问题

| 现象 | 如何排查 |
| --- | --- |
| 浏览器显示无法连接 | 检查 `pnpm dev` 是否仍运行，并打开终端打印的地址。默认入口是 `127.0.0.1:5173`。 |
| `5173` 被占用 | 使用 `pnpm dev --port 5180`，打开对应端口。端口冲突会显式报错。 |
| 在另一台设备或远程工作区打不开 | `127.0.0.1` 只指当前设备。转发工作区的 `5173` 端口；需要局域网访问时可明确运行 `pnpm dev --host 0.0.0.0` 并使用服务所在机器的地址。 |
| 用户列表 URL 刷新后变成服务器 404 | 静态站点未配置 SPA 回退。见[部署步骤](testing-deployment.md)。 |
| 看不到演示账号和业务示例 | 当前启用了 HTTP 模式。检查 `.env.local`、环境变量或构建配置，再重启/重建。 |
| 登录失败或页面显示 403 | 核对账号是否启用，以及角色是否具有页面的 `*:read` 权限。HTTP 模式还应在网络面板检查 `/auth/session` 和 Cookie。 |
| 新浏览器或换了端口找不到演示数据 | 存储按浏览器和 origin 隔离。`localhost`、`127.0.0.1`、不同端口并不共享数据。 |

可在服务所在机器运行 `curl -I http://127.0.0.1:5173/` 判断是端口连接失败，还是页面已返回但浏览器加载脚本报错。后者应检查开发者工具的 Console 和 Network。

重置演示前，先确认没有需要保留的文件或示例数据。可在浏览器开发者工具中删除当前站点的 `qadmin.*` Local Storage 项和 IndexedDB 中的 `qadmin-example-files`，然后刷新。只想重置待办、工单或主题时，请按[存储清单](architecture.md)删除相应键。
