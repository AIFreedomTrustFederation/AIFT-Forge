import fs from 'node:fs';
import path from 'node:path';
import { buildPackage } from './build.mjs';
import { verifyPackage } from './verify.mjs';

function parseArgs(argv) {
  const options = { out: undefined, archive: undefined, metadata: undefined };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--out') options.out = argv[++index];
    if (argv[index] === '--archive') options.archive = argv[++index];
    if (argv[index] === '--metadata') options.metadata = argv[++index];
  }
  return options;
}

const command = process.argv[2] ?? 'help';
const args = parseArgs(process.argv.slice(3));

if (command === 'build') {
  const result = buildPackage({ outDir: path.resolve(args.out || 'packages/living-genome/dist') });
  console.log(`Built ${result.archivePath}`);
  console.log(`Archive SHA-256: ${result.archiveSha256}`);
  console.log(`Manifest entries: ${result.manifest.entries.length}`);
} else if (command === 'verify') {
  const result = verifyPackage({ archivePath: args.archive, metadataPath: args.metadata });
  console.log(`Verified ${result.packageId} ${result.version}: ${result.entries} entries`);
  console.log(`Archive SHA-256: ${result.archiveSha256}`);
} else if (command === 'check') {
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'aift-living-genome-check-'));
  try {
    const result = buildPackage({ outDir: tmp });
    const committedArchive = path.join('packages/living-genome/dist', 'aift-living-genome-0.1.0.tar.gz');
    const committedMetadata = path.join('packages/living-genome/dist', 'aift-living-genome-0.1.0.package.json');
    if (!fs.existsSync(committedArchive) || !fs.existsSync(committedMetadata)) {
      console.error('Committed Living Genome package/dist is missing');
      process.exit(1);
    }
    if (!fs.readFileSync(committedArchive).equals(fs.readFileSync(result.archivePath))) {
      console.error('Committed archive is stale; run packages/living-genome build');
      process.exit(1);
    }
    if (!fs.readFileSync(committedMetadata).equals(fs.readFileSync(result.metadataPath))) {
      console.error('Committed package metadata is stale; run packages/living-genome build');
      process.exit(1);
    }
    console.log('Committed Living Genome package is current');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
} else {
  console.log('Usage: node packages/living-genome/src/cli.mjs build [--out DIR]');
  console.log('       node packages/living-genome/src/cli.mjs verify');
  console.log('       node packages/living-genome/src/cli.mjs check');
  process.exit(command === 'help' ? 0 : 1);
}
