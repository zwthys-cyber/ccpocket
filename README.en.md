# CC Pocket

**Your agents. In your pocket.**

Codex and Claude, with a chat UI made for your phone. Start a task, approve the next
step, and review the result. Pick up the same work on your tablet or Mac.

**[Download the iPhone / iPad app (1.141.2, build 279)](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa)** · [Release notes and SHA-256](https://github.com/zwthys-cyber/ccpocket/releases/tag/bridge-maintained/v1.160.1-d414468b) · [Install guide](https://zwthys-cyber.github.io/ccpocket/install/)

[日本語版 README](README.ja.md) | [简体中文版 README](README.md) | [한국어 README](README.ko.md)

<p align="center">
  <img src="docs/images/screenshots.png" alt="CC Pocket screenshots" width="800">
</p>

## What You Can Do

- **Chat first.** Each session is a room for prompts, replies, approvals, and questions. Markdown, voice input, and image attachments make it easier to give direction on mobile.
- **Continue across devices.** Resume sessions from the CLI or app on your phone, tablet, or Mac. Larger screens show chat, files, and Git changes side by side.
- **Keep your place on weak networks.** Outgoing messages wait while you are offline and resend after reconnecting. Missed streaming updates are recovered. New agent requests need a connection.
- **Create and preview media.** Generate images with Codex Imagegen, open results in chat, and play video or audio files in the app.
- **Review and ship.** Browse files, inspect code and image diffs, stage changes, commit, push, or revert. Use git worktrees to separate parallel tasks.
- **Use your own machines.** Agents run on your Mac, Linux, or Windows host through the Bridge Server. Connect by QR code, saved host, or Tailscale; manage the Bridge over SSH.

## How It Works

```text
CC Pocket app  <->  Bridge Server on your machine  <->  Codex / Claude
```

The app is the interface you use. The Bridge Server runs locally on the machine that
has access to your projects, shell, git repository, and agent CLI. Your code stays
on your own machine instead of moving into a hosted IDE.

## Install

This branch is maintained by `zwthys-cyber` with the app identifier `com.zwthys.ccpocket`.
The iOS build is an unsigned TrollStore IPA that does not require an Apple Developer
account. There are currently no App Store or Google Play builds and no official push service.

| Component | Download | Notes |
|-----------|----------|-------|
| **iOS / iPadOS** | [CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa) · [SHA-256](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/CC-Pocket-1.141.2-279-TrollStore-unsigned.ipa.sha256) | Install in place with TrollStore |
| **Bridge Server (Linux x64)** | [bridge-linux-x64-upstream.tar.gz](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/bridge-linux-x64-upstream.tar.gz) · [SHA-256](https://github.com/zwthys-cyber/ccpocket/releases/download/bridge-maintained/v1.160.1-d414468b/bridge-linux-x64-upstream.tar.gz.sha256) | Version 1.160.1, requires Node.js ≥ 22.19.0 |
| **Android / macOS / Linux / Windows** | — | No public builds yet; build from source using [Development](#development) |

- New server setup: [Server setup guide (Chinese)](docs/server-setup.zh-CN.md)
- Upgrading an existing server: [Upgrade, backup and rollback notes (Chinese)](docs/linux-codex-compat-upgrade.zh-CN.md)
- DeepSeek configuration: [DeepSeek guide (Chinese)](docs/deepseek.zh-CN.md)
- All releases: [GitHub Releases](https://github.com/zwthys-cyber/ccpocket/releases)

## Remote Access

On the same network, connect with the QR code, mDNS discovery, or a manual
`ws://` / `wss://` URL.

For access away from home or the office, [Tailscale](https://tailscale.com/) is recommended:

1. Install Tailscale on your host machine and phone, and join the same tailnet.
2. Connect to `ws://<host-tailscale-ip>:8765` from CC Pocket.

For an always-on host, the Bridge Server can be registered as a background service:

```bash
node packages/bridge/dist/cli.js setup --host 0.0.0.0 --port 8765
```

Service setup supports macOS launchd and Linux systemd. For Bridge flags and persisted
service settings such as `BRIDGE_ALLOWED_DIRS`, see the
[Bridge package README](packages/bridge/README.md#configuration).

## Notes

- CC Pocket is free to use; optional in-app Supporter purchases help fund ongoing development. See [Supporter / Purchases](docs/supporter.md).
- Claude sessions use `ANTHROPIC_API_KEY` by default. Subscription authentication requires explicit Bridge opt-in with `BRIDGE_ALLOW_CLAUDE_OAUTH=1`; see [Claude authentication troubleshooting](docs/auth-troubleshooting.md).
- Push notifications are disabled by default and this branch does not use the original author's Firebase/APNs setup. To enable them, configure your own `BRIDGE_FIREBASE_API_KEY` and `BRIDGE_PUSH_RELAY_URL`.
- In-app purchases are disabled by default and only enabled when your own `REVENUECAT_PUBLIC_KEY` is provided. This branch does not use the original author's Shorebird configuration.
- Screenshot capture on macOS requires Screen Recording permission for the terminal app running the Bridge Server.
- CC Pocket is not affiliated with, endorsed by, or associated with Anthropic or OpenAI.

## Development

```bash
git clone https://github.com/zwthys-cyber/ccpocket.git
cd ccpocket
npm install
cd apps/mobile && flutter pub get && cd ../..
```

| Command | Description |
|---------|-------------|
| `npm run bridge` | Start Bridge Server in dev mode |
| `npm run bridge:build` | Build the Bridge Server |
| `npm run dev` | Restart Bridge and launch the Flutter app |
| `npm run test:bridge` | Run Bridge Server tests |
| `cd apps/mobile && flutter test` | Run Flutter tests |
| `cd apps/mobile && dart analyze` | Run Dart static analysis |

For setup and checks required before submitting a PR, see
[Pre-PR checks](docs/development-testing.md#before-opening-a-pr).
For end-to-end checks with a local Bridge and mobile app, see
[Development Testing](docs/development-testing.md).

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## License

[MIT](LICENSE)
