// From ../prism src/logic/render/detectors/tells.ts at e84c223.
import { modeLrgb, modeOklab, modeOklch, modeRgb, useMode } from 'culori/fn';
import { budgetFindings } from '../../checks/budget';
import type { Rule } from '@swash/design';
import type { Colour, Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { ancestors, empty, type Detection } from './shared';

// From ../prism src/data/snapshotOklch.ts at e84c223. Only the modes it needs, so the browser scripts stay small.
useMode(modeRgb);
useMode(modeLrgb);
useMode(modeOklab);
const oklch = useMode(modeOklch);
const snapshotOklch = (colour: Colour) =>
  oklch({ mode: 'rgb', r: colour.r / 255, g: colour.g / 255, b: colour.b / 255 });

type Params = {
  rowSize: number;
  maximum: number;
  maximumShare: number;
  minimumCards: number;
  washHues: number[];
  washMinimumChroma: number;
  accentHues: number[];
  creamHues: number[];
  creamMinimumChroma: number;
  creamMinimumLightness: number;
  deepGreenHues: number[];
  deepGreenMinimumChroma: number;
  deepGreenMaximumLightness: number;
  marigoldHues: number[];
  marigoldMinimumChroma: number;
};
const painted = (e: SnapshotElement) => e.backgroundColor.a > 0;
const border = (e: SnapshotElement) =>
  Object.values(e.border).filter(
    (b) => b.width > 0 && b.colour.a > 0 && !['none', 'hidden'].includes(b.style),
  );
const sameColour = (a: Colour, b: Colour) =>
  a.r === b.r && a.g === b.g && a.b === b.b && a.a === b.a;
const notCards = new Set(['html', 'body', 'main', 'nav', 'header', 'footer', 'aside']);
const blockContent = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'div',
  'ul',
  'ol',
  'dl',
  'figure',
  'table',
  'form',
  'section',
  'article',
  'blockquote',
  'img',
  'picture',
]);
function card(snapshot: Snapshot, e: SnapshotElement): boolean {
  const parent = e.parent === null ? undefined : snapshot[e.parent];
  const index = snapshot.indexOf(e);
  if (
    !parent ||
    notCards.has(e.tag) ||
    !snapshot.some((child) => child.parent === index && blockContent.has(child.tag)) ||
    e.box.width >= parent.box.width ||
    !Object.values(e.padding).some((n) => n > 0)
  )
    return false;
  const ancestor = ancestors(snapshot, parent).find(painted);
  return (
    border(e).length === Object.keys(e.border).length ||
    e.boxShadow !== 'none' ||
    (painted(e) && (!ancestor || !sameColour(e.backgroundColor, ancestor.backgroundColor)))
  );
}
function hue(colour: Colour, range: number[], chroma = 0): boolean {
  if (colour.a === 0) return false;
  const c = snapshotOklch(colour);
  return c.h !== undefined && c.h >= (range[0] ?? 0) && c.h <= (range[1] ?? 0) && c.c >= chroma;
}
/** The colour that paints the most of the page: each box's area, less what a painted box on top of it covers. */
function dominantColour(snapshot: Snapshot): Colour | undefined {
  const area = new Map<string, { colour: Colour; area: number }>();
  const add = (colour: Colour, amount: number): void => {
    const key = `${colour.r},${colour.g},${colour.b}`;
    area.set(key, { colour, area: (area.get(key)?.area ?? 0) + amount });
  };
  for (const e of snapshot.filter(painted)) {
    const amount = e.box.width * e.box.height;
    add(e.backgroundColor, amount);
    const beneath = ancestors(snapshot, e).slice(1).find(painted);
    if (beneath) add(beneath.backgroundColor, -amount);
  }
  return [...area.values()].reduce<{ colour: Colour; area: number } | undefined>(
    (best, item) => (!best || item.area > best.area ? item : best),
    undefined,
  )?.colour;
}
/**
 * The current default, measured in twelve plain builds: a cream page with deep
 * green ink or bands, or a marigold accent. Returns the first element that carries the green or the marigold.
 */
function creamWithGreenOrMarigold(snapshot: Snapshot, params: Params): SnapshotElement | undefined {
  // The page colour is the body's; a deck or poster whose body is a backdrop is read by what its slides paint.
  const body = snapshot.find((e) => e.tag === 'body' && painted(e));
  const dominant = dominantColour(snapshot);
  const isCream = (c: Colour | undefined): boolean =>
    c !== undefined &&
    snapshotOklch(c).l >= params.creamMinimumLightness &&
    hue(c, params.creamHues, params.creamMinimumChroma);
  if (!isCream(body?.backgroundColor) && !isCream(dominant)) return undefined;
  const deepGreen = (c: Colour): boolean =>
    hue(c, params.deepGreenHues, params.deepGreenMinimumChroma) &&
    snapshotOklch(c).l < params.deepGreenMaximumLightness;
  const marigold = (c: Colour): boolean =>
    hue(c, params.marigoldHues, params.marigoldMinimumChroma);
  return snapshot.find(
    (e) =>
      (painted(e) && (deepGreen(e.backgroundColor) || marigold(e.backgroundColor))) ||
      (e.text.trim() !== '' && (deepGreen(e.color) || marigold(e.color))),
  );
}
/** Reports each element past the rule's budget as a named default: a habit to give a reason for, never a fault (ADR 0016). */
export function namedDefault(
  matches: readonly SnapshotElement[],
  noun: readonly [string, string],
  params: object,
  ruleId: string,
  detector: string,
): Detection {
  const rule = {
    record: { id: ruleId, tier: 'style', budgetPer: 'page', params },
    layer: 'shipped',
  } as unknown as Rule;
  const findings = budgetFindings(
    rule,
    detector,
    noun,
    matches.map((e) => ({ location: { page: '', selector: e.selector }, observed: e.selector })),
  );
  return {
    ...empty(),
    findings: findings.map((f) => ({
      ruleId,
      detector,
      selector: 'selector' in f.location ? f.location.selector : '',
      observed: f.observed,
      message: f.message,
      // A named default is a habit, not a fault: the fix is a reason or another choice, never a ban (ADR 0016).
      fix: 'Keep it only where the brand, the aesthetic, the sector or the brief calls for it, and record that reason in design/reasons.md; otherwise make another choice.',
    })),
  };
}
export function tells(
  snapshot: Snapshot,
  params: Params,
  ruleId: string,
  detector: string,
): Detection {
  const cards = snapshot.filter((e) => card(snapshot, e));
  let matches: SnapshotElement[] = [];
  let noun: readonly [string, string];
  if (ruleId === 'card-row-three') {
    noun = ['row of three equal cards', 'rows of three equal cards'];
    matches = snapshot.filter((parent) => {
      const index = snapshot.indexOf(parent);
      const children = snapshot.filter((e) => e.parent === index);
      const first = children[0];
      return (
        first !== undefined &&
        children.length === params.rowSize &&
        children.every((e) => cards.includes(e)) &&
        children.every(
          (e) => e.box.y === first.box.y && Math.round(e.box.width) === Math.round(first.box.width),
        )
      );
    });
  } else if (ruleId === 'card-in-card') {
    noun = ['card inside a card', 'cards inside cards'];
    matches = cards.filter((e) =>
      ancestors(snapshot, e)
        .slice(1)
        .some((a) => cards.includes(a)),
    );
  } else if (ruleId === 'card-side-bar') {
    noun = ['card with a coloured side bar', 'cards with a coloured side bar'];
    matches = cards.filter((e) => border(e).length === 1);
  } else if (ruleId === 'card-shadow-most') {
    noun = ['page with shadows on most cards', 'pages with shadows on most cards'];
    const shadowed = cards.filter((e) => e.boxShadow !== 'none');
    if (
      cards.length >= params.minimumCards &&
      shadowed.length / cards.length > params.maximumShare &&
      shadowed[0]
    )
      matches = [shadowed[0]];
  } else {
    noun = [
      'cream or orange wash with green or marigold accents',
      'cream or orange washes with green or marigold accents',
    ];
    // Cream with deep green or marigold (the current default) or a cream or orange wash with a green link or button.
    const body = snapshot.find((e) => e.tag === 'body' && painted(e));
    const ground =
      body ??
      snapshot
        .filter(painted)
        .reduce<SnapshotElement | undefined>(
          (best, e) =>
            !best || e.box.width * e.box.height > best.box.width * best.box.height ? e : best,
          undefined,
        );
    const accent = snapshot.find(
      (e) =>
        (e.tag === 'a' || e.tag === 'button' || e.attributes.role === 'button') &&
        (hue(e.color, params.accentHues) || hue(e.backgroundColor, params.accentHues)),
    );
    const measured = creamWithGreenOrMarigold(snapshot, params);
    if (ground && accent && hue(ground.backgroundColor, params.washHues, params.washMinimumChroma))
      matches = [accent];
    else if (measured) matches = [measured];
  }
  return namedDefault(matches, noun, params, ruleId, detector);
}
