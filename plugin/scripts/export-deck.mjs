#!/usr/bin/env node
// Usage: node export-deck.mjs <deck.html> <out.pdf>
// Prints a deck as a PDF, one slide per page, and writes the same deck as an editable PowerPoint file beside it
// (<out>.pptx, ADR 0018), with the browser the design check already drives (an installed Edge,
// Chrome or Chromium; set SWASH_BROWSER to its path to use another). The browser is started headless on a port of its
// own and asked to print over its DevTools protocol, so the deck's own print styles size each page to its slide and
// its fonts have loaded. Exits 1 when the PDF's page count is not the deck's slide count (a section carrying
// `data-swash-id`). The PowerPoint file has one slide per slide, the deck's text as text, its notes as speaker
// notes and its fonts and colours as the theme; a slide with a layout that has no native form (an inline figure, a
// transform) is a picture of the slide, and the report names it. Nothing is sent anywhere: the browser opens the file from disk and listens on this machine only.

import { readFileSync, writeFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildPptx, exportReport } from '../dist/deck-pptx.js';
import { LONGEST_PRINT } from './lib/browser-pdf.mjs';
import { evaluate, openAddress, startBrowser } from './lib/devtools.mjs';
import { isFile } from './lib/is-file.mjs';

const [deck, out] = process.argv.slice(2);
if (!deck || !out) {
  console.error('Usage: node export-deck.mjs <deck.html> <out.pdf>');
  process.exit(1);
}
// Checked before the browser starts, so a wrong path writes nothing instead of a PDF of an error page.
if (!isFile(deck)) {
  console.error(`No such file: ${resolve(deck)}`);
  process.exit(1);
}

const IMAGE_TYPES = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.gif': 'gif' };

/**
 * An image's bytes as pptxgenjs takes them ("image/png;base64,..."), or null when the file cannot hold it:
 * only a data address or a file of a type PowerPoint opens everywhere is read.
 */
function imageData(src) {
  const inline = /^data:(image\/(?:png|jpeg|gif));base64,(.*)$/s.exec(src);
  if (inline) return `${inline[1]};base64,${inline[2]}`;
  const type = IMAGE_TYPES[extname(src.split(/[?#]/)[0]).toLowerCase()];
  if (!src.startsWith('file:') || !type) return null;
  return `image/${type};base64,${readFileSync(fileURLToPath(src)).toString('base64')}`;
}

/**
 * Reads the deck's model for the PowerPoint file in the open page, at the slide canvas with every build showing,
 * and draws each slide that has no native form as a picture.
 */
async function measureDeck(send) {
  await send('Emulation.setDeviceMetricsOverride', {
    ...CANVAS,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const measured = await evaluate(
    send,
    readFileSync(new URL('./lib/deck-model.js', import.meta.url), 'utf8'),
    LONGEST_PRINT,
  );
  for (const slide of measured.slides) {
    for (const item of slide.items) {
      if (item.kind !== 'image') continue;
      item.data = imageData(item.src);
      slide.picture ??= item.data
        ? null
        : `an image (${item.src.slice(0, 40)}) PowerPoint cannot hold here`;
    }
    if (!slide.picture) continue;
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { ...slide.page, scale: 1 },
    });
    slide.picture = { reason: slide.picture, png: data };
    slide.items = [];
  }
  return measured;
}

const pdf = resolve(out);
const pptx = pdf.replace(/\.pdf$/i, '') + '.pptx';
// The slide canvas of the deck medium: the window the deck is measured in.
const CANVAS = { width: 1920, height: 1080 };
let model;
let exported = false;
let browser;
try {
  browser = await startBrowser();
  const send = await browser.openPage();
  await openAddress(send, pathToFileURL(resolve(deck)).href);
  const { data } = await send(
    'Page.printToPDF',
    { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false },
    LONGEST_PRINT,
  );
  writeFileSync(pdf, Buffer.from(data, 'base64'));
  model = await measureDeck(send);
  exported = true;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
} finally {
  await browser?.close();
}
if (!exported) process.exit(1);

// A page object is `/Type /Page`; the page tree is `/Type /Pages`.
const pages = (readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page(?![a-z])/g) ?? []).length;
const slides = (readFileSync(deck, 'utf8').match(/<section\b[^>]*\bdata-swash-id=/g) ?? []).length;
console.log(`${pdf}: ${pages} pages for ${slides} slides`);
if (pages !== slides) {
  console.error("One slide per page was not reached: check the deck's print styles and page size.");
  process.exit(1);
}

// The PowerPoint file, written from what the browser measured.
try {
  writeFileSync(pptx, await buildPptx(model));
} catch (error) {
  console.error(
    `The PowerPoint file was not written: ${error instanceof Error ? error.message : error}`,
  );
  process.exit(1);
}
console.log(`${pptx}: ${exportReport(model).join('\n')}`);
