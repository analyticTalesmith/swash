// History scan: every blob in every commit reachable from any branch or tag, through the same secret rules
// as `npm run secrets` and the private-data scan. A secret deleted later is still in the commit that added
// it, and going public publishes that commit. Findings name the kind, the commit and the path, never the
// matched text.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { scanText } from '../private-scan/lib.mjs';

const TOOLS = resolve(import.meta.dirname, '..');
const SECRETLINT = join(TOOLS, '..', 'node_modules', 'secretlint', 'bin', 'secretlint.js');
const SECRETLINT_RC = join(TOOLS, '..', '.secretlintrc.json');
const BIG = 256 * 1024 * 1024;

const git = (cwd, args) =>
  execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
    cwd,
    maxBuffer: BIG,
    encoding: 'utf8',
  });

/** Each distinct blob at each path it has had, with the oldest commit that added or changed it there. */
export function listBlobs(repo) {
  const log = git(repo, [
    'log',
    '--all',
    '--root', // the first commit has no parent to diff against
    '-m', // a merge is diffed against each parent, so what only a merge added is listed
    '--no-renames',
    '--diff-filter=AMT',
    '--raw',
    '--no-abbrev',
    '--format=@%H',
  ]);
  const blobs = new Map();
  let commit = '';
  for (const row of log.split('\n')) {
    if (row.startsWith('@')) commit = row.slice(1);
    else if (row.startsWith(':')) {
      // ":<old mode> <new mode> <old sha> <new sha> <status>\t<path>"; newest commit first, so the last wins.
      const [meta, path] = row.split('\t');
      // Keyed by path too: a line can be allowed in one file and not in a copy of it.
      const sha = meta.split(' ')[3];
      blobs.set(`${sha} ${path}`, { sha, commit, path });
    }
  }
  return [...blobs.values()];
}

// A UTF-16 file (PowerShell's `>` writes one) or any file with a stray NUL must still be read, or its secret
// is reported as clean. A UTF-16 blob is decoded; otherwise the NULs are dropped.
export function textOf(bytes) {
  const bom =
    bytes[0] === 0xff && bytes[1] === 0xfe
      ? 'le'
      : bytes[0] === 0xfe && bytes[1] === 0xff
        ? 'be'
        : '';
  if (bom === 'le') return bytes.subarray(2).toString('utf16le');
  if (bom === 'be') return Buffer.from(bytes.subarray(2)).swap16().toString('utf16le');
  return bytes.includes(0) ? bytes.toString('latin1').replaceAll('\0', '') : bytes.toString('utf8');
}

/** The size of each blob, in order. */
function sizesOf(repo, shas) {
  const out = execFileSync('git', ['cat-file', '--batch-check'], {
    cwd: repo,
    input: shas.join('\n') + '\n',
    maxBuffer: BIG,
    encoding: 'utf8',
  });
  return out
    .split('\n')
    .filter(Boolean)
    .map((row) => Number(row.split(' ')[2]));
}

// Runs of blobs of at most BATCH bytes (a bigger blob is a run of its own), so a long history never has to
// sit in memory at once.
const BATCH = 64 * 1024 * 1024;
function batches(blobs, sizes) {
  const runs = [[]];
  let bytes = 0;
  blobs.forEach((blob, i) => {
    if (bytes + sizes[i] > BATCH && runs.at(-1).length > 0) {
      runs.push([]);
      bytes = 0;
    }
    runs.at(-1).push(blob);
    bytes += sizes[i];
  });
  return runs;
}

/** The contents of the blobs, in order, through one `git cat-file --batch` process. */
function readBlobs(repo, shas) {
  const out = execFileSync('git', ['cat-file', '--batch'], {
    cwd: repo,
    input: shas.join('\n') + '\n',
    maxBuffer: BIG,
  });
  const contents = [];
  let at = 0;
  for (let i = 0; i < shas.length; i++) {
    const eol = out.indexOf(10, at);
    const size = Number(out.subarray(at, eol).toString().split(' ')[2]);
    contents.push(out.subarray(eol + 1, eol + 1 + size));
    at = eol + 1 + size + 1;
  }
  return contents;
}

// One secretlint run over every text blob, written to a scratch folder as numbered files.
function secretFindings(files) {
  if (files.length === 0) return [];
  const dir = mkdtempSync(join(tmpdir(), 'history-scan-'));
  try {
    files.forEach((file, i) => writeFileSync(join(dir, String(i)), file.text));
    const run = spawnSync(
      process.execPath,
      [SECRETLINT, '--secretlintrc', SECRETLINT_RC, '--format', 'json', '**/*'],
      { cwd: dir, encoding: 'utf8', maxBuffer: BIG },
    );
    if (run.status !== 0 && run.status !== 1) throw new Error(`secretlint failed: ${run.stderr}`);
    let results;
    try {
      results = JSON.parse(run.stdout);
    } catch {
      // The output may quote matched text, so it is never shown.
      throw new Error('secretlint gave output that is not JSON; run `npm run secrets` to see why');
    }
    return results.flatMap((result) => {
      const file = files[Number(result.filePath.split(/[\\/]/).pop())];
      return result.messages.map((m) => ({
        kind: `secret (${m.messageId})`,
        commit: file.commit,
        where: file.path,
        line: m.loc.start.line,
      }));
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * @param {string} repo path of the repository
 * @param {(line: string) => string[]} scan the private-data scanner from `makeScanner`
 */
export function scanHistory(repo, scan) {
  const blobs = listBlobs(repo);
  const sizes = sizesOf(
    repo,
    blobs.map((b) => b.sha),
  );
  const found = [];
  for (const run of batches(blobs, sizes)) {
    const contents = readBlobs(
      repo,
      run.map((b) => b.sha),
    );
    const files = run.map((b, i) => ({ ...b, text: textOf(contents[i]) }));
    found.push(...secretFindings(files));
    for (const f of files) {
      for (const { kind, line } of scanText(f.text, f.path, scan)) {
        found.push({ kind, commit: f.commit, where: f.path, line });
      }
    }
  }
  const ids = git(repo, ['log', '--all', '--format=%H']).split('\n').filter(Boolean);
  for (const id of ids) {
    for (const { kind, line } of scanText(
      git(repo, ['log', '-1', '--format=%B', id]),
      'commit message',
      scan,
    )) {
      found.push({ kind, commit: id, where: 'commit message', line });
    }
  }
  for (const { kind, where } of metadataFindings(repo, scan)) {
    found.push({ kind, commit: 'history', where, line: 0 });
  }
  return found;
}

/** Author and committer names and emails, and branch and tag names: published with the history too. */
export function identities(repo) {
  return [
    ...new Set(
      git(repo, ['log', '--all', '--format=%an <%ae>%n%cn <%ce>']).split('\n').filter(Boolean),
    ),
  ];
}

function metadataFindings(repo, scan) {
  const names = git(repo, ['for-each-ref', '--format=%(refname)']).split('\n').filter(Boolean);
  // GitHub's no-reply addresses are the public identity a push shows; every other address is a finding.
  const people = identities(repo).filter((who) => !/@users\.noreply\.github\.com>$/.test(who));
  return [
    ...names.map((name) => ({ name, where: 'ref name' })),
    ...people.map((name) => ({ name, where: 'commit author or committer' })),
  ].flatMap(({ name, where }) => scan(name).map((kind) => ({ kind, where })));
}
