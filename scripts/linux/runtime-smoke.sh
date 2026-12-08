#!/usr/bin/env bash
# GitHub Actions container only. Installs dependencies inside an ephemeral container.
set -euo pipefail
if command -v dnf >/dev/null; then
  dnf -q install -y tar gzip libstdc++ ca-certificates
  if ! command -v curl >/dev/null; then dnf -q install -y curl-minimal; fi
else
  apt-get update -qq
  apt-get install -y -qq curl tar gzip libstdc++6 ca-certificates
fi
mkdir -p /opt/node /opt/bridge /tmp/bridge-home
cd /tmp
curl --fail --silent --show-error --location https://nodejs.org/dist/v24.23.0/node-v24.23.0-linux-x64.tar.gz -o node.tar.gz
curl --fail --silent --show-error --location https://nodejs.org/dist/v24.23.0/SHASUMS256.txt -o SHASUMS256.txt
awk '$2 == "node-v24.23.0-linux-x64.tar.gz" { print $1 "  node.tar.gz" }' SHASUMS256.txt > node.sha256
[[ -s node.sha256 ]]
sha256sum --check node.sha256
tar -xzf node.tar.gz --strip-components=1 -C /opt/node
export PATH="/opt/node/bin:$PATH"
cd /artifact
sha256sum --check bridge-linux-x64.tar.gz.sha256
tar -xzf bridge-linux-x64.tar.gz -C /opt/bridge
cd /opt/bridge
export HOME=/tmp/bridge-home
export BRIDGE_HOST=127.0.0.1 BRIDGE_PORT=18766 BRIDGE_API_KEY=ci-only-token BRIDGE_DISABLE_MDNS=1 BRIDGE_DEMO_MODE=1
node packages/bridge/dist/cli.js > /tmp/bridge.log 2>&1 &
bridge_pid=$!
trap 'kill "$bridge_pid" 2>/dev/null || true' EXIT
for attempt in {1..30}; do
  if curl --fail --silent http://127.0.0.1:18766/health >/dev/null; then break; fi
  sleep 1
done
curl --fail --silent http://127.0.0.1:18766/health
for path in /api/gallery /usage /doctor; do
  status=$(curl --silent --output /dev/null --write-out '%{http_code}' "http://127.0.0.1:18766$path")
  [[ "$status" = 401 ]]
done
curl --fail --silent -H 'Authorization: Bearer ci-only-token' http://127.0.0.1:18766/api/gallery
node --input-type=module - <<'JS' &
import WebSocket from 'ws';
import { writeFileSync } from 'node:fs';
const ws = new WebSocket('ws://127.0.0.1:18766/?token=ci-only-token');
const timer = setTimeout(() => { ws.terminate(); process.exit(1); }, 15000);
ws.on('open', () => writeFileSync('/tmp/bridge-socket-ready', 'ready'));
ws.on('error', () => process.exit(1));
ws.on('close', code => { clearTimeout(timer); process.exit(code === 1001 ? 0 : 1); });
JS
socket_pid=$!
for attempt in {1..30}; do
  if [[ -f /tmp/bridge-socket-ready ]]; then break; fi
  sleep 0.1
done
[[ -f /tmp/bridge-socket-ready ]]
kill -TERM "$bridge_pid"
for attempt in {1..15}; do
  if ! kill -0 "$bridge_pid" 2>/dev/null; then wait "$bridge_pid"; wait "$socket_pid"; trap - EXIT; exit 0; fi
  sleep 1
done
cat /tmp/bridge.log
exit 1
