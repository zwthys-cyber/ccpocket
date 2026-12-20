<div align="center">

<img src="docs/images/cc-pocket-icon.png" alt="CC Pocket" width="96">

# CC Pocket

**把编程代理，装进口袋。**

用手机聊天的方式操作 Codex 和 Claude：发出指令、批准下一步、查看结果。
换到平板或 Mac，也能继续同一项工作。

[![iOS IPA](https://img.shields.io/badge/iOS%20IPA-1.141.2%20%28279%29-2563eb?style=for-the-badge&logo=apple&logoColor=white)](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa)
[![Bridge](https://img.shields.io/badge/Bridge-1.160.1-16a34a?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://github.com/zwthys-cyber/ccpocket/releases/tag/bridge-maintained/v1.160.1-d414468b)
[![License](https://img.shields.io/badge/License-MIT-111827?style=for-the-badge)](LICENSE)

[安装指南](https://zwthys-cyber.github.io/ccpocket/install/?lang=zh) · [版本说明与 SHA-256](https://github.com/zwthys-cyber/ccpocket/releases/tag/bridge-maintained/v1.160.1-d414468b) · [English](README.en.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

<img src="docs/images/screenshots-zh-CN.png" alt="CC Pocket 界面预览" width="100%">

</div>

## ✨ 可以做什么

| | 功能 | 说明 |
|:--:|------|------|
| 💬 | **像聊天一样操作** | 每个会话就是一个房间，集中显示指令、回复、审批和问题。支持 Markdown、语音输入和图片附件。 |
| 📱 | **换个设备，继续工作** | 在手机、平板或 Mac 上恢复 CLI 或应用中的会话。大屏幕可并排显示聊天、文件和 Git 差异。 |
| 📡 | **断网也不丢输入** | 离线消息会暂存，重连后自动发送，并恢复遗漏的回复。执行新请求仍需要网络连接。 |
| 🎨 | **生成、查看、播放** | 用 Codex Imagegen 生成图片，在聊天中查看结果。视频和音频文件也能直接在应用内播放。 |
| 🔀 | **从审查到提交** | 浏览文件，查看代码和图片差异，执行 stage、commit、push 或 revert。通过 git worktree 分离并行任务。 |
| 🖥️ | **使用自己的主机** | 代理通过 Mac、Linux 或 Windows 上的 Bridge Server 运行。用二维码、已保存主机或 Tailscale 连接，也可通过 SSH 管理 Bridge。 |

## 🧭 工作方式

```text
CC Pocket app  <->  你自己机器上的 Bridge Server  <->  Codex / Claude
```

App 是操作界面。Bridge Server 在能够访问你的项目、shell、git 仓库和代理 CLI 的主机上运行。
你的代码留在自己的机器上，不需要迁移到托管 IDE。

## 📦 安装

此分支由 `zwthys-cyber` 独立维护，应用标识为 `com.zwthys.ccpocket`。iOS 版本是无需 Apple Developer 账号的 TrollStore 未签名 IPA；目前没有 App Store、Google Play 安装包或官方推送服务。

| 组件 | 下载 | 说明 |
|------|------|------|
| **iOS / iPadOS** | [CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa) · [SHA-256](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa.sha256) | 用 TrollStore 原位覆盖安装 |
| **Bridge Server（Linux x64）** | [bridge-linux-x64-upstream.tar.gz](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/bridge-linux-x64-upstream.tar.gz) · [SHA-256](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/bridge-linux-x64-upstream.tar.gz.sha256) | 版本 1.160.1，需要 Node.js ≥ 22.19.0 |
| **Android / macOS / Linux / Windows** | — | 暂未提供公开安装包，可按[开发](#-开发)自行构建 |

- 🚀 新服务器安装：[新服务器从零安装 CC Pocket](docs/server-setup.zh-CN.md)
- 🔄 已有服务器升级、备份与回滚：[升级说明](docs/linux-codex-compat-upgrade.zh-CN.md)
- 🐋 DeepSeek 配置与模型选择：[DeepSeek 说明](docs/deepseek.zh-CN.md)
- 📋 完整发布信息：[GitHub Releases](https://github.com/zwthys-cyber/ccpocket/releases)

## 🌐 远程访问

在同一网络内，可以使用二维码、mDNS 自动发现，或手动输入 `ws://` / `wss://` URL 连接。

从家或办公室之外访问，推荐使用 [Tailscale](https://tailscale.com/)：

1. 在主机和手机上安装 Tailscale，并加入同一个 tailnet。
2. 从 CC Pocket 连接 `ws://<host-tailscale-ip>:8765`。

云服务器的后台运行、开机自启、公网端口和连接密钥配置请见
[新服务器安装教程](docs/server-setup.zh-CN.md#6-设置后台服务和开机自启)。
服务化设置支持 macOS launchd 和 Linux systemd；更多 Bridge 参数见
[Bridge package README](packages/bridge/README.md#configuration)。

## 📝 说明

- CC Pocket 免费使用；应用内可选的 Supporter 购买用于支持持续开发，详情见 [Supporter / Purchases](docs/supporter_zh.md)。
- Claude 会话默认使用 `ANTHROPIC_API_KEY`；如需订阅认证，需在 Bridge 上设置 `BRIDGE_ALLOW_CLAUDE_OAUTH=1`，详见 [Claude 认证排查](docs/auth-troubleshooting.zh-CN.md)。
- 推送通知默认关闭，本分支不使用原作者的 Firebase/APNs；若需启用，请同时配置 `BRIDGE_FIREBASE_API_KEY` 和 `BRIDGE_PUSH_RELAY_URL`。
- 应用内购买默认关闭，仅在显式提供自己的 `REVENUECAT_PUBLIC_KEY` 时启用 RevenueCat；本分支也不使用原作者的 Shorebird 配置。
- macOS 截图功能需要为运行 Bridge Server 的终端应用授予屏幕录制权限。
- CC Pocket 与 Anthropic 或 OpenAI 没有任何关联，也未获得其认可、赞助或官方合作。

## 🛠 开发

```bash
git clone https://github.com/zwthys-cyber/ccpocket.git
cd ccpocket
npm install
cd apps/mobile && flutter pub get && cd ../..
```

| 命令 | 说明 |
|------|------|
| `npm run bridge` | 以开发模式启动 Bridge Server |
| `npm run bridge:build` | 构建 Bridge Server |
| `npm run dev` | 重启 Bridge 并启动 Flutter App |
| `npm run test:bridge` | 运行 Bridge Server 测试 |
| `cd apps/mobile && flutter test` | 运行 Flutter 测试 |
| `cd apps/mobile && dart analyze` | 运行 Dart 静态分析 |

贡献指南请见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 📄 许可证

[MIT](LICENSE)
