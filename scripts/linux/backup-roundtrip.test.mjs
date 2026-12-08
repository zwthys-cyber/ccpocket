import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, link } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

test('encrypted backup restores active and archived sessions and refuses live destinations', async () => {
  const temp = await mkdtemp(join(tmpdir(), 'ccpocket-backup-test-'));
  try {
    const source = join(temp, 'home');
    for (const dir of ['.codex/sessions', '.codex/archived_sessions', '.ccpocket', 'workspace']) {
      await mkdir(join(source, dir), { recursive: true });
      await writeFile(join(source, dir, 'fixture'), `fixture:${dir}`);
    }
    await link(join(source, 'workspace/fixture'), join(source, 'workspace/hardlink'));
    const identity = join(temp, 'identity');
    execFileSync('age-keygen', ['-o', identity], { stdio: 'pipe' });
    const recipient = execFileSync('age-keygen', ['-y', identity], { encoding: 'utf8' }).trim();
    const archive = join(temp, 'backup.age');
    execFileSync('bash', ['scripts/linux/encrypted-backup.sh', '--quiesced', recipient, archive, source]);
    execFileSync('sha256sum', ['--check', 'backup.age.sha256'], { cwd: temp });
    const staging = join(temp, 'restore');
    execFileSync('python3', ['scripts/linux/encrypted-restore.py', '--identity', identity, '--archive', archive, '--destination', staging]);
    for (const dir of ['.codex/sessions', '.codex/archived_sessions', '.ccpocket', 'workspace']) {
      assert.equal(await readFile(join(staging, source.slice(1), dir, 'fixture'), 'utf8'), `fixture:${dir}`);
    }
    assert.equal(await readFile(join(staging, source.slice(1), 'workspace/hardlink'), 'utf8'), 'fixture:workspace');
    assert.throws(() => execFileSync('python3', ['scripts/linux/encrypted-restore.py', '--identity', identity, '--archive', archive, '--destination', source], { stdio: 'pipe' }));
    assert.throws(() => execFileSync('bash', ['scripts/linux/encrypted-backup.sh', '--quiesced', recipient, join(source, 'bad.age'), source], { stdio: 'pipe' }));
    assert.ok(!(await readFile(archive)).includes(Buffer.from('fixture:')));
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});
