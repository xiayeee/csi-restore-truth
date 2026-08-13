# 部署指南：Git Pages 前端 + 独立 Node 后端

> 文档状态：Plan 5 部署配置已落地；完成 GitHub 与 Render 账号授权后即可发布。
> 架构目标：同一开源仓库存放完整前后端，前端静态发布，后端提供跨公网实时同步。

## 1. 部署拓扑

```text
玩家浏览器
   ├─ HTTPS → GitHub Pages / Gitee Pages（/frontend 静态 HTML、CSS、JS、资源）
   └─ WSS   → 独立 Node.js + Express 服务（房间、玩家、身份、个人手牌、对局阶段）
                         └─ 进程内存 Map（重启即清空，不接数据库）
```

Codex Site 仅用于本地前端预览，不是生产托管，也不保存联机房间。

## 2. 部署前提

- Git 仓库包含 `frontend/`、`backend/`、`docs/` 与根目录说明；
- `main` 为已验收可发布分支，`dev` 和 `ui-trial-*` 不直接发布；
- 前端不能写死 `localhost`，通过构建时或运行时配置取得后端 HTTPS 地址；
- 生产页面为 HTTPS，后端也必须提供 HTTPS/WSS，否则浏览器会拦截混合内容；
- 后端监听平台注入的 `PORT`，并绑定 `0.0.0.0`；
- 后端 CORS/Origin 白名单只允许实际 Pages 域名和明确的本地开发源；
- 仓库不提交 `.env`、密钥、平台令牌或本地玩家数据。

## 3. 推荐的零成本组合

- 前端：公开 GitHub 仓库的 GitHub Pages；也可按需使用 Gitee Pages；
- 后端示例：Render Free Web Service 运行 Node.js；
- 通信：HTTPS + WebSocket（Plan 2 决定具体开源库）；
- 状态：仅后端进程内存，不接外部数据库。

注意：Render 是托管平台，不属于本项目源码；这里仅使用其免费实例，不引入付费 API 或闭源业务依赖。若团队要求运行环境也必须完全自主管理，请采用第 7 节的自托管方案。

免费托管政策可能变化，正式发布前需重新查看平台官方文档。按 2026-08-13 的官方说明，Render 免费 Web Service 空闲约 15 分钟后会休眠，重新收到 HTTP/WebSocket 连接时可能需要约 1 分钟唤醒；实例重启、休眠回收或重新部署会丢失本项目全部内存房间。这与“后端重启清空对局”的产品约束一致，但不适合需要永久在线或长期存档的场景。

## 4. GitHub Pages 部署前端

### 4.1 仓库准备

1. 将验收完成的代码合并到 `main`。
2. 确认所有前端资源使用相对路径，兼容项目站点子路径：

   ```text
   https://<account>.github.io/<repository>/
   ```

3. 为前端提供生产配置，例如 `frontend/config.production.js`，只包含公开的后端 URL：

   本仓库的 Pages 工作流读取 GitHub Actions 仓库变量 `BACKEND_URL`，并在发布产物中生成对应的 `frontend/config.js`。

   这不是密钥；禁止在前端放置任何服务端秘密。

### 4.2 发布源方案

本项目通过 `.github/workflows/pages.yml` 将 `frontend/` 目录作为 Pages artifact 发布。工作流会：

1. 仅在 `main` 推送或手动触发；
2. 检出仓库；
3. 上传 `frontend/` 为 Pages artifact；
4. 使用 GitHub 官方 Pages action 部署；
5. 设置 `pages: write` 与 `id-token: write` 最小权限；
6. 使用 `github-pages` environment。

仓库 Settings → Pages → Build and deployment 中选择 GitHub Actions。部署完成后记录 Pages URL，并将其加入后端允许的 Origin。

### 4.3 GitHub Pages 验证

- 直接打开首页和带项目子路径的资源均返回 200；
- 浏览器控制台无资源 404、混合内容或 CORS 错误；
- 刷新房间页面不会落入无法恢复的 404；单页路由应采用 hash 或提供静态回退策略；
- 两台不同网络设备可连接同一后端房间；
- Pages 只发布 `frontend/`，不得把 `.env`、后端源码入口或本地缓存当作静态文件暴露。

GitHub Pages 面向静态网站，有站点大小、带宽和构建频率等使用限制，且不能运行 Node.js 服务。当前限制应以 [GitHub Pages 官方限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) 为准；自定义部署流程参考 [GitHub Pages 官方工作流文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 5. Gitee Pages 备选

Gitee Pages 的可用范围、实名认证、审核、自动部署与自定义域名政策可能按地区和时间变化，因此不在源码中假设其一定免费或自动发布。使用前应在 Gitee 当前产品页确认账号是否具备 Pages 能力。

通用步骤：

1. 将同一仓库镜像到 Gitee，并保持 `main` 为发布分支；
2. 将静态发布目录指向 `frontend/`；若平台不支持子目录发布，则由 CI 产出只含前端文件的发布分支；
3. 配置生产后端 HTTPS URL；
4. 把实际 Gitee Pages Origin 加入后端白名单；
5. 执行与 GitHub Pages 相同的跨网、刷新、CORS 与混合内容验证。

不得为兼容 Gitee 而复制一套业务代码；差异只能留在部署配置层。

## 6. Render 免费后端部署示例

### 6.1 Plan 2/5 需要具备的后端约定

后端应提供：

- `backend/package.json`；
- 可复现的依赖锁文件；
- `npm start` 启动命令；
- 读取 `process.env.PORT` 和 `process.env.ALLOWED_ORIGINS`；
- HTTP 健康检查端点（例如 `/health`）；
- WebSocket 与 HTTP 使用同一公开服务端口；
- 收到 `SIGTERM` 时正常停止接收新连接；无需持久化房间。

### 6.2 创建 Web Service

1. 在 Render 使用仓库根目录的 `render.yaml` 创建 Blueprint，或手动创建 Web Service 并连接 Git 仓库。
2. 分支选择 `main`。
3. Root Directory 选择 `backend`（Blueprint 已配置）。
4. Runtime 选择 Node。
5. Build Command 使用 `npm ci --omit=dev`（Blueprint 已配置）。
6. Start Command 使用 `npm start`。
7. Instance Type 选择当前可用的 Free 类型。
8. 添加环境变量：

   | 变量 | 示例 | 说明 |
   | --- | --- | --- |
   | `NODE_ENV` | `production` | 生产模式 |
   | `ALLOWED_ORIGINS` | `https://<account>.github.io` | 多个源的格式由 Plan 2 实现确定 |

9. 健康检查指向 `/health`（Blueprint 已配置）。
10. 部署后复制 `https://<service>.onrender.com`，写入前端公开配置并重新发布 Pages。

Render 当前免费服务行为以 [Render 官方免费实例说明](https://render.com/docs/free) 为准。

### 6.3 冷启动体验

前端必须按以下方式处理免费实例冷启动：

- 连接期间显示“正在唤醒联机服务，可能需要约 1 分钟”；
- 使用有上限的退避重试，不无限高频轮询；
- 建房、加房按钮在请求进行中防重复提交；
- 若服务重启后原房间不存在，明确提示重新创建，不持续尝试旧房间；
- 不通过第三方定时 ping 绕过免费平台休眠政策。

## 7. 完全自托管后端备选

若拥有一台可公网访问的 Linux 主机，可只使用开源运行组件：Node.js、systemd 和 Caddy/Nginx。主机、域名和网络本身是否收费由部署者决定；本项目不绑定供应商。

建议流程：

1. 安装受支持的 Node.js LTS；
2. 克隆仓库并在 `backend/` 执行 `npm ci --omit=dev`；
3. 使用专用低权限系统用户运行 `npm start`；
4. 用 systemd 管理进程和重启策略；
5. 用 Caddy 或 Nginx 终止 TLS 并代理 HTTP/WebSocket；
6. 防火墙仅开放 80/443 和必要的管理来源；
7. `ALLOWED_ORIGINS` 只配置正式 Pages 域名；
8. 更新部署后接受内存房间被清空，并提前通知正在游戏的玩家。

不建议从个人电脑临时暴露端口作为正式公共服务；如仅作联调，应限制访问并在测试后关闭。

## 8. 本地开发与 Codex Site

Plan 2 将补充实际一键启动脚本。预期本地流程为：

1. 安装 Node.js LTS；
2. 安装后端依赖并启动 Express 服务；
3. 通过静态开发服务器提供 `frontend/`，不要直接双击 `file://`；
4. 本地前端配置连接 `http://localhost:<port>`；
5. Codex Site 只绑定本地前端预览地址；
6. 用两个浏览器窗口或两台设备验证同一房间同步。

Plan 1 不创建 `package.json`、启动脚本或 Site 配置。

## 9. 环境与安全检查

- 生产服务只使用 HTTPS/WSS；
- 服务端严格验证消息结构、房间阶段、身份权限和资源归属；
- 不相信客户端提交的身份、卡牌或胜负信息；
- 私密字段按当前玩家过滤后再下发，不能只靠 CSS 隐藏；
- 限制昵称、房间号、消息大小和请求频率；
- 日志不得输出身份答案、完整私密手牌、临时玩家凭证或环境变量；
- 临时玩家凭证存于浏览器本地，仅用于短时重连，不作为账号；
- 依赖锁文件进入 Git，定期执行依赖审计；
- `ALLOWED_ORIGINS=*` 只可用于短期本地调试，不可用于生产。

## 10. 发布与回滚流程

1. 所有 Plan 验收后，将 `dev` 合并到 `main`；
2. 在本地执行前后端测试和跨设备冒烟测试；
3. 先部署后端，验证健康检查和 WebSocket；
4. 再发布指向新后端地址的静态前端；
5. 验证建房、加房、开局、身份与个人手牌隔离、结束本局和解散房间；翻牌、公共证据、效果牌与标志物应只在本机刷新后恢复，不出现在其他设备；
6. 发现严重问题时回滚前端 Pages artifact 和后端上一个可用提交；
7. 回滚或重启后端会清空房间，必须向测试玩家说明。

## 11. 上线验收清单

- [ ] 发布源仅为已验收的 `main`；
- [ ] 前端资源路径兼容 GitHub/Gitee 项目子路径；
- [ ] 后端 URL 使用 HTTPS，实时连接使用 WSS；
- [ ] CORS/Origin 白名单包含正式前端且不使用通配符；
- [ ] 两个不同公网网络可加入同一房间；
- [ ] 服务冷启动期间界面有清晰反馈；
- [ ] 后端重启后旧房间显示失效，不出现脏数据；
- [ ] 私密身份、未公开他人手牌和答案未泄漏到客户端响应；
- [ ] 仓库及 Pages artifact 不包含 `.env`、密钥或本地缓存；
- [ ] README 的实际命令、端口、URL 与最终实现一致。
