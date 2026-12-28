import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(
  path.join(REPO, 'specs/features/refuse-a-missing-export-input.feature'),
);
const script = (name: string) => path.join(REPO, 'plugin/scripts', name);

let scratch: string;
beforeAll(() => {
  scratch = mkdtempSync(path.join(os.tmpdir(), 'swash-missing-input-'));
});
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const run = (args: string[]) => spawnSync('node', args, { encoding: 'utf8' });

describeFeature(feature, ({ Scenario }) => {
  Scenario('refuses-a-deck-file-that-does-not-exist', ({ Given, When, Then }) => {
    let deck: string;
    let result: ReturnType<typeof run>;
    Given('a path to a deck file that does not exist', () => {
      deck = path.join(scratch, 'no-such-deck.html');
    });
    When('the deck is exported', () => {
      result = run([script('export-deck.mjs'), deck, path.join(scratch, 'deck.pdf')]);
    });
    Then(
      'it says the file was not found, exits with an error, and writes no PDF or PowerPoint file',
      () => {
        expect(result.status).toBe(1);
        expect(result.stderr).toContain(`No such file: ${deck}`);
        expect(readdirSync(scratch)).toEqual([]);
      },
    );
  });

  Scenario('writes-nothing-when-an-export-input-is-missing', ({ Given, When, Then }) => {
    const missing = () => path.join(scratch, 'missing');
    const runs: { name: string; input: string; result?: ReturnType<typeof run> }[] = [];
    Given('each export script and an input path that does not exist', () => {
      for (const [name, file] of [
        ['export-deck.mjs', 'deck.html'],
        ['export-image.mjs', 'page.html'],
        ['export-publication.mjs', 'book.html'],
        ['figure-pdf.mjs', 'figure.svg'],
      ])
        runs.push({ name, input: path.join(missing(), file) });
    });
    When('it runs', () => {
      for (const one of runs) {
        const extra = one.name === 'export-deck.mjs' ? [path.join(scratch, 'out.pdf')] : [];
        one.result = run([script(one.name), one.input, ...extra]);
      }
    });
    Then('it names the missing file and leaves no output file', () => {
      for (const { name, input, result } of runs) {
        expect(result?.status, name).toBe(1);
        expect(result?.stderr, name).toContain(`No such file: ${input}`);
      }
      expect(readdirSync(scratch)).toEqual([]);
      expect(existsSync(missing())).toBe(false);
    });
  });
});

// A folder exists, so a check for existence alone lets it through and the browser prints its listing.
describe('a folder given where an export input belongs', () => {
  it.each([
    ['export-deck.mjs', 'deck.html'],
    ['export-image.mjs', 'page.html'],
    ['export-publication.mjs', 'book.html'],
    ['figure-pdf.mjs', 'figure.svg'],
  ])('%s refuses it and writes nothing', (name, folder) => {
    const work = mkdtempSync(path.join(scratch, 'folder-'));
    const input = path.join(work, folder);
    mkdirSync(input);
    const extra = name === 'export-deck.mjs' ? [path.join(work, 'out.pdf')] : [];
    const result = run([script(name), input, ...extra]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`No such file: ${input}`);
    expect(readdirSync(work)).toEqual([folder]);
    rmSync(work, { recursive: true });
  });
});
