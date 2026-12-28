// Swash's own (build-an-explainer-image): the four checks the figures skill could only describe, for an SVG figure
// tagged as plugin/skills/design-explainer/figures.md says. A page without a tagged figure has nothing to check.
// Each detector reads the snapshot only: the data block and the points along a connector are collected with it.
import type { Snapshot, SnapshotElement } from '../../schemas/snapshot';
import { add, ancestors, empty, type Detection } from './shared';
import { emBoxes, intersection, type Box } from './textOverlap';

const SHAPES = ['rect', 'circle', 'ellipse'];

/** The numbers each rule's record holds. */
export interface LabelParams {
  /** Pixels two labels, or a label and a mark, must overlap by, across and down, to count as colliding. */
  overlapPx: number;
  /** The clear space a label keeps inside the box it names; text that touches the border reads as crowded. */
  paddingPx: number;
}
export interface ConnectorParams {
  /** How far inside a box a connector's point must be to count as crossing it, so one ending at its edge does not. */
  insetPx: number;
}
export interface ValueParams {
  /** How far a bar's length may be from the scale of the longest bar, as a share of its length. */
  scaleTolerance: number;
}

const attr = (e: SnapshotElement, name: string) => e.attributes[name];
const has = (e: SnapshotElement, name: string) => name in e.attributes;

/** Each tagged figure's root and everything drawn inside it. */
function figures(snapshot: Snapshot): { root: SnapshotElement; members: SnapshotElement[] }[] {
  return snapshot
    .filter((e) => has(e, 'data-figure'))
    .map((root) => ({
      root,
      members: snapshot.filter((e) => e !== root && ancestors(snapshot, e).includes(root)),
    }));
}

const paint = (e: SnapshotElement) => `${e.fill ?? ''} | ${e.stroke ?? ''}`;

// Every key entry has a visible mark it matches, every mark series has an entry, no two entries look alike. A
// figure with no key at all labels its marks directly, which the skill allows, so there is nothing to match.
export function figureKey(snapshot: Snapshot): Detection {
  const out = empty();
  const rule = 'figure-key-matches-marks';
  const detector = 'rendered-figure-key';
  for (const { members } of figures(snapshot)) {
    const keys = members.filter((e) => has(e, 'data-key'));
    if (!keys.length) continue;
    const marks = members.filter((e) => has(e, 'data-series'));
    for (const key of keys) {
      const id = attr(key, 'data-key');
      const own = marks.filter((m) => attr(m, 'data-series') === id);
      if (!own.length)
        add(
          out,
          rule,
          detector,
          key,
          `key entry ${id} has no mark`,
          `The key lists "${id}", but no mark in the figure belongs to that series.`,
          'Draw the series, or take the entry out of the key.',
        );
      else if (!own.some((m) => paint(m) === paint(key)))
        add(
          out,
          rule,
          detector,
          key,
          `key entry ${id} does not look like its marks`,
          `The key's swatch for "${id}" is not painted as the marks of that series are.`,
          'Paint the swatch exactly as its marks (fill, stroke and pattern).',
        );
    }
    for (const series of new Set(marks.map((m) => attr(m, 'data-series')))) {
      if (keys.some((k) => attr(k, 'data-key') === series)) continue;
      const first = marks.find((m) => attr(m, 'data-series') === series);
      if (first)
        add(
          out,
          rule,
          detector,
          first,
          `series ${series} has no key entry`,
          `The marks of "${series}" have no entry in the key.`,
          'Add a key entry for the series, or label its marks directly and drop the key.',
        );
    }
    for (const [i, key] of keys.entries()) {
      const twin = keys.slice(0, i).find((k) => paint(k) === paint(key));
      if (twin)
        add(
          out,
          rule,
          detector,
          key,
          `key entries ${attr(twin, 'data-key')} and ${attr(key, 'data-key')} look alike`,
          'Two key entries are painted the same, so a reader cannot tell the series apart.',
          'Give each series its own fill, shape or pattern.',
        );
    }
  }
  return out;
}

// A label stays inside its figure, inside the box it names, clear of the other labels and of any mark it does not label. A label may sit on
// the mark it names (a value inside its bar), which `data-label-for` says.
export function figureLabels(snapshot: Snapshot, { overlapPx, paddingPx }: LabelParams): Detection {
  const out = empty();
  const rule = 'figure-labels-clear';
  const detector = 'rendered-figure-labels';
  for (const { root, members } of figures(snapshot)) {
    const labels = members.filter((e) => e.text && e.textLines?.length);
    const shapes = members.filter(
      (e) => SHAPES.includes(e.tag) && (has(e, 'data-datum') || has(e, 'data-node')),
    );
    const boxes = new Map(labels.map((l) => [l, emBoxes(l)]));
    const clash = (a: Box[], b: Box[]) =>
      a.some((x) =>
        b.some((y) => {
          const hit = intersection(x, y);
          return hit && hit.width > overlapPx && hit.height > overlapPx;
        }),
      );
    for (const [i, label] of labels.entries()) {
      const mine = boxes.get(label) ?? [];
      const outside = mine.some(
        (b) =>
          b.x < root.box.x - 1 ||
          b.y < root.box.y - 1 ||
          b.x + b.width > root.box.x + root.box.width + 1 ||
          b.y + b.height > root.box.y + root.box.height + 1,
      );
      if (outside) {
        add(
          out,
          rule,
          detector,
          label,
          'runs past the edge of the figure',
          `The label "${label.text}" is cut off by the edge of its figure.`,
          'Shorten the label, make it smaller or move it inside the figure.',
        );
        continue;
      }
      const home = shapes.find(
        (n) => has(n, 'data-node') && attr(n, 'data-node') === attr(label, 'data-label-for'),
      );
      if (
        home &&
        mine.some(
          (b) =>
            b.x < home.box.x + paddingPx ||
            b.y < home.box.y + paddingPx ||
            b.x + b.width > home.box.x + home.box.width - paddingPx ||
            b.y + b.height > home.box.y + home.box.height - paddingPx,
        )
      ) {
        add(
          out,
          rule,
          detector,
          label,
          `runs past its box ${attr(home, 'data-node')}`,
          `The label "${label.text}" does not sit inside the box it belongs to with clear space around it.`,
          'Shorten the label, set it smaller or make the box larger, leaving a margin inside it.',
        );
        continue;
      }
      const other = labels.slice(0, i).find((o) => clash(mine, boxes.get(o) ?? []));
      if (other) {
        add(
          out,
          rule,
          detector,
          label,
          `overlaps the label ${other.selector}`,
          `The label "${label.text}" runs into the label "${other.text}".`,
          'Move one label, shorten it or set it smaller so each has its own space.',
        );
        continue;
      }
      const target = attr(label, 'data-label-for');
      const mark = shapes.find((s) => {
        const id = attr(s, 'data-datum') ?? attr(s, 'data-node');
        return id !== target && clash(mine, [s.box]);
      });
      const edge = mark
        ? undefined
        : members.find(
            (r) =>
              r.tag === 'rect' &&
              !has(r, 'data-datum') &&
              !has(r, 'data-node') &&
              clash(mine, [r.box]) &&
              !mine.every(
                (b) =>
                  b.x >= r.box.x &&
                  b.y >= r.box.y &&
                  b.x + b.width <= r.box.x + r.box.width &&
                  b.y + b.height <= r.box.y + r.box.height,
              ),
          );
      if (edge)
        add(
          out,
          rule,
          detector,
          label,
          'crosses the edge of a box',
          `The label "${label.text}" runs across the border of the box ${edge.selector}.`,
          'Move the label wholly inside the box or wholly outside it, or make the box larger.',
        );
      if (mark)
        add(
          out,
          rule,
          detector,
          label,
          `sits on mark ${attr(mark, 'data-datum') ?? attr(mark, 'data-node')}`,
          `The label "${label.text}" lies over a mark it does not name.`,
          'Move the label beside its own mark, or tag it with data-label-for if it belongs to that mark.',
        );
    }
  }
  return out;
}

// A connector joins two boxes and passes through no other: its path is sampled, and a point well inside another
// box is a crossing. A connector that names a box that is not drawn is reported too.
export function figureConnectors(snapshot: Snapshot, { insetPx }: ConnectorParams): Detection {
  const out = empty();
  const rule = 'figure-connectors-clear';
  const detector = 'rendered-figure-connectors';
  for (const { members } of figures(snapshot)) {
    const nodes = members.filter((e) => has(e, 'data-node'));
    for (const connector of members.filter((e) => has(e, 'data-connector'))) {
      const joined = [attr(connector, 'data-from'), attr(connector, 'data-to')];
      for (const id of joined)
        if (!nodes.some((n) => attr(n, 'data-node') === id))
          add(
            out,
            rule,
            detector,
            connector,
            `joins ${id ? `box ${id}, which is not drawn` : 'no box at one end'}`,
            'A connector must name, with data-from and data-to, the two boxes it joins.',
            'Tag each box with data-node and name both ends on the connector.',
          );
      for (const node of nodes) {
        const id = attr(node, 'data-node') ?? '';
        if (joined.includes(id)) continue;
        const { x, y, width, height } = node.box;
        const crosses = (connector.points ?? []).some(
          (p) =>
            p.x > x + insetPx &&
            p.x < x + width - insetPx &&
            p.y > y + insetPx &&
            p.y < y + height - insetPx,
        );
        if (crosses)
          add(
            out,
            rule,
            detector,
            connector,
            `crosses the box ${id}`,
            `This connector runs through the box "${id}", which it is not joined to.`,
            'Route the connector around the box, at right angles, or move the box.',
          );
      }
    }
  }
  return out;
}

interface Data {
  rows: { id: string; value: number }[];
  encodes?: 'width' | 'height' | 'count';
  each?: number;
}

function readData(raw: string): Data | undefined {
  try {
    const data = JSON.parse(raw) as Partial<Data>;
    const ok =
      Array.isArray(data.rows) &&
      data.rows.every((r) => typeof r?.id === 'string' && typeof r.value === 'number') &&
      [undefined, 'width', 'height', 'count'].includes(data.encodes) &&
      (data.encodes !== 'count' || typeof data.each === 'number');
    return ok ? (data as Data) : undefined;
  } catch {
    return undefined;
  }
}

// The suffixes of a shortened number, as the text of their exponent.
const MULTIPLIER: Record<string, string> = { k: '1e3', m: '1e6', b: '1e9', bn: '1e9' };

/** Whether a number written in the text (`1,200`, `3.5k`, `12%`) is the value, to the digits the text shows. */
export function textShowsValue(text: string, value: number): boolean {
  return [...text.matchAll(/([-\u2212]?\d[\d,]*(?:\.\d+)?)(\s?(?:bn|[kmb])\b)?/gi)].some((m) => {
    const written = (m[1] ?? '').replace('\u2212', '-');
    const scale = Number(MULTIPLIER[(m[2] ?? '').trim().toLowerCase()] ?? '1');
    const digits = written.split('.')[1]?.length ?? 0;
    return (
      Math.abs(parseFloat(written.replace(/,/g, '')) * scale - value) <=
      0.5 * 10 ** -digits * scale + 1e-9
    );
  });
}

// A value label is a number with at most a unit or a suffix: "Route 3" and "Q2" name a mark and are not compared.
const isValueText = (text: string) => /^[^a-z]*\d[^a-z]*(?:\s?(?:bn|[kmb]))?[^a-z]*$/i.test(text);

// The figure's data block holds the data it was given; the marks must draw it. A bar's length is in proportion to
// its value from zero, a count of marks times what each stands for is the value, a label that gives a number gives
// the row's value, and every row is drawn.
export function figureValues(snapshot: Snapshot, { scaleTolerance }: ValueParams): Detection {
  const out = empty();
  const rule = 'figure-values-match-data';
  const detector = 'rendered-figure-values';
  for (const { root, members } of figures(snapshot)) {
    const marks = members.filter((e) => has(e, 'data-datum'));
    const raw = attr(root, 'data-figure-data');
    const data = raw === undefined ? undefined : readData(raw);
    if (!data) {
      if (raw !== undefined || marks.length)
        add(
          out,
          rule,
          detector,
          root,
          raw === undefined
            ? 'has marks but no data block'
            : 'has a data block that cannot be read',
          'A figure carries the data it was given, as JSON in <metadata data-figure-data>, so its marks can be checked.',
          'Add the data block: {"rows":[{"id":"a","value":10}],"encodes":"width"}.',
        );
      continue;
    }
    for (const mark of marks)
      if (!data.rows.some((r) => r.id === attr(mark, 'data-datum')))
        add(
          out,
          rule,
          detector,
          mark,
          `draws row ${attr(mark, 'data-datum')}, which the data does not have`,
          "This mark stands for a row that is not in the figure's data.",
          'Remove the mark, or add the row to the data.',
        );
    const own = (id: string) => marks.filter((m) => attr(m, 'data-datum') === id);
    for (const row of data.rows)
      if (!own(row.id).length)
        add(
          out,
          rule,
          detector,
          root,
          `row ${row.id} has no mark`,
          `The data has a row "${row.id}", but nothing is drawn for it.`,
          'Draw the row, or take it out of the data.',
        );
    if (data.encodes === 'count') {
      for (const row of data.rows) {
        const drawn = own(row.id);
        if (drawn[0] && drawn.length * (data.each ?? 0) !== row.value)
          add(
            out,
            rule,
            detector,
            drawn[0],
            `row ${row.id} is drawn with ${drawn.length} marks of ${data.each}, not ${row.value}`,
            `Row "${row.id}" has ${row.value}, but its marks stand for ${drawn.length * (data.each ?? 0)}.`,
            'Draw as many marks as the value needs.',
          );
      }
    } else if (data.encodes) {
      const length = (id: string) =>
        own(id).reduce((sum, m) => sum + m.box[data.encodes as 'width' | 'height'], 0);
      const drawn = data.rows.filter((r) => own(r.id).length);
      // The longest bar sets the scale: it is the one a pixel of error moves least.
      const reference = drawn.reduce<Data['rows'][number] | undefined>(
        (best, r) => (!best || r.value > best.value ? r : best),
        undefined,
      );
      if (reference && reference.value > 0) {
        const perUnit = length(reference.id) / reference.value;
        for (const row of drawn) {
          const expected = row.value * perUnit;
          if (Math.abs(length(row.id) - expected) > Math.max(1, scaleTolerance * expected))
            add(
              out,
              rule,
              detector,
              own(row.id)[0] as SnapshotElement,
              `row ${row.id} is drawn to a different scale from the longest bar`,
              `Row "${row.id}" is ${Math.round(length(row.id))}px for ${row.value}, but the longest bar gives ${Math.round(expected)}px.`,
              'Size every bar from zero at one scale: length equals value times pixels per unit.',
            );
        }
      }
    }
    for (const label of members.filter((e) => has(e, 'data-label-for') && isValueText(e.text))) {
      const row = data.rows.find((r) => r.id === attr(label, 'data-label-for'));
      if (row && !textShowsValue(label.text, row.value))
        add(
          out,
          rule,
          detector,
          label,
          `says ${label.text} for ${row.value}`,
          `The label for row "${row.id}" gives a different number from the data.`,
          'Set the label from the data, in its shortest clear form.',
        );
    }
  }
  return out;
}
