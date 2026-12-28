#!/usr/bin/env node
// Usage: node outline.mjs <logo.svg> --out <shapes.svg> [--fonts <fonts.css>] [--browser <path>]
// Turns an SVG's live text into shapes, so a logo looks the same where its font is not installed. Each <text> is
// replaced by one <path> of the letters as an installed Chrome or Edge sets them (kerning, ligatures, letter
// spacing, text on a path), and nothing else in the file is changed. No font library is needed: text under a 3D
// transform can't be printed to PDF as text, so the browser writes the glyphs' outlines into the file, and those
// are read back. --fonts names a stylesheet of @font-face rules, for a face that is not installed. Prints one line
// of JSON: { svg, texts, fonts, overlaps, note }, where fonts are the faces that drew the letters: compare them with
// the faces asked for, since a missing one is silently replaced. overlaps says outlines overlap, which the browser
// cannot merge; note then says what to do. One text element comes out in one color, so give a word in
// two colors two elements. Exit 1 with the reason when it cannot.

import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';
import { printToPdf } from './lib/browser-pdf.mjs';
import { xmlProblem } from './look.mjs';

// The longer side the text is drawn at: large enough that the outlines lose nothing to the PDF's rounding.
const DRAWN = 2000;
// What sets the type, which the outlines no longer need. The paint and the transform stay.
const TYPE_ATTRIBUTES =
  /\s(?:x|y|dx|dy|rotate|textLength|lengthAdjust|text-anchor|dominant-baseline|letter-spacing|word-spacing|kerning|xml:space|font(?:-[\w-]+)?)\s*=\s*(?:"[^"]*"|'[^']*')/g;

/** Each <text> element: where it stands in the file, its opening tag and the opening tags of what holds it. */
function textElements(svg) {
  const masked = svg.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, (hidden) =>
    ' '.repeat(hidden.length),
  );
  const open = [];
  const found = [];
  for (const tag of masked.matchAll(/<(\/?)([A-Za-z_][\w:.-]*)(?:"[^"]*"|'[^']*'|[^>"'])*>/g)) {
    const [text, closing, name] = tag;
    if (closing) {
      const element = open.pop();
      if (name === 'text')
        found.push({
          start: element.start,
          end: tag.index + text.length,
          open: element.tag,
          holders: open.slice(1).map((holder) => holder.tag),
        });
    } else if (!text.endsWith('/>')) {
      open.push({ start: tag.index, tag: svg.slice(tag.index, tag.index + text.length) });
    }
  }
  return found;
}

const without = (tag, names) =>
  tag.replace(new RegExp(`\\s(?:${names})\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'g'), '');

/** The SVG's viewBox, or one made from its width and height. */
function viewBox(root) {
  const read = (name) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)["']`).exec(root)?.[1];
  const box = read('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number) ?? [0, 0, parseFloat(read('width')), parseFloat(read('height'))];
  if (!(box[2] > 0) || !(box[3] > 0))
    throw new Error('The <svg> needs a viewBox, or a width and height.');
  return box;
}

/**
 * A page that draws one text element alone, where it stands in its own coordinates. The groups that hold it pass
 * on their type, without their transforms; the whole file sits in <defs>, so its styles apply and a path the text
 * follows can be found, and nothing else is drawn. The file may come from anyone and is set inline, so the page's
 * policy runs no script and fetches nothing but local styles and fonts. A transform or a background set by CSS
 * would be baked into the letters, so both are switched off.
 */
function textPage(svg, root, element, width, height, fonts) {
  const box = viewBox(root).join(' ');
  const inner = svg.slice(svg.indexOf(root) + root.length, svg.lastIndexOf('</'));
  const holders = element.holders.map((tag) =>
    without(tag, 'transform|mask|clip-path|filter|opacity|display|visibility').replace(
      /^<[\w:.-]+/,
      '<g data-holder=""',
    ),
  );
  const text =
    without(element.open, 'transform') +
    svg.slice(element.start + element.open.length, element.end);
  const link = fonts ? `<link rel="stylesheet" href="${pathToFileURL(path.resolve(fonts))}">` : '';
  const drawnRoot = without(root, 'width|height|viewBox|preserveAspectRatio').replace(
    />$/,
    ` viewBox="${box}" preserveAspectRatio="xMinYMin meet">`,
  );
  return `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline' file:;font-src file: data:">${link}<style>
*{background:none!important}
[data-holder],[data-holder]>text,body>div>svg>text{transform:none!important;translate:none!important;rotate:none!important;scale:none!important}
[data-holder]{opacity:1!important;filter:none!important;mask:none!important;clip-path:none!important}
@page{size:${width}px ${height}px;margin:0}html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden}
div{transform:perspective(100000px) rotateY(0.001deg)}
body>div>svg{display:block;width:${width}px!important;height:${height}px!important}
text,text *{fill:#000!important;stroke:none!important;opacity:1!important;fill-opacity:1!important;filter:none!important;mix-blend-mode:normal!important}
</style><div>${drawnRoot}<defs>${inner}</defs>${holders.join('')}${text}${'</g>'.repeat(holders.length)}</svg></div>`;
}

const multiply = ([a, b, c, d, e, f], [A, B, C, D, E, F]) => [
  a * A + b * C,
  a * B + b * D,
  c * A + d * C,
  c * B + d * D,
  e * A + f * C + E,
  e * B + f * D + F,
];

/**
 * The filled paths on the first page of a PDF the browser printed, as [command, [x, y]...] in CSS pixels from the
 * page's top left. Text, clips and strokes are passed over.
 */
function filledPaths(pdf) {
  const source = pdf.toString('latin1');
  const page = /\/Type \/Page\b(?:(?!endobj)[\s\S])*?endobj/.exec(source)?.[0] ?? '';
  const contents = /\/Contents (\d+) 0 R/.exec(page)?.[1];
  const height = Number(/\/MediaBox \[0 0 [\d.]+ ([\d.]+)\]/.exec(page)?.[1]);
  const header = new RegExp(
    `\\n${contents} 0 obj\\s*<<((?:(?!endobj)[\\s\\S])*?)>>\\s*stream\\r?\\n`,
  );
  const object = header.exec(source);
  if (!object || !height) throw new Error('The browser printed a page this can’t read.');
  const start = object.index + object[0].length;
  const bytes = pdf.subarray(start, source.indexOf('endstream', start));
  const stream = (object[1].includes('FlateDecode') ? inflateSync(bytes) : bytes).toString(
    'latin1',
  );

  const paths = [];
  const saved = [];
  let matrix = [1, 0, 0, 1, 0, 0];
  let path = [];
  let args = [];
  const point = (x, y) => {
    const [a, b, c, d, e, f] = matrix;
    return [(a * x + c * y + e) / 0.75, (height - (b * x + d * y + f)) / 0.75];
  };
  for (const [token] of stream.matchAll(
    /<<|>>|<[^<>]*>|\((?:\\.|[^\\)])*\)|\[|\]|[^\s<>[\]()]+/g,
  )) {
    if (/^[-+.\d]/.test(token)) args.push(Number(token));
    else if (/^[[\]<(/>]/.test(token)) continue;
    else {
      if (token === 'q') saved.push(matrix);
      else if (token === 'Q') matrix = saved.pop();
      else if (token === 'cm') matrix = multiply(args.slice(-6), matrix);
      else if (token === 'm') path.push(['M', point(...args)]);
      else if (token === 'l') path.push(['L', point(...args)]);
      else if (token === 'c')
        path.push(['C', point(args[0], args[1]), point(args[2], args[3]), point(args[4], args[5])]);
      else if (token === 'v')
        path.push(['C', path.at(-1).at(-1), point(args[0], args[1]), point(args[2], args[3])]);
      else if (token === 'y')
        path.push(['C', point(args[0], args[1]), point(args[2], args[3]), point(args[2], args[3])]);
      else if (token === 'h') path.push(['Z']);
      else if (token === 're') {
        const [x, y, w, h] = args;
        path.push(['M', point(x, y)], ['L', point(x + w, y)]);
        path.push(['L', point(x + w, y + h)], ['L', point(x, y + h)], ['Z']);
      } else if (/^(?:f\*?|F|[Bb]\*?)$/.test(token)) {
        paths.push(...path);
        path = [];
      } else if (/^[nsS]$/.test(token)) path = [];
      else if (token === 'Do')
        throw new Error('The browser drew the text as a picture, not as shapes.');
      args = [];
    }
  }
  return paths;
}

/** The paths as runs of straight segments, one run a contour, each curve cut into pieces. */
function contours(paths) {
  const runs = [];
  let run = [];
  for (const [command, ...points] of paths) {
    if (command === 'M') runs.push((run = [points[0]]));
    else if (command === 'L') run.push(points[0]);
    else if (command === 'Z') run.push(run[0]);
    else {
      const [p0, [p1, p2, p3]] = [run.at(-1), points];
      for (let step = 1; step <= 8; step++) {
        const u = step / 8;
        const at = (i) =>
          (1 - u) ** 3 * p0[i] +
          3 * (1 - u) ** 2 * u * p1[i] +
          3 * (1 - u) * u ** 2 * p2[i] +
          u ** 3 * p3[i];
        run.push([at(0), at(1)]);
      }
    }
  }
  return runs;
}

/**
 * Whether outlines overlap: whether anywhere is wound round twice or more in one direction, so that nonzero and
 * even-odd fill differ. Counters wind the other way and
 * count back to zero. Variable fonts build letters from overlapping pieces, and script faces and tight spacing run
 * letters together: filled as they are they look right, but an even-odd cut or a cutting machine takes each overlap
 * for a hole.
 */
function overlapping(paths) {
  const edges = contours(paths).flatMap((run) =>
    run.slice(1).map((b, i) => [run[i], b, Math.sign(b[1] - run[i][1])]),
  );
  const ys = edges.flatMap(([a, b]) => [a[1], b[1]]);
  // One line across for each drawn pixel, off the whole numbers where corners sit.
  for (let y = Math.min(...ys) + 0.517; y < Math.max(...ys); y++) {
    const cuts = edges
      .filter(([a, b]) => a[1] < y !== b[1] < y)
      .map(([a, b, turn]) => ({ x: a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), turn }))
      .sort((s, u) => s.x - u.x);
    let wound = 0;
    for (let i = 0; i < cuts.length - 1; i++) {
      wound += cuts[i].turn;
      // Under half a pixel wide is two edges that coincide, not an overlap.
      if (Math.abs(wound) > 1 && cuts[i + 1].x - cuts[i].x > 0.5) return true;
    }
  }
  return false;
}

/** The names of the faces a printed PDF embeds. */
function faces(pdf) {
  const names = pdf
    .toString('latin1')
    .matchAll(/\/BaseFont \/(?:[A-Z]{6}\+)?([^\s/<>[\]]+)|\/FontFamily \(([^)]*)\)/g);
  return [...names].map((found) => found[1] ?? found[2]);
}

/** One text element's letters as SVG path data, in the coordinates the element stood in, with the faces used. */
async function outlineText(svg, root, element, { fonts, browser }, folder) {
  const [minX, minY, boxWidth, boxHeight] = viewBox(root);
  const drawn = DRAWN / Math.max(boxWidth, boxHeight);
  const width = Math.ceil(boxWidth * drawn);
  const height = Math.ceil(boxHeight * drawn);
  const scale = Math.min(width / boxWidth, height / boxHeight);
  const page = path.join(folder, 'text.html');
  const pdf = path.join(folder, 'text.pdf');
  writeFileSync(page, textPage(svg, root, element, width, height, fonts));
  await printToPdf(page, pdf, { browser });
  const printed = readFileSync(pdf);
  const number = (value) => String(Number(value.toFixed(3)));
  const paths = filledPaths(printed);
  const d = paths
    .map(
      ([command, ...points]) =>
        command +
        points.map(([x, y]) => `${number(minX + x / scale)} ${number(minY + y / scale)}`).join(' '),
    )
    .join('');
  if (!d) {
    const words = svg.slice(element.start, element.end).replace(/<[^>]*>/g, '');
    throw new Error(`The text "${words}" drew no shapes.`);
  }
  return { d, fonts: faces(printed), overlaps: overlapping(paths) };
}

/** The SVG with each <text> turned into a path, their number, the faces that drew them and whether any overlap. */
export async function outline(file, options = {}) {
  const svg = readFileSync(file, 'utf8');
  const problem = xmlProblem(svg);
  if (problem) throw new Error(`${path.basename(file)}: ${problem}.`);
  if (options.fonts && !existsSync(options.fonts))
    throw new Error(`No such stylesheet: ${options.fonts}`);
  const root = /<svg\b(?:"[^"]*"|'[^']*'|[^>"'])*>/.exec(svg)[0];
  const elements = textElements(svg);
  if (!elements.length)
    throw new Error(`${path.basename(file)} has no <text> to turn into shapes.`);
  const folder = mkdtempSync(path.join(tmpdir(), 'swash-outline-'));
  const used = new Set();
  let result = '';
  let from = 0;
  let overlaps = false;
  try {
    for (const element of elements) {
      const { d, fonts, ...drawn } = await outlineText(svg, root, element, options, folder);
      overlaps ||= drawn.overlaps;
      fonts.forEach((font) => used.add(font));
      const group = element.open.replace(/^<text/, '<g').replace(TYPE_ATTRIBUTES, '');
      result += `${svg.slice(from, element.start)}${group}<path d="${d}"/></g>`;
      from = element.end;
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return { svg: result + svg.slice(from), texts: elements.length, fonts: [...used], overlaps };
}

async function main(argv) {
  const args = {};
  const files = [];
  for (let i = 0; i < argv.length; i++)
    if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[++i];
    else files.push(argv[i]);
  if (!files[0] || !args.out)
    throw new Error(
      'Usage: outline.mjs <logo.svg> --out <shapes.svg> [--fonts <fonts.css>] [--browser <path>]',
    );
  const { svg, texts, fonts, overlaps } = await outline(files[0], args);
  writeFileSync(args.out, svg);
  const note = overlaps
    ? 'Some outlines overlap. Filled, they look right; cut them out of a shape with a <mask>, never fill-rule="evenodd", and merge them (a vector editor’s union) or use a font that is not variable before a cutting machine gets the file.'
    : undefined;
  console.log(JSON.stringify({ svg: path.resolve(args.out), texts, fonts, overlaps, note }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
