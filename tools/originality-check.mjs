#!/usr/bin/env node
// Originality check for the pattern library and the guidance and notes that go public or ship in the plugin
// (ADR 0012). The folders are listed in originality-check/folders.mjs.
//   node tools/originality-check.mjs [--changed | --all | --paths <dir>...] [--fetch]
// --changed (the default, `npm run library:check`): entries, prose files and registers changed since the branch
// left main. --all: every library entry and every file in the listed folders (used by the audit and the release
// sweep). --paths: every file under those listed folders, recursively, against its folder's sources.yaml.
// --fetch: first fill .cache/sources/ from the registered URLs.
// The check itself reads only the cache, so it runs offline; an entry whose sources aren't cached is listed
// as "not checked", never as passing.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fetchSource } from './originality-check/fetch.mjs';
import { FOLDER_REGISTER, FOLDERS } from './originality-check/folders.mjs';
import {
  checkedFiles,
  checkFolders,
  checkLibrary,
  formatReport,
  parseFolderRegister,
  parseRegister,
} from './originality-check/lib.mjs';

const REPO = join(import.meta.dirname, '..');
const CORPUS_PATH = 'packages/knowledge/corpus';
const SOURCES_PATH = 'packages/knowledge/sources';
const CORPUS = join(REPO, CORPUS_PATH);
const SOURCES = join(REPO, SOURCES_PATH);
const CACHE = join(REPO, '.cache/sources');
const REGISTERS = `:(glob)**/${FOLDER_REGISTER}`;

const USAGE = 'usage: originality-check.mjs [--changed | --all | --paths <dir>...] [--fetch]\n';
const args = new Set();
const paths = [];
for (const arg of process.argv.slice(2)) {
  // Git lists paths with forward slashes and no leading ./, so a folder typed either way matches.
  if (!arg.startsWith('--') && args.has('--paths'))
    paths.push(
      arg
        .replaceAll('\\', '/')
        .replace(/^(\.\/)+/, '')
        .replace(/\/+$/, ''),
    );
  else if (['--changed', '--all', '--fetch', '--paths'].includes(arg)) args.add(arg);
  else {
    process.stderr.write(`library: unknown option ${arg}\n${USAGE}`);
    process.exit(2);
  }
}
if (args.has('--paths') && paths.length === 0) {
  process.stderr.write(`library: --paths needs at least one folder\n${USAGE}`);
  process.exit(2);
}
if (args.has('--paths') && (args.has('--all') || args.has('--changed'))) {
  process.stderr.write(`library: --paths can't be combined with --all or --changed\n${USAGE}`);
  process.exit(2);
}

// Files as [{ kind, id, text }], read from `<dir>/<kind folder>/<id><ext>`.
function readFolder(dir, ext) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) =>
      readdirSync(join(dir, d.name))
        .filter((f) => f.endsWith(ext) && f !== 'README.md')
        .map((f) => ({
          kind: d.name,
          id: f.slice(0, -ext.length),
          text: readFileSync(join(dir, d.name, f), 'utf8'),
        })),
    );
}

const git = (...a) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8' }).trim();

const inFolders = (f) => FOLDERS.some((d) => f === d || f.startsWith(`${d}/`));

/**
 * What changed since the merge base with main, committed or not: `keys`, the `<kind>/<id>` of every library
 * entry or register, and `files`, every changed path under FOLDERS and every folder register. Null when there is no main to compare with.
 */
function changedSince() {
  let base;
  for (const ref of ['main', 'origin/main'])
    try {
      base = git('merge-base', 'HEAD', ref);
      break;
    } catch {
      // try the next ref
    }
  if (!base) return null;
  const roots = [CORPUS_PATH, SOURCES_PATH, ...FOLDERS, REGISTERS];
  const files = [
    ...git('diff', '--name-only', base, '--', ...roots).split('\n'),
    ...git('ls-files', '--others', '--exclude-standard', '--', ...roots).split('\n'),
  ].filter(Boolean);
  const keys = new Set();
  for (const file of files) {
    const m = /packages\/knowledge\/(?:corpus|sources)\/([^/]+)\/([^/]+)\.(?:md|yaml)$/.exec(file);
    if (m && m[2] !== 'README') keys.add(`${m[1]}/${m[2]}`);
  }
  return { keys, files: files.filter((f) => inFolders(f) || f.endsWith(`/${FOLDER_REGISTER}`)) };
}

/** Every file under the given paths that git tracks or would track (ignored files are left out). */
const listFiles = (paths) =>
  git('ls-files', '--cached', '--others', '--exclude-standard', '--', ...paths)
    .split('\n')
    .filter(Boolean);

const dirOf = (file) => file.slice(0, Math.max(0, file.lastIndexOf('/')));

const entries = readFolder(CORPUS, '.md');
const registers = readFolder(SOURCES, '.yaml');
const folderRegisters = listFiles([REGISTERS]).map((f) => ({
  dir: dirOf(f),
  text: readFileSync(join(REPO, f), 'utf8'),
}));
const prose = checkedFiles(listFiles(FOLDERS), folderRegisters);

let toCheck = [];
let proseToCheck = [];
if (args.has('--paths')) {
  const under = (d) => (f) => f === d || f.startsWith(`${d}/`);
  // A folder that matches nothing would print an empty, clean-looking report (G.4).
  const empty = paths.filter((d) => !prose.some(under(d)));
  if (empty.length) {
    for (const d of empty)
      process.stderr.write(`library: ${d}: no files to check under the listed folders\n`);
    process.exit(2);
  }
  proseToCheck = prose.filter((f) => paths.some((d) => under(d)(f)));
} else if (args.has('--all')) {
  toCheck = entries;
  proseToCheck = prose;
} else {
  const changed = changedSince();
  if (!changed) {
    console.log(
      'not checked: no main branch to find changed entries from; fetch main, or run with --all',
    );
    process.exit(0);
  }
  toCheck = entries.filter((e) => changed.keys.has(`${e.kind}/${e.id}`));
  // A changed register re-checks every prose file it might govern.
  const changedDirs = changed.files.filter((f) => f.endsWith(`/${FOLDER_REGISTER}`)).map(dirOf);
  proseToCheck = prose.filter(
    (f) => changed.files.includes(f) || changedDirs.some((d) => f.startsWith(`${d}/`)),
  );
}

if (args.has('--fetch')) {
  mkdirSync(CACHE, { recursive: true });
  const wanted = new Map();
  for (const r of registers) {
    if (!toCheck.some((e) => e.kind === r.kind && e.id === r.id)) continue;
    for (const s of parseRegister(r.text).sources ?? []) wanted.set(s.id, s.url);
  }
  for (const r of folderRegisters) {
    if (!proseToCheck.some((f) => f.startsWith(`${r.dir}/`))) continue;
    for (const s of parseFolderRegister(r.text).sources ?? []) wanted.set(s.id, s.url);
  }
  for (const [id, url] of wanted) {
    const file = join(CACHE, `${id}.txt`);
    if (existsSync(file)) continue;
    try {
      const result = await fetchSource(url);
      if (result.text) writeFileSync(file, result.text);
      console.log(
        result.text
          ? `fetched ${id}`
          : `not fetched ${id}: ${result.refused}; save a copy by hand as ${relative(REPO, file)}`,
      );
    } catch (error) {
      console.log(
        `not fetched ${id}: ${error.message}; save a copy by hand as ${relative(REPO, file)}`,
      );
    }
  }
}

const cache = {};
if (existsSync(CACHE))
  for (const f of readdirSync(CACHE).filter((f) => f.endsWith('.txt')))
    cache[f.slice(0, -4)] = readFileSync(join(CACHE, f), 'utf8');

const reports = [];
if (!args.has('--paths'))
  reports.push(
    formatReport(
      checkLibrary({
        entries: toCheck,
        registers,
        cache,
        known: new Set(entries.map((e) => `${e.kind}/${e.id}`)),
      }),
    ),
  );
if (args.has('--paths') || proseToCheck.length > 0)
  reports.push(
    formatReport(
      checkFolders({
        paths: proseToCheck,
        read: (f) => readFileSync(join(REPO, f), 'utf8'),
        registers: folderRegisters,
        cache,
      }),
      'folders',
    ),
  );
for (const { lines } of reports)
  for (const line of lines)
    (line.startsWith('refused') ? process.stderr : process.stdout).write(`${line}\n`);
if (reports.some((r) => !r.ok)) process.exit(1);
