# Linux / Codex 0.174 兼容性维护

本维护分支基于 Fork 的 `3ff5dfa4`，保留 DeepSeek、TrollStore、路径限制、现有移动协议和部署配置。它不是上游 Bridge 1.133.0 的完整合并，也不应标记为已完成全仓同步。

## 上游与协议依据

2026-12-08 检查结果：Fork 默认分支为 `3ff5dfa4989984d42b604e9b5836ae51a1f4ea65`；上游 `K9i-0/ccpocket` 已重命名为 Sozoro，main 为 `e2dcf534f93016310ccba84e47fa6c6b8159679d`，Bridge 为 1.133.0，移动端为 1.213.0+386。完整试合并有 96 个冲突，已撤销试合并，没有用上游覆盖定制代码。

已引入或适配的上游修复：

- `a0286a65`：App Server 启动失败时拒绝 readiness 和挂起 RPC。
- `dbbb99ca`：迟到的 turn/start 响应不能恢复已结束回合。
- `316206a2`：turn ID 尚未到达时记录停止操作，回合开始后立即中断。
- `e98d7488` 的 fork 隔离原则：用临时、无 resume 的连接执行 fork，并等待退出或连接关闭再返回，避免原会话长期持有分叉写锁。其他未引入的上游特性没有宣称同步完成。

Codex 稳定 npm 版本检查为 0.174.0。接口定义来自 [0.174.0 plugin.rs](https://github.com/openai/codex/blob/rust-v0.174.0/codex-rs/app-server-protocol/src/protocol/v2/plugin.rs)，非空 fixture 布局参考 [Codex plugin_list 测试](https://github.com/openai/codex/blob/rust-v0.174.0/codex-rs/app-server/tests/suite/v2/plugin_list.rs)。

## 目录查询及故障隔离

`plugin/installed` 使用 `{ cwds: [projectPath] }`，读取 `marketplaces[].plugins` 中 installed 和 enabled 均为 true 的条目。Apps 继续使用 app/list，Skills 继续使用 skills/list。

目录在独立、threadless 的短生命周期连接查询。private/managed 模式使用独立 stdio 子进程；external 模式使用同一配置 URL 的新连接，保留服务器账户身份。目录助手不执行 thread/start 或 thread/resume，也不响应目录刷新通知，避免递归创建。external 服务端自身的资源耗尽仍可能影响其全部连接，本客户端隔离不能承诺远端进程绝对不受影响。

保持每条响应 64 Mi-character 限制。超限只关闭目录助手，不关闭对话连接。每个目录 RPC 限时 10 秒，超时会移除 pendingRpc 并清理 timer；迟到回复被忽略。一般 RPC 默认 30 秒；turn/start 缺失确认时，若已收到启动通知则继续等待真实回合结束，否则关闭连接要求恢复，不自动重发原消息。每个会话合并重复查询并保留上一次成功元数据，沿用通知冷却；全局最多 2 个目录助手、32 个排队者、5 秒排队期限。停止/重启后以启动代次拒绝过时结果。

旧 Codex 不支持 plugin/installed 时安全跳过 Plugins，保留 Apps/Skills 和对话。**不回退到 plugin/list**，也不依赖旧服务可能忽略的 marketplaceKinds 参数。需要完整插件展示时更新 Codex；没有通过读取整个远程市场伪装成功。

GitHub 插件是否可调用还取决于该 Codex 账户实际安装、启用和授权。CI 的 github-fixture 是本地合成插件，不是已登录 GitHub 账户；fixture 验证不能当作真实 GitHub 工具调用成功。

## 历史、队列及恢复

保留现有按 turns/items 分页、工具输出截断和 64 Mi-character 历史预算，详见 [大型历史策略](codex-large-history.md)。原始 sessions/archived_sessions 不会重写。单个超大 item 或旧服务无法分页时仍可能安全失败，不能保证任意体量历史均可加载。

失败的 bootstrap/resume 会释放自己的 App Server，避免残留连接和写锁。Fork 在临时连接完成并关闭后才允许新会话 resume。external 模式的 fork 在远端写锁释放语义尚未验证前明确拒绝，不假定关闭 WebSocket 就已卸载线程。其他客户端正在真实写入同一线程时仍应返回写锁错误；不要删除 SQLite/WAL 或强行夺锁。恢复操作继续沿用现有去重和终止响应。

并发点击“插话”会合并为一次 RPC，发送期间禁止编辑/取消同一排队项，并阻止自动 drain 重复发送。如果目标回合已结束且进程已经准备接收输入，则将该排队项作为下一回合发送一次；其他失败保留队列。迟到的 turn/start 和快速停止也有独立回归测试。

## HTTP 与移动端兼容性

公网必须配置非空 BRIDGE_API_KEY，Bridge 绑定 loopback 或受限 Tailscale 地址，不向公网开放 8765。`/health` 与 `/version` 保留公开状态接口；`/usage`、`/doctor`、Gallery 列表/上传/删除要求 `Authorization: Bearer ...`。

Gallery 图片 URL 为只读、单一路径 HMAC capability，不含 API key；API key 轮换使旧签名失效。ImageStore 的随机 UUID、MediaStore 和 UploadStore 的随机 token 仍通过服务端登记的 capability 查找，不提供匿名列表。URL 是访问凭据，应避免记录或公开分享；上传 token 的有效期、大小、校验和以及路径约束不变。

移动端 Gallery 上传/删除已增加 Bearer header。**旧移动端这两项 HTTP 操作可能收到 401**；需要一起升级客户端。新的签名图片 URL 可以由原有图片组件直接加载。不要为了兼容旧上传而关闭鉴权。Nginx access log 不应记录 WebSocket token 或图片签名 query。

## Linux 依赖与部署

- Node.js 24.23.0 x64；Git、curl、tar、gzip、CA certificates。
- AlmaLinux / Rocky：`sudo dnf install bubblewrap age rclone`，缺少 age/rclone 包时使用发行版受信仓库或官方发行物。
- Ubuntu / Debian：`sudo apt-get update && sudo apt-get install bubblewrap age rclone`。
- Bridge doctor 增加 bwrap 版本和 user namespace 实际探测；若 SELinux/AppArmor/容器策略阻止，修复主机策略，不要设置危险绕过沙箱的参数。
- systemd unit 保留 `Restart=on-failure`，显式 SIGTERM、control-group、30 秒停止期限和 UMask=0077。生成的服务文件含环境配置，创建和更新后均限制为 0600。用户服务需要管理员执行 `loginctl enable-linger <服务账户>` 以支持无人登录开机自启。已有生产 unit 不会自动修改。

Nginx 的 server 块（TLS 证书路径使用你自己的有效证书）可使用：

```nginx
# http 块中：日志不记录查询字符串
log_format bridge_safe '$remote_addr $request_method $uri $status $body_bytes_sent';
map $http_upgrade $bridge_connection { default upgrade; '' close; }
# HTTPS server 块中
access_log /var/log/nginx/ccpocket-access.log bridge_safe;
location / {
    proxy_pass http://127.0.0.1:8765;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $bridge_connection;
    proxy_set_header Host $host;
    proxy_set_header Authorization $http_authorization;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
    proxy_buffering off;
    client_max_body_size 100m;
}
```

HTTP 80 仅做 HTTPS 重定向；TLS 配置和证书续期仍由管理员维护。Tailscale 可直接使用私有网络，或使用 Tailscale Serve 的 HTTPS 代理；保留 Bridge API key 与允许目录限制。不要使用 Tailscale Funnel 意外公开未加固的管理接口。

## 备份、Google Drive 与恢复

以下命令仅供管理员手动执行；本次工作没有执行生产 stop/restart、备份、上传或恢复。

1. 单独创建 age identity，权限 0600，私钥存于离线安全位置。备份机器只需 public recipient。rclone Google Drive remote 使用独立配置文件、权限 0600；OAuth token 不进入 Git。
2. 停止 Bridge 以及对备份工作目录、Codex 状态库有写入的其他进程。只停止 Bridge 不足以保证其他 Codex CLI/编辑器的 SQLite 一致性。
3. 运行脚本，输出必须位于所有输入目录之外：

```bash
# 示例，按真实服务账户和 CODEX_HOME 替换路径
bash scripts/linux/encrypted-backup.sh --quiesced \
  'age1YOUR_PUBLIC_RECIPIENT' /srv/backups/ccpocket-before-upgrade.tar.gz.age \
  /home/bridge/.codex /home/bridge/.ccpocket /home/bridge/projects \
  /etc/systemd/system/ccpocket.service /etc/ccpocket
# 加密文件之外不生成明文 tar。配置内的密钥仅进入 age 密文。
rclone copyto --config /secure/rclone.conf \
  /srv/backups/ccpocket-before-upgrade.tar.gz.age \
  gdrive-private:ccpocket/ccpocket-before-upgrade.tar.gz.age
rclone copyto --config /secure/rclone.conf \
  /srv/backups/ccpocket-before-upgrade.tar.gz.age.sha256 \
  gdrive-private:ccpocket/ccpocket-before-upgrade.tar.gz.age.sha256
```

包含完整 CODEX_HOME（sessions、archived_sessions、SQLite/WAL、配置和已安装插件文件）、`.ccpocket`、工作目录及必要的 systemd/环境配置。使用了 `.claude` 或额外数据目录时也必须显式加入。脚本不会擅自推断或读取这些生产路径。停机后制作归档；不要仅复制正在写入的主 SQLite 文件。包含凭据的加密备份仍属于敏感资料。

恢复必须先下载到私有目录、校验 SHA-256，再解密到一个**尚不存在的 staging 目录**：

```bash
sha256sum --check ccpocket-before-upgrade.tar.gz.age.sha256
python3 scripts/linux/encrypted-restore.py \
  --identity /offline/backup-identity.txt \
  --archive ccpocket-before-upgrade.tar.gz.age \
  --destination /srv/restore-staging-20261208
```

目录结构保留绝对输入路径去掉开头 `/` 的层次。脚本拒绝覆盖、路径越界、外部软链接、设备和硬链接；失败的 staging 保留供检查，不能作为完整恢复使用。备份将硬链接展开为普通文件以保留数据；含外部软链接的工作目录需要管理员审查后额外恢复。验证 sessions 与 archived_sessions 数量、抽查历史、检查配置和正确服务账户权限后，停掉所有写入者，再把对应子目录恢复到真实位置。不要把服务器 `/etc` 整体覆盖，也不要在生产目录直接解压未检查的归档。

## 升级与回滚

1. 等 GitHub 对目标 Commit 的测试、原生接口验证、Linux 容器验证和 artifact 全部成功。下载**对应同一 SHA** 的 `bridge-linux-x64.tar.gz`、SHA-256 和 BUILD_COMMIT。
2. 创建并验证加密备份。记录当前 systemd ExecStart、环境文件路径和当前代码 Commit；记录保存在私有运维目录，不提交 Git。
3. 校验归档，解压至新的 `/opt/ccpocket-releases/<SHA>/`，不要覆盖 `/opt/ccpocket`，也不要覆盖 HOME/CODEX_HOME/`.ccpocket`。运行包含 Linux x64 生产依赖，不需要在生产机器执行 npm install 或测试。
4. 管理员停服务，使用 systemd drop-in 把 ExecStart 指向新目录的 `node .../packages/bridge/dist/cli.js`，保留原 User、WorkingDirectory、EnvironmentFile、身份认证、允许目录和沙箱设置；daemon-reload 后启动。不要从仓库复制敏感配置。
5. 在约定的验证机器/环境确认真实账户：历史恢复、普通消息/流式响应、GitHub 插件调用、断线重连；不在当前生产服务器自动运行这些测试。没有这些证据时，不能宣布账户级 E2E 成功。
6. 回滚时停止服务，恢复旧 ExecStart/drop-in，daemon-reload 后启动旧代码。此次升级不迁移或清空历史数据。只有确有数据损坏且已确认所有写入者停止时，才从已验证的备份 staging 恢复数据；不要用旧备份直接覆盖较新的会话。

示例解压命令（不是自动生产部署命令）：

```bash
sha256sum --check bridge-linux-x64.tar.gz.sha256
cat BUILD_COMMIT
sudo install -d -m 0755 /opt/ccpocket-releases/VERIFIED_SHA
sudo tar -xzf bridge-linux-x64.tar.gz -C /opt/ccpocket-releases/VERIFIED_SHA
```

## 验证边界

GitHub workflow `Codex compatibility upgrade` 在隔离 runner 执行 Bridge 全量测试、类型检查、构建、安全审计、Codex 0.174/0.157 原生协议探测、age 备份恢复往返和 Linux x64 artifact 打包；AlmaLinux 9、Rocky 9、Ubuntu 24.04、Debian 12 容器验证 Node 启动、HTTP 鉴权和 SIGTERM。

容器验证不等于 AlmaLinux 9.9 裸机的 systemd/SELinux/Bubblewrap 验证；Google Drive OAuth、真实远程插件授权、真实账户历史恢复和生产 Nginx/Tailscale/WSS 未自动验证。完整上游跨移动端重构合并也尚未完成。最终以具体 Actions run 的成功步骤为准，不能把存在 workflow 当作测试成功。

既有 PR Readiness 的 pull_request_target 被 GitHub 公共仓库默认策略拒绝启动。本分支改用普通 pull_request 事件处理同仓库 PR；Fork PR 仍由默认分支定时检查。写权限 job 始终检出默认分支，不执行贡献者代码，也不要求放宽仓库 Actions 安全策略。
