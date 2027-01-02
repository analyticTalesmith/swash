import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { repoWith } from './throwaway-repo.js';
// @ts-expect-error: plain ESM tool without type declarations
import { scanHistory } from '../history-scan/lib.mjs';
// @ts-expect-error: plain ESM tool without type declarations
import {
  checkCommitHeader,
  makeScanner,
  parseTerms,
  scanDiff,
  scanText,
} from '../private-scan/lib.mjs';

// Fixtures are joined from pieces at run time, so this file never holds text the scan itself refuses.
const USERS = 'Us' + 'ers';
const HOME = `C:\\${USERS}\\someone`;
const mail = (name: string, domain: string) => [name, domain].join('@');

describe('private-data scan', () => {
  const scan = makeScanner({ home: HOME, privateTerms: ['Vesta', 'Acme Corp'] });

  it('finds the home folder in every spelling', () => {
    for (const text of [
      `${HOME}\\x`,
      `C:/${USERS}/someone/x`,
      `/c/${USERS}/someone/x`,
      HOME.replaceAll('\\', '\\\\'),
    ]) {
      expect(scan(text)).toContain('home path');
    }
  });

  it('finds any user folder path, email address and secret', () => {
    expect(scan(`see D:/${USERS}/other/notes`)).toContain('user folder path');
    expect(scan(`cd /${'ho' + 'me'}/other/src`)).toContain('user folder path');
    expect(scan(`write to ${mail('person', 'company.io')}`)).toContain('email address');
    expect(scan(`key ${'sk-' + 'ant-'}abcdefghijklmnopqrstu`)).toContain('secret');
  });

  it('lets example.com addresses and repo-relative paths through', () => {
    expect(scan('mail a@example.com about ../swash/docs')).toEqual([]);
  });

  it('matches private terms as whole words, ignoring case', () => {
    expect(scan('built for vesta')).toEqual(['private term']);
    expect(scan('worked at ACME CORP.')).toEqual(['private term']);
    expect(scan('a vestibule light')).toEqual([]);
    expect(scan('acme corporation')).toEqual([]);
  });

  it('ignores terms shorter than three characters, comments and blank lines', () => {
    expect(parseTerms('# list\n\nab\n  Vesta  \n')).toEqual(['ab', 'Vesta']);
    expect(makeScanner({ privateTerms: ['ab'] })('ab cd')).toEqual([]);
  });

  it('reports added lines of a diff with file and line, never the text', () => {
    const diff = [
      '+++ b/docs/a.md',
      '@@ -0,0 +3,2 @@',
      '+fine',
      `+mail ${mail('person', 'company.io')}`,
      `-${mail('person', 'old.io')}`,
    ].join('\n');
    expect(scanDiff(diff, scan)).toEqual([{ kind: 'email address', where: 'docs/a.md', line: 4 }]);
  });
});

// Card known-bugs-after-0-1-1: a hunk's line counts say what is content, so content is never taken for a header.
describe('the added lines of a diff', () => {
  const scan = makeScanner({});
  const address = mail('person', 'company.io');
  const found = (where: string, line: number) => ({ kind: 'email address', where, line });

  it('are read whatever they start with, and the next file is still found', () => {
    const { dir } = repoWith([{ 'a.txt': '-- old\nkeep\n', 'b.txt': 'b\n' }]);
    writeFileSync(path.join(dir, 'a.txt'), `++ ${address}\n-- ${address}\nkeep\n++ b/other.txt\n`);
    writeFileSync(path.join(dir, 'b.txt'), `b\n${address}`);
    const diff = execFileSync('git', ['diff', '--no-color', '-U0'], { cwd: dir, encoding: 'utf8' });
    expect(scanDiff(diff, scan)).toEqual([found('a.txt', 1), found('a.txt', 2), found('b.txt', 2)]);
  });

  // Git can print a hunk count that has wrapped below zero on a merge that deletes a file (seen in git 2.55).
  it('are read from a merge that deletes a file, whatever its hunk counts say', () => {
    const { dir } = repoWith([{ 'a.txt': 'e\nb\nd\n', 'b.txt': 'k\n' }]);
    const git = (...args: string[]) =>
      execFileSync(
        'git',
        [
          '-c',
          'user.name=t',
          '-c',
          'user.email=t@example.com',
          '-c',
          'core.autocrlf=false',
          ...args,
        ],
        { cwd: dir, encoding: 'utf8', stdio: 'pipe' },
      );
    const commit = (files: Record<string, string>) => {
      for (const [name, text] of Object.entries(files)) writeFileSync(path.join(dir, name), text);
      git('add', '.');
      git('commit', '-q', '--no-gpg-sign', '-m', 'step');
    };
    git('checkout', '-q', '-b', 'first');
    git('checkout', '-q', '-b', 'other');
    commit({ 'a.txt': 'e\ne\nb\nd\n', 'b.txt': 'k\no\n' });
    git('checkout', '-q', 'first');
    commit({ 'a.txt': 'e\ne1\nb\nc1\nd\n', 'b.txt': 'm\nk\n' });
    // The two sides conflict, which the next lines settle, so the merge command itself fails.
    spawnSync('git', ['merge', '-q', '--no-commit', 'other'], { cwd: dir });
    git('rm', '-qf', 'a.txt');
    commit({ 'b.txt': `m\nk\no\n${address}\n` });
    const diff = git('show', '--format=', '--no-color', '-U0', 'HEAD');
    expect(scanDiff(diff, scan)).toEqual([found('b.txt', 4)]);
  });

  it('are read from a merge, whichever parent they are new to', () => {
    const diff = [
      'diff --cc a.txt',
      '--- a/a.txt',
      '+++ b/a.txt',
      '@@@ -1,1 -1,1 +1,3 @@@',
      '- ours',
      ' -theirs',
      `++++ ${address}`,
      ` +${address}`,
      `+ ${address}`,
      '@@@ -9,0 -9,0 +11 @@@',
      `++${address}`,
    ].join('\n');
    expect(scanDiff(diff, scan)).toEqual([1, 2, 3, 11].map((line) => found('a.txt', line)));
  });
});

// The one allowed line: the copyright line of the test font's license, beside the font.
const LICENSE = 'packages/surfaces/test/fixtures/seedkeep/design/fonts/alfa-latin-LICENSE.txt';
const NOTICE = `Copyright 2016 The Alfa Slab One Project Authors (http://www.jmsole.cl | ${mail('info', 'jmsole.cl')}), with Reserved Font Name "Alfa Slab".`;

describe("the font license's copyright line", () => {
  const scan = makeScanner({});

  it('is allowed in its own file and nowhere else, and only as it stands', () => {
    expect(scanText(`${NOTICE}\r\nmore\n`, LICENSE, scan)).toEqual([]);
    expect(scanText(NOTICE, 'docs/a.md', scan)).toHaveLength(1);
    expect(scanText(NOTICE, 'commit message', scan)).toHaveLength(1);
    expect(scanText(`${NOTICE} x`, LICENSE, scan)).toHaveLength(1);
    expect(scanText(`mail ${mail('person', 'company.io')}`, LICENSE, scan)).toHaveLength(1);
    const diff = (file: string) => [`+++ b/${file}`, '@@ -0,0 +1 @@', `+${NOTICE}`].join('\n');
    expect(scanDiff(diff(LICENSE), scan)).toEqual([]);
    expect(scanDiff(diff('docs/a.md'), scan)).toHaveLength(1);
  });

  it('still refuses a private term on that line', () => {
    expect(scanText(NOTICE, LICENSE, makeScanner({ privateTerms: ['Alfa Slab'] }))).toEqual([
      { kind: 'private term', where: LICENSE, line: 1 },
    ]);
  });

  // The hooks, `npm run scan` and `npm run scan:history`, as git would run them.
  const statusOf = (dir: string, ...args: string[]) =>
    spawnSync(
      process.execPath,
      [path.resolve(import.meta.dirname, '../private-scan.mjs'), ...args],
      {
        cwd: dir,
        encoding: 'utf8',
        env: { ...process.env, SWASH_PRIVATE_TERMS: path.join(dir, 'no-such-terms.txt') },
      },
    ).status;
  const scans = (dir: string) => [
    statusOf(dir, '--staged'),
    statusOf(dir, '--push', 'HEAD', '0'.repeat(40)),
    statusOf(dir, '--all'),
  ];
  const stage = (dir: string, file: string) => {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), `${NOTICE}\n`);
    execFileSync('git', ['add', file], { cwd: dir });
  };

  it('passes the staged, push, whole-repo and history scans in its own file', () => {
    const added = repoWith([{ 'a.txt': 'a\n' }]);
    stage(added.dir, LICENSE);
    expect(statusOf(added.dir, '--staged')).toBe(0);
    const { dir } = repoWith([{ [LICENSE]: `${NOTICE}\n` }]);
    expect(scans(dir)).toEqual([0, 0, 0]);
    expect(scanHistory(dir, scan)).toEqual([]);
  });

  it('is refused by each of them in another file, even a copy of the same file', () => {
    const text = `${NOTICE}\nLicense.\n`;
    const { dir } = repoWith([{ [LICENSE]: text }, { 'copy.txt': text }]);
    stage(dir, 'staged.txt');
    expect(scans(dir)).toEqual([1, 1, 1]);
    expect(scanHistory(dir, scan).map((f: { where: string }) => f.where)).toEqual(['copy.txt']);
  });
});

describe('commit message header', () => {
  it('accepts conventional headers', () => {
    for (const header of [
      'feat: add a tool',
      'fix(api)!: refuse bad tokens',
      'spike(object-model): gate',
      'chore: x\n\nbody',
    ]) {
      expect(checkCommitHeader(header)).toBeNull();
    }
  });

  it("accepts git's own merge, revert and fixup messages", () => {
    for (const header of ["Merge branch 'chore/x'", 'Revert "feat: x"', 'fixup! feat: x']) {
      expect(checkCommitHeader(header)).toBeNull();
    }
  });

  it('refuses other headers, with the reason', () => {
    expect(checkCommitHeader('added stuff')).toMatch(/type/);
    expect(checkCommitHeader('Feat: capitalised type')).toMatch(/type/);
    expect(checkCommitHeader('feat:no space')).toMatch(/type/);
    expect(checkCommitHeader(`feat: ${'x'.repeat(100)}`)).toMatch(/100/);
    expect(checkCommitHeader('# only a comment\n')).toMatch(/empty/);
  });
});
