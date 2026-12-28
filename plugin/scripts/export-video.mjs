#!/usr/bin/env node
// Usage: node export-video.mjs <design/work/<video>/index.html> --size <W>x<H> [--out <folder>] [--name <file name>]
//          [--cover <frame>] [--sound <file>] [--gif <width>] [--look] [--browser <path>]
// Makes the film a plan describes: plays the page's stills and moves by the plan.json beside it, in an installed
// Chrome or Edge without a window, draws a picture for each thirtieth of a second however long that takes, and writes
// <name>.mp4 and <name>-cover.png (the first frame, or --cover's) into --out, by default the page's folder. The name is
// the video's folder unless --name says.
//   --gif <width>  writes <name>.gif at that width instead, 20 pictures a second, and <name>-still.png, the picture a page
//                  shows until someone plays it.
//   --sound <file> lays the person's own sound file under the film, cut where the film ends.
//   --look         writes one picture for each move instead, <name>-look-<frame>.png, with nine moments of it in order, and
//                  says on stderr how far it is.
// An installed ffmpeg on the PATH does the encoding. Without it the browser records the MP4, which can drop a few
// pictures; a GIF and sound need ffmpeg. Prints one line of JSON: { file, by, width, height, seconds, pictures, cover }
// (a GIF's has `still` in place of `cover`), or for --look a list of files. Exit 1 with the reason when it can't. Nothing is installed or sent anywhere.

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { film } from '../dist/film.js';
import { findOnPath } from './export-publication.mjs';
import { evaluate, openAddress, startBrowser } from './lib/devtools.mjs';
import { isFile } from './lib/is-file.mjs';

const RATE = 30;
const GIF_RATE = 20;
// Pages drawing side by side; more than this gains little and crowds the computer.
const PAGES = 4;
const NEEDS_FFMPEG =
  'ffmpeg, a free program that is not on the PATH here. Get it from https://ffmpeg.org/download.html (or `winget install ffmpeg`, `brew install ffmpeg`, `apt install ffmpeg`), then run this again.';

const shownIn = (plan) => plan.frames.filter((frame) => !frame.out).map(({ id }) => id);

/** Opens the film in a page of the given size: what to send commands with, its timeline, and `draw`, a PNG at a time. */
async function openFilm(browser, address, plan, { width, height }, scale = 1) {
  const send = await browser.openPage();
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: scale,
    mobile: false,
  });
  // The film is a file to be played later: this computer's own wish for less motion is not the viewer's.
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }],
  });
  await openAddress(send, address);
  const missing = await evaluate(
    send,
    `${JSON.stringify(shownIn(plan))}.filter((id) => !document.getElementById(id))`,
  );
  if (missing.length)
    throw new Error(
      `No still for "${missing.join('", "')}" in the page. Every frame of the plan needs a section with its id.`,
    );
  const { length, parts } = await evaluate(
    send,
    `(window.swashFilm = (${film})(${JSON.stringify(plan)}), { length: swashFilm.length, parts: swashFilm.parts })`,
  );
  const seek = (at) => evaluate(send, `swashFilm.seek(${at})`);
  const draw = async (at) => {
    await seek(at);
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    return Buffer.from(data, 'base64');
  };
  return { length, parts, seek, draw };
}

/** The moments to draw, each with how many pictures in a row show it: a frame at rest is drawn once. */
async function moments({ length, seek }, rate) {
  const total = Math.max(1, Math.round(length * rate));
  const found = [];
  for (let i = 0; i < total;) {
    const { still, until } = await seek(i / rate);
    const next = still ? Math.min(total, Math.max(i + 1, Math.ceil(until * rate - 1e-6))) : i + 1;
    found.push({ at: i / rate, times: next - i });
    i = next;
  }
  return found;
}

/** Draws the moments in order, several at once, handing each picture on as soon as its turn comes. */
async function drawAll(pages, list, take) {
  for (let i = 0; i < list.length; i += pages.length) {
    const batch = list.slice(i, i + pages.length);
    const pictures = await Promise.all(batch.map(({ at }, k) => pages[k].draw(at)));
    for (const [k, picture] of pictures.entries()) await take(picture, batch[k].times);
  }
}

/** Runs ffmpeg on pictures given one after another, and says what it said when it fails. */
async function withFfmpeg(program, args, feed) {
  const child = spawn(program, ['-y', '-loglevel', 'error', ...args.map(String)], {
    stdio: ['pipe', 'ignore', 'pipe'],
  });
  let said = '';
  child.stderr.on('data', (data) => (said += data));
  const ended = once(child, 'close');
  // It stops reading when it fails; its own message below says why.
  child.stdin.on('error', () => {});
  try {
    await feed(async (picture, times) => {
      for (let i = 0; i < times && child.exitCode === null; i++)
        if (!child.stdin.write(picture)) await Promise.race([once(child.stdin, 'drain'), ended]);
    });
  } catch (error) {
    // Let go of the file, so the half-written one can be removed.
    child.kill();
    await ended;
    throw error;
  }
  child.stdin.end();
  const [code] = await ended;
  if (code !== 0) throw new Error(`ffmpeg could not write the file: ${said.trim()}`);
}

const fromPictures = (rate) => ['-f', 'image2pipe', '-c:v', 'png', '-framerate', rate, '-i', '-'];
// prettier-ignore
const MP4 = [
  // Players expect HD video's own color matrix, an even size and the index at the front of the file.
  '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv', '-colorspace', 'bt709',
  '-c:v', 'libx264', '-crf', 16, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-f', 'mp4',
];
const GIF = [
  '-vf',
  'split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none',
  '-loop',
  0,
  '-f',
  'gif',
];

// Records the pictures it was given, each for its time, from a canvas. The recorder runs on the clock, so the film
// takes as long to record as to play.
const RECORD = `async (width, height, rate) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: width - (width % 2), height: height - (height % 2) });
  const context = canvas.getContext('2d');
  const type = ['video/mp4;codecs=avc1.640028', 'video/mp4'].find((type) => MediaRecorder.isTypeSupported(type));
  if (!type) return null;
  const stream = canvas.captureStream(0);
  const [track] = stream.getVideoTracks();
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 12e6 });
  const chunks = [];
  recorder.ondataavailable = ({ data }) => chunks.push(data);
  const stopped = new Promise((done) => (recorder.onstop = done));
  const decode = (i) => pictures[i] && createImageBitmap(pictures[i].blob);
  let next = decode(0);
  context.drawImage(await next, 0, 0);
  recorder.start();
  const began = performance.now();
  let shown = 0;
  for (let i = 0; i < pictures.length; i++) {
    const bitmap = await next;
    next = decode(i + 1);
    for (let k = 0; k < pictures[i].times; k++, shown++) {
      while (performance.now() - began < (shown * 1000) / rate) await new Promise((done) => setTimeout(done, 1));
      context.drawImage(bitmap, 0, 0);
      track.requestFrame();
    }
    bitmap.close();
  }
  while (performance.now() - began < (shown * 1000) / rate) await new Promise((done) => setTimeout(done, 1));
  recorder.stop();
  await stopped;
  window.recorded = new Uint8Array(await new Blob(chunks).arrayBuffer());
  return recorded.length;
}`;

/** Has the browser write the MP4, `seconds` long, from pictures given one after another. */
async function withBrowser(browser, file, { width, height }, seconds, feed) {
  const send = await browser.openPage();
  await evaluate(send, 'window.pictures = [], true');
  await feed((picture, times) =>
    evaluate(
      send,
      `fetch('data:image/png;base64,${picture.toString('base64')}').then((r) => r.blob()).then((blob) => pictures.push({ blob, times: ${times} }))`,
    ),
  );
  const size = await evaluate(send, `(${RECORD})(${width}, ${height}, ${RATE})`, seconds + 120);
  if (!size) throw new Error(`This browser can't write an MP4, so it needs ${NEEDS_FFMPEG}`);
  const parts = [];
  // In pieces, since one message from the browser can only be so long.
  for (let at = 0; at < size; at += 3_000_000)
    parts.push(
      Buffer.from(
        await evaluate(
          send,
          `(() => { let text = ''; const part = recorded.subarray(${at}, ${at + 3_000_000}); for (let i = 0; i < part.length; i += 32768) text += String.fromCharCode(...part.subarray(i, i + 32768)); return btoa(text); })()`,
        ),
        'base64',
      ),
    );
  writeFileSync(file, Buffer.concat(parts));
}

const LOOK_MOMENTS = 9;
/** One picture for each move: moments of it in order, under what the plan says it changes and tells. */
async function look(browser, address, plan, size, base) {
  const film = await openFilm(browser, address, plan, size, 640 / size.width);
  const files = [];
  const moves = film.parts.filter(({ move }) => move > 0);
  const send = await browser.openPage();
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1956,
    height: 100,
    deviceScaleFactor: 1,
    mobile: false,
  });
  for (const part of moves) {
    const { changes, tells } = plan.frames.find(({ id }) => id === part.id).move;
    const cells = [];
    for (let i = 0; i < LOOK_MOMENTS; i++) {
      const into = (part.move * i) / (LOOK_MOMENTS - 1);
      const png = (await film.draw(part.start + into)).toString('base64');
      cells.push({ into: into.toFixed(2), png });
    }
    // The words are the plan's, so they go in as text and never as markup.
    const height = await evaluate(
      send,
      `(({ title, cells }) => {
        document.body.replaceChildren();
        document.body.style.cssText = 'margin:12px;background:#ddd;font:18px system-ui;display:grid;grid-template-columns:repeat(3,640px);gap:6px';
        const add = (tag, props, parent = document.body) => parent.appendChild(Object.assign(document.createElement(tag), props));
        add('p', { textContent: title, style: 'grid-column:1/-1;margin:0' });
        return Promise.all(cells.map(({ into, png }) => {
          const cell = add('div', { textContent: into + ' s' });
          return add('img', { src: 'data:image/png;base64,' + png, style: 'display:block;width:640px' }, cell).decode();
        })).then(() => document.documentElement.scrollHeight);
      })(${JSON.stringify({ title: `${part.from} to ${part.id}, ${part.move} s. ${changes} ${tells}`, cells })})`,
    );
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1956, height: height + 12, scale: 1 },
    });
    const file = `${base}-look-${part.id}.png`;
    writeFileSync(file, Buffer.from(data, 'base64'));
    files.push(file);
    console.error(`${files.length} of ${moves.length} moves: ${part.id}`);
  }
  return files;
}

function readArguments(argv) {
  const args = {};
  const files = [];
  const named = ['size', 'out', 'name', 'cover', 'sound', 'gif', 'browser'];
  for (let i = 0; i < argv.length; i++) {
    const option = argv[i].startsWith('--') ? argv[i].slice(2) : undefined;
    if (option === 'look') args.look = true;
    else if (option === undefined) files.push(argv[i]);
    else if (named.includes(option) && argv[i + 1] !== undefined) args[option] = argv[++i];
    else throw new Error(`Unknown option or no value for it: ${argv[i]}`);
  }
  const size = /^(\d+)x(\d+)$/.exec(args.size ?? '');
  if (files.length !== 1 || !size)
    throw new Error(
      'Usage: export-video.mjs <design/work/<video>/index.html> --size <width>x<height> [--gif <width>] [--sound <file>] [--cover <frame>] [--look] [--out <folder>] [--name <name>]',
    );
  if (args.gif !== undefined && !(Number(args.gif) > 0))
    throw new Error(`--gif takes the width in pixels, not "${args.gif}".`);
  return { ...args, page: path.resolve(files[0]), width: Number(size[1]), height: Number(size[2]) };
}

async function main(argv) {
  const args = readArguments(argv);
  const { page, width, height } = args;
  const folder = path.dirname(page);
  const planFile = path.join(folder, 'plan.json');
  if (!isFile(page)) throw new Error(`No such file: ${page}`);
  if (!isFile(planFile))
    throw new Error(`A film is made from its plan, and there is none at ${planFile}`);
  if (args.sound !== undefined && !isFile(args.sound))
    throw new Error(`No such sound file: ${path.resolve(args.sound)}`);
  const plan = JSON.parse(readFileSync(planFile, 'utf8'));
  const shown = shownIn(plan);
  const coverFrame = args.cover ?? shown[0];
  if (!shown.includes(coverFrame))
    throw new Error(`No frame "${coverFrame}" in the film; it has ${shown.join(', ')}.`);
  const ffmpeg = findOnPath('ffmpeg');
  if (args.gif && args.sound) throw new Error('A GIF has no sound; leave out --sound or --gif.');
  if (!ffmpeg && !args.look && args.gif) throw new Error(`A GIF needs ${NEEDS_FFMPEG}`);
  if (!ffmpeg && !args.look && args.sound)
    throw new Error(
      `Laying sound under the film needs ${NEEDS_FFMPEG} Without --sound the browser can write it silent.`,
    );

  const out = path.resolve(args.out ?? folder);
  mkdirSync(out, { recursive: true });
  const base = path.join(out, args.name ?? path.basename(folder));
  const address = pathToFileURL(page).href;
  const browser = await startBrowser(args.browser, ['--hide-scrollbars']);
  const file = `${base}.${args.gif ? 'gif' : 'mp4'}`;
  // Written beside and moved into place, so a run that fails leaves the last good film as it was.
  const part = `${file}.part`;
  try {
    if (args.look) return await look(browser, address, plan, { width, height }, base);
    const scale = args.gif ? Number(args.gif) / width : 1;
    const rate = args.gif ? GIF_RATE : RATE;
    const pages = await Promise.all(
      Array.from({ length: PAGES }, () =>
        openFilm(browser, address, plan, { width, height }, scale),
      ),
    );
    const list = await moments(pages[0], rate);
    const feed = (take) => drawAll(pages, list, take);
    const { length, parts } = pages[0];
    const sound = args.sound
      ? // Silence after a sound that is shorter, and a cut where the film ends when it is longer.
        [
          '-i',
          path.resolve(args.sound),
          '-map',
          '0:v',
          '-map',
          '1:a',
          '-af',
          'apad',
          '-c:a',
          'aac',
          '-t',
          length,
        ]
      : [];
    if (args.gif) await withFfmpeg(ffmpeg, [...fromPictures(rate), ...GIF, part], feed);
    else if (ffmpeg)
      await withFfmpeg(ffmpeg, [...fromPictures(rate), ...sound, ...MP4, part], feed);
    else await withBrowser(browser, part, { width, height }, length, feed);
    renameSync(part, file);
    const answer = {
      file,
      by: ffmpeg
        ? 'ffmpeg'
        : 'the browser, which may have dropped a few pictures; ffmpeg keeps every one',
      width: args.gif ? Number(args.gif) : width,
      height: Math.round(height * scale),
      seconds: length,
      pictures: list.reduce((sum, { times }) => sum + times, 0),
    };
    // What stands in for a film before it plays, and for a GIF, which can't be paused, until someone asks for it.
    const kind = args.gif ? 'still' : 'cover';
    const picture = `${base}-${kind}.png`;
    // The end of its rest, when nothing is still arriving.
    const rests = parts.find(({ id }) => id === coverFrame);
    writeFileSync(picture, await pages[0].draw(Math.max(rests.start, rests.end - 0.001)));
    return { ...answer, [kind]: picture };
  } finally {
    await browser.close();
    if (existsSync(part)) rmSync(part, { force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2))
    .then((answer) => console.log(JSON.stringify(answer)))
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
