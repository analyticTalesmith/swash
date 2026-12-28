// Repositories and folders a test makes in the system's temporary folder, removed when its file ends.

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';

const made: string[] = [];
afterAll(() => made.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

export function throwawayFolder(name: string) {
  const dir = mkdtempSync(path.join(tmpdir(), `${name}-`));
  made.push(dir);
  return dir;
}

// A throwaway repository with one commit per step: { path: text | null } writes or deletes files.
export function repoWith(steps: Record<string, string | null>[]) {
  const dir = throwawayFolder('repo');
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
  git('init', '-q');
  const commits = steps.map((files, i) => {
    for (const [name, text] of Object.entries(files)) {
      if (text === null) git('rm', '-q', name);
      else {
        mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
        writeFileSync(path.join(dir, name), text);
        git('add', name);
      }
    }
    git('commit', '-q', '-m', `step ${i + 1}`);
    return git('rev-parse', 'HEAD');
  });
  return { dir, commits };
}
