// Swash's own.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { ancestors, type Detection } from './shared';
import { namedDefault } from './tells';

type Params = {
  maximumWords: number;
  maximumHeight: number;
  pillRadiusShare: number;
  maximumBadgeFontSize: number;
  maximumBadgeHeightPerFontSize: number;
};
/** Things a person operates, or that hold a choice: a pill inside one is a filter or a selection. */
const operated = new Set([
  'a',
  'button',
  'summary',
  'label',
  'input',
  'select',
  'option',
  'textarea',
]);
const operatedRoles = new Set([
  'button',
  'tab',
  'option',
  'menuitem',
  'checkbox',
  'radio',
  'switch',
  'link',
  'status',
]);
const stateAttributes = [
  'aria-selected',
  'aria-pressed',
  'aria-checked',
  'aria-current',
  'aria-live',
];
/** A count: `3`, `12`, `99+`, `1.2k`. */
const COUNT = /^[+-]?\d[\d,.]*\s?[kKmM]?\+?$/;
const NOT_LABELS = new Set(['html', 'body', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', ...operated]);

const wordsIn = (text: string): number => text.split(' ').filter(Boolean).length;
const fewWords = (text: string, maximum: number): boolean =>
  wordsIn(text) >= 1 && wordsIn(text) <= maximum;
const painted = (e: SnapshotElement) => e.backgroundColor.a > 0;
const outlined = (e: SnapshotElement) =>
  Object.values(e.border).every(
    (b) => b.width > 0 && b.colour.a > 0 && !['none', 'hidden'].includes(b.style),
  );
/** What the element reads as: its own text and what its descendants hold. */
function textOf(snapshot: Snapshot, children: Map<number, number[]>, index: number): string {
  const own = snapshot[index]?.text ?? '';
  const inner = (children.get(index) ?? []).map((i) => textOf(snapshot, children, i));
  return [own, ...inner].join(' ').replace(/\s+/g, ' ').trim();
}
const carriesState = (snapshot: Snapshot, e: SnapshotElement): boolean =>
  ancestors(snapshot, e).some(
    (a) =>
      operated.has(a.tag) ||
      operatedRoles.has(a.attributes.role ?? '') ||
      stateAttributes.some((name) => name in a.attributes),
  );
/** Pills of one shape, whatever their colour or words, are a set of statuses or tags; a decoration is one of a kind. */
const shape = (e: SnapshotElement): string =>
  [
    Math.round(e.fontSize),
    e.fontWeight,
    Math.round(e.box.height),
    Math.round(e.borderRadius ?? 0),
  ].join('|');

export function pillBadge(
  snapshot: Snapshot,
  params: Params,
  ruleId: string,
  detector: string,
): Detection {
  const children = new Map<number, number[]>();
  for (const [i, e] of snapshot.entries())
    if (e.parent !== null) children.set(e.parent, [...(children.get(e.parent) ?? []), i]);
  const looksLikeOne = (e: SnapshotElement, index: number): boolean => {
    const radius = e.borderRadius ?? 0;
    return (
      !NOT_LABELS.has(e.tag) &&
      (painted(e) || outlined(e)) &&
      e.box.height <= params.maximumHeight &&
      (radius >= e.box.height * params.pillRadiusShare ||
        // A small rounded label hugs its text; a callout or a card with a short line does not.
        (radius > 0 &&
          e.fontSize <= params.maximumBadgeFontSize &&
          e.box.height <= params.maximumBadgeHeightPerFontSize * e.fontSize)) &&
      // Last: the text of a box is the dearest thing to read.
      fewWords(textOf(snapshot, children, index), params.maximumWords)
    );
  };
  const candidates = snapshot.filter(looksLikeOne);
  // A pill holding a painted label is one pill: judge the outer box.
  const pills = candidates.filter(
    (e) =>
      !ancestors(snapshot, e)
        .slice(1)
        .some((a) => candidates.includes(a)),
  );
  const matches = pills.filter(
    (e) =>
      !carriesState(snapshot, e) &&
      !COUNT.test(textOf(snapshot, children, snapshot.indexOf(e))) &&
      !pills.some((other) => other !== e && shape(other) === shape(e)),
  );
  return namedDefault(matches, ['pill or badge', 'pills or badges'], params, ruleId, detector);
}
