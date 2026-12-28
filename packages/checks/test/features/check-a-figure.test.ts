// Swash's own (build-an-explainer-image): the four figure rules, each shown on a fixture that breaks it and on one
// that does not. Each figure is verified in a real browser, as render-in-a-browser.test.ts does.
import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { loadShippedRules } from '@swash/design';
import type { Verdict } from '../../src/schemas/verdict';
import { makeProject, openProject, REPO, verify } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/check-a-figure.feature'));
const rules = await loadShippedRules();
const FIGURE_RULES = [
  'figure-key-matches-marks',
  'figure-labels-clear',
  'figure-connectors-clear',
  'figure-values-match-data',
];

type Row = { id: string; value: number };
/** A horizontal bar figure: rows a, b, c at 10 pixels a unit, a title, value labels and a two-entry key. */
function bars(
  options: {
    rows?: Row[];
    widths?: Record<string, number>;
    labels?: Record<string, string>;
    key?: string;
    names?: Record<string, string>;
    extra?: string;
    title?: string;
  } = {},
) {
  const rows = options.rows ?? [
    { id: 'a', value: 10 },
    { id: 'b', value: 20 },
    { id: 'c', value: 30 },
  ];
  const marks = [
    { id: 'a', y: 60, series: 'x', fill: '#1f6feb', value: 10 },
    { id: 'b', y: 110, series: 'x', fill: '#1f6feb', value: 20 },
    { id: 'c', y: 160, series: 'y', fill: '#d97706', value: 30 },
  ];
  const body = marks
    .map((m) => {
      const width = options.widths?.[m.id] ?? m.value * 10;
      return (
        `<rect id="bar-${m.id}" data-datum="${m.id}" data-series="${m.series}" x="120" y="${m.y}" width="${width}" height="30" fill="${m.fill}"/>` +
        `<text id="name-${m.id}" data-label-for="${m.id}" x="20" y="${m.y + 22}" font-size="20">${options.names?.[m.id] ?? m.id.toUpperCase()}</text>` +
        `<text id="label-${m.id}" data-label-for="${m.id}" x="${120 + width + 10}" y="${m.y + 22}" font-size="20">${options.labels?.[m.id] ?? m.value}</text>`
      );
    })
    .join('');
  const key =
    options.key ??
    '<rect data-key="x" x="20" y="230" width="16" height="16" fill="#1f6feb"/><text x="44" y="244" font-size="16">Series X</text>' +
      '<rect data-key="y" x="200" y="230" width="16" height="16" fill="#d97706"/><text x="224" y="244" font-size="16">Series Y</text>';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" data-figure="bars" width="600" height="300" viewBox="0 0 600 300" font-family="Arial, sans-serif">` +
    `<metadata data-figure-data="">${JSON.stringify({ rows, encodes: 'width' })}</metadata>` +
    `<text id="title" x="20" y="34" font-size="22">${options.title ?? 'Eggs a week'}</text>${body}${key}${options.extra ?? ''}</svg>`
  );
}

/** Three boxes in a row; a connector joins a to b, b to c, and a to c by `around` (a path) or straight on. */
function flow(around: string, aLabel = 'A') {
  const box = (id: string, x: number) =>
    `<rect data-node="${id}" x="${x}" y="100" width="120" height="60" fill="#fef3c7" stroke="#92400e"/>` +
    `<text id="text-${id}" data-label-for="${id}" x="${x + 60}" y="136" font-size="18" text-anchor="middle">${id === 'a' ? aLabel : id.toUpperCase()}</text>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" data-figure="flow" width="600" height="260" viewBox="0 0 600 260" font-family="Arial, sans-serif">` +
    box('a', 20) +
    box('b', 240) +
    box('c', 460) +
    `<path data-connector="" data-from="a" data-to="b" d="M140 130 H240" stroke="#92400e" fill="none"/>` +
    `<path data-connector="" data-from="b" data-to="c" d="M360 130 H460" stroke="#92400e" fill="none"/>` +
    `<path id="ac" data-connector="" data-from="a" data-to="c" d="${around}" stroke="#92400e" fill="none"/></svg>`
  );
}
const AROUND = 'M80 160 V200 H520 V160';
const THROUGH = 'M140 110 H460';

/** Three circles a unit of ten each, drawn for `count` circles. */
const pictogram = (count: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" data-figure="eggs" width="400" height="80" viewBox="0 0 400 80">` +
  `<metadata data-figure-data="">${JSON.stringify({ rows: [{ id: 'eggs', value: 30 }], encodes: 'count', each: 10 })}</metadata>` +
  Array.from(
    { length: count },
    (_, i) => `<circle data-datum="eggs" cx="${30 + i * 50}" cy="40" r="16" fill="#1f6feb"/>`,
  ).join('') +
  `</svg>`;

async function run(...figures: string[]): Promise<Verdict['findings']> {
  const root = makeProject({ 'index.html': `<body style="margin:0">${figures.join('')}</body>` });
  mkdirSync(path.join(root, 'node_modules'));
  symlinkSync(
    path.join(REPO, 'node_modules/playwright-core'),
    path.join(root, 'node_modules/playwright-core'),
    'junction',
  );
  const verdict = await verify({}, { files: await openProject(root), rules, media: [] });
  return verdict.findings.filter((f) => FIGURE_RULES.includes(f.ruleId));
}
const where = (f: Verdict['findings'][number]) =>
  'selector' in f.location ? f.location.selector : '';
const observed = (findings: Verdict['findings'], ruleId: string) => [
  ...new Set(findings.filter((f) => f.ruleId === ruleId).map((f) => `${where(f)} | ${f.observed}`)),
];
const text = (list: string[]) => list.join('\n');

describeFeature(feature, ({ Rule }) => {
  Rule('A figure is checked against its own marks and data', ({ RuleScenario }) => {
    RuleScenario('reports-a-key-entry-that-matches-no-mark', ({ Given, When, Then }) => {
      let figure: string;
      let found: string[] = [];
      Given(
        'a bar figure whose key names a series that no mark has and a mark series that no key names',
        () => {
          // Key x is painted a shade off its marks; u and t look alike; z has no mark; series y has no entry.
          figure = bars({
            key:
              '<rect data-key="x" x="20" y="230" width="16" height="16" fill="#2563eb"/>' +
              '<rect data-key="z" x="200" y="230" width="16" height="16" fill="#888888"/>' +
              '<rect data-key="u" x="300" y="230" width="16" height="16" fill="#555555"/>' +
              '<rect data-key="t" x="400" y="230" width="16" height="16" fill="#555555"/>',
            extra:
              '<circle data-series="u" cx="480" cy="270" r="8" fill="#555555"/>' +
              '<circle data-series="t" cx="520" cy="270" r="8" fill="#555555"/>',
          });
        },
      );
      When('it is verified', async () => {
        found = observed(await run(figure), 'figure-key-matches-marks');
      });
      Then(
        'figure-key-matches-marks names the key entry, the unkeyed series, the key whose look differs from its marks and the keys that look alike',
        () => {
          const all = text(found);
          expect(all).toContain('key entry z has no mark');
          expect(all).toContain('series y has no key entry');
          expect(all).toContain('key entry x does not look like its marks');
          expect(all).toContain('key entries u and t look alike');
        },
      );
    });

    RuleScenario('reports-labels-that-collide', ({ Given, When, Then }) => {
      let figure: string;
      let tight: string;
      let found: string[] = [];
      Given(
        "a bar figure whose value label sits on the next bar, whose title runs off the figure's edge, whose two labels overlap, a flow figure whose box holds a label too long for it, and a title block whose text runs across its border",
        () => {
          figure = bars({
            title:
              'Eggs a week, by flock, by month, for every farm in the whole county, over the year',
            extra:
              '<text id="over-1" x="300" y="280" font-size="18">Source: the co-op</text>' +
              '<text id="over-2" x="310" y="282" font-size="18">Source: the farm</text>' +
              // The label of bar a, moved down onto bar b.
              '<text id="stray" data-label-for="a" x="130" y="132" font-size="20">stray</text>' +
              // A plain box (a title block) whose text runs across its border.
              '<rect x="20" y="256" width="150" height="36" fill="none" stroke="#000"/>' +
              '<text id="straddle" x="30" y="282" font-size="20">Sheet 1 of 1 text</text>',
          });
          tight = flow(AROUND, 'A label too long');
        },
      );
      When('it is verified', async () => {
        found = observed(await run(figure, tight), 'figure-labels-clear');
      });
      Then('figure-labels-clear names each of the five labels', () => {
        const all = text(found);
        expect(all).toMatch(/#title \| .*edge/);
        expect(all).toMatch(/#over-\d \| .*label/);
        expect(all).toMatch(/#stray \| .*mark b/);
        expect(all).toMatch(/#text-a \| .*past its box a/);
        expect(all).toMatch(/#straddle \| .*crosses the edge of a box/);
      });
    });

    RuleScenario('reports-a-connector-through-a-box', ({ Given, When, Then }) => {
      let figure: string;
      let found: string[] = [];
      Given('a flow figure whose connector runs through a box it is not joined to', () => {
        figure = flow(THROUGH);
      });
      When('it is verified', async () => {
        found = observed(await run(figure), 'figure-connectors-clear');
      });
      Then('figure-connectors-clear names that connector', () => {
        expect(found).toHaveLength(1);
        expect(found[0]).toMatch(/#ac \| crosses the box b/);
      });
    });

    RuleScenario('reports-plotted-values-that-differ-from-the-data', ({ Given, When, Then }) => {
      let figures: string[];
      let found: string[] = [];
      Given(
        'a bar figure whose second bar is drawn too short for its value, whose label says another number and whose data has a row with no mark, and a pictogram with too few marks',
        () => {
          figures = [
            bars({
              rows: [
                { id: 'a', value: 10 },
                { id: 'b', value: 20 },
                { id: 'c', value: 30 },
                { id: 'd', value: 40 },
              ],
              widths: { b: 150 },
              labels: { c: '35' },
            }),
            pictogram(2),
          ];
        },
      );
      When('it is verified', async () => {
        found = observed(await run(...figures), 'figure-values-match-data');
      });
      Then('figure-values-match-data names the bar, the label, the row and the pictogram', () => {
        const all = text(found);
        expect(all).toMatch(/#bar-b \| .*drawn to a different scale/);
        expect(all).toMatch(/#label-c \| .*says 35 for 30/);
        expect(all).toMatch(/svg.* \| row d has no mark/);
        expect(all).toMatch(/\| row eggs is drawn with 2 marks of 10, not 30/);
      });
    });

    RuleScenario('reports-nothing-for-a-sound-figure', ({ Given, When, Then }) => {
      let figures: string[];
      let found: Verdict['findings'] = [];
      Given(
        'a bar figure, a flow figure and a pictogram whose keys, labels, connectors and values are all right',
        () => {
          // A name with a digit in it ("Route 3") is not a value label, and a group of boxes is not a node.
          figures = [bars({ names: { a: 'Route 3' } }), flow(AROUND), pictogram(3)];
        },
      );
      When('it is verified', async () => {
        found = await run(...figures);
      });
      Then('none of the four figure rules finds anything', () => {
        expect(found.map((f) => `${f.ruleId} ${where(f)} ${f.observed}`)).toEqual([]);
      });
    });
  });
});
