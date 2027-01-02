// Private-data scan: the pure part, kept apart from git and the file system so it can be tested.
// It catches a home folder path, an email address, a secret or a personal term before it enters a
// history that will be public. Findings name the kind and the place, never the matched text, so the
// scan's own output is safe to paste anywhere.

import { createHash } from 'node:crypto';

const SHAPES = [
  ['user folder path', /\b[A-Za-z]:[\\/]{1,2}Users[\\/]{1,2}[A-Za-z0-9._-]+/i],
  ['user folder path', /(?:^|[\s"'(=`])\/(?:home|Users)\/[A-Za-z0-9._-]+/],
  [
    'email address',
    /[A-Za-z0-9._%+-]+@(?!example\.(?:com|org|net)\b)[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/,
  ],
  ['secret', /sk-ant-[A-Za-z0-9_-]{16,}/],
  ['secret', /\bgh[pousr]_[A-Za-z0-9]{30,}/],
  ['secret', /github_pat_[A-Za-z0-9_]{30,}/],
  ['secret', /\bAKIA[0-9A-Z]{16}\b/],
  ['secret', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

// The home folder in the spellings it takes in text and JSON: C:\x, C:/x, C:\\x and /c/x.
function homeSpellings(home) {
  const trimmed = home.replace(/[\\/]+$/, '');
  if (trimmed.length < 4) return [];
  const forward = trimmed.replaceAll('\\', '/');
  const forms = new Set([trimmed, forward, trimmed.replaceAll('\\', '\\\\')]);
  const drive = /^([A-Za-z]):\/(.*)$/.exec(forward);
  if (drive) forms.add(`/${drive[1].toLowerCase()}/${drive[2]}`);
  return [...forms].map((form) => form.toLowerCase());
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A term matches as a whole word, so a short name does not fire inside a longer ordinary word.
function termPattern(term) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}])`, 'iu');
}

/**
 * Compiles the options once, so a large scan does not rebuild the patterns for every line.
 * @param {{ home?: string, privateTerms?: readonly string[] }} options
 */
export function makeScanner(options = {}) {
  const homes = options.home ? homeSpellings(options.home) : [];
  const terms = (options.privateTerms ?? []).filter((term) => term.length >= 3).map(termPattern);
  return (text) => {
    const kinds = new Set();
    const lower = text.toLowerCase();
    if (homes.some((form) => lower.includes(form))) kinds.add('home path');
    for (const [kind, pattern] of SHAPES) if (pattern.test(text)) kinds.add(kind);
    if (terms.some((pattern) => pattern.test(text))) kinds.add('private term');
    return [...kinds];
  };
}

// The one line that may hold an email address: the copyright line of the test font's license, which has to
// travel with the font. It is known by its hash, so no scanned file has to hold the address. Any other kind of
// finding on it is still refused.
const ALLOWED_LINE = {
  path: 'packages/surfaces/test/fixtures/seedkeep/design/fonts/alfa-latin-LICENSE.txt',
  kind: 'email address',
  sha256: 'e3f8f4be9cbd8ab9022f52923e94ca39e13ef0f59fce342c626cc4856e343a96',
};

/** The kinds refused on one line of one file: everything the scanner finds, less the allowed line's address. */
function refusedKinds(scan, path, line) {
  const kinds = scan(line);
  if (path !== ALLOWED_LINE.path || !kinds.includes(ALLOWED_LINE.kind)) return kinds;
  if (createHash('sha256').update(line).digest('hex') !== ALLOWED_LINE.sha256) return kinds;
  return kinds.filter((kind) => kind !== ALLOWED_LINE.kind);
}

/**
 * The added lines of a unified or combined (merge) diff, with file and line number. A hunk's line counts say where
 * its content ends, so a content line that looks like a file header is still read as content.
 */
export function* addedLines(diff) {
  let path = null;
  // Inside a hunk: how many lines are still to come of the new file and of each old one, one per parent.
  let line = 0;
  let news = 0;
  let olds = [];
  for (const row of diff.split('\n')) {
    // No content row starts with these (each starts with its marks), so they end a hunk whatever its counts say:
    // git prints a wrapped, far too large count on some merges.
    if (row.startsWith('diff ') || row.startsWith('@@')) [news, olds] = [0, []];
    if (news > 0 || olds.some((count) => count > 0)) {
      if (row.startsWith('\\')) continue; // "\ No newline at end of file"
      // One column per parent: "-" is a line of that parent that the new file lacks.
      const marks = row.slice(0, olds.length);
      const removed = marks.includes('-');
      olds = olds.map((count, i) => (marks[i] === (removed ? '-' : ' ') ? count - 1 : count));
      if (removed) continue;
      if (marks.includes('+') && path !== null)
        yield { path, line, text: row.slice(olds.length).replace(/\r$/, '') };
      line++;
      news--;
    } else if (row.startsWith('+++ ')) {
      const named = row.slice(4).replace(/\r$/, '').replace(/^"|"$/g, '');
      path = named === '/dev/null' ? null : named.replace(/^b\//, '');
    } else if (row.startsWith('@@')) {
      // "@@ -a,b +c,d @@", or for a merge "@@@ -a,b -c,d +e,f @@@"; a count of 1 is left out.
      const ranges = /^(@@+) (.*?) \1/.exec(row)?.[2]?.split(' ') ?? [];
      const counts = ranges.map((range) => Number(range.split(',')[1] ?? 1));
      news = counts.pop() ?? 0;
      olds = counts;
      line = Number(/\+(\d+)/.exec(row)?.[1] ?? 0);
    }
  }
}

export function scanDiff(diff, scan) {
  const findings = [];
  for (const { path, line, text } of addedLines(diff)) {
    for (const kind of refusedKinds(scan, path, text)) findings.push({ kind, where: path, line });
  }
  return findings;
}

export function scanText(text, where, scan) {
  return text
    .split(/\r?\n/)
    .flatMap((row, index) =>
      refusedKinds(scan, where, row).map((kind) => ({ kind, where, line: index + 1 })),
    );
}

export function parseTerms(text) {
  return text
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter((row) => row.length > 0 && !row.startsWith('#'));
}

// Conventional commit header: type, optional scope, optional "!", then a description.
const HEADER =
  /^(feat|fix|chore|docs|refactor|test|perf|build|ci|style|revert|spike)(\([a-z0-9._/-]+\))?!?: \S.*$/;

/**
 * Checks a commit message's first line. Returns null when it passes, or the reason it fails.
 * Git's own merge, revert, fixup and squash messages pass unchanged.
 */
export function checkCommitHeader(message) {
  const header = message.split(/\r?\n/).find((row) => row.trim() !== '' && !row.startsWith('#'));
  if (!header) return 'the message is empty';
  if (/^(Merge |Revert "|fixup! |squash! |amend! )/.test(header)) return null;
  if (!HEADER.test(header)) {
    return 'the first line is not "<type>(<scope>)?: <description>" with type feat, fix, chore, docs, refactor, test, perf, build, ci, style, revert or spike';
  }
  if (header.length > 100) return 'the first line is longer than 100 characters';
  return null;
}
