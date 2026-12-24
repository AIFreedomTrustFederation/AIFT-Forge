import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const cli = path.join(repoRoot, 'packages/living-genome/src/cli.mjs');

function run(args, options = {}) {
  return execFileSync(process.execPath, [cli, ...args], { cwd: repoRoot, encoding: 'utf8', ...options });
}

function tempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('package build is deterministic', () => {
  const first = tempDir('aift-lg-build-1-');
  const second = tempDir('aift-lg-build-2-');
  try {
    run(['build', '--out', first]);
    run(['build', '--out', second]);
    assert.deepEqual(fs.readFileSync(path.join(first, 'aift-living-genome-0.1.1.tar.gz')), fs.readFileSync(path.join(second, 'aift-living-genome-0.1.1.tar.gz')));
    assert.deepEqual(fs.readFileSync(path.join(first, 'aift-living-genome-0.1.1.package.json')), fs.readFileSync(path.join(second, 'aift-living-genome-0.1.1.package.json')));
  } finally {
    fs.rmSync(first, { recursive: true, force: true });
    fs.rmSync(second, { recursive: true, force: true });
  }
});

test('committed package verifies with closure and digest checks', () => {
  const output = run(['verify']);
  assert.match(output, /Verified aift\.living-genome 0\.1\.1/);
  assert.match(output, /entries/);
});

test('committed package is current', () => {
  const output = run(['check']);
  assert.match(output, /Committed Living Genome package is current/);
});

test('archive tampering is rejected', () => {
  const tmp = tempDir('aift-lg-tamper-');
  try {
    const archive = path.join(tmp, 'tampered.tar.gz');
    fs.copyFileSync(path.join(repoRoot, 'packages/living-genome/dist/aift-living-genome-0.1.1.tar.gz'), archive);
    fs.appendFileSync(archive, 'tampered');
    assert.throws(() => run(['verify', '--archive', archive]), /archive sha256 mismatch|archive missing/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('historical artifact preserved and corrected pins distinct', () => {
  const dist = path.join(repoRoot, 'packages/living-genome/dist');
  const meta = JSON.parse(fs.readFileSync(path.join(dist, 'aift-living-genome-0.1.1.package.json')));
  assert.equal(meta.source.forge.commit, '2d43b6cee1187bba0f3295670fd0b3b77e73199d');
  assert.equal(meta.source.forge.dependencyCommit, meta.source.forge.commit);
  assert.equal(meta.source.forge.builderBaseCommit, 'cb44464f93beafbd0eaa76493d5ebea8b626a11e');
  assert.equal(meta.source.flightPaper.commit, 'd9bc7b58a2588c2ddfd975aaf9ed38b1d752d2a9');
  assert.equal(meta.source.flightPaper.manuscriptCommit, '39070879a32ed6164a302462f30fa39a1eea2107');
  assert.equal(meta.source.doctrine.commit, 'f3ca15a2a3139056dbced46546ded19ef1f467fc');
  const previous = JSON.parse(fs.readFileSync(path.join(dist, 'aift-living-genome-0.1.0.package.json')));
  assert.equal(previous.archive.sha256, '52ce1aa2c71b9e5fca0077c60671d68e37844e6c7ed8b832585c3e7b1e69fef8');
});
test('tampered sidecar source provenance is rejected', () => {
  const tmp = tempDir('aift-lg-sidecar-');
  try {
    const old = JSON.parse(fs.readFileSync(path.join(repoRoot,'packages/living-genome/dist/aift-living-genome-0.1.1.package.json')));
    old.source.forge.dependencyCommit = '0'.repeat(40);
    const metadata = path.join(tmp,'metadata.json');
    fs.writeFileSync(metadata, JSON.stringify(old));
    assert.throws(() => run(['verify', '--metadata', metadata]), /sidecar source or authority mismatch/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
