import { expect, test } from 'vitest';
import type { Snapshot, SnapshotElement } from '../src/schemas/snapshot';
import { pageErrors } from '../src/render/detectors/pageErrors';
import type { PageQuery } from '../src/render/detectors/textOverlap';

const NONE = { width: 0, style: 'none', colour: { r: 0, g: 0, b: 0, a: 0 } };
const clear = { r: 0, g: 0, b: 0, a: 0 };
function el(
  selector: string,
  tag: string,
  parent: number | null,
  attributes = {},
): SnapshotElement {
  return {
    selector,
    tag,
    attributes,
    text: '',
    box: { x: 0, y: 0, width: 100, height: 50 },
    parent,
    color: clear,
    backgroundColor: clear,
    backgroundImage: 'none',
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
const query = (blank: boolean[] = []): PageQuery => ({
  stackAt: () => [],
  textOf: () => '',
  loadErrors: () => [],
  canvasBlank: (i) => blank[i] ?? false,
});
const named = (snapshot: Snapshot, blank?: boolean[]) =>
  pageErrors(snapshot, query(blank)).findings.map((f) => f.selector);

test('a chart holding marks is left alone, and an empty one is named', () => {
  const snapshot: Snapshot = [
    el('html', 'html', null),
    el('#drawn', 'svg', 0),
    el('#bar', 'rect', 1),
    el('#block', 'div', 0, { 'data-chart': '' }),
    el('#line', 'path', 3),
    el('#empty-svg', 'svg', 0),
    el('#empty-block', 'div', 0, { 'data-chart': '' }),
    el('#plain', 'div', 6),
  ];
  expect(named(snapshot)).toEqual(['#empty-svg', '#empty-block']);
});

test('a canvas is named only when it is blank', () => {
  const snapshot: Snapshot = [
    el('html', 'html', null),
    el('#a', 'canvas', 0),
    el('#b', 'canvas', 0),
  ];
  expect(named(snapshot, [false, false, true])).toEqual(['#b']);
});
