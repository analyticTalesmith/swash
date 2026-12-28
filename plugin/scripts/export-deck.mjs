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

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildPptx, exportReport } from '../dist/deck-pptx.js';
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

const candidates = [
  process.env.SWASH_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
const executable = candidates.find((path) => path && existsSync(path));
if (!executable) {
  console.error('No browser found: install Microsoft Edge or Google Chrome, or set SWASH_BROWSER.');
  process.exit(1);
}

// A browser already open on the default profile hands the job to itself and exits, so this run gets its own.
const profile = mkdtempSync(join(tmpdir(), 'swash-export-'));
const browser = spawn(
  executable,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);
// A path that exists but will not start is reported by the wait below, not by a crash here.
browser.on('error', () => {});

/**
 * The address of the browser's DevTools socket: it writes its port and path to a file in its profile once it
 * listens. On Windows the program we start can hand over to a browser process of its own and exit, so its exit is
 * not a failure; the file is what says the browser is up.
 */
const socketAddress = async () => {
  const file = join(profile, 'DevToolsActivePort');
  for (let waited = 0; waited < 30_000; waited += 100) {
    if (existsSync(file)) {
      const [port, path] = readFileSync(file, 'utf8').split('\n');
      if (port && path) return `ws://127.0.0.1:${port}${path}`;
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error('The browser did not start listening.');
};

/** Sends commands over the socket and waits for each answer. */
function connect(address) {
  const socket = new WebSocket(address);
  const waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(String(data));
    const done = waiting.get(message.id);
    if (!done) return;
    waiting.delete(message.id);
    if (message.error) done.reject(new Error(message.error.message));
    else done.resolve(message.result);
  };
  const opened = new Promise((resolveOpen, reject) => {
    socket.onopen = resolveOpen;
    socket.onerror = () => reject(new Error('Could not connect to the browser.'));
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((resolveSend, reject) => {
      const message = { id: ++id, method, params, ...(sessionId ? { sessionId } : {}) };
      waiting.set(message.id, { resolve: resolveSend, reject });
      socket.send(JSON.stringify(message));
    });
  return { opened, send, close: () => socket.close() };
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
async function measureDeck(devtools, sessionId) {
  await devtools.send(
    'Emulation.setDeviceMetricsOverride',
    { ...CANVAS, deviceScaleFactor: 1, mobile: false },
    sessionId,
  );
  const { result, exceptionDetails } = await devtools.send(
    'Runtime.evaluate',
    {
      expression: readFileSync(new URL('./lib/deck-model.js', import.meta.url), 'utf8'),
      awaitPromise: true,
      returnByValue: true,
    },
    sessionId,
  );
  if (exceptionDetails) throw new Error(`Could not read the deck: ${exceptionDetails.text}`);
  const measured = result.value;
  for (const slide of measured.slides) {
    for (const item of slide.items) {
      if (item.kind !== 'image') continue;
      item.data = imageData(item.src);
      slide.picture ??= item.data
        ? null
        : `an image (${item.src.slice(0, 40)}) PowerPoint cannot hold here`;
    }
    if (!slide.picture) continue;
    const { data } = await devtools.send(
      'Page.captureScreenshot',
      { format: 'png', captureBeyondViewport: true, clip: { ...slide.page, scale: 1 } },
      sessionId,
    );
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
let devtools;
try {
  devtools = connect(await socketAddress());
  await devtools.opened;
  const { targetId } = await devtools.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await devtools.send('Target.attachToTarget', { targetId, flatten: true });
  await devtools.send('Page.enable', {}, sessionId);
  await devtools.send('Page.navigate', { url: pathToFileURL(resolve(deck)).href }, sessionId);
  // Wait for the page and its fonts: a print that races the fonts sets slides in the wrong face.
  await devtools.send(
    'Runtime.evaluate',
    {
      expression:
        'new Promise((done) => (document.readyState === "complete" ? done() : addEventListener("load", done))).then(() => document.fonts.ready)',
      awaitPromise: true,
    },
    sessionId,
  );
  const { data } = await devtools.send(
    'Page.printToPDF',
    { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false },
    sessionId,
  );
  writeFileSync(pdf, Buffer.from(data, 'base64'));
  model = await measureDeck(devtools, sessionId);
  exported = true;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
} finally {
  // Ask the browser we started to close itself, then stop the program we started by its process id.
  await devtools?.send('Browser.close').catch(() => {});
  devtools?.close();
  if (process.platform === 'win32')
    spawnSync('taskkill', ['/pid', String(browser.pid), '/T', '/F']);
  else browser.kill();
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  } catch {
    // A profile the browser still holds is left in the temporary folder.
  }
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
