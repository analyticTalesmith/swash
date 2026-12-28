// Runs an installed Edge, Chrome or Chromium without a window and drives it over its DevTools protocol, with nothing
// but Node: browser-pdf.mjs prints with it and export-video.mjs draws a film's pictures with it. Nothing is sent
// anywhere: the browser listens on this machine only.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CANDIDATES = [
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

/** The browser to use: the one named, then SWASH_BROWSER, then the usual places. */
export function findBrowser(named) {
  const found = [named, process.env.SWASH_BROWSER, ...CANDIDATES].find(
    (path) => path && existsSync(path),
  );
  if (!found)
    throw new Error(
      'No browser found: install Microsoft Edge or Google Chrome, or set SWASH_BROWSER.',
    );
  return found;
}

/** The address of the browser's DevTools socket, which it writes to a file in its profile once it listens. */
async function socketAddress(profile) {
  const file = join(profile, 'DevToolsActivePort');
  for (let waited = 0; waited < 30_000; waited += 100) {
    if (existsSync(file)) {
      const [port, path] = readFileSync(file, 'utf8').split('\n');
      if (port && path) return `ws://127.0.0.1:${port}${path}`;
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error('The browser did not start listening.');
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
 * Starts the browser named (or found) and answers `openPage`, which gives a blank page as a function that sends it one
 * DevTools command, and `close`, which must be called however the work ends.
 */
export async function startBrowser(named, flags = []) {
  const executable = findBrowser(named);
  // A browser already open on the default profile hands the job to itself and exits, so this run gets its own.
  const profile = mkdtempSync(join(tmpdir(), 'swash-browser-'));
  const child = spawn(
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
    { stdio: 'ignore' },
  );
  // A path that exists but will not start is reported by the wait for its socket, not by a crash here.
  child.on('error', () => {});
  let devtools;
  const close = async () => {
    await devtools?.send('Browser.close', {}, undefined, 5).catch(() => {});
    devtools?.close();
    // On Windows the program we start can hand over to a process of its own, so stop the whole tree by id.
    if (process.platform === 'win32')
      spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
    else child.kill();
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      // A profile the browser still holds is left in the temporary folder.
    }
  };
  try {
    devtools = connect(await socketAddress(profile));
    await devtools.opened;
  } catch (error) {
    await close();
    throw error;
  }
  const openPage = async () => {
    const { targetId } = await devtools.send('Target.createTarget', { url: 'about:blank' });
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
