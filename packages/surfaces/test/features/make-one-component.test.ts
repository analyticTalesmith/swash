/* eslint-disable @typescript-eslint/require-await */
// make-one-component.feature where the written review page, the brand kit and the check can show it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Verdict } from '@swash/checks';
import { expect } from 'vitest';
import { checkProject, makeProject, projectAndWriteBoard, read, REPO } from '../support';
import { priceCard, sample, tokens } from './one-component';

const feature = loadFeatureFromText(
  readFileSync(path.join(REPO, 'specs/features/make-one-component.feature'), 'utf8'),
);

interface Item {
  key: string;
  group: string;
  name: string;
  copy?: string;
  mockup?: boolean;
  waiting: number;
  set?: string;
  option?: string;
  part?: unknown;
  component?: boolean;
  firstName?: string;
}

/** What the written review page lists. */
function items(root: string): Item[] {
  const page = read(root, 'design/board/review.html');
  const json = /<script type="application\/json" id="review-data">(.*?)<\/script>/s.exec(page)?.[1];
  return (JSON.parse(json ?? '') as { items: Item[] }).items;
}

const project = (files: Record<string, string>): string =>
  makeProject({
    'design/swash.json': JSON.stringify({ media: ['web'] }),
    'design/tokens/color.json': tokens,
    ...files,
  });

describeFeature(
  feature,
  ({ Scenario }) => {
    let root: string;
    let verdict: Verdict;

    Scenario('lists-a-component-on-its-own-page', ({ Given, When, Then }) => {
      Given('a design system and a price card mockup with its sample', () => {
        root = project({ 'design/components/price-card.html': priceCard() });
      });
      When('the board is written', () => projectAndWriteBoard(root));
      Then(
        'the review page lists "Price card" under Components, with its states named, marked as a mockup',
        () => {
          const [item] = items(root).filter((other) => other.group === 'Components');
          expect(item).toMatchObject({ name: 'Price card', mockup: true });
          const copy = read(root, `design/board/${item?.copy}`);
          for (const state of ['Resting', 'Pointed at', 'Off']) expect(copy).toContain(state);
          expect(copy).toContain('href="../../components/../css/index.css"');
          expect(copy).toContain('component:price-card');
        },
      );
    });

    Scenario('reports-a-value-outside-the-system', ({ Given, When, Then }) => {
      Given("a component mockup that uses a color the system doesn't have", () => {
        root = project({
          'design/components/price-card.html': priceCard('<p>$32</p>', '#0b5cad'),
          // A sample already kept is a specimen, as before: the check leaves it alone.
          'design/components/badge.html': sample(
            'Badge',
            '<b style="color:#ff0000">New</b>',
            false,
          ),
        });
      });
      When('it is checked', async () => {
        await projectAndWriteBoard(root);
        verdict = await checkProject(root);
      });
      Then("the color is reported, with the system's color for that job", () => {
        const found = verdict.findings.filter((f) => f.ruleId === 'off-system-colour');
        expect(found).toHaveLength(1);
        expect(found[0]).toMatchObject({
          observed: '#0b5cad',
          location: { file: 'design/components/price-card.html' },
        });
        expect(found[0]?.message).toContain('color.primary');
        expect(verdict.coverage.skipped.map((s) => s.file)).not.toContain(
          'design/components/price-card.html',
        );
      });
    });

    Scenario('keeps-a-mockup-off-the-brand-kit', ({ Given, When, Then }) => {
      Given('a price card mockup and a badge that was kept', () => {
        root = project({
          'design/components/price-card.html': priceCard(),
          'design/components/badge.html': sample('Badge', '<b>Kept badge</b>', false),
        });
      });
      When('the board is written', () => projectAndWriteBoard(root));
      Then('the brand kit draws the badge and not the price card', () => {
        const kit = read(root, 'design/board/kit.html');
        expect(kit).toContain('Kept badge');
        expect(kit).not.toContain('class="price-card"');
      });
    });

    Scenario('shows-other-ways-to-do-a-part-of-a-component', ({ Given, When, Then }) => {
      Given('a price card mockup and another way to do its price', () => {
        const other = priceCard('<p>Only $32</p>').replaceAll('../css/', '../../css/');
        root = project({
          'design/components/price-card.html': priceCard(),
          'design/work/price-first/index.html': other,
          'design/work/price-first/manifest.json': JSON.stringify({
            id: 'price-first',
            stage: 'build',
            medium: 'web',
            canvas: 'phone',
            part: { page: 'price-card', element: 'price', name: 'Price', label: 'B · Only' },
          }),
        });
      });
      When('the board is written and the project checked', async () => {
        await projectAndWriteBoard(root);
        verdict = await checkProject(root);
      });
      Then(
        'the review page sets the two side by side as other ways, and the check accepts the change',
        () => {
          const ways = items(root).filter((item) => item.group === 'Other ways: Price');
          // The component's own item is the first way, so it is not listed a second time among the others.
          expect(ways.map((item) => item.option)).toEqual(['price-first']);
          const own = items(root).filter((item) => item.component && !item.part);
          expect(own.map((item) => item.firstName !== undefined)).toEqual([true]);
          expect(verdict.findings.filter((f) => f.ruleId === 'variation-scope')).toEqual([]);
          expect(verdict.coverage.read.map((r) => r.file)).toContain(
            'design/work/price-first/index.html',
          );
          expect(verdict.coverage.skipped.map((s) => s.reason).join()).not.toContain('not listed');
        },
      );
    });

    Scenario('names-a-mockup-s-first-version-by-its-idea', ({ Given, When, Then }) => {
      Given(
        'mockups with other ways, one marked with its idea and one not, and a kept component with other ways',
        () => {
          const component = (id: string, mark: string): Record<string, string> => {
            const card = priceCard().replace(' data-swash-mockup', mark);
            return {
              [`design/components/${id}.html`]: card,
              [`design/work/${id}-other/index.html`]: card.replaceAll('../css/', '../../css/'),
              [`design/work/${id}-other/manifest.json`]: JSON.stringify({
                id: `${id}-other`,
                stage: 'build',
                medium: 'web',
                canvas: 'phone',
                part: { page: id, element: 'price', name: id, label: 'B · Other' },
              }),
            };
          };
          root = project({
            ...component('day', ' data-swash-mockup="Day tiles"'),
            ...component('plain', ' data-swash-mockup'),
            ...component('kept', ''),
          });
        },
      );
      When('the board is written', () => projectAndWriteBoard(root));
      Then(
        'the first of each set is named by its idea, as the first version, and as it is now',
        () => {
          const first = items(root).filter((item) => item.component && !item.part);
          expect(first.map((item) => [item.name, item.firstName, item.mockup ?? false])).toEqual([
            ['Price card', 'A · Day tiles', true],
            ['Price card', 'A · As it is now', false],
            ['Price card', 'A · First version', true],
          ]);
        },
      );
    });

    Scenario('counts-a-waiting-note-on-a-component', ({ Given, When, Then }) => {
      Given('a note saved on the price card and not yet acted on', () => {
        root = project({
          'design/components/price-card.html': priceCard(),
          'design/feedback/inbox/notes-20270101-090000.json': JSON.stringify({
            saved: '2027-01-01T09:00:00',
            choices: [],
            notes: [
              {
                page: 'price-card',
                route: '/design/components/price-card.html',
                element: 'price',
                width: 1280,
                note: 'Bigger',
              },
            ],
          }),
        });
      });
      When('the board is written', () => projectAndWriteBoard(root));
      Then('the price card says one note is waiting', () => {
        expect(items(root).find((item) => item.name === 'Price card')?.waiting).toBe(1);
      });
    });
  },
  { excludeTags: ['system', 'acceptance'] },
);
