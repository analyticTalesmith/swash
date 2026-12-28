// From ../prism src/browser/collect.ts at e84c223. Changes, from Swash's design-check: an element's parent is
// its nearest collected ancestor, each element keeps its text lines, the collector keeps aria-level and the
// placeholder marks, it returns the elements beside the snapshot for detectors that ask the page, and it skips
// elements clipped to nothing (screen-reader-only text, focus guards). It keeps `data-reading` (a deck marks a talk), `data-headline` (a social
// image marks its headline) and what the figure rules read of an SVG figure: its data attributes, its data block, an element's paint and the
// points along a connector, and each corner's radius.
import type { Snapshot, Colour } from '../schemas/snapshot';
const STEPS = 4;
/** The attributes an SVG figure is tagged with (plugin/skills/design-explainer/figures.md). */
const FIGURE_ATTRIBUTES = [
  'data-figure',
  'data-datum',
  'data-series',
  'data-key',
  'data-label-for',
  'data-node',
  'data-connector',
  'data-from',
  'data-to',
];
/** The marks of a printed piece's flat layout (plugin/skills/design-social-image/printed-piece.md). */
const PRINT_ATTRIBUTES = ['data-flat', 'data-panel', 'data-dieline', 'data-cut', 'data-fold'];
/** The lines a word or a box is measured against: a figure's connectors, and where paper is cut or folded. */
const LINES = '[data-connector], [data-cut], [data-fold]';
/** How far apart, in pixels, the points sampled along a connector, cut or fold are. */
const CONNECTOR_STEP = 2;

/** The points along a connector, cut or fold, in page coordinates; none for an element that is not a drawn path. */
function pathPoints(element: Element): { x: number; y: number }[] | undefined {
  if (!(element instanceof SVGGeometryElement) || !element.closest(LINES)) return;
  const matrix = element.getScreenCTM();
  if (!matrix) return;
  const length = element.getTotalLength();
  const points = [];
  for (let at = 0; at <= length + CONNECTOR_STEP; at += CONNECTOR_STEP) {
    const point = element.getPointAtLength(Math.min(at, length)).matrixTransform(matrix);
    points.push({ x: point.x + scrollX, y: point.y + scrollY });
  }
  return points;
}
function selector(element: Element): string {
  const nodes: Element[] = [];
  for (let node: Element | null = element; node && nodes.length < STEPS; node = node.parentElement)
    nodes.push(node);
  const marked = nodes.findIndex((node) => node.hasAttribute('data-swash-id'));
  const identified = nodes.findIndex((node) => node.id);
  const anchor = marked >= 0 ? marked : identified;
  const parts = nodes.slice(0, anchor >= 0 ? anchor : nodes.length).map((node) => {
    let part = node.tagName.toLowerCase();
    if (node.classList[0]) part += `.${CSS.escape(node.classList[0])}`;
    const siblings = node.parentElement
      ? [...node.parentElement.children].filter((sibling) => sibling.tagName === node.tagName)
      : [];
    if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`;
    return part;
  });
  const node = nodes[anchor];
  if (node) {
    parts.push(
      marked >= 0
        ? `[data-swash-id="${CSS.escape(node.getAttribute('data-swash-id') ?? '')}"]`
        : `#${CSS.escape(node.id)}`,
    );
  }
  return parts.reverse().join(' > ');
}
/**
 * Whether an element is clipped to nothing: `clip-path: inset(50%)` (Tailwind's sr-only, Base UI's focus
 * guards) or the older `clip: rect(0 0 0 0)`. Nothing of it renders, so nothing of it is checked.
 */
function clippedAway(style: CSSStyleDeclaration): boolean {
  const inset = style.clipPath.match(/^inset\(([^)]*)\)$/);
  if (inset?.[1]?.split(/\s+/).every((side) => side === '50%')) return true;
  return /^rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)$/.test(style.clip);
}

/**
 * The corner radii in pixels, clockwise from the top left, as declared; a percentage is of the shorter side, which is
 * how `50%` rounds a pill.
 */
function radii(style: CSSStyleDeclaration, rect: DOMRect): number[] {
  return [
    style.borderTopLeftRadius,
    style.borderTopRightRadius,
    style.borderBottomRightRadius,
    style.borderBottomLeftRadius,
  ].map((value) =>
    value.endsWith('%')
      ? (parseFloat(value) / 100) * Math.min(rect.width, rect.height)
      : parseFloat(value) || 0,
  );
}

/** Every shown element of the page, leaving out `skip` and what it holds. */
export function collect(skip?: Element): Snapshot {
  return collectElements(skip).snapshot;
}

/** The snapshot, and the page element behind each of its entries (same index). */
export function collectElements(skip?: Element): { snapshot: Snapshot; elements: Element[] } {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable.');
  const colour = (value: string): Colour => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    const data = context.getImageData(0, 0, 1, 1).data;
    return { r: data[0] ?? 0, g: data[1] ?? 0, b: data[2] ?? 0, a: (data[3] ?? 0) / 255 };
  };
  const result: Snapshot = [];
  const indices = new Map<Element, number>();
  const elements: Element[] = [];
  // The nearest ancestor that was collected. The direct parent is lost when it has no box (display: contents,
  // a float-collapsed or zero-height wrapper); the chain then stopped there, and backgrounds above it were missed.
  const collectedAncestor = (element: Element): number | null => {
    for (let node = element.parentElement; node; node = node.parentElement) {
      const index = indices.get(node);
      if (index !== undefined) return index;
    }
    return null;
  };
  for (const element of document.querySelectorAll('*')) {
    if (skip?.contains(element)) continue;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    // A straight horizontal or vertical connector, or a line in a key, has a box of no width or no height, but it is
    // drawn.
    const drawnLine =
      (element.closest(LINES) || element.hasAttribute('data-key')) && (rect.width || rect.height);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      (!drawnLine && (!rect.width || !rect.height))
    )
      continue;
    let shown = true;
    for (let node: Element | null = element; node; node = node.parentElement) {
      const ancestor = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      const clips = ancestor.overflowX !== 'visible' || ancestor.overflowY !== 'visible';
      if (
        Number(ancestor.opacity) === 0 ||
        clippedAway(ancestor) ||
        // Screen-reader-only text: a box of at most one pixel that clips what it holds. A one-pixel box that
        // lets its content show still renders, and is still checked.
        (clips &&
          (node === element
            ? box.width <= 1 && box.height <= 1
            : box.width <= 1 || box.height <= 1))
      ) {
        shown = false;
        break;
      }
    }
    if (!shown) continue;
    const nodes = [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE);
    const text = nodes
      .map((node) => node.textContent)
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
    const lines = new Set<number>();
    const textRects: DOMRect[] = [];
    for (const node of nodes) {
      if (!node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const line of range.getClientRects())
        if (line.width && line.height) {
          lines.add(line.top);
          textRects.push(line);
        }
    }
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const attributes: Record<string, string> = {};
    for (const name of [
      'type',
      'role',
      'href',
      'tabindex',
      'disabled',
      'aria-disabled',
      'aria-level',
      'aria-selected',
      'aria-pressed',
      'aria-checked',
      'aria-current',
      'aria-live',
      'data-reading',
      'data-headline',
      'data-chart',
      'data-swash-id',
      'data-swash-placeholder',
      ...FIGURE_ATTRIBUTES,
      ...PRINT_ATTRIBUTES,
    ])
      if (element.hasAttribute(name)) attributes[name] = element.getAttribute(name) ?? '';
    // A printer's template marks a whole group of lines at once, so each line in it takes the group's mark.
    if (element instanceof SVGGeometryElement)
      for (const name of ['data-cut', 'data-fold'])
        if (element.closest(`g[${name}]`)) attributes[name] ??= '';
    // The data block of a figure travels in the figure's own markup, so the exported SVG carries it too.
    if (element.hasAttribute('data-figure')) {
      const data = element.querySelector('metadata[data-figure-data]')?.textContent;
      if (data) attributes['data-figure-data'] = data;
    }
    const svg = element instanceof SVGElement;
    const corners = radii(style, rect);
    const points = pathPoints(element);
    const border = (side: 'Top' | 'Right' | 'Bottom' | 'Left') => ({
      width: parseFloat(style[`border${side}Width`]) || 0,
      style: style[`border${side}Style`],
      colour: colour(style[`border${side}Color`]),
    });
    indices.set(element, result.length);
    elements.push(element);
    result.push({
      selector: selector(element),
      tag: element.tagName.toLowerCase(),
      attributes,
      text,
      box: { x: rect.x + scrollX, y: rect.y + scrollY, width: rect.width, height: rect.height },
      textBounds: textRects.length
        ? {
            x: Math.min(...textRects.map((r) => r.left)) + scrollX,
            y: Math.min(...textRects.map((r) => r.top)) + scrollY,
            width:
              Math.max(...textRects.map((r) => r.right)) -
              Math.min(...textRects.map((r) => r.left)),
            height:
              Math.max(...textRects.map((r) => r.bottom)) -
              Math.min(...textRects.map((r) => r.top)),
          }
        : null,
      textLines: textRects.map((r) => ({
        x: r.left + scrollX,
        y: r.top + scrollY,
        width: r.width,
        height: r.height,
      })),
      scroll: { width: element.scrollWidth, height: element.scrollHeight },
      client: { width: element.clientWidth, height: element.clientHeight },
      overflowX: style.overflowX,
      overflowY: style.overflowY,
      textOverflow: style.textOverflow,
      parent: collectedAncestor(element),
      color: colour(style.color),
      backgroundColor: colour(style.backgroundColor),
      backgroundImage: style.backgroundImage,
      boxShadow: style.boxShadow,
      opacity: Number(style.opacity),
      fontSize: parseFloat(style.fontSize),
      fontWeight: parseFloat(style.fontWeight),
      fontFamily: style.fontFamily,
      appearance: style.appearance,
      padding: {
        top: parseFloat(style.paddingTop),
        right: parseFloat(style.paddingRight),
        bottom: parseFloat(style.paddingBottom),
        left: parseFloat(style.paddingLeft),
      },
      border: {
        top: border('Top'),
        right: border('Right'),
        bottom: border('Bottom'),
        left: border('Left'),
      },
      display: style.display,
      borderRadius: Math.min(...corners),
      corners,
      averageCharacterWidth: text ? context.measureText(text).width / text.length : 0,
      wraps: lines.size > 1,
      ...(svg
        ? {
            fill: style.fill,
            stroke: `${style.stroke} ${style.strokeWidth} ${style.strokeDasharray}`,
          }
        : {}),
      ...(points ? { points } : {}),
    });
  }
  return { snapshot: result, elements };
}
