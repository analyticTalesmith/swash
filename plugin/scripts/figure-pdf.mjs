#!/usr/bin/env node
// Usage: node figure-pdf.mjs <figure.svg> [--fonts <fonts.css>] [--out <pdf>] [--browser <path>]
// Turns an SVG figure into a one-page vector PDF at the figure's own size, for \includegraphics on the LaTeX route
// of a publication (TeX cannot include SVG). The browser the plugin already finds prints it, as export-publication
// does, with the SVG set inline in a page so its text stays text and the faces named in --fonts (a stylesheet of
// @font-face rules for the fonts the work uses) load before it prints. The size comes from the <svg>'s width and
// height in pixels, else its viewBox; a CSS pixel is 3/4 of a PDF point. The PDF goes beside the SVG unless --out
// names it, and replaces an earlier one only when the print succeeds. Prints one line of JSON: { pdf, width,
// height } with the size in pixels. The SVG is not changed; nothing is sent anywhere.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { printToPdf } from './lib/browser-pdf.mjs';
import { isFile } from './lib/is-file.mjs';
import { sizedSvg, xmlProblem } from './look.mjs';

/** The size an <svg> declares, in pixels: its width and height, else its viewBox's. */
export function figureSize(svg) {
  const tag = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? '';
  const read = (name) => Number(new RegExp(`\\s${name}="([\\d.]+)(?:px)?"`, 'i').exec(tag)?.[1]);
  const box = /\sviewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/i.exec(tag);
  const width = read('width') || Number(box?.[1]);
  const height = read('height') || Number(box?.[2]);
  if (!(width > 0) || !(height > 0))
    throw new Error(
      'The <svg> needs a width and height in pixels, or a viewBox, so the figure has a size.',
    );
  return { width, height };
}

/**
 * The page that holds the figure alone, at its size, on a page of exactly that size. The page is written to a
 * temporary folder, so its base is the figure's folder: a raster the SVG links by a relative path still loads.
 */
export function figurePage(figure, svg, { width, height }, fonts) {
  const base = `<base href="${pathToFileURL(path.dirname(path.resolve(figure))).href}/">`;
  const link = fonts ? `<link rel="stylesheet" href="${pathToFileURL(fonts).href}">` : '';
  // The svg's own width and height become the page's, so one given in other units cannot overflow it.
  const sized = sizedSvg(svg, width, height);
  return `<!doctype html><meta charset="utf-8">${base}${link}<style>@page{size:${width}px ${height}px;margin:0}html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden}svg{display:block}</style>${sized}`;
}

/** Prints the figure to a PDF and returns its path and size. */
export async function figureToPdf(figure, { out, fonts, browser } = {}) {
  const svg = readFileSync(figure, 'utf8');
  const problem = xmlProblem(svg);
  if (problem) throw new Error(`${path.basename(figure)}: ${problem}.`);
  if (fonts && !existsSync(fonts)) throw new Error(`No such stylesheet: ${fonts}`);
  const size = figureSize(svg);
  const pdf = path.resolve(out ?? figure.replace(/\.svg$/i, '') + '.pdf');
  mkdirSync(path.dirname(pdf), { recursive: true });
  const folder = mkdtempSync(path.join(tmpdir(), 'swash-figure-'));
  try {
    const page = path.join(folder, 'figure.html');
    writeFileSync(page, figurePage(figure, svg, size, fonts && path.resolve(fonts)));
    await printToPdf(page, pdf, { browser });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return { pdf, ...size };
}

async function main(argv) {
  const args = {};
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[++i];
    else files.push(argv[i]);
  }
  if (!files[0] || !/\.svg$/i.test(files[0]))
    throw new Error(
      'Usage: figure-pdf.mjs <figure.svg> [--fonts <fonts.css>] [--out <pdf>] [--browser <path>]',
    );
  if (!isFile(files[0])) throw new Error(`No such file: ${path.resolve(files[0])}`);
  console.log(JSON.stringify(await figureToPdf(path.resolve(files[0]), args)));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
