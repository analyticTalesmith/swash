// Steps adapted from ../prism tests/features/apply-proposal.test.ts at e84c223: apply, project, generate and
// context run through the tools' public run, with a fixed clock, and the command line and server scenarios run
// the built local server. Prism's tests of a hand-made generated file and a loosened rule layer are rows of the
// refusal outline here.
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { applyProposal, DecisionNote, openProject, parseFrontMatter } from '@swash/design';
import { expect, test } from 'vitest';
import { applyTool, contextTool, generateTool, type context } from '../../src';
import {
  callServer,
  checkAt,
  makeProject,
  projectAt,
  REPO,
  run,
  runCli,
  writeFiles,
} from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/apply-proposal.feature'));
const token = (n: number) =>
  JSON.stringify({
    color: { primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [0, n, n] } } },
  });
const note = {
  id: 'teal-primary',
  decision: 'Choose teal.',
  reasonType: 'preference',
  why: 'It fits.',
};
const apply = applyTool(() => new Date(2026, 11, 3, 12));
type ApplyAnswer = {
  written: string[];
  left: string[];
  note: string;
};
async function snapshot(root: string, folder = 'design'): Promise<Record<string, string>> {
  const files = await openProject(root);
  const listed = await files.list([folder]);
  return Object.fromEntries(
    listed
      .filter((x) => folder !== 'design' || !x.file.startsWith('design/work/'))
      .map((x) => [x.file, readFileSync(path.join(root, x.file)).toString('base64')] as const),
  );
}

describeFeature(feature, ({ Background, Scenario, ScenarioOutline }) => {
  let root = '',
    error: unknown,
    answer: ApplyAnswer,
    before: Record<string, string>,
    work: Record<string, string>;
  const attempt = async (proposal: string, n: unknown = note) => {
    try {
      answer = await run<ApplyAnswer>(apply, { proposal, note: n }, root);
      error = undefined;
    } catch (e) {
      error = e;
    }
  };
  Background(({ Given, And }) => {
    Given('a project with a colour token file and its projected tokens', async () => {
      root = makeProject({ 'design/swash.json': '{}', 'design/tokens/color.json': token(0.2) });
      await projectAt(root);
    });
    And(
      'a proposal "colour-0" holding "tokens/color.json" with a new primary colour, "tokens/themes/dark/color.json" with its dark value, and "index.html" at its top level',
      () => {
        writeFiles(root, {
          'design/work/colour-0/tokens/color.json': token(0.5),
          'design/work/colour-0/index.html': '<p>proposal</p>',
          'design/work/colour-0/tokens/themes/dark/color.json': token(0.1),
        });
      },
    );
  });
  Scenario('applies-the-proposal-with-a-decision-note', ({ When, Then, And }) => {
    When(
      '"colour-0" is applied with the note "teal-primary" on the clock\'s date 2026-12-03',
      async () => {
        work = await snapshot(root, 'design/work/colour-0');
        await attempt('colour-0');
        expect(error).toBeUndefined();
      },
    );
    Then(
      '"design/tokens/color.json" holds the proposal\'s tokens and "design/tokens/themes/dark/color.json" its dark value',
      () => {
        expect(readFileSync(path.join(root, 'design/tokens/color.json'), 'utf8')).toBe(token(0.5));
        expect(readFileSync(path.join(root, 'design/tokens/themes/dark/color.json'), 'utf8')).toBe(
          token(0.1),
        );
      },
    );
    And(
      '"design/decisions/teal-primary.md" is a valid decision note dated 2026-12-03 whose files are "design/tokens/color.json" and "design/tokens/themes/dark/color.json"',
      () => {
        const parsed = parseFrontMatter(
          readFileSync(path.join(root, answer.note), 'utf8'),
          'teal-primary',
        );
        expect('data' in parsed).toBe(true);
        if ('data' in parsed)
          expect(DecisionNote.parse(parsed.data)).toMatchObject({
            date: '2026-12-03',
            files: ['design/tokens/color.json', 'design/tokens/themes/dark/color.json'],
          });
      },
    );
    And('the answer lists "design/work/colour-0/index.html" as left', () => {
      expect(answer.left).toEqual(['design/work/colour-0/index.html']);
    });
    And('the proposal folder is unchanged', async () => {
      expect(await snapshot(root, 'design/work/colour-0')).toEqual(work);
    });
    And('the project then checks with no "generated-files-current" finding', async () => {
      const found = await run<Awaited<ReturnType<typeof context>>>(
        contextTool,
        { job: 'primary', limit: 5 },
        root,
      );
      expect(found.tokens.find((t) => t.path === 'color.primary')?.decisions).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: 'teal-primary', why: 'It fits.' })]),
      );
      const verdict = await checkAt(root);
      expect(verdict.findings.filter((f) => f.ruleId === 'generated-files-current')).toEqual([]);
    });
  });
  ScenarioOutline('refuses-and-writes-nothing', ({ Given, When, Then, And }, variables) => {
    const v = variables as Record<string, string>;
    Given('<situation>', () => {
      const s = v.situation;
      if (s === 'a proposal "notes" holding only "readme.md"')
        writeFiles(root, { 'design/work/notes/readme.md': 'notes' });
      if (s === "the proposal's colour file already in design/tokens/")
        writeFiles(root, {
          'design/tokens/color.json': token(0.5),
          'design/tokens/themes/dark/color.json': token(0.1),
        });
      if (s === 'a decision note "teal-primary" already')
        writeFiles(root, { 'design/decisions/teal-primary.md': 'already' });
      if (s === 'a proposal "bad" holding "tokens/color.json" that is not JSON')
        writeFiles(root, { 'design/work/bad/tokens/color.json': 'bad' });
      if (s === 'a proposal "deep" holding "tokens/old/color.json"')
        writeFiles(root, { 'design/work/deep/tokens/old/color.json': '{}' });
      if (s === 'a proposal "css" holding "components/button.css"')
        writeFiles(root, { 'design/work/css/components/button.css': 'button {}' });
      if (s === 'a proposal "cased" holding "components/Button.html"')
        writeFiles(root, { 'design/work/cased/components/Button.html': '<button></button>' });
      if (s === 'a hand-written "design/css/index.css"')
        writeFiles(root, { 'design/css/index.css': 'hand made' });
      if (s === 'a proposal "rules-0" whose rule layer loosens a floor')
        writeFiles(root, {
          'design/work/rules-0/rules/text-size-relative.yaml':
            'id: text-size-relative\nparams:\n  minimumRem: 0.1\n',
        });
    });
    When('"<proposal>" is applied with the note "teal-primary"', async () => {
      before = await snapshot(root);
      await attempt(v.proposal ?? '');
    });
    Then('it fails with "<message>"', () => {
      expect(error).toBeDefined();
      expect(String(error)).toContain(v.message);
    });
    And('nothing under design/ outside work/ has changed', async () => {
      expect(await snapshot(root)).toEqual(before);
    });
  });
  Scenario('an-entry-and-its-sample-are-applied-together', ({ Given, When, Then }) => {
    const entry = '---\nid: button\n---\n\nActions.\n';
    const sample = '<button>Save</button>\n';
    Given("a proposal with a component's entry and its sample", () => {
      writeFiles(root, {
        'design/work/parts/components/button.md': entry,
        'design/work/parts/components/button.html': sample,
      });
    });
    When('it is applied', async () => {
      await attempt('parts');
      expect(error).toBeUndefined();
    });
    Then('both are in design/ and the decision note names both', () => {
      const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
      expect(read('design/components/button.md')).toBe(entry);
      expect(read('design/components/button.html')).toBe(sample);
      const both = ['design/components/button.html', 'design/components/button.md'];
      expect(answer.written).toEqual(both);
      const parsed = parseFrontMatter(read(answer.note), 'teal-primary');
      expect('data' in parsed && DecisionNote.parse(parsed.data).files).toEqual(both);
    });
  });

  Scenario('names-a-wrong-note-field', ({ When, Then, And }) => {
    When('"colour-0" is applied with a note whose reasonType is "hunch"', async () => {
      before = await snapshot(root);
      await attempt('colour-0', { ...note, reasonType: 'hunch' });
    });
    Then('it fails naming "note.reasonType"', () => {
      expect(String(error)).toContain('note.reasonType');
    });
    And('nothing under design/ outside work/ has changed', async () => {
      expect(await snapshot(root)).toEqual(before);
    });
  });
  Scenario('writes-generator-output-as-a-proposal-apply-takes', ({ When, Then, And }) => {
    When('the colour generator runs with write for that project', async () => {
      rmSync(path.join(root, 'design/work/colour-0'), { recursive: true });
      await run(
        generateTool,
        { generator: 'colour', input: { brand: '#0e8f8f', scheme: 'triadic' }, write: true },
        root,
      );
    });
    Then(
      '"design/work/colour-0/tokens/color.json" and "design/work/colour-0/tokens/themes/dark/color.json" are written',
      () => {
        expect(
          readFileSync(path.join(root, 'design/work/colour-0/tokens/color.json'), 'utf8'),
        ).toContain('color');
        expect(
          readFileSync(
            path.join(root, 'design/work/colour-0/tokens/themes/dark/color.json'),
            'utf8',
          ),
        ).toContain('color');
      },
    );
    And(
      'applying "colour-0" writes "design/tokens/color.json" and "design/tokens/themes/dark/color.json"',
      async () => {
        await attempt('colour-0');
        expect(error).toBeUndefined();
        expect(answer.written).toEqual([
          'design/tokens/color.json',
          'design/tokens/themes/dark/color.json',
        ]);
      },
    );
  });
  Scenario('applies-from-the-command-line', ({ When, Then }) => {
    let output = { status: 0 as number | null, stdout: '' };
    When(
      '"swash-local apply --input <json>" runs in the project with the proposal "colour-0" and a note',
      () => {
        output = runCli(root, ['apply', '--input', JSON.stringify({ proposal: 'colour-0', note })]);
      },
    );
    Then(
      'it exits with 0 and prints "design/tokens/color.json", "design/decisions/teal-primary.md" and "design/css/color.css"',
      () => {
        expect(output.status).toBe(0);
        expect(JSON.parse(output.stdout)).toMatchObject({
          written: ['design/tokens/color.json', 'design/tokens/themes/dark/color.json'],
          note: 'design/decisions/teal-primary.md',
          projected: { written: expect.arrayContaining(['design/css/color.css']) },
        });
      },
    );
  });
  Scenario('applies-through-the-servers-apply-tool', ({ Given, When, Then }) => {
    let content: unknown;
    Given('the built local server started in the project', () => {});
    When('a client calls "apply" with the proposal "colour-0" and a note', async () => {
      content = (await callServer(root, 'apply', { proposal: 'colour-0', note })).structuredContent;
    });
    Then(
      'the result\'s written list is "design/tokens/color.json" and "design/tokens/themes/dark/color.json"',
      () => {
        expect((content as ApplyAnswer).written).toEqual([
          'design/tokens/color.json',
          'design/tokens/themes/dark/color.json',
        ]);
      },
    );
  });
});

// apply writes through @swash/design's applyProposal; a failed write must leave design/ as it was.
test('restores every file when the second write fails', async () => {
  const root = makeProject({ 'design/a': 'before a', 'design/b': 'before b' });
  const files = await openProject(root);
  let writes = 0;
  const failing = {
    ...files,
    writeDesign: async (file: string, text: string) => {
      if (++writes === 2) throw new Error('write failed');
      await files.writeDesign?.(file, text);
    },
  };
  const before = await snapshot(root);
  await expect(
    applyProposal(
      failing,
      new Map([
        ['design/a', 'after a'],
        ['design/b', 'after b'],
      ]),
    ),
  ).rejects.toThrow('write failed');
  expect(await snapshot(root)).toEqual(before);
});
