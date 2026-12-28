// The board scenario of the stages-follow-the-person feature. The validate-design scenarios run in the design
// module's test; the acceptance scenarios are the owner's read of one run.
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { BOARD_FILE } from '@swash/design';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import { expect } from 'vitest';
import type { BoardResult } from '../../src';
import { makeProject, read, REPO, writeBoard } from '../support';

const feature = await loadFeature(
  path.join(REPO, 'specs/features/stages-follow-the-person.feature'),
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

/** A layout option whose page carries its label at the top, as the artifact format says. */
const layout = (id: string, label: string) => ({
  [`design/work/${id}/manifest.json`]: JSON.stringify({
    id,
    stage: 'layout',
    medium: 'web',
    canvas: 'desktop',
  }),
  [`design/work/${id}/index.html`]: `<!doctype html><html lang="en"><body><p class="option" data-swash-id="option-label">${label}</p><main data-swash-id="main"><h1>Tasks</h1></main></body></html>`,
});

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('shows-options-side-by-side-before-a-system-exists', ({ Given, When, Then }) => {
      let root = '';
      let result: BoardResult;
      Given('layout artifacts in design/work and no design system yet', () => {
        root = makeProject({
          'design/swash.json': '{}',
          ...layout('one-at-a-time', 'A · One at a time'),
          ...layout('all-at-once', 'B · All at once'),
          ...layout('by-day', 'C · By day &amp; week'),
        });
      });
      When('the board runs', async () => {
        result = await writeBoard(root);
      });
      Then('it shows the options side by side with their labels', () => {
        expect(result.written).toContain(BOARD_FILE);
        const page = parse(read(root, BOARD_FILE));
        const layouts = all(page).find((n) => attr(n, 'id') === 'layouts');
        expect(layouts, 'a Layouts view').toBeDefined();
        // One row of previews, one entry per option, each headed by the label its page carries.
        const row = all(layouts!).find((n) => attr(n, 'class') === 'previews');
        const entries = children(row!).filter((n): n is Element => 'tagName' in n);
        // Each entry is held to its preview's width, so a long label cannot push the next option below it.
        for (const entry of entries) expect(attr(entry, 'style')).toMatch(/flex:0 0 \d+px/);
        expect(entries.map((n) => content(all(n).find((x) => x.tagName === 'h3')!))).toEqual([
          'A · One at a time',
          'B · All at once',
          'C · By day & week',
        ]);
        for (const [n, id] of ['one-at-a-time', 'all-at-once', 'by-day'].entries())
          expect(
            attr(
              all(entries[n]!).find((x) => x.tagName === 'iframe')!,
              'src',
            ),
          ).toBe(`../work/${id}/index.html`);
        // Each option's Review link leads to a review copy, written without a system too.
        for (const id of ['one-at-a-time', 'all-at-once', 'by-day'])
          expect(result.written).toContain(`design/board/review/${id}.html`);
      });
    });
  },
  { excludeTags: ['unit', 'acceptance'] },
);
