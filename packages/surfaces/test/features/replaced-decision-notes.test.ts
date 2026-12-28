// The board scenario of the replaced-decision-notes feature. The validate-design and reading scenarios run in
// the design module's test.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { BOARD_FILE } from '@swash/design';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { expect } from 'vitest';
import { makeProject, read, REPO, writeBoard } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/replaced-decision-notes.feature'),
);

type Node = DefaultTreeAdapterMap['node'];
type Element = DefaultTreeAdapterMap['element'];
const children = (node: Node): Node[] => ('childNodes' in node ? node.childNodes : []);
const all = (node: Node): Element[] => [
  ...('tagName' in node ? [node] : []),
  ...children(node).flatMap(all),
];
const attr = (node: Element, name: string) => node.attrs.find((a) => a.name === name)?.value;
const content = (node: Node): string =>
  'value' in node ? node.value : children(node).map(content).join('');

const note = (id: string, date: string, supersedes?: string) =>
  [
    '---',
    `id: ${id}`,
    `date: ${date}`,
    `decision: Choose ${id}.`,
    'reasonType: preference',
    'considered: []',
    'files: []',
    ...(supersedes ? [`supersedes: ${supersedes}`] : []),
    '---',
    '',
    'It reads as calm.',
    '',
  ].join('\n');

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('shows-a-replaced-note-with-a-link-to-its-replacement', ({ Given, When, Then }) => {
      let root = '';
      Given('a project whose decision notes include one that another note supersedes', () => {
        root = makeProject({
          'design/swash.json': '{}',
          'design/tokens/color.json': JSON.stringify({
            color: {
              primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [1, 0, 0] } },
            },
          }),
          'design/decisions/pick-blue.md': note('pick-blue', '2026-12-01'),
          'design/decisions/pick-teal.md': note('pick-teal', '2026-12-10', 'pick-blue'),
        });
      });
      When('the board is written', async () => {
        await writeBoard(root);
      });
      Then(
        'the replaced note is shown as replaced, with a link to the note that replaced it',
        () => {
          const items = all(parse(read(root, BOARD_FILE))).filter(
            (n) => n.tagName === 'li' && attr(n, 'id')?.startsWith('decision-'),
          );
          const item = (id: string) => items.find((n) => attr(n, 'id') === `decision-${id}`)!;
          expect(items.map((n) => attr(n, 'id'))).toEqual([
            'decision-pick-teal',
            'decision-pick-blue',
          ]);
          expect(content(item('pick-blue'))).toContain('Replaced by pick-teal');
          const links = all(item('pick-blue')).filter((n) => n.tagName === 'a');
          expect(links.map((n) => attr(n, 'href'))).toEqual(['#decision-pick-teal']);
          // The note that stands is not marked.
          expect(content(item('pick-teal'))).not.toContain('Replaced');
        },
      );
    });

    // A project with a token file, the given layouts (id and the note that chose it) and decision notes.
    const project = (layouts: [string, string][], notes: Record<string, string>) =>
      makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': JSON.stringify({
          color: {
            primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [1, 0, 0] } },
          },
        }),
        ...Object.fromEntries(
          layouts.flatMap(([id, decision]) => [
            [
              `design/work/${id}/manifest.json`,
              JSON.stringify({
                id,
                stage: 'layout',
                medium: 'web',
                canvas: 'desktop',
                ...(decision ? { decision } : {}),
              }),
            ],
            [
              `design/work/${id}/index.html`,
              `<!doctype html><html lang="en"><h1>${id}</h1></html>`,
            ],
          ]),
        ),
        ...Object.fromEntries(
          Object.entries(notes).map(([id, text]) => [`design/decisions/${id}.md`, text]),
        ),
      });
    /** Each entry of the Layouts view: its heading and its text. */
    const layoutEntries = (root: string) => {
      const view = all(parse(read(root, BOARD_FILE))).find((n) => attr(n, 'id') === 'layouts')!;
      return all(view)
        .filter((n) => n.tagName === 'article')
        .map((n) => ({
          id: content(all(n).find((x) => x.tagName === 'h3')!),
          text: content(n).replace(/\s+/g, ' '),
        }));
    };

    Scenario(
      'shows-an-option-as-chosen-by-the-note-that-replaced-its-decision',
      ({ Given, When, Then }) => {
        let root = '';
        Given(
          'a layout chosen by a decision note that a newer note replaces, and the newer note chooses no option',
          () => {
            root = project([['grid-first', 'pick-grid']], {
              'pick-grid': note('pick-grid', '2026-12-01'),
              'pick-grid-again': note('pick-grid-again', '2026-12-10', 'pick-grid'),
            });
          },
        );
        When('the board is written', async () => {
          await writeBoard(root);
        });
        Then(
          'the layout is marked "Chosen" by the newer note, with the newer note\'s reason',
          () => {
            const [entry] = layoutEntries(root);
            expect(entry?.text).toContain('Chosen by pick-grid-again');
            expect(entry?.text).toContain('Choose pick-grid-again.');
            expect(entry?.text).not.toContain('Choose pick-grid.');
          },
        );
      },
    );

    Scenario(
      'moves-the-choice-to-the-option-the-replacing-note-chooses',
      ({ Given, When, Then, And }) => {
        let root = '';
        Given(
          'a layout chosen by a decision note that a newer note replaces, and a second layout the newer note chooses',
          () => {
            root = project(
              [
                ['grid-first', 'pick-grid'],
                ['list-first', 'pick-list'],
              ],
              {
                'pick-grid': note('pick-grid', '2026-12-01'),
                'pick-list': note('pick-list', '2026-12-10', 'pick-grid'),
              },
            );
          },
        );
        When('the board is written', async () => {
          await writeBoard(root);
        });
        Then('the second layout is marked "Chosen" by the newer note and shown first', () => {
          const [first] = layoutEntries(root);
          expect(first?.id).toBe('list-first');
          expect(first?.text).toContain('Chosen by pick-list');
        });
        And('the first layout is marked "Not chosen"', () => {
          const grid = layoutEntries(root).find((e) => e.id === 'grid-first');
          expect(grid?.text).toContain('Not chosen');
          expect(grid?.text).not.toContain('Chosen by');
        });
      },
    );
  },
  { excludeTags: ['unit'] },
);
