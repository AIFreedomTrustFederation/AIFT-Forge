import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ARCHIVE_NAME, PACKAGE_METADATA_NAME, VERSION, sha256, sha256File } from './build.mjs';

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

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function verifyPackage({ archivePath, metadataPath } = {}) {
  const archive = path.resolve(archivePath || path.join(packageDir, 'dist', ARCHIVE_NAME));
  const metadata = path.resolve(metadataPath || path.join(packageDir, 'dist', PACKAGE_METADATA_NAME));
  if (!fs.existsSync(archive)) fail(`archive missing: ${archive}`);
  if (!fs.existsSync(metadata)) fail(`metadata missing: ${metadata}`);

  const packageMetadata = readJson(metadata);
  const archiveBytes = fs.readFileSync(archive);
  const archiveSha = sha256(archiveBytes);
  if (packageMetadata.archive?.sha256 !== archiveSha) fail('archive sha256 mismatch');
  if (packageMetadata.packageId !== 'aift.living-genome' || packageMetadata.version !== VERSION) fail('package identity mismatch');

  const staging = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'aift-living-genome-verify-'));
  try {
    execFileSync('tar', ['-xzf', archive, '-C', staging], { stdio: ['ignore', 'pipe', 'pipe'] });
    const manifestPath = path.join(staging, 'MANIFEST.json');
    if (!fs.existsSync(manifestPath)) fail('MANIFEST.json missing from archive');
    const manifest = readJson(manifestPath);
    if (sha256File(manifestPath) !== packageMetadata.manifest?.sha256) fail('MANIFEST.json sha256 mismatch');
    if (manifest.schema !== 'aift.living-genome.package.v1') fail('unexpected package schema');
    if (manifest.packageId !== 'aift.living-genome' || manifest.version !== VERSION) fail('manifest identity mismatch');
    if (manifest.status !== 'canonical-draft') fail('unexpected package status');
    if (['ratifiedAmendment', 'executionAuthorized', 'monetaryActivation', 'productionCertified'].some(key => manifest.authority?.[key] !== false)) fail('authority flag must remain false');
    if (!isDeepStrictEqual(packageMetadata.source, manifest.source) || !isDeepStrictEqual(packageMetadata.authority, manifest.authority)) fail('sidecar source or authority mismatch');
    if (packageMetadata.archive?.bytes !== archiveBytes.length || packageMetadata.manifest?.entryCount !== manifest.entries.length) fail('sidecar size or entry count mismatch');
    checkForbidden(manifest, 'MANIFEST.json');

    const entries = new Map(manifest.entries.map((entry) => [entry.path, entry]));
    if (manifest.roots.length !== 1 || manifest.roots[0] !== 'MANIFEST.json') fail('package roots must be MANIFEST.json');
    for (const edge of manifest.edges) {
      if (edge.from !== 'MANIFEST.json' || !entries.has(edge.to)) fail(`invalid package edge: ${edge.from} -> ${edge.to}`);
    }
    const reachable = new Set(manifest.edges.map((edge) => edge.to));
    for (const entry of manifest.entries) {
      if (!reachable.has(entry.path)) fail(`entry is not reachable from MANIFEST.json: ${entry.path}`);
    }

    const extracted = new Set();
    function walk(directory) {
      for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const absolute = path.join(directory, entry.name);
        const relative = path.relative(staging, absolute).split(path.sep).join('/');
        if (entry.isDirectory()) walk(absolute);
        else if (entry.isFile()) extracted.add(relative);
        else fail(`unexpected non-regular archive entry: ${relative}`);
      }
    }
    walk(staging);
    extracted.delete('MANIFEST.json');
    for (const entry of manifest.entries) {
      const absolute = path.join(staging, entry.path);
      if (!fs.existsSync(absolute) || !fs.statSync(absolute).isFile()) fail(`missing packaged entry: ${entry.path}`);
      const stat = fs.statSync(absolute);
      if (stat.size !== entry.size) fail(`size mismatch: ${entry.path}`);
      if (sha256File(absolute) !== entry.sha256) fail(`sha256 mismatch: ${entry.path}`);
      if (entry.path.endsWith('.json')) {
        checkForbidden(JSON.parse(fs.readFileSync(absolute, 'utf8')), entry.path);
      }
    }
    for (const extra of extracted) {
      if (!entries.has(extra)) fail(`unexpected packaged entry: ${extra}`);
    }

    const flightPaperPath = path.join(staging, manifest.source.flightPaper.manifestPath);
    const projectionPath = path.join(staging, manifest.source.flightPaper.projectionPath);
    const genesisPath = path.join(staging, manifest.source.genesis.livingGenomePath);
    if (sha256File(flightPaperPath) !== manifest.source.flightPaper.manifestSha256) fail('Flight Paper source digest mismatch');
    if (sha256File(projectionPath) !== manifest.source.flightPaper.projectionSha256) fail('Flight Paper projection digest mismatch');
    if (sha256File(genesisPath) !== manifest.source.genesis.livingGenomeSha256) fail('Genesis Living Genome source digest mismatch');

    const source = manifest.source;
    const readPin = relative => fs.readFileSync(path.join(staging, relative), 'utf8').trim();
    const pins = [
      [source.flightPaper.commit, 'sources/flight-paper/COMMIT'],
      [source.flightPaper.manuscriptCommit, 'sources/flight-paper/MANUSCRIPT_COMMIT'],
      [source.genesis.commit, 'sources/genesis/COMMIT'],
      [source.doctrine.commit, 'sources/doctrine/COMMIT'],
      [source.forge.commit, 'sources/forge/COMMIT'],
      [source.forge.dependencyCommit, 'sources/forge/COMMIT'],
      [source.forge.builderBaseCommit, 'sources/forge/BUILDER_BASE_COMMIT'],
    ];
    for (const [pin, relative] of pins) {
      if (!/^[a-f0-9]{40}$/.test(pin) || pin !== readPin(relative)) fail('source pin mismatch: ' + relative);
    }
    if (readJson(path.join(staging, manifest.dependencyManifest)).forgeHead !== source.forge.dependencyCommit) fail('dependency baseline mismatch');
    for (const [relative, digest] of [
      [source.flightPaper.manuscriptPath, source.flightPaper.manuscriptSha256],
      [source.doctrine.ontologyPath, source.doctrine.ontologySha256],
      ['src/build.mjs', source.forge.builderSha256],
    ]) {
      if (!entries.has(relative) || sha256File(path.join(staging, relative)) !== digest) fail('source digest mismatch: ' + relative);
    }
    return {
      packageId: manifest.packageId,
      version: manifest.version,
      entries: manifest.entries.length,
      archiveSha256: archiveSha,
      manifestSha256: packageMetadata.manifest.sha256,
    };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}
