#!/usr/bin/env node
// Usage: node look.mjs <picture.svg> ... --size <label>=<width>x<height> ... [--ground <css color>] [--fonts <fonts.css>] [--out <png>] [--browser <path>]
// The look step of drawing a picture: draws the SVG with an installed Chrome or Edge (the browser finding and drawing
// of export-image.mjs) at each size it will be shown, side by side and labeled on one PNG at real pixels, so Claude
// can open the PNG and ask what a stranger would call it. The sizes come from where the picture goes: a hero at
// desktop and phone width, a social card, a frame, plus a thumbnail. Several pictures (candidates to choose between)
// are drawn side by side, a row for each size. They stand on white, or on the --ground named. No file is changed. The PNG goes
// to the system's temporary folder unless --out names it. Prints one line of JSON: { png, sizes: [{ label, width,
// height }] }. The picture is drawn through <img>, in the browser's default color scheme, so a prefers-color-scheme
// dark variant is not shown and external resources (an <image href>, a web font) do not load. --fonts names a
// stylesheet of @font-face rules for the faces the work uses; the picture is then set inline in the page so its
// text is drawn in them, as it will be printed. Exit 1 with the reason when the file is not well formed XML (a broken SVG renders blank) or no browser is found.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseShot, valuelessAttribute, withBrowser, writePng } from './export-image.mjs';

const GAP = 24;
const LABEL_HEIGHT = 32;
// The least room a picture is given, so the label of one 16 pixels wide never runs over it or its neighbor.
const CELL = 160;

/** What is wrong with the text as an XML file, in a few words, or undefined when it is well formed. */
export function xmlProblem(text) {
  // Known limits: a duplicate attribute and a DOCTYPE with its own entities are not judged.
  if (!text.trim()) return 'the file is empty';
  const markup = text.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, (hidden) =>
    ' '.repeat(hidden.length),
  );
  const unescaped = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i.exec(markup);
  if (unescaped)
    return `an & that is not escaped (write &amp;) near "${text.slice(unescaped.index, unescaped.index + 12)}"`;
  const open = [];
  let roots = 0;
  const token =
    /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<!DOCTYPE[^>]*>|<(\/?)([A-Za-z_][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let last = 0;
  for (const found of text.matchAll(token)) {
    const between = text.slice(last, found.index);
    if (between.includes('<'))
      return `a < that starts no tag near "${between.slice(between.indexOf('<'), between.indexOf('<') + 12)}"`;
    if (!open.length && between.trim()) return 'text outside the root element';
    last = found.index + found[0].length;
    const [, closing, name, rest] = found;
    if (!name) continue;
    if (closing) {
      if (open.at(-1) !== name)
        return open.length
          ? `</${name}> comes while <${open.at(-1)}> is still open`
          : `</${name}> closes nothing`;
      open.pop();
      continue;
    }
    const bare = valuelessAttribute(found[0]);
    if (bare) return `the attribute ${bare} has no value; write ${bare}="" so the SVG is valid XML`;
    if (!open.length && ++roots > 1) return `a second root element <${name}>`;
    if (!open.length && name !== 'svg') return `the root element is <${name}>, not <svg>`;
    if (!rest.trimEnd().endsWith('/')) open.push(name);
  }
  if (text.slice(last).includes('<')) return 'a tag that is never closed with >';
  if (text.slice(last).trim()) return 'text outside the root element';
  if (!roots) return 'it holds no <svg> element';
  if (open.length) return `<${open.at(-1)}> is never closed`;
}

/** The SVG's markup from its root element on, with the root's width and height set to the given size. */
export function sizedSvg(svg, width, height) {
  return svg
    .slice(svg.search(/<svg\b/i))
    .replace(/<svg\b[^>]*>/i, (tag) =>
      tag
        .replace(/\s(?:width|height)="[^"]*"/gi, '')
        .replace(/^<svg/i, `<svg width="${width}" height="${height}"`),
    );
}

/** What a picture is labeled: its file's name, with its folder when another picture has the same name. */
function captions(pictures) {
  const names = pictures.map((file) => path.basename(file, path.extname(file)));
  return names.map((name, i) =>
    names.indexOf(name) === names.lastIndexOf(name)
      ? name
      : `${path.basename(path.dirname(path.resolve(pictures[i])))}/${name}`,
  );
}

/**
 * The page's rows: one picture stands in a single row at each size, and several in a row for each size.
 */
function rows(pictures, sizes) {
  if (pictures.length === 1)
    return [
      {
        cells: sizes.map((size) => ({
          picture: 0,
          size,
          caption: `${size.label} ${size.width}×${size.height}`,
        })),
      },
    ];
  const named = captions(pictures);
  return sizes.map((size) => ({
    heading: `${size.label} ${size.width}×${size.height}`,
    cells: pictures.map((file, picture) => ({
      picture,
      size,
      caption: named[picture],
    })),
  }));
}

/** The width and height of the page in pixels. */
function pageSize(layout) {
  const widths = layout.map((row) =>
    row.cells.reduce((sum, { size }) => sum + Math.max(size.width, CELL) + GAP, GAP),
  );
  const heights = layout.map(
    (row) =>
      (row.heading ? LABEL_HEIGHT : 0) +
      LABEL_HEIGHT +
      Math.max(...row.cells.map(({ size }) => size.height)) +
      GAP,
  );
  return {
    width: Math.max(...widths),
    height: heights.reduce((sum, height) => sum + height, GAP),
  };
}

/**
 * The page that shows each picture at every size, each under a label, on the ground. With a fonts stylesheet the
 * SVG is set inline, where the page's @font-face rules reach its text; through <img> they cannot. Several pictures
 * each get a shadow tree, so one's styles and ids never reach another's. One picture's inline copies share their
 * ids, so a gradient or clip path every copy defines alike is drawn from the first.
 */
export function lookPage(pictures, sizes, fonts, ground = '#fff') {
  const files = [pictures].flat();
  const svgs = fonts && files.map((file) => readFileSync(file, 'utf8'));
  const inline = (svg) =>
    files.length > 1
      ? `<template shadowrootmode="open"><style>svg{display:block}</style>${svg}</template>`
      : svg;
  const figure = ({ picture, size: { width, height }, caption }) =>
    `<figure style="width:${Math.max(width, CELL)}px"><figcaption>${caption}</figcaption>${
      svgs
        ? `<div class="drawn" style="width:${width}px;height:${height}px">${inline(sizedSvg(svgs[picture], width, height))}</div>`
        : `<img src="${pathToFileURL(path.resolve(files[picture])).href}" width="${width}" height="${height}" alt="">`
    }</figure>`;
  const body = rows(files, sizes)
    .map(
      (row) =>
        `${row.heading ? `<h2>${row.heading}</h2>` : ''}<main>${row.cells.map(figure).join('')}</main>`,
    )
    .join('');
  // Inline, the SVG's relative links resolve against the page's base, which is set to the first picture's folder.
  const link = fonts
    ? `<base href="${pathToFileURL(path.dirname(path.resolve(files[0]))).href}/"><link rel="stylesheet" href="${pathToFileURL(path.resolve(fonts)).href}">`
    : '';
  return `<!doctype html><meta charset="utf-8">${link}<style>
body{margin:0;padding:${GAP}px 0 0 ${GAP}px;background:#fff;font:14px/${LABEL_HEIGHT - 8}px system-ui,sans-serif;color:#222}
main{display:flex;gap:${GAP}px;align-items:flex-start;margin-bottom:${GAP}px}
h2{margin:0;height:${LABEL_HEIGHT}px;font-size:14px}
figure{margin:0;flex:none}figcaption{height:${LABEL_HEIGHT}px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
img,.drawn{display:block;background:${ground};outline:1px solid #ccc}.drawn svg{display:block}
</style>${body}`;
}

/**
 * Draws the picture, or several, at each size on one PNG and returns its path and the sizes. `usual` replaces the
 * browser's usual places, so a test can show the message when there is none.
 */
export async function look(pictures, sizes, { out, browser, fonts, ground } = {}, usual) {
  const files = [pictures].flat();
  for (const picture of files) {
    const problem = xmlProblem(readFileSync(picture, 'utf8'));
    if (problem) throw new Error(`${path.basename(picture)}: ${problem}.`);
  }
  // The color goes into the page's stylesheet, so it may hold only what a color is written with.
  if (ground && !/^[#\w(),.%/ -]+$/.test(ground))
    throw new Error(`--ground reads a CSS color, not "${ground}".`);
  if (fonts && !existsSync(fonts)) throw new Error(`No such stylesheet: ${fonts}`);
  const png = path.resolve(
    out ??
      path.join(
        tmpdir(),
        'swash-look',
        `${path.basename(files[0], path.extname(files[0]))}-look.png`,
      ),
  );
  mkdirSync(path.dirname(png), { recursive: true });
  const folder = mkdtempSync(path.join(tmpdir(), 'swash-look-page-'));
  try {
    const page = path.join(folder, 'look.html');
    writeFileSync(page, lookPage(files, sizes, fonts, ground));
    const draw = (running) =>
      writePng(running, pathToFileURL(page).href, png, pageSize(rows(files, sizes)), 1);
    await withBrowser(browser, draw, usual);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return { png, sizes };
}

async function main(argv) {
  const args = {};
  const sizes = [];
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--size') {
      const value = argv[++i];
      if (!/^[\w-]+=\d+x\d+$/.test(value ?? ''))
        throw new Error(`A --size reads label=<width>x<height>, not "${value}".`);
      const { name, width, height } = parseShot(value);
      sizes.push({ label: name, width, height });
    } else if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[++i];
    else files.push(argv[i]);
  }
  if (!files.length || !sizes.length)
    throw new Error(
      'Usage: look.mjs <picture.svg> ... --size <label>=<width>x<height> ... [--ground <color>] [--fonts <fonts.css>] [--out <png>]',
    );
  console.log(JSON.stringify(await look(files, sizes, args)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
