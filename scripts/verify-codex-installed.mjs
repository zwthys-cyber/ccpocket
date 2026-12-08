// Runs only in CI: never touches a real CODEX_HOME, credential or history.
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';
const home = await mkdtemp(join(tmpdir(), 'codex-installed-'));
// Mirror the local installed fixture layout used by Codex's own 0.174 tests.
const curated = join(home, '.tmp/plugins');
await mkdir(join(curated, '.git'), { recursive: true });
await mkdir(join(curated, '.agents/plugins'), { recursive: true });
const names = ['github-fixture', 'uninstalled-fixture'];
await writeFile(join(curated, '.agents/plugins/api_marketplace.json'), JSON.stringify({
  name: 'openai-api-curated', plugins: names.map(name => ({ name, source: { source: 'local', path: `./plugins/${name}` } })),
}));
for (const name of names) {
  const dir = join(curated, 'plugins', name, '.codex-plugin');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'plugin.json'), JSON.stringify({ name }));
}
await writeFile(join(home, '.tmp/plugins.sha'), '0123456789abcdef0123456789abcdef01234567\n');
const installed = join(home, 'plugins/cache/openai-api-curated/github-fixture/local/.codex-plugin');
await mkdir(installed, { recursive: true });
await writeFile(join(installed, 'plugin.json'), JSON.stringify({ name: 'github-fixture' }));
await writeFile(join(home, 'config.toml'), '[features]\nplugins = true\nremote_plugin = false\n[plugins."github-fixture@openai-api-curated"]\nenabled = true\n');
const child = spawn(process.env.CODEX_BIN ?? 'codex', ['app-server', '--listen', 'stdio://'], {
  detached: process.platform !== 'win32',
  env: { ...process.env, CODEX_HOME: home }, stdio: ['pipe', 'pipe', 'pipe'],
});
const pending = new Map();
let seq = 0;
const lines = createInterface({ input: child.stdout });
lines.on('line', line => {
  const msg = JSON.parse(line);
  const waiter = pending.get(msg.id);
  if (!waiter) return;
  pending.delete(msg.id);
  clearTimeout(waiter.timer);
  if (msg.error) waiter.reject(Object.assign(new Error(msg.error.message), { code: msg.error.code }));
  else waiter.resolve(msg.result);
});
function request(method, params) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`${method} timed out`)); }, 15000);
    pending.set(id, { resolve, reject, timer });
    child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
  });
}
try {
  const init = await request('initialize', { clientInfo: { name: 'ccpocket_ci', version: '1.0.0' }, capabilities: { experimentalApi: true } });
  child.stdin.write(JSON.stringify({ method: 'initialized', params: {} }) + '\n');
  let plugins;
  try {
    plugins = await request('plugin/installed', { cwds: [home] });
  } catch (error) {
    if (process.env.ALLOW_UNSUPPORTED_PLUGIN_INSTALLED === '1' &&
        (error.code === -32601 || (error.code === -32600 && /unknown variant|unknown method|method not found/i.test(error.message)))) {
      console.log(JSON.stringify({ userAgent: init.userAgent, method: 'plugin/installed', supported: false, fallback: 'skip plugin catalog; never request plugin/list' }));
    } else throw error;
  }
  if (plugins) {
  assert.ok(Array.isArray(plugins.marketplaces), 'Expected plugin/installed marketplaces array');
  const summaries = plugins.marketplaces.flatMap(m => m.plugins);
  assert.ok(summaries.some(p => p.id === 'github-fixture@openai-api-curated' && p.installed && p.enabled), 'Expected enabled installed fixture');
  assert.ok(!summaries.some(p => p.name === 'uninstalled-fixture'), 'Uninstalled catalog entry must not be returned');
  console.log(JSON.stringify({ installedFixture: true, excludesUninstalled: true, userAgent: init.userAgent, method: 'plugin/installed', marketplaces: plugins.marketplaces.length, authenticatedPluginCalls: 'not tested' }));
  }
} finally {
  for (const waiter of pending.values()) { clearTimeout(waiter.timer); waiter.reject(new Error('Closing probe')); }
  // Codex can leave a background marketplace git clone running after its own
  // exit. Terminate only this probe's detached process group before cleanup.
  if (process.platform !== 'win32' && child.pid) {
    try { process.kill(-child.pid, 'SIGTERM'); } catch (error) { if (error.code !== 'ESRCH') throw error; }
  } else child.kill('SIGTERM');
  await new Promise(resolve => { if (child.exitCode !== null || child.signalCode !== null) resolve(); else child.once('exit', resolve); });
  lines.close();
  await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 100 });
}
