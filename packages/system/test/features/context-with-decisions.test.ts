// Steps adapted from ../prism tests/features/context-with-decisions.test.ts at e84c223: context runs through the
// tool's public run, and the command line and server scenarios run the built local server.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { DesignError, DesignFolderError } from '@swash/design';
import { expect } from 'vitest';
import { context, contextTool } from '../../src';
import { callServer, failure, makeProject, REPO, run, runCli, writeFiles } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/context-with-decisions.feature'));

const BUTTON_FILE = 'design/components/button.md';
const oklch = (l: number, c: number, h: number) => ({ colorSpace: 'oklch', components: [l, c, h] });

interface Entry {
  front: Record<string, string>;
  useFor?: string;
  doNotUseFor?: string;
}

function entry({ front, useFor, doNotUseFor }: Entry): string {
  const lines = ['---', ...Object.entries(front).map(([key, value]) => `${key}: ${value}`), '---'];
  if (useFor !== undefined) lines.push('', '## Use it for', '', useFor);
  if (doNotUseFor !== undefined) lines.push('', '## Do not use it for', '', doNotUseFor);
  return `${lines.join('\n')}\n`;
}

const BUTTON: Entry = {
  front: {
    id: 'button',
    aliases: '[action button]',
    code: 'src/components/ui/button.tsx',
    export: 'Button',
    variants: '[primary, ghost]',
    states: '[default, hover, focus-visible, disabled]',
    tokens: '[color.action.*, radius.control]',
    contracts: '[button]',
  },
  useFor: 'Actions that change state, confirm a choice or move the user forward.',
  doNotUseFor: 'Navigation to another page; use a link.',
};

function note(id: string, date: string, files: string[]): string {
  return [
    '---',
    `id: ${id}`,
    `date: ${date}`,
    `decision: Decided ${id}.`,
    'reasonType: preference',
    'considered: []',
    `files: [${files.map((f) => JSON.stringify(f)).join(', ')}]`,
    '---',
    '',
    `Because of ${id}.`,
    '',
  ].join('\n');
}

function fixture(button: Entry = BUTTON): Record<string, string> {
  return {
    'design/swash.json': JSON.stringify({ orgPrefix: 'acme' }),
    [BUTTON_FILE]: entry(button),
    'design/components/link.md': entry({
      front: { id: 'link', code: 'src/components/ui/link.tsx', states: '[default, hover]' },
      useFor: 'Navigation to another page or section.',
      doNotUseFor: 'Actions that change data; use a button.',
    }),
    'design/components/dialog.md': entry({
      front: { id: 'dialog', aliases: '[modal, confirm action]', states: '[open, closed]' },
      useFor:
        'Asking people to confirm before deleting something or any step that cannot be undone.',
      doNotUseFor: 'Messages that need no answer.',
    }),
    'design/contracts/button.md': `---\nid: button\n---\n## States\n| State | Trigger | Shows | Actions | Exit |\n| --- | --- | --- | --- | --- |\n| default | load | button | press | done |\n| hover | point | button | press | done |\n| focus-visible | focus | button | press | done |\n| disabled | unavailable | button | wait | done |\n## Keyboard and focus\nTab.\n## Announcements\nReady.\n## Failure and recovery\nRetry.\n`,
    'design/tokens/color.json': JSON.stringify({
      color: {
        $type: 'color',
        teal: { '600': { $value: oklch(0.55, 0.11, 195) } },
        action: {
          primary: { $value: '{color.teal.600}' },
          hover: { $value: oklch(0.5, 0.11, 195) },
        },
        text: {
          muted: {
            $value: oklch(0.45, 0.02, 250),
            $description: 'Secondary text on cards and panels.',
          },
        },
        surface: { card: { $value: oklch(0.98, 0, 0) } },
      },
    }),
    'design/tokens/radius.json': JSON.stringify({
      radius: { control: { $type: 'dimension', $value: { value: 0.5, unit: 'rem' } } },
    }),
    'design/decisions/spacing-scale.md': note('spacing-scale', '2026-11-01', [
      'design/tokens/space.json',
    ]),
  };
}

type ContextAnswer = Awaited<ReturnType<typeof context>>;
const ask = (root: string, input: Record<string, unknown>) =>
  run<ContextAnswer>(contextTool, input, root);

function first<T>(list: readonly T[]): T {
  const item = list[0];
  if (item === undefined) throw new Error('the list is empty');
  return item;
}

function byId(answer: ContextAnswer, id: string) {
  const found = answer.components.find((c) => c.id === id);
  if (found === undefined) throw new Error(`no component ${id}`);
  return found;
}

describeFeature(feature, ({ Background, Scenario, ScenarioOutline, Rule }) => {
  let root = '';
  let answer: ContextAnswer;
  let error: unknown;

  Background(({ Given }) => {
    Given(
      'a project with the org prefix "acme", the components "button", "link" and "dialog", colour and radius tokens, and decision notes',
      () => {
        root = makeProject(fixture());
      },
    );
  });

  Scenario(
    'answers-by-id-with-the-component-its-states-tokens-and-decisions',
    ({ When, Then, And }) => {
      When('context is asked for the id "button"', async () => {
        answer = await ask(root, { id: 'button' });
      });
      Then(
        'the answer holds one component, "button", with its code file, export, variants and states',
        () => {
          expect(answer.components.map((c) => c.id)).toEqual(['button']);
          expect(first(answer.components)).toMatchObject({
            id: 'button',
            file: BUTTON_FILE,
            aliases: ['action button'],
            code: 'src/components/ui/button.tsx',
            export: 'Button',
            variants: ['primary', 'ghost'],
            states: ['default', 'hover', 'focus-visible', 'disabled'],
          });
        },
      );
      And('its "Use it for" and "Do not use it for" texts', () => {
        expect(first(answer.components).useFor).toBe(BUTTON.useFor);
        expect(first(answer.components).doNotUseFor).toBe(BUTTON.doNotUseFor);
      });
      And(
        'its tokens "color.action.primary", "color.action.hover" and "radius.control", in that order, with "--acme-color-action-primary" valued "var(--acme-color-teal-600)"',
        () => {
          const tokens = first(answer.components).tokens;
          expect(tokens.map((t) => t.path)).toEqual([
            'color.action.primary',
            'color.action.hover',
            'radius.control',
          ]);
          expect(first(tokens)).toEqual({
            path: 'color.action.primary',
            type: 'color',
            cssVariable: '--acme-color-action-primary',
            value: 'var(--acme-color-teal-600)',
          });
          expect(tokens[2]).toMatchObject({
            cssVariable: '--acme-radius-control',
            value: '0.5rem',
          });
        },
      );
      And('its contract "button" with the file "design/contracts/button.md"', () => {
        expect(first(answer.components).contracts).toEqual([
          {
            id: 'button',
            file: 'design/contracts/button.md',
            states: [
              {
                state: 'default',
                trigger: 'load',
                shows: 'button',
                actions: 'press',
                exit: 'done',
              },
              { state: 'hover', trigger: 'point', shows: 'button', actions: 'press', exit: 'done' },
              {
                state: 'focus-visible',
                trigger: 'focus',
                shows: 'button',
                actions: 'press',
                exit: 'done',
              },
              {
                state: 'disabled',
                trigger: 'unavailable',
                shows: 'button',
                actions: 'wait',
                exit: 'done',
              },
            ],
            keyboard: 'Tab.',
            announcements: 'Ready.',
            failure: 'Retry.',
          },
        ]);
      });
      And('no gaps and no tokens outside the component', () => {
        expect(first(answer.components).gaps).toEqual([]);
        expect(first(answer.components).decisions).toEqual([]);
        expect(answer.tokens).toEqual([]);
      });
    },
  );

  ScenarioOutline(
    'applies-a-decision-note-through-the-files-it-names',
    ({ Given, When, Then }, variables) => {
      const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
      Given('a decision note "<note>" whose files are "<files>"', () => {
        writeFiles(root, {
          [`design/decisions/${vars('note')}.md`]: note(vars('note'), '2026-11-20', [
            vars('files'),
          ]),
        });
      });
      When('context is asked for the id "button"', async () => {
        answer = await ask(root, { id: 'button' });
      });
      Then('the note "<note>" <applies>', () => {
        const ids = first(answer.components).decisions.map((d) => d.id);
        if (vars('applies') === 'applies') {
          expect(ids).toEqual([vars('note')]);
          expect(first(first(answer.components).decisions)).toEqual({
            id: vars('note'),
            file: `design/decisions/${vars('note')}.md`,
            date: '2026-11-20',
            decision: `Decided ${vars('note')}.`,
            reasonType: 'preference',
            why: `Because of ${vars('note')}.`,
          });
        } else expect(ids).toEqual([]);
      });
    },
  );

  Scenario('lists-the-notes-that-apply-newest-first', ({ Given, When, Then }) => {
    Given(
      'decision notes dated "2026-10-01" and "2026-11-01" that both name the button\'s code file',
      () => {
        writeFiles(root, {
          'design/decisions/aaa-older.md': note('aaa-older', '2026-10-01', [
            'src/components/ui/button.tsx',
          ]),
          'design/decisions/zzz-newer.md': note('zzz-newer', '2026-11-01', [
            'src/components/ui/button.tsx',
          ]),
        });
      },
    );
    When('context is asked for the id "button"', async () => {
      answer = await ask(root, { id: 'button' });
    });
    Then('the note dated "2026-11-01" comes first', () => {
      expect(first(answer.components).decisions.map((d) => d.id)).toEqual([
        'zzz-newer',
        'aaa-older',
      ]);
    });
  });

  const CHANGES: Record<string, Entry> = {
    'has no "Use it for" section': { ...BUTTON, useFor: undefined },
    'has an empty "Do not use it for" section': { ...BUTTON, doNotUseFor: '' },
    'has no code path': {
      ...BUTTON,
      front: Object.fromEntries(Object.entries(BUTTON.front).filter(([k]) => k !== 'code')),
    },
    'lists no states': { ...BUTTON, front: { ...BUTTON.front, states: '[]' } },
    'names the token pattern "color.brand.*"': {
      ...BUTTON,
      front: { ...BUTTON.front, tokens: '[color.action.*, radius.control, color.brand.*]' },
    },
    'names the contract "toggle"': {
      ...BUTTON,
      front: { ...BUTTON.front, contracts: '[button, toggle]' },
    },
    'has "Do not use it for" only inside a fenced code block': {
      ...BUTTON,
      useFor: 'Grouping actions.\n\n```md\n## Do not use it for\n\nNothing.\n```',
      doNotUseFor: undefined,
    },
  };

  ScenarioOutline(
    'reports-what-a-component-entry-is-missing',
    ({ Given, When, Then }, variables) => {
      const vars = (key: string): string => String((variables as Record<string, unknown>)[key]);
      Given('the button entry <change>', () => {
        const changed = CHANGES[vars('change')];
        if (changed === undefined) throw new Error(`no change ${vars('change')}`);
        writeFiles(root, { [BUTTON_FILE]: entry(changed) });
      });
      When('context is asked for the id "button"', async () => {
        answer = await ask(root, { id: 'button' });
      });
      Then('the component has a gap at "<field>" saying "<message>"', () => {
        expect(first(answer.components).gaps).toEqual([
          { field: vars('field'), message: vars('message') },
        ]);
      });
    },
  );

  Scenario('fails-on-an-id-that-is-not-a-component', ({ When, Then }) => {
    When('context is asked for the id "card"', async () => {
      error = await failure(ask(root, { id: 'card' }));
    });
    Then('it fails saying \'No component "card". Components: button, dialog, link.\'', () => {
      expect(error).toBeInstanceOf(DesignError);
      expect((error as Error).message).toBe(
        'No component "card". Components: button, dialog, link.',
      );
    });
  });

  Scenario('fails-without-an-id-or-a-job-and-with-both', ({ When, Then }) => {
    let neither: unknown;
    let both: unknown;
    When('context is asked with neither an id nor a job, and then with both', async () => {
      neither = await failure(ask(root, {}));
      both = await failure(ask(root, { id: 'button', job: 'a button' }));
    });
    Then('it fails saying "Give an id or a job." and then "Give an id or a job, not both."', () => {
      expect((neither as Error).message).toBe('Give an id or a job.');
      expect((both as Error).message).toBe('Give an id or a job, not both.');
    });
  });

  Scenario('fails-on-an-empty-job', ({ When, Then }) => {
    When('context is asked for the job ""', async () => {
      error = await failure(ask(root, { job: '' }));
    });
    Then('its input is refused, saying "job: Give a job in words."', () => {
      expect((error as Error).message).toBe('job: Give a job in words.');
    });
  });

  Scenario('fails-like-check-on-an-invalid-design-folder', ({ Given, When, Then }) => {
    Given('the button entry lists its variants as text instead of a list', () => {
      writeFiles(root, {
        [BUTTON_FILE]: entry({ ...BUTTON, front: { ...BUTTON.front, variants: 'primary' } }),
      });
    });
    When('context is asked for the id "button"', async () => {
      error = await failure(ask(root, { id: 'button' }));
    });
    Then('it fails with a problem in "design/components/button.md" at "variants"', () => {
      expect(error).toBeInstanceOf(DesignFolderError);
      expect(
        (error as DesignFolderError).problems.some(
          (p) => p.file === BUTTON_FILE && p.field === 'variants',
        ),
      ).toBe(true);
    });
  });

  Rule('A job finds components and tokens by their words', ({ RuleScenario }) => {
    RuleScenario('finds-the-page-background-token-by-its-role', ({ Given, When, Then }) => {
      Given('a token "color.background" described as the page background', () => {
        writeFiles(root, {
          'design/tokens/page.json': JSON.stringify({
            color: {
              background: {
                $type: 'color',
                $value: oklch(0.99, 0, 0),
                $description: 'The page background, behind every surface.',
              },
            },
          }),
        });
      });
      When('context is asked for the job "page background"', async () => {
        answer = await ask(root, { job: 'page background' });
      });
      Then('the matching tokens include "color.background"', () => {
        expect(answer.tokens.map((token) => token.path)).toContain('color.background');
      });
    });

    RuleScenario(
      'ranks-components-by-the-words-of-their-use-and-their-aliases',
      ({ When, Then }) => {
        When('context is asked for the job "confirm deleting a project"', async () => {
          answer = await ask(root, { job: 'confirm deleting a project' });
        });
        Then(
          'the first component is "dialog" with the matched words "confirm" and "deleting"',
          () => {
            expect(first(answer.components)).toMatchObject({
              id: 'dialog',
              matched: ['confirm', 'deleting'],
              against: [],
            });
          },
        );
      },
    );

    RuleScenario('counts-words-in-do-not-use-it-for-against-a-component', ({ When, Then, And }) => {
      When('context is asked for the job "move the user forward to another page"', async () => {
        answer = await ask(root, { job: 'move the user forward to another page' });
      });
      Then('the first component is "link"', () => {
        expect(first(answer.components).id).toBe('link');
      });
      And('"button" follows with "another" and "page" counted against it', () => {
        expect(answer.components.map((c) => c.id)).toEqual(['link', 'button']);
        expect(byId(answer, 'button')).toMatchObject({
          matched: ['move', 'user', 'forward'],
          against: ['another', 'page'],
        });
      });
    });

    RuleScenario('puts-a-component-whose-alias-is-the-whole-job-first', ({ When, Then }) => {
      When('context is asked for the job " Confirm  action"', async () => {
        answer = await ask(root, { job: ' Confirm  action' });
      });
      Then('the first component is "dialog", ahead of "button" with the same words matched', () => {
        expect(answer.components.map((c) => c.id)).toEqual(['dialog', 'button']);
        expect(byId(answer, 'button').matched).toEqual(['confirm', 'action']);
      });
    });

    RuleScenario('finds-tokens-by-their-path-and-description', ({ When, Then }) => {
      When('context is asked for the job "muted text on a card"', async () => {
        answer = await ask(root, { job: 'muted text on a card' });
      });
      Then(
        'the first token is "color.text.muted" with its CSS variable "--acme-color-text-muted" and its description',
        () => {
          expect(first(answer.tokens)).toMatchObject({
            path: 'color.text.muted',
            type: 'color',
            cssVariable: '--acme-color-text-muted',
            value: 'oklch(0.45 0.02 250)',
            description: 'Secondary text on cards and panels.',
            matched: ['muted', 'text', 'card'],
            decisions: [],
          });
          expect(answer.tokens.map((t) => t.path)).toEqual([
            'color.text.muted',
            'color.surface.card',
          ]);
        },
      );
    });

    RuleScenario('returns-nothing-for-a-job-no-word-matches', ({ When, Then }) => {
      When('context is asked for the job "video subtitles"', async () => {
        answer = await ask(root, { job: 'video subtitles' });
      });
      Then('the answer has no components and no tokens', () => {
        expect(answer).toEqual({
          components: [],
          tokens: [],
          flows: [],
          decisions: [],
          notes: [],
          gaps: [
            { field: 'design/brand/brief.md', message: 'is missing; the brief skill writes it' },
          ],
        });
      });
    });

    RuleScenario('returns-at-most-the-limit', ({ When, Then }) => {
      When('context is asked for the job "action" with the limit 1', async () => {
        answer = await ask(root, { job: 'action', limit: 1 });
      });
      Then(
        'the answer has one component, "button", and one token, "color.action.hover", the first of each tie by id and path',
        () => {
          expect(answer.components.map((c) => c.id)).toEqual(['button']);
          expect(answer.tokens.map((t) => t.path)).toEqual(['color.action.hover']);
        },
      );
    });
  });

  Rule('The same answer from the command line and the server', ({ RuleScenario }) => {
    RuleScenario('answers-from-the-command-line', ({ Given, When, Then }) => {
      let output = { status: 0 as number | null, stdout: '' };
      Given(
        'the button entry has no code path and a decision note "primary-is-teal" names the colour tokens',
        () => {
          writeFiles(root, {
            [BUTTON_FILE]: entry(CHANGES['has no code path'] ?? BUTTON),
            'design/decisions/primary-is-teal.md': note('primary-is-teal', '2026-11-20', [
              'design/tokens/color.json',
            ]),
          });
        },
      );
      When('"swash-local context --input {\\"id\\":\\"button\\"}" runs in the project', () => {
        output = runCli(root, ['context', '--input', '{"id":"button"}']);
      });
      Then(
        'it exits with 0 and prints the button component with its decision "primary-is-teal" and its gap at "code"',
        () => {
          expect(output.status).toBe(0);
          const button = first((JSON.parse(output.stdout) as ContextAnswer).components);
          expect(button.id).toBe('button');
          expect(button.decisions.map((d) => d.id)).toContain('primary-is-teal');
          expect(button.gaps.map((g) => g.field)).toContain('code');
        },
      );
    });

    RuleScenario('refuses-a-limit-that-is-not-a-whole-number', ({ When, Then }) => {
      let output = { status: 0 as number | null, stderr: '' };
      When(
        '"swash-local context --input {\\"job\\":\\"action\\",\\"limit\\":0.5}" runs in the project',
        () => {
          output = runCli(root, ['context', '--input', '{"job":"action","limit":0.5}']);
        },
      );
      Then('it exits with 2 saying "limit: Limit must be a whole number from 1 to 20."', () => {
        expect(output.status).toBe(2);
        expect(output.stderr.split('\n')[0]).toBe(
          'limit: Limit must be a whole number from 1 to 20.',
        );
      });
    });

    RuleScenario('answers-through-the-servers-context-tool', ({ Given, When, Then }) => {
      let content: unknown;
      Given('the built local server started in the project', () => {});
      When('a client calls "context" with the job "primary action"', async () => {
        content = (await callServer(root, 'context', { job: 'primary action' })).structuredContent;
      });
      Then('the result\'s first component is "button"', () => {
        expect(first((content as ContextAnswer).components).id).toBe('button');
      });
    });
  });
});
