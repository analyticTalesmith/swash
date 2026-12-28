// Swash's own: a container's corner is the corner of what sits against it plus
// the space between, never past the system's largest. The rule itself, and when it does not apply, is the
// `corners-fit-inside-out` requirement of the library's visual-micro-craft-polish entry. A noisy check gets
// ignored, so every doubtful case below is left alone.
import type { Colour, Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';

export interface CornerParams {
  /** The system's largest corner, in pixels, when the page states one. */
  largestPx?: number;
  /** Where it states none: the largest corner the page draws counts, and at least this. */
  unstatedLargestPx: number;
  /** The most space, in pixels and in inner corners, at which the eye still compares two corners. */
  nearPx: number;
  nearRadii: number;
  /** Less space than this is a border, a ring or something flush with its box, not a layer. */
  minGapPx: number;
  /** How far a corner may be from the right one before it is named. */
  tolerancePx: number;
  /** A box with a side shorter than this is a dot or a mark, not a layer. */
  minSidePx: number;
}

const MEDIA = new Set(['img', 'video', 'canvas']);
const WHITE: Colour = { r: 255, g: 255, b: 255, a: 1 };
const whole = (n: number) => Math.round(n);

/** A shadow that shows: utility classes often leave layers that are fully transparent or have no size. */
function shadows(boxShadow: string): boolean {
  if (boxShadow === 'none') return false;
  return boxShadow
    .split(/,(?![^(]*\))/)
    .some(
      (layer) =>
        !/rgba\([^)]*,\s*0\)|\/\s*0\)/.test(layer) &&
        /(^|\s)-?(?!0px)[\d.]+px/.test(layer.replace(/\([^)]*\)/g, '')),
    );
}

/** Whether an element shows a box of its own: a wrapper with no fill, edge or shadow has no corner to compare. */
function drawn(snapshot: Snapshot, e: SnapshotElement): boolean {
  if (MEDIA.has(e.tag) || e.backgroundImage !== 'none' || shadows(e.boxShadow)) return true;
  const outlined = Object.values(e.border).every(
    (b) => b.width > 0 && b.colour.a > 0 && !['none', 'hidden'].includes(b.style),
  );
  if (outlined) return true;
  if (e.backgroundColor.a === 0) return false;
  const behind =
    ancestors(snapshot, e)
      .slice(1)
      .find((a) => a.backgroundColor.a > 0)?.backgroundColor ?? WHITE;
  const { r, g, b, a } = e.backgroundColor;
  return a < 1 || r !== behind.r || g !== behind.g || b !== behind.b;
}

/** How far a box sits inside another at one corner (clockwise from the top left), across and down. */
function inset(outer: SnapshotElement, inner: SnapshotElement, corner: number): [number, number] {
  const left = inner.box.x - outer.box.x;
  const top = inner.box.y - outer.box.y;
  const right = outer.box.x + outer.box.width - (inner.box.x + inner.box.width);
  const bottom = outer.box.y + outer.box.height - (inner.box.y + inner.box.height);
  return [corner === 0 || corner === 3 ? left : right, corner < 2 ? top : bottom];
}

interface Against {
  inner: number;
  near: number;
  far: number;
}

/** A square box, and a pill or circle, are shapes someone chose; anything between has a corner to fit. */
function rounded(e: SnapshotElement, radius: number): boolean {
  return radius >= 1 && 2 * radius <= Math.min(e.box.width, e.box.height) - 1;
}

/**
 * Whether a box runs along one of the container's sides, ending close to both ends of it, and so is a layer of the
 * container. One small control near a single corner of a larger panel is not: its corner says nothing about the panel's.
 */
function runsAlongASide(outer: SnapshotElement, inner: SnapshotElement, near: number): boolean {
  const [left, top] = inset(outer, inner, 0);
  const [right, bottom] = inset(outer, inner, 2);
  const across = left <= near && right <= near;
  const down = top <= near && bottom <= near;
  return across || down;
}

/** The system's largest corner: the stated one, else what the page's own boxes show, so none is raised far. */
function largestCorner(snapshot: Snapshot, params: CornerParams): number {
  if (params.largestPx !== undefined) return params.largestPx;
  const shown = snapshot.flatMap((e) =>
    drawn(snapshot, e) ? (e.corners ?? []).filter((radius) => rounded(e, radius)) : [],
  );
  return shown.reduce((a, b) => Math.max(a, b), params.unstatedLargestPx);
}

/** For each drawn box, what sits closest to each of its corners among the drawn boxes it holds. */
function nearestAtCorners(snapshot: Snapshot, params: CornerParams): Map<number, Against[]> {
  const shown = snapshot.map((e) => e.tag !== 'html' && e.tag !== 'body' && drawn(snapshot, e));
  const found = new Map<number, Against[]>();
  snapshot.forEach((e, inner) => {
    if (!shown[inner] || Math.min(e.box.width, e.box.height) < params.minSidePx) return;
    for (let at = e.parent; at !== null; at = snapshot[at]?.parent ?? null) {
      const outer = snapshot[at] as SnapshotElement;
      if (!shown[at]) continue;
      const corners = found.get(at) ?? [];
      for (let corner = 0; corner < 4; corner++) {
        const [dx, dy] = inset(outer, e, corner);
        // Something hanging over the edge does not sit in the corner.
        if (dx < -1 || dy < -1) continue;
        const far = Math.max(dx, dy);
        // Elements come in document order, so of two equally close the outer one is kept.
        if (!corners[corner] || far < corners[corner]!.far)
          corners[corner] = { inner, near: Math.min(dx, dy), far };
      }
      found.set(at, corners);
    }
  });
  return found;
}

export function cornerFit(snapshot: Snapshot, params: CornerParams): Detection {
  const out = empty();
  const largest = largestCorner(snapshot, params);
  const against = nearestAtCorners(snapshot, params);
  // The corner a layer should have, so the layer outside it is judged as it will be once this one is fixed.
  const suggested = new Map<number, number>();
  // Inner layers come later in the document, so this works from the inside out.
  for (const at of [...against.keys()].sort((a, b) => b - a)) {
    const outer = snapshot[at] as SnapshotElement;
    if (MEDIA.has(outer.tag)) continue;
    const compared = (against.get(at) ?? []).flatMap((found, corner) => {
      const radius = outer.corners?.[corner] ?? 0;
      if (!found || !rounded(outer, radius)) return [];
      if (found.near < params.minGapPx || found.far > params.nearPx) return [];
      const inner = snapshot[found.inner] as SnapshotElement;
      if (!runsAlongASide(outer, inner, params.nearPx)) return [];
      const drawnCorner = inner.corners?.[corner] ?? 0;
      // A pill or circle inside is its own shape, not a corner the box around it takes up.
      if (drawnCorner >= 1 && !rounded(inner, drawnCorner)) return [];
      const inside = suggested.get(found.inner) ?? drawnCorner;
      if (inside < 1 || found.near > params.nearRadii * inside) return [];
      // Uneven space gives a range: anything from the smaller sum to the larger is left alone.
      const low = Math.min(inside + found.near, largest);
      const high = Math.min(inside + found.far, largest);
      const fits =
        (radius >= low - params.tolerancePx && radius <= high + params.tolerancePx) ||
        // At or past the largest, where the layers want at least that much.
        (radius >= largest - params.tolerancePx &&
          inside + found.far >= largest - params.tolerancePx);
      return [{ fits, radius, inside, low, gap: found.near, selector: inner.selector }];
    });
    // One corner of the box that fits is a reason for its radius.
    if (!compared.length || compared.some((c) => c.fits)) continue;
    const worst = compared.reduce((a, b) =>
      Math.abs(b.radius - b.low) > Math.abs(a.radius - a.low) ? b : a,
    );
    suggested.set(at, worst.low);
    const [now, fit, inside, gap] = [worst.radius, worst.low, worst.inside, worst.gap].map(whole);
    const capped = worst.inside + worst.gap > largest ? `, held at the largest, ${largest}px` : '';
    add(
      out,
      'corner-fit',
      'rendered-corner-fit',
      outer,
      `${now}px corners; ${worst.selector} sits ${gap}px inside`,
      `Its ${now}px corners don't fit ${worst.selector}, ${gap}px inside it with ${inside}px corners: the two curves don't run together.`,
      `Advice: give it ${fit}px corners (the inner corner plus the space between${capped}), written as that sum in the project's styling; keep ${now}px if the design chooses it.`,
    );
  }
  // Reported from the inside out; read from the outside in.
  out.findings.reverse();
  return out;
}
