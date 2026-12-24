import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const PACKAGE_ID = 'aift.living-genome';
export const VERSION = '0.1.1';
export const ARCHIVE_NAME = `aift-living-genome-${VERSION}.tar.gz`;
export const PACKAGE_METADATA_NAME = `aift-living-genome-${VERSION}.package.json`;

export function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function sha256File(filePath) {
  return sha256(fs.readFileSync(filePath));
}

export function collectFiles(root, exclude = new Set()) {
  const out = [];
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const absolute = path.join(directory, entry.name);
      const relative = path.relative(root, absolute).split(path.sep).join('/');
      if (exclude.has(relative)) continue;
      if (entry.isDirectory()) walk(absolute);
      else if (entry.isFile()) out.push(relative);
      else throw new Error(`unexpected non-regular file: ${relative}`);
    }
  }
  walk(root);
  return out.sort();
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readCommit(filePath) {
  return fs.readFileSync(filePath, 'utf8').trim();
}

export function buildPackage({ root = process.cwd(), outDir = path.join(root, 'dist') } = {}) {
  const packageRoot = path.resolve(root, 'packages/living-genome');
  if (!fs.existsSync(path.join(packageRoot, 'sources/flight-paper/manifests/aetherion.flight-paper.json'))) {
    throw new Error('Living Genome package sources are missing');
  }

  const excluded = new Set(['dist', 'MANIFEST.json']);
  const relativeFiles = collectFiles(packageRoot, excluded);
  const entries = relativeFiles.map((relative) => {
    const absolute = path.join(packageRoot, relative);
    const stat = fs.statSync(absolute);
    return {
      path: relative,
      type: 'file',
      size: stat.size,
      sha256: sha256File(absolute),
    };
  });

  const flightPaperManifest = readJson(path.join(packageRoot, 'sources/flight-paper/manifests/aetherion.flight-paper.json'));
  const genesisManifest = readJson(path.join(packageRoot, 'sources/genesis/manifests/living-genome.manifest.json'));

  const manifest = {
    schema: 'aift.living-genome.package.v1',
    packageId: PACKAGE_ID,
    version: VERSION,
    kind: 'living-genome-package',
    status: 'canonical-draft',
    source: {
      flightPaper: {
        repository: 'https://github.com/AIFreedomTrustFederation/AI-Freedom-Trust',
        commit: readCommit(path.join(packageRoot, 'sources/flight-paper/COMMIT')),
        manuscriptCommit: readCommit(path.join(packageRoot, 'sources/flight-paper/MANUSCRIPT_COMMIT')),
        manuscriptPath: 'sources/flight-paper/docs/aetherion-flight-paper-post-quantum-sovereign-network.md',
        manuscriptSha256: sha256File(path.join(packageRoot, 'sources/flight-paper/docs/aetherion-flight-paper-post-quantum-sovereign-network.md')),
        manifestPath: 'sources/flight-paper/manifests/aetherion.flight-paper.json',
        manifestSha256: sha256File(path.join(packageRoot, 'sources/flight-paper/manifests/aetherion.flight-paper.json')),
        projectionPath: 'sources/flight-paper/manifests/aetherion.flight-paper.projection.json',
        projectionSha256: sha256File(path.join(packageRoot, 'sources/flight-paper/manifests/aetherion.flight-paper.projection.json')),
        documentId: flightPaperManifest.documentId,
        edition: flightPaperManifest.edition,
        status: flightPaperManifest.status,
        chapterCount: flightPaperManifest.chapters.length,
        claimCount: flightPaperManifest.claims.length,
      },
      genesis: {
        repository: 'https://github.com/AIFreedomTrustFederation/AIFT-Genesis',
        commit: readCommit(path.join(packageRoot, 'sources/genesis/COMMIT')),
        livingGenomePath: 'sources/genesis/manifests/living-genome.manifest.json',
        livingGenomeSha256: sha256File(path.join(packageRoot, 'sources/genesis/manifests/living-genome.manifest.json')),
        treePath: 'sources/genesis/manifests/tree.manifest.json',
        treeSha256: sha256File(path.join(packageRoot, 'sources/genesis/manifests/tree.manifest.json')),
        atlasPath: 'sources/genesis/manifests/living-atlas.manifest.json',
        atlasSha256: sha256File(path.join(packageRoot, 'sources/genesis/manifests/living-atlas.manifest.json')),
        projectionCommit: genesisManifest.source.commit,
      },
      doctrine: {
        repository: 'https://github.com/AIFreedomTrustFederation/AI-Freedom-Trust',
        commit: readCommit(path.join(packageRoot, 'sources/doctrine/COMMIT')),
        ontologyPath: 'sources/doctrine/ONTOLOGY.md',
        ontologySha256: sha256File(path.join(packageRoot, 'sources/doctrine/ONTOLOGY.md')),
      },
      forge: {
        repository: 'https://github.com/AIFreedomTrustFederation/AIFT-Forge',
        commit: readCommit(path.join(packageRoot, 'sources/forge/COMMIT')),
        dependencyCommit: readCommit(path.join(packageRoot, 'sources/forge/COMMIT')),
        builderBaseCommit: readCommit(path.join(packageRoot, 'sources/forge/BUILDER_BASE_COMMIT')),
        build: 'packages/living-genome/src/build.mjs',
        builderSha256: sha256File(path.join(packageRoot, 'src/build.mjs')),
      },
    },
    authority: {
      ratifiedAmendment: false,
      executionAuthorized: false,
      monetaryActivation: false,
      productionCertified: false,
    },
    roots: ['MANIFEST.json'],
    entries,
    edges: entries.map((entry) => ({
      from: 'MANIFEST.json',
      to: entry.path,
      relation: 'contains',
    })),
    dependencyManifest: 'sources/dependencies/aift-forge-dependencies.json',
    evidence: 'sources/evidence/p0-p1-evidence.json',
    provenance: {
      generator: 'packages/living-genome/src/build.mjs',
      deterministic: true,
      sourceDocuments: [
        'sources/flight-paper/manifests/aetherion.flight-paper.json',
        'sources/flight-paper/manifests/aetherion.flight-paper.projection.json',
        'sources/genesis/manifests/living-genome.manifest.json',
        'sources/genesis/manifests/tree.manifest.json',
        'sources/genesis/manifests/living-atlas.manifest.json',
        'sources/doctrine/ONTOLOGY.md',
        'sources/licenses/genesis-LICENSE.txt',
      ],
      note: 'The package bundles public/manifested material; it does not inherit private records, credentials, administrative permissions, or monetary balances.',
    },
  };

  fs.mkdirSync(outDir, { recursive: true });
  const staging = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'aift-living-genome-'));
  try {
    for (const relative of relativeFiles) {
      const absolute = path.join(packageRoot, relative);
      const target = path.join(staging, relative);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(absolute, target);
    }
    fs.writeFileSync(path.join(staging, 'MANIFEST.json'), `${JSON.stringify(manifest, null, 2, 'utf8')}\n`, 'utf8');

    const archivePath = path.join(outDir, ARCHIVE_NAME);
    const metadataPath = path.join(outDir, PACKAGE_METADATA_NAME);
    const tar = execFileSync('tar', [
      '--sort=name',
      '--mtime=@0',
      '--owner=0',
      '--group=0',
      '--numeric-owner',
      '-cf',
      '-',
      '.',
    ], { cwd: staging, stdio: ['ignore', 'pipe', 'pipe'] });
    const gzip = execFileSync('gzip', ['-n'], { input: tar, stdio: ['pipe', 'pipe', 'pipe'] });
    fs.writeFileSync(archivePath, gzip);
    const manifestSha256 = sha256(fs.readFileSync(path.join(staging, 'MANIFEST.json')));
    const archiveSha256 = sha256(gzip);
    const metadata = {
      schema: 'aift.living-genome.package-metadata.v1',
      packageId: PACKAGE_ID,
      version: VERSION,
      archive: {
        path: `dist/${ARCHIVE_NAME}`,
        sha256: archiveSha256,
        bytes: gzip.length,
      },
      manifest: {
        path: 'MANIFEST.json',
        sha256: manifestSha256,
        entryCount: entries.length,
      },
      source: manifest.source,
      authority: manifest.authority,
      builtBy: 'packages/living-genome/src/build.mjs',
      deterministic: true,
    };
    fs.writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2, 'utf8')}\n`, 'utf8');
    return { archivePath, metadataPath, manifest, manifestSha256, archiveSha256 };
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}