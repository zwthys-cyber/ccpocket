# Bridge 1.133.0 + DeepSeek 升级交付

源码：184995065b4ae00fe28f3419ef7ce5108cf1f8f4。上游基准：e2dcf534f93016310ccba84e47fa6c6b8159679d（本次锁定版本，后续 main 提交不在本次验证范围）。保持 CC Pocket 包名、定制部署、额度重置与 DeepSeek 后端；采用上游新协议和会话架构。该源码以快照提交记录上游来源，避免 CI token 改写发布工作流。

## 构建与验证

- [完整测试记录](https://github.com/zwthys-cyber/ccpocket/actions/runs/48223223099)：Bridge 类型检查、单元/集成测试、编译、安全审计、Flutter 静态分析成功；移动端 3615 项通过、4 项跳过。该运行最终仅因推送工作流权限失败。
- [构建交付记录](https://github.com/zwthys-cyber/ccpocket/actions/runs/48413016147)：对输入源码与上一记录做精确比较，并检查此前各测试步骤确为 success 后复用测试；重新生成协议、静态检查、编译和打包。
- [Linux x64 完整运行包](https://github.com/zwthys-cyber/ccpocket/actions/runs/48413016147/artifacts/16340170373)，包含生产依赖、relay、BUILD_COMMIT、tar.gz 和 SHA-256。下载 Actions 产物可能需要登录 GitHub。
- 四发行版容器验证由 Verified upstream Linux runtime 执行；只有该运行成功才表示对应发行版启动、HTTP 鉴权和活动 WebSocket 的 SIGTERM 关闭通过。

保留 64 Mi-character 限制。plugin/installed 在独立目录连接查询；旧协议失败时跳过插件目录，绝不回退超大远程 plugin/list。保留 Apps/Skills，限制助手并发、超时及过时代次结果。Codex 0.174.0 / 0.157.0 原生非空安装 fixture 和超限隔离测试记录见维护 PR #28。

DeepSeek 从维护分支移入实际源码，包括模型映射、SDK 环境隔离、缺失密钥拒绝、模型列表和 SDK 回归测试；并非只修改 README。真实 DeepSeek API 计费调用与 GitHub 插件授权调用未执行。

## 管理员升级步骤

本次工作没有在当前服务器运行测试、构建或重启服务。不要覆盖现有 HOME、CODEX_HOME、.ccpocket、工作目录、环境文件或私钥。

下载并解压 Actions ZIP 后，在解压目录手动执行：

```bash
sha256sum --check bridge-linux-x64-upstream.tar.gz.sha256
test "$(cat BUILD_COMMIT)" = 184995065b4ae00fe28f3419ef7ce5108cf1f8f4
sudo install -d -m 0755 /opt/ccpocket-releases/184995065b4ae
sudo tar -xzf bridge-linux-x64-upstream.tar.gz -C /opt/ccpocket-releases/184995065b4ae
```

先按 [加密备份与恢复说明](linux-codex-compat-upgrade.zh-CN.md) 完成 age 加密备份并验证恢复；该旧说明中“尚未完整合并”描述的是维护补丁，不是本交付源码。备份必须包括真实 CODEX_HOME 的 sessions、archived_sessions、数据库及配置、.ccpocket、工作目录、systemd/环境配置。Google Drive OAuth 和真实 offsite 恢复未自动验证。

记录旧 ExecStart 和配置路径。管理员维护窗口内停止所有相关写入者，仅将服务 ExecStart 指向新目录 packages/bridge/dist/cli.js，继续使用原 Node、User、WorkingDirectory、EnvironmentFile、BRIDGE_API_KEY、允许目录与沙箱设置，再 daemon-reload / 启动。已有 DeepSeek 环境文件继续保留，不向 GitHub 提交 DEEPSEEK_API_KEY。

回滚：停止服务，恢复旧 ExecStart，daemon-reload 后启动旧运行目录。代码升级不清空历史、不迁移或删除原会话。不要用升级前备份覆盖升级后新产生的会话，除非管理员明确确认数据恢复范围。

## 必须知道的边界

- 旧移动端 Gallery 上传/删除需更新到带 Bearer header 的版本；图片只读链接使用签名 capability。
- external Codex fork 的远程写锁卸载语义未验证，因此安全拒绝该操作；private/managed 使用可销毁本地助手并等待释放。
- 本次没有验证生产账户历史、真实流式模型调用、Google Drive OAuth、裸机 systemd/SELinux/Bubblewrap 或现网 Nginx/Tailscale/WSS。容器通过不能替代这些验证。
- 尚未合入 main 或部署生产；不是今天上游 main 的每个新增提交。
