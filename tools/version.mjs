#!/usr/bin/env node
/* Keep one version number in every file, and read release notes from CHANGELOG.md.

  node tools/version.mjs check            every file agrees, and the changelog has an entry
  node tools/version.mjs check v1.2.3     the same, and equal to this tag
  node tools/version.mjs set 1.2.3        write a new number everywhere
  node tools/version.mjs notes 1.2.3      print the changelog entry
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skill = 'skills/storyboard-anything';
const JSON_VERSION = /("version": ")([^"]+)(")/;
// the lock file names our version twice: at the top, and for the package itself
const LOCK_PACKAGE = /("packages": \{\s*"": \{[^}]*?"version": ")([^"]+)(")/;
const PLACES = [
  [`${skill}/package.json`, JSON_VERSION],
  [`${skill}/package-lock.json`, JSON_VERSION],
  [`${skill}/package-lock.json`, LOCK_PACKAGE],
  [`${skill}/SKILL.md`, /^( {2}version: ")([^"]+)(")/m],
  ['.claude-plugin/plugin.json', JSON_VERSION],
];
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replaceAll('\r\n', '\n');

export function notes(version) {
  const parts = read('CHANGELOG.md').split(/^## /m).find((p) => p.startsWith(`[${version}]`));
  return parts ? parts.slice(parts.indexOf('\n')).replace(/^\[[^\]]+\]: .*$/gm, '').trim() : '';
}

export function problems(tag) {
  const found = PLACES.map(([f, pattern]) => [f, read(f).match(pattern)?.[2] ?? 'missing']);
  const version = found[0][1], out = [];
  if (new Set(found.map(([, v]) => v)).size > 1) out.push(`versions differ: ${found.map((x) => x.join(' ')).join(', ')}`);
  if (!/^\d+\.\d+\.\d+$/.test(version)) out.push(`${version} is not X.Y.Z`);
  if (tag && tag !== `v${version}`) out.push(`tag ${tag} does not match version ${version}`);
  if (!notes(version)) out.push(`CHANGELOG.md has no entry for ${version}`);
  return { version, out };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, value = ''] = process.argv.slice(2);
  if (command === 'check') {
    const { version, out } = problems(value);
    console.log(out.join('\n') || `${version} everywhere`);
    process.exitCode = out.length ? 1 : 0;
  } else if (command === 'set' && /^\d+\.\d+\.\d+$/.test(value)) {
    for (const [f, pattern] of PLACES) fs.writeFileSync(path.join(root, f), read(f).replace(pattern, `$1${value}$3`));
  } else if (command === 'notes' && notes(value.replace(/^v/, ''))) console.log(notes(value.replace(/^v/, '')));
  else {
    console.log('usage: version.mjs check [vX.Y.Z] | set X.Y.Z | notes X.Y.Z');
    process.exitCode = 2;
  }
}
