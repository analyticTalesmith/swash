import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error: plain ESM tool without type declarations
import { scanHistory, textOf } from '../history-scan/lib.mjs';
// @ts-expect-error: plain ESM tool without type declarations
import { makeScanner } from '../private-scan/lib.mjs';

// Joined at run time, so this file never holds text the repo's own scans refuse.
const KEY = 'gh' + 'p_' + 'abcdefghijklmnopqrstuvwxyz0123456789';
const scan = makeScanner({ privateTerms: ['Vesta'] });

const dirs: string[] = [];
afterAll(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

function repo() {
  const dir = mkdtempSync(path.join(tmpdir(), 'history-scan-unit-'));
  dirs.push(dir);
  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=t',
        '-c',
        'user.email=t@example.com',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.autocrlf=false',
        ...args,
      ],
      { cwd: dir, encoding: 'utf8' },
    ).trim();
  git('init', '-q', '-b', 'main');
  const write = (name: string, data: string | Buffer) => {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), data);
  };
  const commit = (message: string) => {
    git('add', '-A');
    git('commit', '-q', '-m', message);
    return git('rev-parse', 'HEAD');
  };
  return { dir, git, write, commit };
}

describe('history scan', () => {
  it('finds a secret in the very first commit', () => {
    const r = repo();
    r.write('first.env', `T=${KEY}\n`);
    const first = r.commit('first');
    expect(scanHistory(r.dir, scan).map((f: { commit: string }) => f.commit)).toContain(first);
  });

  it('finds a secret that only a merge commit added', () => {
    const r = repo();
    r.write('a.txt', 'a\n');
    r.commit('first');
    r.git('checkout', '-q', '-b', 'side');
    r.write('b.txt', 'b\n');
    r.commit('side');
    r.git('checkout', '-q', 'main');
    r.write('c.txt', 'c\n');
    r.commit('main');
    r.git('merge', '--no-commit', '--no-ff', 'side');
    r.write('merged.env', `T=${KEY}\n`);
    const merge = r.commit('merge');
    const found = scanHistory(r.dir, scan);
    expect(found.map((f: { commit: string; where: string }) => [f.commit, f.where])).toContainEqual(
      [merge, 'merged.env'],
    );
  });

  it('finds a secret in a UTF-16 file and in a file with a stray NUL', () => {
    const r = repo();
    r.write(
      'utf16.txt',
      Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(`T=${KEY}\n`, 'utf16le')]),
    );
    r.write('stray.txt', Buffer.from(`x\0\nT=${KEY}\n`));
    r.commit('files');
    const where = scanHistory(r.dir, scan).map((f: { where: string }) => f.where);
    expect(where).toContain('utf16.txt');
    expect(where).toContain('stray.txt');
    expect(textOf(Buffer.from([0xfe, 0xff, 0, 0x41]))).toBe('A');
  });

  it('finds a private term in a file and in a commit message, naming where', () => {
    const r = repo();
    r.write('notes.md', 'built for vesta\n');
    r.commit('about Vesta');
    const found = scanHistory(r.dir, scan);
    expect(found.map((f: { kind: string; where: string }) => [f.kind, f.where]).sort()).toEqual([
      ['private term', 'commit message'],
      ['private term', 'notes.md'],
    ]);
  });

  it('finds a private term in a branch name', () => {
    const r = repo();
    r.write('a.txt', 'a\n');
    r.commit('first');
    r.git('branch', 'for-vesta');
    expect(scanHistory(r.dir, scan).map((f: { where: string }) => f.where)).toEqual(['ref name']);
  });
});
