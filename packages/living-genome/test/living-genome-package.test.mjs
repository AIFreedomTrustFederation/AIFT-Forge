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
    assert.deepEqual(fs.readFileSync(path.join(first, 'aift-living-genome-0.1.0.tar.gz')), fs.readFileSync(path.join(second, 'aift-living-genome-0.1.0.tar.gz')));
    assert.deepEqual(fs.readFileSync(path.join(first, 'aift-living-genome-0.1.0.package.json')), fs.readFileSync(path.join(second, 'aift-living-genome-0.1.0.package.json')));
  } finally {
    fs.rmSync(first, { recursive: true, force: true });
    fs.rmSync(second, { recursive: true, force: true });
  }
});

test('committed package verifies with closure and digest checks', () => {
  const output = run(['verify']);
  assert.match(output, /Verified aift\.living-genome 0\.1\.0/);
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
    fs.copyFileSync(path.join(repoRoot, 'packages/living-genome/dist/aift-living-genome-0.1.0.tar.gz'), archive);
    fs.appendFileSync(archive, 'tampered');
    assert.throws(() => run(['verify', '--archive', archive]), /archive sha256 mismatch|archive missing/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
