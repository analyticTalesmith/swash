#!/usr/bin/env node
// Usage: node export-image.mjs <page.html> [--out <folder>] [--name <file name>] [--scale <n>] [--browser <path>]
//        node export-image.mjs <page.html> --shot <name>=<width>x<height>[#fragment] ... [the same options]
// Exports the images a stage skill built as inline <svg> elements in an HTML page, one per canvas: an SVG of
// exactly each element (standalone, so it opens on its own) and a PNG of that SVG drawn by an installed Chrome or Edge in headless mode at --scale times its size (default 2;
// --browser or SWASH_BROWSER names the executable if it is not in a usual place; lib/devtools.mjs drives it). Files go beside the page unless --out says otherwise.
// Several images are named <name>-<data-canvas>. Prints one line of JSON: a list of { svg, png, width, height, scale }. Exit 1 with the reason when it cannot export.
// With --shot (repeatable) the page is not read for <svg> elements: each shot draws the page itself, at that window size
// and from that #fragment (a carousel's frame), at --scale 1 unless said, into <name>-<shot name>.png. A social image is HTML, one page that
// shows the variant for the window's shape. Prints a list of { png, width, height, scale }.
//        node export-image.mjs --icons <small.svg> --home <home-screen.svg> --out <folder> [--browser <path>]
// Writes a site's icon files from two square drawings: favicon.ico (16, 32 and 48) and favicon.svg from the small one,
// apple-touch-icon.png (180), icon-192.png and icon-512.png from the home-screen one. Prints a list of { file, sizes, from }.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openAddress, startBrowser } from './lib/devtools.mjs';
import { writeIcons } from './lib/icon-files.mjs';
import { isFile } from './lib/is-file.mjs';

/** Every top-level inline <svg> element of a page, each with the namespace a standalone file needs. */
export function extractSvgs(html) {
  const found = [];
  let depth = 0;
  let start = 0;
  for (const tag of html.matchAll(/<(\/?)svg(?=[\s>/])[^>]*>/gi)) {
    const closing = tag[1] === '/';
    if (!closing && !tag[0].endsWith('/>')) {
      if (depth++ === 0) start = tag.index;
    } else if (closing && --depth === 0) {
      found.push(html.slice(start, tag.index + tag[0].length));
    }
  }
  if (!found.length) throw new Error('The page holds no inline <svg> element to export.');
  return found.map((svg) =>
    /^<svg[^>]*\sxmlns=/i.test(svg)
      ? svg
      : svg.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"'),
  );
}

/** An attribute written with no value, which HTML allows and an SVG file (XML) does not; undefined when there is none. */
export function valuelessAttribute(svg) {
  for (const tag of svg.matchAll(/<[a-zA-Z](?:"[^"]*"|'[^']*'|[^>"'])*>/g)) {
    const bare = tag[0].replace(/"[^"]*"|'[^']*'/g, '""').replace(/^<[^\s>/]+/, '');
    const named = [...bare.matchAll(/([^\s=/>"]+)(\s*=)?/g)].find((m) => !m[2]);
    if (named) return named[1];
  }
  return undefined;
}

/** A --shot value, "square=1080x1080" or "frame-2=1080x1350#frame-2": its name, size and the fragment to open. */
export function parseShot(value) {
  const found = /^([\w-]+)=(\d+)x(\d+)(?:#([\w-]+))?$/.exec(value ?? '');
  if (!found)
    throw new Error(`A --shot reads name=<width>x<height>, optionally #fragment, not "${value}".`);
  return {
    name: found[1],
    width: Number(found[2]),
    height: Number(found[3]),
    ...(found[4] ? { fragment: found[4] } : {}),
  };
}

/** The name a canvas variant is exported under: its data-canvas, else its place in the page. */
export function variantName(svg, index) {
  return /^<svg[^>]*\sdata-canvas="([\w-]+)"/i.exec(svg)?.[1] ?? String(index + 1);
}

/** The size the <svg> declares, in pixels; its width and height attributes are required so the image has one. */
export function svgSize(svg) {
  const tag = /^<svg[^>]*>/i.exec(svg)?.[0] ?? '';
  const read = (name) => Number(new RegExp(`\\s${name}="([\\d.]+)(?:px)?"`, 'i').exec(tag)?.[1]);
  const width = read('width');
  const height = read('height');
  if (!(width > 0) || !(height > 0))
    throw new Error('The <svg> needs width and height attributes in pixels, the canvas size.');
  return { width, height };
}

/**
 * Runs `draw` with one browser for all the pictures of a run, and closes it however the run ends. `usual` replaces
 * the browser's usual places, for a test.
 */
export async function withBrowser(named, draw, usual) {
  const browser = await startBrowser(named, ['--hide-scrollbars'], usual);
  try {
    return await draw(browser);
  } finally {
    await browser.close();
  }
}

/**
 * Draws the address (an SVG file, or a page) at the size in a page of the running browser and saves the picture, on
 * white, or with what nothing covers left see-through when `transparent`.
 */
export async function writePng(browser, source, png, { width, height }, scale, transparent) {
  const send = await browser.openPage();
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: scale,
    mobile: false,
  });
  if (transparent)
    await send('Emulation.setDefaultBackgroundColorOverride', {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });
  await openAddress(send, source);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(png, Buffer.from(data, 'base64'));
}

async function main(argv) {
  const args = {};
  const shots = [];
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--shot') shots.push(parseShot(argv[++i]));
    else if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[++i];
    else files.push(argv[i]);
  }
  if (args.icons || args.home) {
    if (!args.icons || !args.home || !args.out)
      throw new Error(
        'Usage: export-image.mjs --icons <small.svg> --home <home-screen.svg> --out <folder>',
      );
    for (const drawing of [args.icons, args.home])
      if (!isFile(drawing)) throw new Error(`No such file: ${path.resolve(drawing)}`);
    const written = await withBrowser(args.browser, (browser) =>
      writeIcons(args.icons, args.home, path.resolve(args.out), (address, png, size) =>
        writePng(browser, address, png, { width: size, height: size }, 1, true),
      ),
    );
    console.log(JSON.stringify(written));
    return;
  }
  // A shot is a platform's pixel size, so 1; an SVG's PNG is drawn at twice for sharpness.
  args.scale ??= shots.length ? '1' : '2';
  const page = files[0];
  if (!page || !(Number(args.scale) > 0))
    throw new Error(
      'Usage: export-image.mjs <page.html> [--out <folder>] [--name <name>] [--scale <n>]',
    );
  if (!isFile(page)) throw new Error(`No such file: ${path.resolve(page)}`);
  const out = path.resolve(args.out ?? path.dirname(page));
  const name = args.name ?? path.basename(page, path.extname(page));
  mkdirSync(out, { recursive: true });
  if (shots.length) {
    const exported = await withBrowser(args.browser, (browser) =>
      Promise.all(
        shots.map(async ({ name: shot, width, height, fragment }) => {
          const png = path.join(out, `${name}-${shot}.png`);
          const address = pathToFileURL(path.resolve(page)).href + (fragment ? `#${fragment}` : '');
          await writePng(browser, address, png, { width, height }, Number(args.scale));
          return { png, width, height, scale: Number(args.scale) };
        }),
      ),
    );
    console.log(JSON.stringify(exported));
    return;
  }
  const svgs = extractSvgs(readFileSync(page, 'utf8'));
  // The pictures are drawn side by side, each in its own page.
  const exported = await withBrowser(args.browser, (browser) =>
    Promise.all(
      svgs.map(async (svg, i) => {
        const bare = valuelessAttribute(svg);
        if (bare)
          throw new Error(
            `The attribute ${bare} has no value; write ${bare}="" so the SVG is valid XML.`,
          );
        const size = svgSize(svg);
        const file = path.join(out, svgs.length > 1 ? `${name}-${variantName(svg, i)}` : name);
        writeFileSync(`${file}.svg`, svg);
        await writePng(
          browser,
          pathToFileURL(`${file}.svg`).href,
          `${file}.png`,
          size,
          Number(args.scale),
        );
        return { svg: `${file}.svg`, png: `${file}.png`, ...size, scale: Number(args.scale) };
      }),
    ),
  );
  console.log(JSON.stringify(exported));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
