#!/usr/bin/env node
// Private-data scan, run by the git hooks before every commit and push, and by `npm run scan` over
// the whole repo. A leaked line can't be taken back once it is pushed, so the check sits before the
// commit, not after.
//
//   --staged             the staged diff (pre-commit)
//   --message <file>     a commit message (commit-msg)
//   --push <local> <remote>  every commit being pushed: diffs and messages (pre-push)
//   --all                every tracked file and every commit message
//
// Personal terms live outside the repo, so the list itself never becomes public: one term per line
// in $SWASH_PRIVATE_TERMS, or ~/.config/swash/private-terms.txt. Lines starting with # are comments.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { scanDiff, scanText } from './private-scan/lib.mjs';
import { machineScanner } from './private-scan/machine.mjs';

const scan = machineScanner();

const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const lines = (text) => text.split('\n').filter(Boolean);
const ZERO = /^0+$/;

function scanCommits(ids) {
  return ids.flatMap((id) => [
    ...scanDiff(git(['show', '--format=', '--no-color', '-U0', id]), scan),
    ...scanText(git(['log', '-1', '--format=%B', id]), `commit ${id.slice(0, 12)}`, scan),
  ]);
}

function findingsFor([mode, a, b]) {
  if (mode === '--staged') return scanDiff(git(['diff', '--cached', '--no-color', '-U0']), scan);
  if (mode === '--message' && a) return scanText(readFileSync(a, 'utf8'), 'commit message', scan);
  if (mode === '--push' && a && b) {
    if (ZERO.test(a)) return []; // deleting a remote branch sends nothing
    const range = ZERO.test(b) ? [a, '--not', '--remotes'] : [`${b}..${a}`];
    return scanCommits(lines(git(['rev-list', ...range])));
  }
  if (mode === '--all') {
    const files = lines(git(['ls-files'])).flatMap((file) => {
      if (!existsSync(file)) return [];
      const text = readFileSync(file, 'utf8');
      return text.includes('\0') ? [] : scanText(text, file, scan); // skip binary files
    });
    const messages = lines(git(['rev-list', '--all'])).flatMap((id) =>
      scanText(git(['log', '-1', '--format=%B', id]), `commit ${id.slice(0, 12)}`, scan),
    );
    return [...files, ...messages];
  }
  return null;
}

const findings = findingsFor(process.argv.slice(2));
if (findings === null) {
  process.stderr.write(
    'Usage: private-scan.mjs --staged | --message <file> | --push <local> <remote> | --all\n',
  );
  process.exit(2);
}
for (const { kind, where, line } of findings) {
  process.stderr.write(`Refused: ${kind} at ${line ? `${where}:${line}` : where}.\n`);
}
if (findings.length > 0) {
  process.stderr.write(
    'Fix: remove it, or describe the place in repo-relative or generic words. The matched text is not shown on purpose.\n',
  );
  process.exit(1);
}
