// Runs an installed Edge, Chrome or Chromium without a window and drives it over its DevTools protocol, with nothing
// but Node: browser-pdf.mjs and export-deck.mjs print with it, export-image.mjs (and look.mjs and pdf-pages.mjs through
// it) draws pictures with it, and export-video.mjs a film's. Nothing is sent
// anywhere: the browser listens on this machine only.

import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Where an installed browser usually is. */
export const CANDIDATES = [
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

/** The browsers to try, in order: only the one named or in SWASH_BROWSER when it is there, else every installed one. */
function browsersToTry(named, usual = CANDIDATES) {
  const chosen = [named, process.env.SWASH_BROWSER].find((path) => path && existsSync(path));
  const found = chosen ? [chosen] : usual.filter((path) => existsSync(path));
  if (found.length === 0)
    throw new Error(
      'No browser found: install Microsoft Edge or Google Chrome, or set SWASH_BROWSER (or give --browser, where the script takes it).',
    );
  return found;
}

/** The first browser to try: the one named, then SWASH_BROWSER, then the usual places. */
export function findBrowser(named) {
  return browsersToTry(named)[0];
}

/** What a browser said as it stopped: the line that gives the reason, or the last one. */
function lastWords(log) {
  const lines = readFileSync(log, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim());
  return lines.find((line) => line.includes('FATAL')) ?? lines.at(-1) ?? 'it gave no reason';
}

/**
 * The address of the browser's DevTools socket, which it writes to a file in its profile once it listens. `failure`
 * gives the reason once the browser has stopped by itself, so nobody waits for one that is not coming.
 */
async function socketAddress(profile, failure) {
  const file = join(profile, 'DevToolsActivePort');
  for (let waited = 0; waited < 30_000; waited += 100) {
    if (existsSync(file)) {
      const [port, path] = readFileSync(file, 'utf8').split('\n');
      if (port && path) return `ws://127.0.0.1:${port}${path}`;
    }
    const reason = failure();
    if (reason) throw new Error(reason);
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error('it did not start listening within 30 s');
}

// How long to wait for one answer: longer than a busy computer has been seen to need, since the wait never ends when a
// browser has stalled.
const PATIENCE = 120;
// Seconds to wait for the socket itself, which a browser that has started opens at once.
const CONNECTS = 30;

/**
 * Sends commands over the socket and waits for each answer. A command fails, with the reason, when its page or the
 * browser dies or no answer comes in time.
 */
export function connect(address) {
  const socket = new WebSocket(address);
  const waiting = new Map();
  const crashed = new Set();
  const CRASHED = 'The browser page crashed, which a very busy computer can cause. Run it again.';
  let id = 0;
  let gone;
  const giveUp = (reason, affected) => {
    for (const [each, { sessionId, reject }] of waiting)
      if (affected(sessionId)) {
        waiting.delete(each);
        reject(new Error(reason));
      }
  };
  socket.onclose = () => {
    gone = 'The browser closed before it was done.';
    giveUp(gone, () => true);
  };
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(String(data));
    if (message.method === 'Inspector.targetCrashed') {
      crashed.add(message.sessionId);
      giveUp(CRASHED, (sessionId) => sessionId === message.sessionId);
    }
    const done = waiting.get(message.id);
    if (!done) return;
    waiting.delete(message.id);
    if (message.error) done.reject(new Error(message.error.message));
    else done.resolve(message.result);
  };
  const opened = new Promise((resolveOpen, reject) => {
    const limit = setTimeout(() => {
      gone = `The browser did not let Swash connect within ${CONNECTS} s. The computer may be too busy; run it again.`;
      reject(new Error(gone));
    }, CONNECTS * 1000);
    socket.onopen = () => {
      clearTimeout(limit);
      resolveOpen();
    };
    socket.onerror = () => {
      clearTimeout(limit);
      reject(new Error('Could not connect to the browser.'));
    };
  });
  const send = (method, params = {}, sessionId, seconds = PATIENCE) =>
    new Promise((resolveSend, reject) => {
      if (gone) return reject(new Error(gone));
      if (crashed.has(sessionId)) return reject(new Error(CRASHED));
      const message = { id: ++id, method, params, ...(sessionId ? { sessionId } : {}) };
      const { id: mine } = message;
      const limit = setTimeout(() => {
        waiting.delete(mine);
        reject(
          new Error(
            `The browser did not answer within ${seconds} s (${method}). The computer may be too busy; run it again.`,
          ),
        );
      }, seconds * 1000);
      const settle = (done) => (value) => {
        clearTimeout(limit);
        done(value);
      };
      waiting.set(mine, { sessionId, resolve: settle(resolveSend), reject: settle(reject) });
      socket.send(JSON.stringify(message));
    });
  return { opened, send, close: () => socket.close() };
}

/**
 * Starts the browser named, or the first installed one that will start, and answers `openPage`, which gives a blank
 * page as a function that sends it one DevTools command, and `close`, which must be called however the work ends.
 * An installed browser can refuse to start, as Edge does on a Linux computer whose sandbox helper is not set up; it is
 * never started without its sandbox instead. `usual` is a seam for tests.
 */
export async function startBrowser(named, flags = [], usual = CANDIDATES) {
  const failures = [];
  for (const executable of browsersToTry(named, usual)) {
    try {
      return await startOne(executable, flags);
    } catch (error) {
      failures.push(`${executable} could not start: ${error.message}`);
    }
  }
  throw new Error(failures.join('\n'));
}

async function startOne(executable, flags) {
  // A browser already open on the default profile hands the job to itself and exits, so this run gets its own.
  const profile = mkdtempSync(join(tmpdir(), 'swash-browser-'));
  const log = join(profile, 'swash-browser.log');
  const output = openSync(log, 'w');
  let problem;
  let stopped = false;
  let child;
  try {
    child = spawn(
      executable,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--remote-debugging-port=0',
        `--user-data-dir=${profile}`,
        // No page here is ever in front, and a browser slows the timers of those behind to one a second.
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-backgrounding-occluded-windows',
        ...flags,
        'about:blank',
      ],
      { stdio: ['ignore', 'ignore', output] },
    );
    closeSync(output);
  } catch (error) {
    // Windows refuses a program it cannot read, such as a damaged one, here and not in an event.
    closeSync(output);
    rmSync(profile, { recursive: true, force: true });
    throw error;
  }
  child.on('error', (error) => (problem = error.message));
  // On Windows the program we start can hand over to a process of its own and stop with 0, which is not a failure.
  child.on('exit', (code) => (stopped = code !== 0));
  const failure = () => problem ?? (stopped ? lastWords(log) : undefined);
  let devtools;
  const removeProfile = () => {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      // A profile the browser still holds is left in the temporary folder.
    }
  };
  const close = async () => {
    await devtools?.send('Browser.close', {}, undefined, 5).catch(() => {});
    devtools?.close();
    // On Windows the program we start can hand over to a process of its own, so stop the whole tree by id.
    // One that has already stopped is left alone, since its id may be another program's by now.
    if (child.exitCode !== null || child.signalCode !== null) return removeProfile();
    if (process.platform === 'win32')
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
    else child.kill();
    removeProfile();
  };
  try {
    devtools = connect(await socketAddress(profile, failure));
    await devtools.opened;
  } catch (error) {
    await close();
    throw error;
  }
  const openPage = async () => {
    // In a window of its own: a tab behind another is hidden, and Chrome on Linux can take many seconds to picture it.
    const { targetId } = await devtools.send('Target.createTarget', {
      url: 'about:blank',
      newWindow: true,
    });
    const { sessionId } = await devtools.send('Target.attachToTarget', { targetId, flatten: true });
    const send = (method, params, seconds) => devtools.send(method, params, sessionId, seconds);
    await send('Page.enable');
    await send('Inspector.enable');
    return send;
  };
  return { openPage, close };
}

/**
 * The value of an expression in the page, once any promise it gives has settled; an error there is thrown here.
 * `seconds` is how long to wait for it, when that is not the usual.
 */
export async function evaluate(send, expression, seconds) {
  const { result, exceptionDetails } = await send(
    'Runtime.evaluate',
    { expression, awaitPromise: true, returnByValue: true },
    seconds,
  );
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
  return result.value;
}

/** Opens an address and waits until it and its fonts have loaded: a picture that races the fonts is in the wrong face. */
export async function openAddress(send, url) {
  await send('Page.navigate', { url });
  await evaluate(
    send,
    'new Promise((done) => (document.readyState === "complete" ? done() : addEventListener("load", done))).then(() => document.fonts.ready).then(() => true)',
  );
}
