// From ../prism tests/support/projects.ts at e84c223, with projects in the system temp folder, Prism's samples as
// this module's fixtures, and the board and the check run through their tools' public `run`, as a front door
// runs them.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkTool, type Verdict } from '@swash/checks';
import { projectTool } from '@swash/system';
import { chromium, type Browser } from 'playwright-core';
import { afterAll } from 'vitest';
import { boardTool, type BoardResult } from '../src';

export const REPO = path.resolve(import.meta.dirname, '../../..');
const FIXTURES = path.join(import.meta.dirname, 'fixtures');
const made: string[] = [];

afterAll(() => {
  for (const folder of made.splice(0))
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** A throwaway project folder holding `files`. */
export function makeProject(files: Record<string, string> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-surfaces-'));
  made.push(root);
  writeFiles(root, files);
  return root;
}

/** Writes files under a folder, making it and its subfolders as needed. */
export function writeFiles(root: string, files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
}

/** A throwaway copy of one of Prism's sample projects (test/fixtures), without its board. */
export function copySample(name: 'app-settings' | 'web-landing' | 'seedkeep'): string {
  const root = makeProject();
  cpSync(path.join(FIXTURES, name), root, { recursive: true });
  return root;
}

export const read = (root: string, file: string): string =>
  readFileSync(path.join(root, file), 'utf8');

/** The board tool, run in `root` as the local server runs it. */
export async function writeBoard(root: string): Promise<BoardResult> {
  return (await boardTool.run({}, root)) as BoardResult;
}

/** The checks module's check of the whole project, run in `root`, every finding and file on its own. */
export async function checkProject(root: string): Promise<Verdict> {
  return (await checkTool().run({ detail: 'all' }, root)) as Verdict;
}

/** The browser Playwright ships if it was downloaded, else an installed Edge or Chrome. */
export async function launch(): Promise<Browser> {
  for (const channel of [undefined, 'msedge', 'chrome']) {
    try {
      return await chromium.launch(channel ? { channel } : {});
    } catch {
      // Try the next browser.
    }
  }
  throw new Error('No browser could be started; install Microsoft Edge or Google Chrome.');
}

/** Projects the CSS, then writes the board, as a person does before opening the pages: the pages link the CSS. */
export async function projectAndWriteBoard(root: string): Promise<void> {
  await projectTool.run({}, root);
  await writeBoard(root);
}

/** A sample project with its CSS projected and its board written. */
export async function sampleWithBoard(
  name: 'app-settings' | 'web-landing' | 'seedkeep',
): Promise<string> {
  const root = copySample(name);
  await projectAndWriteBoard(root);
  return root;
}
