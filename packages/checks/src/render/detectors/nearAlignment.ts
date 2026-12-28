// Swash's own, from the alignment near-miss spike (G.9): an edge a pixel or three off a
// line that three or more other elements share. A line is found by sorting each kind of edge once, so a page of n
// elements costs n log n, never n squared.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, empty, type Detection } from './shared';

export interface AlignParams {
  /** How far apart, in pixels, two edges may be and still sit on one line. */
  lineTolerancePx: number;
  /** The least and most an edge may be off a line to be a near-miss. */
  nearMinPx: number;
  nearMaxPx: number;
  /** How many other elements make a line. */
  lineMembers: number;
  /** A box this share of the page's width or more is a page wrapper, never a member of a line. */
  wrapperShare: number;
  /** An element with a side shorter than this is a rule or a speck, not a block. */
  minSidePx: number;
  /** A background at least this opaque, or a border on this many sides, makes a box. */
  fillAlpha: number;
  borderSides: number;
  /** Two elements count for each other's line only when this close: within one container, or in nearby ones. */
  sameContainerGapPx: number;
  nearbyContainerGapPx: number;
}

type Edge = 'left' | 'right' | 'top' | 'bottom';
// The middle of an element is a line too: something centred on a line of its neighbours is aligned, not a near-miss,
// but only an edge is ever reported.
type Kind = Edge | 'centreX' | 'centreY';
const EDGES: Record<Kind, (e: SnapshotElement) => number> = {
  left: (e) => e.box.x,
  right: (e) => e.box.x + e.box.width,
  top: (e) => e.box.y,
  bottom: (e) => e.box.y + e.box.height,
  centreX: (e) => e.box.x + e.box.width / 2,
  centreY: (e) => e.box.y + e.box.height / 2,
};
// An element is judged on one family at a time: if one of its edges is on a line, it is aligned that way.
const FAMILIES: Kind[][] = [
  ['left', 'right', 'centreX'],
  ['top', 'bottom', 'centreY'],
];
const SECTIONS = [
  'header',
  'nav',
  'main',
  'section',
  'article',
  'aside',
  'footer',
  'figure',
  'form',
  'table',
  'ul',
  'ol',
  'dl',
  'fieldset',
];
const MEDIA_TAGS = ['img', 'svg', 'canvas', 'video', 'picture'];
const tenth = (n: number) => Number(n.toFixed(1));

interface Line {
  at: number;
  members: number[];
}

/** Whether an element is drawn as a box or a block of content: text, media, or a fill, border or shadow. */
function isContent(e: SnapshotElement, params: AlignParams): boolean {
  // A run of text inside a line (a span, a strong) goes where the line puts it; only its block can be aligned.
  if (e.display === 'inline') return false;
  const sides = [e.border.top, e.border.right, e.border.bottom, e.border.left];
  return (
    e.text !== '' ||
    MEDIA_TAGS.includes(e.tag) ||
    e.backgroundColor.a > params.fillAlpha ||
    e.boxShadow !== 'none' ||
    sides.filter((s) => s.width > 0 && s.style !== 'none').length >= params.borderSides
  );
}

export function nearAlignment(snapshot: Snapshot, params: AlignParams): Detection {
  const out = empty();
  const pageWidth = snapshot[0]?.box.width ?? 0;
  const inSvg = (i: number) => {
    for (let p = snapshot[i]?.parent ?? null; p !== null; p = snapshot[p]?.parent ?? null)
      if (snapshot[p]?.tag === 'svg') return true;
    return false;
  };
  const candidates = snapshot.flatMap((e, i) =>
    i > 0 &&
    !['html', 'body'].includes(e.tag) &&
    e.box.width >= params.minSidePx &&
    e.box.height >= params.minSidePx &&
    e.box.width < pageWidth * params.wrapperShare &&
    isContent(e, params) &&
    !inSvg(i)
      ? [i]
      : [],
  );
  const parentChain = (i: number) => {
    const chain = new Set<number>();
    for (let p = snapshot[i]?.parent ?? null; p !== null; p = snapshot[p]?.parent ?? null)
      chain.add(p);
    return chain;
  };
  // An element's container: the nearest ancestor that is a section, a drawn box or a grid or flex layout, else the
  // page. A line counts for an element only if its members are near it in the same or a neighbouring container, so
  // two parts of a page with nothing to do with each other are not held to one line.
  const containers: (number | undefined)[] = [];
  const containerOf = (i: number): number => {
    const known = containers[i];
    if (known !== undefined) return known;
    let found = 0;
    for (
      let p = snapshot[i]?.parent ?? null;
      p !== null && !found;
      p = snapshot[p]?.parent ?? null
    ) {
      const e = snapshot[p] as SnapshotElement;
      if (
        p > 0 &&
        (SECTIONS.includes(e.tag) ||
          (isContent(e, params) && e.text === '') ||
          /grid|flex/.test(e.display ?? ''))
      )
        found = p;
    }
    return (containers[i] = found);
  };
  const gap = (a: SnapshotElement, b: SnapshotElement) =>
    Math.hypot(
      Math.max(0, a.box.x - (b.box.x + b.box.width), b.box.x - (a.box.x + a.box.width)),
      Math.max(0, a.box.y - (b.box.y + b.box.height), b.box.y - (a.box.y + a.box.height)),
    );
  const near = (a: number, b: number) => {
    const distance = gap(snapshot[a] as SnapshotElement, snapshot[b] as SnapshotElement);
    const ca = containerOf(a);
    const cb = containerOf(b);
    if (ca === cb)
      return distance <= (ca ? params.sameContainerGapPx : params.nearbyContainerGapPx);
    if (distance > params.nearbyContainerGapPx) return false;
    const pa = ca ? containerOf(ca) : 0;
    const pb = cb ? containerOf(cb) : 0;
    return pa === pb || pa === cb || ca === pb;
  };
  // An edge flush with its parent's border or padding edge is put there by the parent (a bar filling a bordered
  // track), not nudged.
  const placedByParent = (i: number, kind: Edge, v: number) => {
    const parent = snapshot[snapshot[i]?.parent ?? -1];
    if (!parent) return false;
    const side = kind === 'left' || kind === 'top' ? 1 : -1;
    const [start, border, padding] =
      kind === 'left'
        ? [parent.box.x, parent.border.left.width, parent.padding.left]
        : kind === 'top'
          ? [parent.box.y, parent.border.top.width, parent.padding.top]
          : kind === 'right'
            ? [parent.box.x + parent.box.width, parent.border.right.width, parent.padding.right]
            : [parent.box.y + parent.box.height, parent.border.bottom.width, parent.padding.bottom];
    return [start + side * border, start + side * (border + padding)].some(
      (inner) => Math.abs(inner - v) <= params.lineTolerancePx,
    );
  };
  // Nested elements are one block, so a wrapper and its child on one edge are not two members of a line. Only
  // the first `wanted` members that are near and not nested are looked for, which keeps a long line cheap to judge.
  function nearby(i: number, members: number[], wanted: number): number[] {
    const mine = parentChain(i);
    const found: number[] = [];
    for (const m of members) {
      if (m === i || mine.has(m) || parentChain(m).has(i) || !near(i, m)) continue;
      found.push(m);
      if (found.length === wanted) break;
    }
    return found;
  }

  const lines = {} as Record<Kind, Line[]>;
  const lineOf = {} as Record<Kind, Map<number, Line>>;
  for (const kind of Object.keys(EDGES) as Kind[]) {
    const edge = EDGES[kind];
    const sorted = candidates
      .map((i) => ({ i, v: edge(snapshot[i] as SnapshotElement) }))
      .sort((a, b) => a.v - b.v);
    const clusters: { anchor: number; members: number[]; values: number[] }[] = [];
    for (const { i, v } of sorted) {
      const last = clusters[clusters.length - 1];
      if (last && v - last.anchor < params.lineTolerancePx) {
        last.members.push(i);
        last.values.push(v);
      } else clusters.push({ anchor: v, members: [i], values: [v] });
    }
    lineOf[kind] = new Map();
    lines[kind] = clusters.map((c) => {
      const line = {
        at: c.values.reduce((a, b) => a + b, 0) / c.values.length,
        members: c.members,
      };
      for (const m of c.members) lineOf[kind].set(m, line);
      return line;
    });
  }

  const flagged: number[] = [];
  for (const i of candidates) {
    const above = parentChain(i);
    if (flagged.some((f) => above.has(f))) continue;
    const element = snapshot[i] as SnapshotElement;
    for (const family of FAMILIES) {
      if (family.some((k) => (lineOf[k].get(i)?.members.length ?? 0) > params.lineMembers - 1))
        continue;
      let best: { kind: Edge; line: Line; others: number[]; off: number } | undefined;
      for (const kind of family) {
        if (kind === 'centreX' || kind === 'centreY') continue;
        const v = EDGES[kind](element);
        if (placedByParent(i, kind, v)) continue;
        // The lines are sorted by position, so the few near this edge are found by search.
        let lo = 0;
        let hi = lines[kind].length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if ((lines[kind][mid] as Line).at < v - params.nearMaxPx - 1) lo = mid + 1;
          else hi = mid;
        }
        for (let k = lo; k < lines[kind].length; k++) {
          const line = lines[kind][k] as Line;
          if (line.at > v + params.nearMaxPx + 1) break;
          const off = tenth(v - line.at);
          if (Math.abs(off) < params.nearMinPx || Math.abs(off) > params.nearMaxPx) continue;
          const others = nearby(i, line.members, params.lineMembers);
          if (others.length < params.lineMembers) continue;
          if (
            !best ||
            line.members.length > best.line.members.length ||
            (line.members.length === best.line.members.length && Math.abs(off) < Math.abs(best.off))
          )
            best = { kind, line, others, off };
        }
      }
      if (!best) continue;
      flagged.push(i);
      const at = tenth(best.line.at);
      const names = best.others.map((m) => snapshot[m]?.selector).join(', ');
      add(
        out,
        'near-alignment',
        'rendered-near-alignment',
        element,
        `${best.kind} edge at ${tenth(EDGES[best.kind](element))}px; ${best.line.members.length} elements share a line at ${at}px`,
        `Its ${best.kind} edge is ${Math.abs(best.off)}px ${best.off > 0 ? 'past' : 'short of'} the line at ${at}px that ${names} share.`,
        `Put its ${best.kind} edge on ${at}px, or move it clearly off that line.`,
      );
      break;
    }
  }
  return out;
}
