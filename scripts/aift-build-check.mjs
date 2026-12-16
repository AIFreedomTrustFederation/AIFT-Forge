#!/usr/bin/env node
// Android/Termux-safe build gate. It uses only Node and git, so it runs where
// native desktop dependencies cannot be installed, but every step must pass:
//   1. every tracked JavaScript module compiles (`node --check`);
//   2. every tracked JSON document parses;
//   3. the Living Genome package rebuilds and matches the committed archive.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
process.chdir(root);

const tracked = (...patterns) =>
  execFileSync('git', ['ls-files', '-z', '--', ...patterns], { encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && fs.existsSync(file));

const failures = [];

const modules = tracked('*.mjs', '*.cjs', '*.js');
for (const file of modules) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) failures.push(`syntax: ${file}\n${result.stderr.trim()}`);
}

const documents = tracked('*.json');
for (const file of documents) {
  try {
    JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    failures.push(`json: ${file}: ${error.message}`);
  }
}

const genome = spawnSync(process.execPath, [path.join('packages', 'living-genome', 'src', 'cli.mjs'), 'check'], {
  encoding: 'utf8',
});
if (genome.status !== 0) failures.push(`living-genome check:\n${(genome.stderr || genome.stdout).trim()}`);

if (modules.length === 0 || documents.length === 0) failures.push('no tracked sources found; refusing an empty build');

if (failures.length > 0) {
  console.error(`AIFT-Forge build failed (${failures.length}):\n\n${failures.join('\n\n')}`);
  process.exit(1);
}

console.log(
  `AIFT-Forge build passed: ${modules.length} JavaScript modules compiled, ` +
    `${documents.length} JSON documents parsed, Living Genome package reproduced.`,
);
