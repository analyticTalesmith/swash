#!/usr/bin/env node
// Checks the Swash plugin in plugin/ (`npm run plugin:check`, part of `npm run check`): its format and imports,
// that its version is the root package's, that every tool and rule its skills name exists or is on the coming list, that no text it ships carries this repo's
// own notes, and that its outside packages are declared at the repo's versions with allowed licences (ADR 0021).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { COMING } from './plugin-check/coming.mjs';
import { checkDeclared, checkLicences, repoVersions } from './plugin-check/deps.mjs';
import {
  BUILT,
  checkInternalText,
  checkPlugin,
  checkSkillNames,
  checkVersion,
  listServerTools,
  readProjectCards,
  readPluginFiles,
  readRuleIds,
} from './plugin-check/lib.mjs';

const repo = join(import.meta.dirname, '..');
const files = readPluginFiles(join(repo, 'plugin'));
const json = (path) => JSON.parse(readFileSync(join(repo, path), 'utf8'));
const cards = readProjectCards(repo);
if (Object.keys(cards).length === 0)
  console.log('plugin: card ids not checked, because this copy has no board');
const problems = [
  ...checkDeclared(
    Object.fromEntries([...BUILT].map((path) => [path, files[path] ?? ''])),
    json('plugin/package.json'),
    repoVersions(json('package-lock.json')),
  ),
  ...checkLicences(json('plugin/package-lock.json')),
  ...checkPlugin(files),
  ...checkVersion(files, json('package.json')),
  ...checkSkillNames(files, {
    tools: listServerTools(join(repo, 'plugin', 'dist', 'swash-local.js')),
    rules: readRuleIds(join(repo, 'packages', 'design', 'rules')),
    coming: COMING,
    cards,
  }),
  ...checkInternalText(files, Object.keys(cards)),
];
for (const problem of problems) process.stderr.write(`plugin: ${problem}\n`);
if (problems.length > 0) process.exit(1);
console.log('plugin: no problems');
