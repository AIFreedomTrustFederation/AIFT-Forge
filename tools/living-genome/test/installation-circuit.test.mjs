import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const cli = path.join(repoRoot, 'tools/living-genome/cli.mjs');
const packageRoot = path.join(repoRoot, 'packages/living-genome');
const archive = path.join(packageRoot, 'dist/aift-living-genome-0.1.0.tar.gz');
const metadata = path.join(packageRoot, 'dist/aift-living-genome-0.1.0.package.json');
const expectedArchiveSha = '52ce1aa2c71b9e5fca0077c60671d68e37844e6c7ed8b832585c3e7b1e69fef8';

function run(args) {
  return JSON.parse(execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8' }));
}

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function buildAlternateRevision() {
  const root = tempDir('aift-lg-alt-root-');
  fs.cpSync(packageRoot, path.join(root, 'packages/living-genome'), { recursive: true });
  fs.appendFileSync(path.join(root, 'packages/living-genome/README.md'), '\nV88 installer test revision.\n');
  const out = path.join(root, 'dist');
  execFileSync(process.execPath, [path.join(repoRoot, 'packages/living-genome/src/cli.mjs'), 'build', '--out', out], {
    cwd: root,
    encoding: 'utf8',
  });
  return {
    archive: path.join(out, 'aift-living-genome-0.1.0.tar.gz'),
    metadata: path.join(out, 'aift-living-genome-0.1.0.package.json'),
  };
}

test('install the canonical package bytes and discover the installed revision', () => {
  const target = tempDir('aift-lg-install-');
  try {
    const installed = run(['install', '--target', target, '--archive', archive, '--metadata', metadata]);
    assert.equal(installed.status, 'ok');
    assert.equal(installed.packageId, 'aift.living-genome');
    assert.equal(installed.archiveSha256, expectedArchiveSha);
    assert.equal(installed.entryCount, 22);
    assert.equal(installed.history.length, 1);
    assert.equal(fs.existsSync(path.join(target, 'current/MANIFEST.json')), true);
    assert.equal(fs.existsSync(path.join(target, 'history', installed.manifestSha256, 'archive.tar.gz')), true);

    const discovered = run(['discover', '--target', target]);
    assert.equal(discovered.status, 'ok');
    assert.equal(discovered.manifestSha256, installed.manifestSha256);
    assert.equal(discovered.archiveSha256, expectedArchiveSha);
    assert.equal(discovered.entries, 22);
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
  }
});

test('update, roll back, and recover from actual package bytes', () => {
  const target = tempDir('aift-lg-update-');
  const alternate = buildAlternateRevision();
  try {
    const original = run(['install', '--target', target, '--archive', archive, '--metadata', metadata]);
    const updated = run(['update', '--target', target, '--archive', alternate.archive, '--metadata', alternate.metadata]);
    assert.notEqual(updated.manifestSha256, original.manifestSha256);
    assert.equal(updated.entryCount, 22);
    assert.equal(updated.history.length, 2);

    const rolledBack = run(['rollback', '--target', target, '--to', original.manifestSha256]);
    assert.equal(rolledBack.manifestSha256, original.manifestSha256);
    assert.equal(run(['discover', '--target', target]).archiveSha256, expectedArchiveSha);

    // Current directory loss must be recoverable from retained archive bytes.
    fs.rmSync(path.join(target, 'current'), { recursive: true, force: true });
    const recovered = run(['recover', '--target', target]);
    assert.equal(recovered.manifestSha256, original.manifestSha256);
    assert.equal(run(['discover', '--target', target]).entries, 22);
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
    fs.rmSync(path.dirname(alternate.archive), { recursive: true, force: true });
  }
});

test('tamper with installed content and recover from retained history', () => {
  const target = tempDir('aift-lg-tamper-');
  try {
    const installed = run(['install', '--target', target, '--archive', archive, '--metadata', metadata]);
    fs.appendFileSync(path.join(target, 'current/MANIFEST.json'), '\n');
    assert.throws(() => run(['discover', '--target', target]), /INSTALL manifest sha256 mismatch/);
    const recovered = run(['recover', '--target', target]);
    assert.equal(recovered.manifestSha256, installed.manifestSha256);
    assert.equal(run(['discover', '--target', target]).status, 'ok');
  } finally {
    fs.rmSync(target, { recursive: true, force: true });
  }
});