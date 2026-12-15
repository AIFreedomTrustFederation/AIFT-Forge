#!/usr/bin/env node
/**
 * Living Genome installation circuit.
 *
 * Consumes the verified Forge archive and metadata bytes; installs, updates,
 * rolls back, recovers, and discovers the current revision. No network access.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  discoverPackage,
  installPackage,
  recoverPackage,
  rollbackPackage,
  updatePackage,
} from './install.mjs';

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (!flag.startsWith('--')) continue;
    const key = flag.slice(2);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) throw new Error(`missing value for ${flag}`);
    options[key] = value;
    index += 1;
  }
  return options;
}

function requireOption(options, name) {
  if (!options[name]) throw new Error(`missing --${name}`);
  return options[name];
}

function output(value) {
  process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

function main() {
  const command = process.argv[2];
  const options = parseArgs(process.argv.slice(3));
  if (command === 'install' || command === 'update') {
    const result = (command === 'install' ? installPackage : updatePackage)({
      targetRoot: requireOption(options, 'target'),
      archivePath: requireOption(options, 'archive'),
      metadataPath: requireOption(options, 'metadata'),
    });
    output({ command, status: 'ok', ...result });
    return;
  }
  if (command === 'rollback') {
    const result = rollbackPackage({
      targetRoot: requireOption(options, 'target'),
      toManifestSha256: requireOption(options, 'to'),
    });
    output({ command, status: 'ok', ...result });
    return;
  }
  if (command === 'recover') {
    const result = recoverPackage({
      targetRoot: requireOption(options, 'target'),
      toManifestSha256: options.to,
    });
    output({ command, status: 'ok', ...result });
    return;
  }
  if (command === 'discover' || command === 'status') {
    const result = discoverPackage({ targetRoot: requireOption(options, 'target') });
    output({ command, status: 'ok', ...result });
    return;
  }
  throw new Error('usage: living-genome install|update|rollback|recover|discover ...');
}

try {
  main();
} catch (error) {
  process.stderr.write(`${JSON.stringify({ status: 'failed', error: error.message })}\n`);
  process.exit(1);
}