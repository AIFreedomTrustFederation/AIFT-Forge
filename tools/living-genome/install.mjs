/**
 * Install/upgrade/rollback/recover the revision-bound Living Genome package.
 *
 * This is an installation orchestrator, not a package manager or registry. It
 * consumes the verified Forge archive bytes and keeps previous revisions so a
 * public-knowledge rollback cannot restore any credential, authorization, or
 * monetary state. The package remains read-only knowledge content.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { verifyPackage } from '../../packages/living-genome/src/verify.mjs';

export const INSTALL_SCHEMA = 'aift.living-genome.installation.v1';
const FORBIDDEN_KEYS = new Set([
  'privateRecord', 'privateRecords', 'secret', 'secrets', 'credential', 'credentials',
  'password', 'privateKey', 'monetaryBalance', 'monetaryBalances',
]);

function fail(message) {
  throw new Error(message);
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJsonAtomic(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2, 'utf8')}\n`, 'utf8');
  fs.renameSync(temporary, filePath);
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function sha256File(filePath) {
  return sha256(fs.readFileSync(filePath));
}

function extractArchive(archivePath, destination) {
  fs.mkdirSync(destination, { recursive: true });
  execFileSync('tar', ['-xzf', archivePath, '-C', destination], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function checkForbidden(value, label) {
  if (Array.isArray(value)) {
    value.forEach((child, index) => checkForbidden(child, `${label}[${index}]`));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) fail(`forbidden key ${label}.${key}`);
      checkForbidden(child, `${label}.${key}`);
    }
  }
}

function readManifest(installRoot) {
  const manifestPath = path.join(installRoot, 'MANIFEST.json');
  if (!fs.existsSync(manifestPath)) fail('MANIFEST.json missing from installation');
  const manifest = readJson(manifestPath);
  if (manifest.schema !== 'aift.living-genome.package.v1') fail('unexpected installation manifest schema');
  if (manifest.packageId !== 'aift.living-genome') fail('unexpected package identity');
  if (manifest.version !== '0.1.0') fail('unexpected package version');
  if (manifest.authority?.productionCertified !== false || manifest.authority?.monetaryActivation !== false) {
    fail('authority flags must remain false');
  }
  checkForbidden(manifest, 'MANIFEST.json');
  return { manifest, manifestPath };
}

function verifyInstalled({ targetRoot, requireHistory = false }) {
  const root = path.resolve(targetRoot);
  const installPath = path.join(root, 'INSTALL.json');
  if (!fs.existsSync(installPath)) fail('INSTALL.json missing');
  const install = readJson(installPath);
  if (install.schema !== INSTALL_SCHEMA) fail('unexpected installation schema');
  if (install.packageId !== 'aift.living-genome') fail('unexpected installation package');
  if (install.version !== '0.1.0') fail('unexpected installation version');
  const current = path.join(root, 'current');
  if (!fs.existsSync(current) || !fs.statSync(current).isDirectory()) fail('current package directory missing');
  const { manifest, manifestPath } = readManifest(current);
  if (sha256File(manifestPath) !== install.manifestSha256) fail('INSTALL manifest sha256 mismatch');
  if (manifest.roots?.length !== 1 || manifest.roots[0] !== 'MANIFEST.json') fail('invalid package roots');
  const entries = new Map(manifest.entries.map((entry) => [entry.path, entry]));
  for (const edge of manifest.edges) {
    if (edge.from !== 'MANIFEST.json' || !entries.has(edge.to)) fail(`invalid package edge: ${edge.from} -> ${edge.to}`);
  }
  const extracted = new Set();
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      const relative = path.relative(current, absolute).split(path.sep).join('/');
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile()) extracted.add(relative);
      else fail(`unexpected non-regular installation entry: ${relative}`);
    }
  }
  walk(current);
  extracted.delete('MANIFEST.json');
  for (const entry of manifest.entries) {
    const absolute = path.join(current, entry.path);
    if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) fail(`missing installed entry: ${entry.path}`);
    const stat = fs.statSync(absolute);
    if (stat.size !== entry.size) fail(`size mismatch: ${entry.path}`);
    if (sha256File(absolute) !== entry.sha256) fail(`sha256 mismatch: ${entry.path}`);
    if (entry.path.endsWith('.json')) checkForbidden(JSON.parse(fs.readFileSync(absolute, 'utf8')), entry.path);
  }
  for (const extra of extracted) {
    if (!entries.has(extra)) fail(`unexpected installed entry: ${extra}`);
  }
  const currentHistory = (install.history || []).find((item) => item.manifestSha256 === install.manifestSha256);
  if (!currentHistory) fail('current revision is not retained in installation history');
  if (currentHistory.archiveSha256 !== install.archiveSha256) fail('current revision archive digest mismatch');
  return {
    status: 'ok',
    root,
    current,
    packageId: manifest.packageId,
    version: manifest.version,
    manifestSha256: install.manifestSha256,
    archiveSha256: install.archiveSha256,
    entries: manifest.entries.length,
    installedAt: install.installedAt,
    history: install.history || [],
  };
}

function historyRevision(root, manifestSha256) {
  return path.join(root, 'history', manifestSha256, 'revision.json');
}

function ensureHistoryEntry(root, archivePath, metadataPath, manifestSha256, archiveSha256) {
  const directory = path.join(root, 'history', manifestSha256);
  fs.mkdirSync(directory, { recursive: true });
  const archiveCopy = path.join(directory, 'archive.tar.gz');
  const metadataCopy = path.join(directory, 'metadata.json');
  fs.copyFileSync(archivePath, archiveCopy);
  fs.copyFileSync(metadataPath, metadataCopy);
  if (sha256File(archiveCopy) !== archiveSha256) fail('history archive digest mismatch');
  const manifestPath = path.join(directory, 'MANIFEST.json');
  if (fs.existsSync(manifestPath) && sha256File(manifestPath) !== manifestSha256) {
    fail('history manifest sha256 mismatch');
  }
  if (!fs.existsSync(manifestPath)) {
    const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'aift-lg-history-'));
    try {
      extractArchive(archiveCopy, staging);
      fs.copyFileSync(path.join(staging, 'MANIFEST.json'), manifestPath);
    } finally {
      fs.rmSync(staging, { recursive: true, force: true });
    }
  }
  const revisionPath = historyRevision(root, manifestSha256);
  const existing = fs.existsSync(revisionPath) ? readJson(revisionPath) : null;
  if (existing && existing.archiveSha256 !== archiveSha256) fail('history revision archive mismatch');
  if (!existing) {
    writeJsonAtomic(revisionPath, {
      schema: 'aift.living-genome.history-revision.v1',
      manifestSha256,
      archiveSha256,
      entryCount: JSON.parse(fs.readFileSync(manifestPath, 'utf8')).entries.length,
      installedAt: new Date().toISOString(),
    });
  }
  return readJson(revisionPath);
}

function replaceCurrent(root, staging, install) {
  const current = path.join(root, 'current');
  const backup = path.join(root, `.current-backup-${process.pid}-${Date.now()}`);
  const hadCurrent = fs.existsSync(current);
  if (hadCurrent) fs.renameSync(current, backup);
  try {
    fs.renameSync(staging, current);
  } catch (error) {
    if (hadCurrent && fs.existsSync(backup)) fs.renameSync(backup, current);
    throw error;
  }
  try {
    writeJsonAtomic(path.join(root, 'INSTALL.json'), install);
  } catch (error) {
    fs.rmSync(current, { recursive: true, force: true });
    if (hadCurrent && fs.existsSync(backup)) fs.renameSync(backup, current);
    throw error;
  }
  if (hadCurrent) fs.rmSync(backup, { recursive: true, force: true });
}

function readInstall(root) {
  const installPath = path.join(root, 'INSTALL.json');
  if (!fs.existsSync(installPath)) fail('INSTALL.json missing');
  const install = readJson(installPath);
  if (install.schema !== INSTALL_SCHEMA) fail('unexpected installation schema');
  return install;
}

function installRevision({ targetRoot, archivePath, metadataPath, installedAt = new Date().toISOString() }) {
  const root = path.resolve(targetRoot);
  fs.mkdirSync(root, { recursive: true });
  const verified = verifyPackage({ archivePath, metadataPath });
  const archiveSha256 = verified.archiveSha256;
  const manifestSha256 = verified.manifestSha256;
  ensureHistoryEntry(root, archivePath, metadataPath, manifestSha256, archiveSha256);
  const history = readJson(historyRevision(root, manifestSha256));
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'aift-living-genome-install-'));
  try {
    extractArchive(archivePath, staging);
    const { manifest, manifestPath } = readManifest(staging);
    if (sha256File(manifestPath) !== manifestSha256) fail('installation manifest digest mismatch');
    if (manifest.entries.length !== verified.entries) fail('installed entry count mismatch');
    const installPath = path.join(root, 'INSTALL.json');
    const previous = fs.existsSync(installPath) ? readInstall(root) : null;
    const historyList = previous?.history?.filter((item) => item.manifestSha256 !== manifestSha256) || [];
    historyList.push({
      manifestSha256,
      archiveSha256,
      entryCount: manifest.entries.length,
      installedAt,
      status: 'current',
    });
    if (previous) {
      for (const item of historyList) {
        if (item.manifestSha256 !== manifestSha256) item.status = 'previous';
      }
    }
    const install = {
      schema: INSTALL_SCHEMA,
      packageId: manifest.packageId,
      version: manifest.version,
      revision: manifestSha256,
      manifestSha256,
      archiveSha256,
      entryCount: manifest.entries.length,
      installedAt,
      history: historyList.sort((a, b) => String(a.installedAt).localeCompare(String(b.installedAt))),
    };
    replaceCurrent(root, staging, install);
    return install;
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

export function installPackage({ targetRoot, archivePath, metadataPath }) {
  return installRevision({ targetRoot, archivePath, metadataPath });
}

export function updatePackage({ targetRoot, archivePath, metadataPath }) {
  return installRevision({ targetRoot, archivePath, metadataPath });
}

export function rollbackPackage({ targetRoot, toManifestSha256 }) {
  const root = path.resolve(targetRoot);
  const install = readInstall(root);
  const target = (install.history || []).find((item) => item.manifestSha256 === toManifestSha256);
  if (!target) fail('rollback revision is not retained in installation history');
  const directory = path.join(root, 'history', toManifestSha256);
  const archive = path.join(directory, 'archive.tar.gz');
  const metadata = path.join(directory, 'metadata.json');
  if (!fs.existsSync(archive) || !fs.existsSync(metadata)) fail('rollback archive or metadata is missing');
  const verified = verifyPackage({ archivePath: archive, metadataPath: metadata });
  if (verified.manifestSha256 !== toManifestSha256) fail('rollback manifest digest mismatch');
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'aift-living-genome-rollback-'));
  try {
    extractArchive(archive, staging);
    const { manifest, manifestPath } = readManifest(staging);
    if (sha256File(manifestPath) !== toManifestSha256) fail('rollback manifest digest mismatch');
    const history = install.history.map((item) => ({
      ...item,
      status: item.manifestSha256 === toManifestSha256 ? 'current' : 'previous',
    }));
    const next = {
      ...install,
      revision: toManifestSha256,
      manifestSha256: toManifestSha256,
      archiveSha256: verified.archiveSha256,
      entryCount: manifest.entries.length,
      installedAt: new Date().toISOString(),
      history,
    };
    replaceCurrent(root, staging, next);
    return next;
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

export function recoverPackage({ targetRoot, toManifestSha256 }) {
  const root = path.resolve(targetRoot);
  const installPath = path.join(root, 'INSTALL.json');
  let target = toManifestSha256;
  if (!target) {
    let install = null;
    try {
      install = readInstall(root);
      if (install.revision) target = install.revision;
    } catch {
      // fall through to newest retained history revision
    }
    if (!target) {
      const history = path.join(root, 'history');
      if (!fs.existsSync(history)) fail('installation state and history are missing');
      const revisions = fs.readdirSync(history, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(history, entry.name, 'revision.json'))
        .filter((filePath) => fs.existsSync(filePath))
        .map((filePath) => readJson(filePath))
        .sort((a, b) => String(a.installedAt).localeCompare(String(b.installedAt)));
      if (!revisions.length) fail('no retained Living Genome revision');
      target = revisions[revisions.length - 1].manifestSha256;
    }
  }
  const directory = path.join(root, 'history', target);
  const archive = path.join(directory, 'archive.tar.gz');
  const metadata = path.join(directory, 'metadata.json');
  if (!fs.existsSync(archive) || !fs.existsSync(metadata)) fail(`recovery revision ${target} is missing`);
  const verified = verifyPackage({ archivePath: archive, metadataPath: metadata });
  if (verified.manifestSha256 !== target) fail('recovery manifest digest mismatch');
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'aift-living-genome-recover-'));
  try {
    extractArchive(archive, staging);
    const { manifest, manifestPath } = readManifest(staging);
    if (sha256File(manifestPath) !== target) fail('recovery manifest digest mismatch');
    const install = readInstall(root);
    const history = install.history.map((item) => ({
      ...item,
      status: item.manifestSha256 === target ? 'current' : 'previous',
    }));
    const next = {
      ...install,
      revision: target,
      manifestSha256: target,
      archiveSha256: verified.archiveSha256,
      entryCount: manifest.entries.length,
      installedAt: new Date().toISOString(),
      history,
    };
    replaceCurrent(root, staging, next);
    return next;
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

export function discoverPackage({ targetRoot }) {
  return verifyInstalled({ targetRoot, requireHistory: true });
}