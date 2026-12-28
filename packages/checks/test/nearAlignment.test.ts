import { expect, test } from 'vitest';
import type { Snapshot, SnapshotElement } from '../src/schemas/snapshot';
import { nearAlignment, type AlignParams } from '../src/render/detectors/nearAlignment';

const PARAMS: AlignParams = {
  lineTolerancePx: 0.5,
  nearMinPx: 1,
  nearMaxPx: 4,
  lineMembers: 3,
  wrapperShare: 0.95,
  minSidePx: 8,
  fillAlpha: 0.3,
  borderSides: 3,
  sameContainerGapPx: 400,
  nearbyContainerGapPx: 120,
};
const NONE = { width: 0, style: 'none', colour: { r: 0, g: 0, b: 0, a: 0 } };
const clear = { r: 0, g: 0, b: 0, a: 0 };

/** A card drawn as a filled box at x, in a row of its own; the first element is the page. */
function box(selector: string, x: number, y: number, width = 100): SnapshotElement {
  return {
    selector,
    tag: 'div',
    attributes: {},
    text: '',
    box: { x, y, width, height: 40 },
    parent: 0,
    color: clear,
    backgroundColor: { r: 200, g: 200, b: 200, a: 1 },
    backgroundImage: 'none',
    display: 'block',
    boxShadow: 'none',
    opacity: 1,
    fontSize: 16,
    fontWeight: 400,
    fontFamily: 'sans-serif',
    appearance: 'none',
    padding: { top: 0, right: 0, bottom: 0, left: 0 },
    border: { top: NONE, right: NONE, bottom: NONE, left: NONE },
    averageCharacterWidth: 0,
    wraps: false,
  };
}
const page = (...cards: SnapshotElement[]): Snapshot => [
  { ...box('html', 0, 0, 1000), tag: 'html', parent: null, backgroundColor: clear },
  ...cards,
];

test('an edge 2px off a line of three others is named with the line', () => {
  const found = nearAlignment(
    page(box('#a', 24, 0), box('#b', 24, 50), box('#c', 24, 100), box('#d', 26, 150)),
    PARAMS,
  ).findings;
  expect(found.map((f) => f.selector)).toEqual(['#d']);
  expect(found[0]?.message).toContain('24px');
});

test('a line of only two elements is not a line', () => {
  expect(
    nearAlignment(page(box('#a', 24, 0), box('#b', 24, 50), box('#d', 26, 150)), PARAMS).findings,
  ).toEqual([]);
});

test('an edge 5px off, or on the line, is left alone', () => {
  const lines = [box('#a', 24, 0), box('#b', 24, 50), box('#c', 24, 100)];
  expect(nearAlignment(page(...lines, box('#d', 29, 150)), PARAMS).findings).toEqual([]);
  expect(nearAlignment(page(...lines, box('#d', 24, 150)), PARAMS).findings).toEqual([]);
});

test('a page of twenty thousand elements is judged in well under a second', () => {
  const cards = Array.from({ length: 20000 }, (_, i) => box(`#c${i}`, 24 + (i % 40) * 20, i * 50));
  const started = performance.now();
  nearAlignment(page(...cards), PARAMS);
  expect(performance.now() - started).toBeLessThan(1000);
});

test('near-misses against a long line whose members are all far away stay quick and unflagged', () => {
  const line = Array.from({ length: 3000 }, (_, i) => box(`#l${i}`, 24, i * 1000));
  const misses = Array.from({ length: 12 }, (_, i) =>
    box(`#m${i}`, 25 + Math.floor(i / 2) * 0.7, 3_000_000 + i * 1000),
  );
  const started = performance.now();
  expect(nearAlignment(page(...line, ...misses), PARAMS).findings).toEqual([]);
  expect(performance.now() - started).toBeLessThan(1000);
});
