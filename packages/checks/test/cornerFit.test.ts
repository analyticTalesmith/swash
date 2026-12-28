import { expect, test } from 'vitest';
import type { Snapshot, SnapshotElement } from '../src/schemas/snapshot';
import { cornerFit } from '../src/render/detectors/cornerFit';

// When the corner check speaks and when it stays quiet, over boxes it would be slow to draw one page each for.
const PARAMS = {
  largestPx: 24,
  unstatedLargestPx: 16,
  nearPx: 16,
  nearRadii: 2,
  minGapPx: 3,
  tolerancePx: 2,
  minSidePx: 24,
};
const NO_BORDER = { width: 0, style: 'none', colour: { r: 0, g: 0, b: 0, a: 0 } };
const grey = (shade: number) => ({ r: shade, g: shade, b: shade, a: 1 });
const clear = { r: 0, g: 0, b: 0, a: 0 };

/** A filled box: `[x, y, width, height]`, its corners, and whose child it is. */
function box(
  selector: string,
  [x, y, width, height]: [number, number, number, number],
  corner: number | number[],
  parent: number,
  more: Partial<SnapshotElement> = {},
): SnapshotElement {
  return {
    selector,
    tag: 'div',
    attributes: {},
    text: '',
    box: { x, y, width, height },
    parent,
    color: clear,
    backgroundColor: grey(parent * 40 + 60),
    backgroundImage: 'none',
    boxShadow: 'none',
    opacity: 1,
    fontSize: 16,
    fontWeight: 400,
    fontFamily: 'sans-serif',
    appearance: 'none',
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    border: { top: NO_BORDER, right: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER },
    corners: Array.isArray(corner) ? corner : [corner, corner, corner, corner],
    averageCharacterWidth: 0,
    wraps: false,
    ...more,
  };
}
const page = box('html', [0, 0, 1000, 1000], 0, 0, {
  tag: 'html',
  parent: null,
  backgroundColor: clear,
});
/** A 200 by 100 card at the origin, and what it holds. */
const card = (corner: number | number[], ...inside: SnapshotElement[]): Snapshot => [
  page,
  box('#card', [0, 0, 200, 100], corner, 0),
  ...inside,
];
/** A thing in the card, `gap` from all four of its edges. */
const filling = (gap: number, corner: number, more?: Partial<SnapshotElement>) =>
  box('#thing', [gap, gap, 200 - 2 * gap, 100 - 2 * gap], corner, 1, more);

const QUIET: [string, Snapshot][] = [
  ['a corner within 2px of the right one', card(14, filling(8, 8))],
  ['a square thing', card(8, filling(8, 0))],
  ['a picture flush with its box', card(16, filling(0, 8, { tag: 'img' }))],
  ['a ring 1px inside the edge', card(16, filling(1, 8))],
  ['a thing too far from every corner to compare', card(8, filling(20, 12))],
  ['a bar too thin to read as a layer', card(8, box('#bar', [8, 8, 184, 16], 4, 1))],
  ['text with no box of its own', card(8, filling(8, 8, { backgroundColor: clear, text: 'Hi' }))],
  ['uneven space, and a corner between the two sums', card(20, box('#b', [16, 8, 168, 84], 8, 1))],
  [
    'one corner fits though another does not',
    card([16, 16, 8, 8], box('#a', [8, 8, 184, 40], 8, 1), box('#b', [8, 52, 184, 40], 8, 1)),
  ],
  ['a pill-shaped box, which is a shape chosen', card(50, filling(8, 8))],
  ['a thing hanging over the edge', card(8, box('#tag', [-8, -8, 80, 32], 8, 1))],
  [
    'a wrapper nobody sees, between two layers that fit',
    card(
      16,
      box('#wrap', [4, 4, 192, 92], 0, 1, { backgroundColor: clear }),
      box('#in', [8, 8, 184, 84], 8, 2),
    ),
  ],
];
test.each(QUIET)('stays quiet: %s', (_name, snapshot) => {
  expect(cornerFit(snapshot, PARAMS).findings).toEqual([]);
});

test('a corner too large for what it holds is named too', () => {
  const [found] = cornerFit(card(24, filling(4, 4)), PARAMS).findings;
  expect(found?.selector).toBe('#card');
  expect(found?.fix).toContain('8px');
});

test('no corner is suggested past the largest', () => {
  const [found] = cornerFit(card(8, filling(12, 16)), PARAMS).findings;
  expect(found?.fix).toContain('24px');
});

test('an outer layer is judged against the corner suggested for the layer inside it', () => {
  const layers: Snapshot = [
    page,
    box('#tray', [0, 0, 216, 116], 8, 0),
    box('#card', [8, 8, 200, 100], 8, 1),
    box('#button', [16, 16, 184, 84], 8, 2),
  ];
  expect(cornerFit(layers, PARAMS).findings.map((f) => [f.selector, f.fix])).toEqual([
    ['#tray', expect.stringContaining('24px')],
    ['#card', expect.stringContaining('16px')],
  ]);
});

test('stays quiet where the space is over twice the inner corner, too far apart to compare', () => {
  expect(cornerFit(card(4, filling(14, 4)), PARAMS).findings).toEqual([]);
});

test('with no largest corner stated, goes no higher than the page already draws, or 16px', () => {
  const stated = { ...PARAMS, largestPx: undefined };
  expect(cornerFit(card(6, filling(12, 12)), stated).findings[0]?.fix).toContain('16px');
  const rounder = [...card(6, filling(12, 12)), box('#other', [0, 200, 200, 100], 22, 0)];
  expect(cornerFit(rounder, stated).findings[0]?.fix).toContain('22px');
});

test.each([
  ['the sum is past the largest and the box is at it', card(24, filling(12, 16))],
  ['the box is past the largest and the layers want more', card(32, filling(12, 16))],
  ['a circle that fills a side of its box', card(12, box('#avatar', [12, 12, 76, 76], 38, 1))],
])('stays quiet: %s', (_name, snapshot) => {
  expect(cornerFit(snapshot, PARAMS).findings).toEqual([]);
});

// A pill is a shape someone chose, however it was written, and one small control in a corner of a large panel is not
// a layer of it.
test.each([
  ['a pill button in a 12px card', card(12, box('#pill', [12, 40, 176, 48], 24, 1))],
  [
    'a pill button declared 999px in a 16px card',
    card(16, box('#pill', [16, 36, 168, 48], 999, 1)),
  ],
  [
    'a small field in one corner of a big panel',
    [page, box('#panel', [0, 0, 600, 300], 8, 0), box('#field', [468, 12, 120, 36], 8, 1)],
  ],
])('stays quiet: %s', (_name, snapshot) => {
  expect(cornerFit(snapshot as Snapshot, PARAMS).findings).toEqual([]);
});

test.each([
  ['across the top', box('#bar', [8, 8, 184, 32], 8, 1)],
  ['down one end', box('#block', [8, 8, 60, 84], 8, 1)],
])('speaks for a box that runs along one side only: %s', (_name, inner) => {
  expect(cornerFit(card(8, inner), PARAMS).findings[0]?.fix).toContain('16px');
});

test('stays quiet for a strip that runs across the card far from every corner', () => {
  expect(cornerFit(card(8, box('#strip', [8, 40, 184, 30], 8, 1)), PARAMS).findings).toEqual([]);
});
