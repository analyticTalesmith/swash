// The formats are a contract (C1): each reference's own example goes through the check, so a validator that
// changes without its reference turns this red.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { checkTool, type Verdict } from '@swash/checks';
import { afterAll, expect } from 'vitest';

const REPO = path.resolve(import.meta.dirname, '../../..');
const SKILLS = path.join(REPO, 'plugin/skills');
const feature = await loadFeature(path.join(REPO, 'specs/features/write-design-formats.feature'));
// The format the check gives each file, by the folder the reference's example goes in.
const FORMATS: Record<string, string> = {
  components: 'component-entry',
  contracts: 'interface-contract',
  flows: 'user-flow',
  feedback: 'feedback',
};
// An example is a fenced block after a line that ends with its path in the project.
const EXAMPLE = /`(design\/(\w+)\/[^`/]+\.md)`:\n\n```markdown\n([\s\S]*?\n)```/g;

let root = '';
afterAll(() => {
  if (root) rmSync(root, { recursive: true, force: true });
});

describeFeature(feature, ({ Scenario }) => {
  Scenario('accepts-the-example-each-format-reference-gives', ({ Given, When, Then }) => {
    const examples: { file: string; folder: string; text: string }[] = [];
    let verdict: Verdict;
    Given('the example in each shipped format reference', () => {
      const references = readdirSync(SKILLS, { recursive: true, encoding: 'utf8' }).filter(
        (file) => path.basename(file) === 'formats.md',
      );
      for (const reference of references) {
        const text = readFileSync(path.join(SKILLS, reference), 'utf8').replace(/\r\n/g, '\n');
        for (const [, file = '', folder = '', example = ''] of text.matchAll(EXAMPLE))
          examples.push({ file, folder, text: example });
      }
      expect(examples.map((example) => example.folder).sort()).toEqual(Object.keys(FORMATS).sort());
    });
    When('the design folder holding it is checked', async () => {
      root = mkdtempSync(path.join(tmpdir(), 'swash-formats-'));
      const files = [...examples, { file: 'design/swash.json', text: '{}' }];
      for (const { file, text } of files) {
        mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        writeFileSync(path.join(root, file), text);
      }
      // A file that breaks its format makes the check throw, naming the file and the field.
      const tool = checkTool();
      verdict = (await tool.run(tool.input.parse({ detail: 'all' }), root)) as Verdict;
    });
    Then('the check reports no format finding for it', () => {
      for (const { file, folder } of examples)
        expect(verdict.coverage.read).toContainEqual({ file, format: FORMATS[folder] });
    });
  });
});
