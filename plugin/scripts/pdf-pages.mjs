#!/usr/bin/env node
// Usage: node pdf-pages.mjs <file.pdf> [--out <folder>] [--dpi <n>] [--browser <path>]
// The look step of a publication: renders every page of a PDF to a PNG, page-01.png onward, and lays them out as
// spreads (page 1 alone on the right, then 2-3, 4-5, as a bound book opens) on one sheet.png, so Claude can look
// at one page closely and at the whole work as a row of thumbnails. The pages are drawn by a renderer the person
// already has: pdftoppm (Poppler; MiKTeX includes it) or mutool (MuPDF), found on the PATH; with
// neither it names what to install and writes nothing. The sheet is drawn by the browser the plugin finds; with
// none the pages are still written and it says the sheet is missing. Output goes to <name>-pages/ beside the PDF
// unless --out names a folder, and replaces the pages of an earlier run. Prints one line of JSON: { pages: [png
// paths], sheet }. The PDF is not changed; nothing is sent anywhere.

import { execFile } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { writePng } from './export-image.mjs';
import { startBrowser } from './lib/devtools.mjs';
import { findOnPath } from './export-publication.mjs';

const run = promisify(execFile);
const RENDER_LIMIT_MS = 120_000;
const THUMB = 180;
const GAP = 24;
const LABEL = 20;
const SPREADS_PER_ROW = 4;

const NO_RENDERER =
  "No page renderer found on the PATH. Install Poppler's pdftoppm (MiKTeX includes it; elsewhere install Poppler: poppler-utils on Linux, poppler with Homebrew) or MuPDF's mutool, then run this again. Until then, open the PDF in a viewer and look at its pages there.";

/** The renderer to use, as { name, file }, or undefined when neither is installed. */
export function findRenderer(env = process.env) {
  for (const name of ['pdftoppm', 'mutool']) {
    const file = findOnPath(name, env);
    if (file) return { name, file };
  }
  return undefined;
}

/** Renders every page of the PDF into `folder` and returns the PNGs in page order. */
async function renderPages(renderer, pdf, folder, dpi) {
  const args =
    renderer.name === 'pdftoppm'
      ? ['-r', String(dpi), '-png', pdf, path.join(folder, 'page')]
      : ['draw', '-q', '-r', String(dpi), '-o', path.join(folder, 'page-%d.png'), pdf];
  try {
    await run(renderer.file, args, { timeout: RENDER_LIMIT_MS, maxBuffer: 16 * 1024 * 1024 });
  } catch (error) {
    throw new Error(
      `${renderer.name} could not render ${path.basename(pdf)}: ${String(error.stderr || error.message).trim()}`,
    );
  }
  // pdftoppm pads the number to the page count's digits and mutool does not, so order by the number itself.
  return readdirSync(folder)
    .filter((file) => /^page-\d+\.png$/.test(file))
    .sort((a, b) => Number(/\d+/.exec(a)[0]) - Number(/\d+/.exec(b)[0]))
    .map((file) => path.join(folder, file));
}

/** PNG width and height, read from the IHDR chunk. */
function pngSize(file) {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** The pages paired as a bound book opens: the first alone on the right, then each left and right page. */
export function spreads(count) {
  const pairs = [[undefined, 1]];
  for (let page = 2; page <= count; page += 2)
    pairs.push([page, page + 1 <= count ? page + 1 : undefined]);
  return pairs;
}

/** The sheet's page and its size: the spreads in rows, each page a thumbnail with its number under it. */
function sheetPage(pages) {
  const first = pngSize(pages[0]);
  const thumbHeight = Math.round((THUMB * first.height) / first.width);
  const pairs = spreads(pages.length);
  const perRow = Math.min(SPREADS_PER_ROW, pairs.length);
  const rows = Math.ceil(pairs.length / perRow);
  const width = GAP + perRow * (THUMB * 2 + 2 + GAP);
  const height = GAP + rows * (thumbHeight + LABEL + GAP);
  const thumb = (page) =>
    page
      ? `<figure><img src="${pathToFileURL(pages[page - 1]).href}" alt=""><figcaption>${page}</figcaption></figure>`
      : '<figure></figure>';
  const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:${GAP}px;background:#8a8a8a;font:12px/${LABEL}px system-ui,sans-serif;color:#fff;display:grid;grid-template-columns:repeat(${perRow},auto);gap:${GAP}px;justify-content:start}
.spread{display:flex;gap:2px}figure{margin:0;width:${THUMB}px}img{display:block;width:${THUMB}px;height:${thumbHeight}px;background:#fff}figcaption{text-align:center}
</style>${pairs.map(([left, right]) => `<div class="spread">${thumb(left)}${thumb(right)}</div>`).join('')}`;
  return { html, width, height };
}

/** Renders the PDF's pages and their sheet into `out`, and returns their paths. */
export async function renderPdfPages(pdf, { out, dpi = 110, browser } = {}) {
  const renderer = findRenderer();
  if (!renderer) throw new Error(NO_RENDERER);
  const folder = path.resolve(
    out ?? path.join(path.dirname(pdf), `${path.basename(pdf, path.extname(pdf))}-pages`),
  );
  const work = mkdtempSync(path.join(tmpdir(), 'swash-pages-'));
  try {
    const rendered = await renderPages(renderer, pdf, work, dpi);
    if (!rendered.length) throw new Error(`${renderer.name} wrote no pages for ${pdf}.`);
    mkdirSync(folder, { recursive: true });
    // Copied, not moved: the temporary folder can be on another drive or file system, where a move fails. An
    // earlier run's pages are overwritten, and any beyond this run's count, and its sheet, removed after.
    const digits = Math.max(2, String(rendered.length).length);
    const pages = rendered.map((file, index) => {
      const to = path.join(folder, `page-${String(index + 1).padStart(digits, '0')}.png`);
      copyFileSync(file, to);
      return to;
    });
    const written = new Set(pages.map((page) => path.basename(page)));
    for (const file of readdirSync(folder).filter(
      (name) => /^page-\d+\.png$|^sheet\.png$/.test(name) && !written.has(name),
    ))
      rmSync(path.join(folder, file));
    let running;
    try {
      running = await startBrowser(browser, ['--hide-scrollbars']);
    } catch (error) {
      console.error(`${error.message} The pages are written; the sheet of thumbnails is not.`);
      return { pages };
    }
    const sheet = path.join(folder, 'sheet.png');
    const { html, width, height } = sheetPage(pages);
    const page = path.join(work, 'sheet.html');
    try {
      writeFileSync(page, html);
      await writePng(running, pathToFileURL(page).href, sheet, { width, height }, 1);
    } finally {
      await running.close();
    }
    return { pages, sheet };
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}

async function main(argv) {
  const args = {};
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[++i];
    else files.push(argv[i]);
  }
  if (!files[0] || !/\.pdf$/i.test(files[0]))
    throw new Error(
      'Usage: pdf-pages.mjs <file.pdf> [--out <folder>] [--dpi <n>] [--browser <path>]',
    );
  const pdf = path.resolve(files[0]);
  if (!existsSync(pdf)) throw new Error(`No such file: ${pdf}`);
  const dpi = args.dpi === undefined ? undefined : Number(args.dpi);
  if (dpi !== undefined && !(dpi > 0)) throw new Error(`--dpi takes a number, not "${args.dpi}".`);
  console.log(JSON.stringify(await renderPdfPages(pdf, { ...args, dpi })));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
