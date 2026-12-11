<p align="center">
  <img src="docs/brand/mark.svg" width="88" alt="QAdmin 标志" />
</p>

<p align="center">
  <strong>QAdmin 后台管理</strong><br />
  中文管理前端 · React · Ant Design
</p>

![QAdmin 封面](docs/images/cover.png)

QAdmin 把登录、菜单、权限、审批、组织和运维放在同一套界面里。默认不需要后端：浏览器里就有三套身份、一批成员和一条可以走完的申请。接上自己的服务后，用户、角色、日志和指标仍走同一批页面。

在线演示：<https://aa24615.github.io/qadmin-react/>。密码是 `qadmin123`，登录页可以选择管理员、运营员或访客。推送到 GitHub 仓库的 `main` 后，演示站会自动重新发布。

## 从这里进入

| 如果你要 | 打开 |
| --- | --- |
| 看界面分区和每张截图在说明什么 | [使用手册](docs/guide.md) |
| 五分钟跑起来，并处理打不开、端口和登录问题 | [启动与故障排查](docs/getting-started.md) |
| 按路径查页面能做什么、演示数据存在哪里 | [页面与场景手册](docs/scenarios.md) |
| 增加一个模块、一张表或一个权限码 | [扩展业务模块](docs/development.md) |
| 让后端接上会话、成员和扩展管理接口 | [HTTP API 契约](docs/api.md) |

完整目录在[开发文档](docs/README.md)。

## 界面

登录页左侧是品牌区，右侧直接选身份。进入后默认左侧导航，也可以在界面偏好里改成顶栏或混合布局。顶部保留搜索、公告入口、主题、内容全屏、锁屏和账户菜单。

![登录页：左侧品牌区，右侧可选择管理员、运营员或访客](docs/images/login.png)

运营概览把访问量、成员、请求成功率和来源放在同一屏。图表下方可以继续看到最近动态和当前身份能打开的入口。

![运营概览：指标、趋势和来源](docs/images/overview.png)

管理中心是后半套能力的目录：待审批、未读公告、有效会话，以及当前角色真正能点开的功能。

![管理中心：状态数字和功能入口](docs/images/management.png)

## 三套演示身份

密码都是 `qadmin123`。登录页上的「管理员」「运营员」「访客」会填入对应账号。

| 账号 | 姓名 | 能做的事 |
| --- | --- | --- |
| `admin` | 管理员 | 用户、角色、审批、公告、组织岗位、菜单、会话、监控和维护 |
| `operator` | 林晓 | 查看用户和日志，审批别人提交的申请；不能改角色，也不能改自己的权限范围之外的账号 |
| `viewer` | 陈一诺 | 看概览和工作台，提交自己的申请，阅读发给自己的公告 |

停用账号不能登录。新建并启用的演示用户也使用这组密码，权限来自分配给它的角色。

## 工作区

| 分组 | 代表页面 | 数据从哪里来 |
| --- | --- | --- |
| 工作空间 | `/overview`、`/reports`、`/workspace` | 指标走统一接口；个人待办只留在当前浏览器 |
| 业务场景 | `/service/tickets`、`/service/board`、`/service/request` | 仅本地演示。HTTP 模式不注册这些路由 |
| 审批流程 | `/workflow/requests`、`/workflow/review` | 演示模式内置；HTTP 模式要设置 `VITE_API_MANAGEMENT=true` |
| 系统管理 | `/system/users`、`/system/roles`、`/system/organization` | 用户和角色走统一接口；部门和岗位属于扩展管理接口 |
| 安全运维 | `/system/sessions`、`/operations/health`、`/operations/jobs` | 扩展管理接口。结束会话后，下一次请求会要求重新登录 |
| 个人 | `/profile`、`/preferences`、`/result` | 资料走管理接口；主题、布局、水印和用户表显示保存在这台浏览器 |

## 许可

QAdmin 使用 [MIT 许可](LICENSE)。演示账号、本地日志和浏览器里的文件只用于试用。接入真实服务后，认证、授权和数据保存由服务端负责。
