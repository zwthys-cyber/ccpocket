# Bridge 1.133.0 + DeepSeek 升级交付（尚未部署生产）

源码：184995065b4ae00fe28f3419ef7ce5108cf1f8f4。上游基准：e2dcf534f93016310ccba84e47fa6c6b8159679d（本次锁定版本，后续 main 提交不在本次验证范围）。保持 CC Pocket 包名、定制部署、额度重置与 DeepSeek 后端；采用锁定上游的 Bridge 协议和会话架构。客户端采用恢复定制界面的 1.141.1（278）源码，不再使用 277 的上游界面迁移。该源码以快照提交记录上游来源，避免 CI token 改写发布工作流。

## 构建与验证

- [完整测试记录](https://github.com/zwthys-cyber/ccpocket/actions/runs/48223223099)：Bridge 类型检查、单元/集成测试、编译、安全审计、Flutter 静态分析成功；移动端 3615 项通过、4 项跳过。该运行最终仅因推送工作流权限失败。
- [构建交付记录](https://github.com/zwthys-cyber/ccpocket/actions/runs/48413016147)：对输入源码与上一记录做精确比较，并检查此前各测试步骤确为 success 后复用测试；重新生成协议、静态检查、编译和打包。
- [Linux x64 完整运行包](https://github.com/zwthys-cyber/ccpocket/actions/runs/48413016147/artifacts/16340170373)，包含生产依赖、relay、BUILD_COMMIT、tar.gz 和 SHA-256。下载 Actions 产物可能需要登录 GitHub。
- [四发行版验证已成功](https://github.com/zwthys-cyber/ccpocket/actions/runs/48414255215)：AlmaLinux 9、Rocky Linux 9、Ubuntu 24.04、Debian 12 容器中，精确运行包的启动、HTTP 鉴权和活动 WebSocket 的 SIGTERM 关闭通过。使用 Node.js 24.23.0；不能据此宣称所有发行版版本或裸机 SELinux 已验证。
- [278 客户端验证](https://github.com/zwthys-cyber/ccpocket/actions/runs/48421766062)：1991 项通过、4 项跳过，静态分析无阻断项（46 条 info），iOS 编译与包内标识检查通过。用户已反馈覆盖安装成功且原有内容保留；生产模型调用尚未由本次工作实际验证。
- [长期下载发布页](https://github.com/zwthys-cyber/ccpocket/releases/tag/bridge-maintained/v1.133.0-18499506)：运行包与 278 IPA 从已验证产物逐字节转存，先核对原始 ZIP digest 和包内 SHA-256；不重新编译或扩大测试成功范围。发布为预发布包，便于与尚未执行的生产验收区分。

保留 64 Mi-character 限制。plugin/installed 在独立目录连接查询；旧协议失败时跳过插件目录，绝不回退超大远程 plugin/list。保留 Apps/Skills，限制助手并发、超时及过时代次结果。Codex 0.174.0 / 0.157.0 原生非空安装 fixture 和超限隔离测试记录见维护 PR #28。

DeepSeek 从维护分支移入实际源码，包括模型映射、SDK 环境隔离、缺失密钥拒绝、模型列表和 SDK 回归测试；并非只修改 README。真实 DeepSeek API 计费调用与 GitHub 插件授权调用未执行。

## 管理员升级步骤

本次工作没有在当前服务器运行测试、构建或重启服务。不要覆盖现有 HOME、CODEX_HOME、.ccpocket、工作目录、环境文件或私钥。

以下仅为管理员手动执行的下载、校验和隔离解压命令，本次未在生产执行。服务切换前必须完成后述备份。

```bash
mkdir -p ~/ccpocket-upgrade-18499506
cd ~/ccpocket-upgrade-18499506
curl -fL -O \
  "https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.133.0-18499506/bridge-linux-x64-upstream.tar.gz"
curl -fL -O \
  "https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.133.0-18499506/bridge-linux-x64-upstream.tar.gz.sha256"
curl -fL -O \
  "https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.133.0-18499506/BUILD_COMMIT"
```

下载后：

```bash
(
set -euo pipefail
sha256sum --check bridge-linux-x64-upstream.tar.gz.sha256
test "$(cat BUILD_COMMIT)" = 184995065b4ae00fe28f3419ef7ce5108cf1f8f4
sudo install -d -m 0755 /opt/ccpocket-releases
sudo mkdir -m 0755 /opt/ccpocket-releases/184995065b4ae
sudo tar --no-same-owner -xzf bridge-linux-x64-upstream.tar.gz -C /opt/ccpocket-releases/184995065b4ae
)
```

解压路径必须是新建且未被其他用户写入的运行目录，禁止覆盖 /opt/ccpocket 或原有 node_modules。Node.js 24.23.0 是本包实际验证版本。

先按 [加密备份与恢复说明](https://github.com/zwthys-cyber/ccpocket/blob/184995065b4ae00fe28f3419ef7ce5108cf1f8f4/docs/linux-codex-compat-upgrade.zh-CN.md) 完成 age 加密备份并验证恢复；该旧说明中“尚未完整合并”描述的是维护补丁，不是本交付源码。备份必须包括真实 CODEX_HOME 的 sessions、archived_sessions、数据库及配置、.ccpocket、工作目录、systemd/环境配置。Google Drive OAuth 和真实 offsite 恢复未自动验证。

发布页同时附带 `encrypted-backup.sh`、`encrypted-restore.py`、备份说明和 `SHA256SUMS`；无需在生产服务器安装开发依赖。下载到前述升级目录后验证脚本与运行包：

```bash
(
set -euo pipefail
release_url='https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.133.0-18499506'
for filename in encrypted-backup.sh encrypted-restore.py linux-codex-compat-upgrade.zh-CN.md SHA256SUMS; do
  curl -fL -O "$release_url/$filename"
done
sha256sum --check --ignore-missing SHA256SUMS
)
```

手动备份前需安装 age、准备外部保存的接收者公钥及恢复私钥，并暂停 Bridge 和所有相关 CLI 写入者。按说明把真实 CODEX_HOME、CC Pocket 数据目录、工作目录及必要私有配置路径传给 `bash ./encrypted-backup.sh --quiesced`；不要直接使用示例默认 HOME 猜测服务账号。恢复使用 `python3 ./encrypted-restore.py`，只解密到一个全新的 staging 目录，不能直接覆盖生产 HOME。脚本帮助见固定提交说明；本次未代替管理员停服务或执行备份。

记录旧 ExecStart 和配置路径。管理员维护窗口内停止所有相关写入者，仅将服务 ExecStart 指向新目录 packages/bridge/dist/cli.js，继续使用原 Node、User、WorkingDirectory、EnvironmentFile、BRIDGE_API_KEY、允许目录与沙箱设置，再 daemon-reload / 启动。已有 DeepSeek 环境文件继续保留，不向 GitHub 提交 DEEPSEEK_API_KEY。

回滚：停止服务，恢复旧 ExecStart，daemon-reload 后启动旧运行目录。代码升级不清空历史、不迁移或删除原会话。不要用升级前备份覆盖升级后新产生的会话，除非管理员明确确认数据恢复范围。

## 必须知道的边界

- 278 已恢复 276 的完整主题、界面、设置键及资源，并携带 Gallery 上传/删除 Bearer 鉴权；图片只读链接使用签名 capability。DeepSeek 列表仍由服务端动态下发。没有把所有上游新客户端功能移入恢复版。
- 278 未配置 Firebase，推送通知不可用。
- external Codex fork 的远程写锁卸载语义未验证，因此安全拒绝该操作；private/managed 使用可销毁本地助手并等待释放。
- 本次没有验证生产账户历史、真实流式模型调用、Google Drive OAuth、裸机 systemd/SELinux/Bubblewrap 或现网 Nginx/Tailscale/WSS。容器通过不能替代这些验证。
- PR #31 已关闭且未合并，main 仍为 3ff5dfa4；本次交付分支保留 278 修复，不重新打开或绕过该关闭操作。合入 main 和生产部署仍待单独处理。不是今天上游 main 的每个新增提交。
