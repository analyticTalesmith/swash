// What the film scenarios don't show: the engine's timeline as the plan is changed, the limits of the two film checks,
// and what the exporter adds to a film.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from 'playwright-core';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { verifyTool, type Verdict } from '@swash/checks';
import { FILM_SCRIPT, filmTimes, VideoPlan } from '@swash/design';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { CANDIDATES, connect, evaluate, startBrowser } from '../../plugin/scripts/lib/devtools.mjs';
import { makeFilm, planOf, removeFilms, withoutFfmpeg, type FilmFrame } from './film';

// Steady, so halfway through the move is halfway there.
const STEADY = '[data-swash-from] .square { transition: transform 0.4s linear }';
let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({ channel: 'msedge' });
});
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await browser.close();
  removeFilms();
});

const three: FilmFrame[] = [
  { id: 'one', rest: 1 },
  { id: 'two', rest: 0.5, move: 0.4 },
  { id: 'three', rest: 0.7, move: 0.3 },
];
async function play(
  frames: readonly FilmFrame[],
  css = '',
  reducedMotion: 'reduce' | 'no-preference' = 'no-preference',
) {
  const { page: file } = makeFilm(frames, css);
  const page = await browser.newPage({ viewport: { width: 320, height: 180 }, reducedMotion });
  await page.goto(pathToFileURL(file).href);
  const timeline = (await page.evaluate(
    `(window.film = (${FILM_SCRIPT})(${JSON.stringify(planOf(frames))}), { length: film.length, parts: film.parts })`,
  )) as {
    length: number;
    parts: { id: string; from: string | null; move: number; start: number; end: number }[];
  };
  return { page, ...timeline };
}
const squareAt = (page: Page, seconds: number) =>
  page.evaluate(
    `(film.seek(${seconds}), (() => { const box = document.querySelector('[data-swash-on="top"] .square').getBoundingClientRect(); return [box.x, box.y, box.width].map(Math.round) })())`,
  );

it('takes every time from the plan, and cuts where a frame no longer follows the one its move was planned from', async () => {
  const whole = await play(three);
  expect(whole.length).toBe(2.9);
  const [one, two, last] = three as [FilmFrame, FilmFrame, FilmFrame];
  const without = await play([one, { ...two, out: true }, { ...last, from: 'two' }]);
  expect(without.length).toBe(1.7);
  expect(without.parts.map(({ id, move }) => [id, move])).toEqual([
    ['one', 0],
    ['three', 0],
  ]);
  // The checks have no page to run the engine in, so their times are worked out apart: the two must agree.
  for (const frames of [three, [one, { ...two, out: true as const }, { ...last, from: 'two' }]]) {
    const { parts } = await play(frames);
    const times = filmTimes(VideoPlan.parse(planOf(frames)));
    expect(times.map(({ frame, to }) => [frame.id, to])).toEqual(
      parts.map(({ id, end }) => [id, end]),
    );
  }
});

it('carries what both frames name from its old place to its new one, and leaves the still as drawn', async () => {
  const { page } = await play(three.slice(0, 2), STEADY);
  expect(await squareAt(page, 1)).toEqual([10, 60, 40]);
  expect(await squareAt(page, 1.2)).toEqual([105, 40, 60]);
  expect(await squareAt(page, 1.5)).toEqual([200, 20, 80]);
  expect(await page.evaluate(`document.getAnimations().length`)).toBe(0);
});

it('plays a loop back to its first frame', async () => {
  const { page, length, parts } = await play(
    [
      { id: 'one', rest: 0.5, move: 0.4, from: 'two' },
      { id: 'two', rest: 0.5, move: 0.4 },
    ],
    STEADY,
  );
  expect(length).toBe(1.8);
  expect(parts.at(-1)).toMatchObject({ id: 'one', from: 'two', move: 0.4 });
  expect(await squareAt(page, 1.6)).toEqual([105, 40, 60]);
});

// A second frame whose dot goes from side to side for as long as the frame is on, once every 0.8 s.
const RESTLESS = `[data-swash-live] p { animation: sway 0.8s linear infinite } @keyframes sway { 50% { left: 110px } }`;
const swayed = (page: Page, seconds: number) =>
  page.evaluate(
    `(film.seek(${seconds}), document.querySelector('[data-swash-on="top"] p').getBoundingClientRect().x)`,
  );
it('keeps a frame’s own motion going through its move and its rest without a jump, and only in the film', async () => {
  const words = ['Water'];
  const frames = [
    { id: 'one', rest: 1, words },
    { id: 'two', rest: 1, move: 0.5, words },
  ];
  const { page } = await play(frames, RESTLESS);
  // On either side of the move's start and end; 100 px goes by in 0.4 s, so 10 ms is 2.5 px.
  for (const at of [1, 1.5]) {
    const [before, after] = [await swayed(page, at - 0.005), await swayed(page, at + 0.005)];
    expect(Math.abs(Number(after) - Number(before))).toBeLessThan(3);
  }
  expect(await swayed(page, 1.6)).toBeCloseTo(10, 0);
  expect(await swayed(page, 2)).toBeCloseTo(110, 0);
  expect(await page.evaluate(`film.seek(2)`)).toMatchObject({ moving: false, still: false });
  await page.evaluate(`film.end()`);
  expect(await page.evaluate(`document.getAnimations().length`)).toBe(0);
  const less = await play(frames, RESTLESS, 'reduce');
  expect(await swayed(less.page, 2)).toBe(10);
  expect(await less.page.evaluate(`film.seek(2)`)).toMatchObject({ still: true });
});

it('cuts for someone who asked for less motion, in the same time', async () => {
  const { page, length } = await play(three.slice(0, 2), '', 'reduce');
  expect(length).toBe(1.9);
  expect(await squareAt(page, 1.2)).toEqual([10, 60, 40]);
  expect(await squareAt(page, 1.4)).toEqual([200, 20, 80]);
});

const film = (flashes: number, size = 'inset:0') =>
  makeFilm(
    [
      { id: 'one', rest: 0.2 },
      { id: 'two', rest: 0.2, move: 1 },
    ],
    `#two[data-swash-from]::after{content:'';position:absolute;${size};background:#000;opacity:0;animation:flash ${1 / flashes}s steps(1) ${flashes}}@keyframes flash{50%{opacity:1}}`,
  );
const verdictOf = async (root: string) => {
  const tool = verifyTool();
  return (await tool.run(tool.input.parse({ detail: 'all' }), root)) as Verdict;
};
it('names the frame that flashes at rest, and what helps when a screen scrolls', async () => {
  const { root } = makeFilm(
    [
      { id: 'one', rest: 0.2 },
      { id: 'two', rest: 1.2, move: 0.2 },
    ],
    `#two[data-swash-live]::after{content:'';position:absolute;inset:0;background:#000;opacity:0;animation:flash 0.2s steps(1) infinite}@keyframes flash{50%{opacity:1}}`,
  );
  const [found] = (await verdictOf(root)).findings.filter(
    ({ ruleId }) => ruleId === 'film-does-not-flash',
  );
  expect(found?.observed).toMatch(/ s, in the move from "one" to "two" and while "two" rests$/);
  expect(found?.message).toMatch(/scroll.*slower.*dim/);
});

it.each([
  ['three flashes in a second', () => film(3)],
  ['a small thing flashing faster', () => film(5, 'left:0;top:0;width:240px;height:240px')],
])('lets %s pass, having played it', async (_, made) => {
  const { findings, coverage } = await verdictOf(made().root);
  const ours = ({ ruleId }: { ruleId: string }) => ruleId === 'film-does-not-flash';
  expect(findings.filter(ours)).toEqual([]);
  expect(coverage.rulesRun).toContain('film-does-not-flash');
  expect(coverage.unverified.filter(ours)).toEqual([]);
});

it('gives a line that stays over several frames all of their time', async () => {
  const words = ['One two three four'];
  const { root } = makeFilm([
    { id: 'one', rest: 0.5, words },
    { id: 'two', rest: 0.5, words },
    { id: 'three', rest: 0.5, words: ['Five six seven'] },
  ]);
  const { findings } = await verdictOf(root);
  expect(
    findings
      .filter(({ ruleId }) => ruleId === 'film-words-readable')
      .map(({ observed }) => observed),
  ).toEqual(['3 words for 0.5 s, from 1 to 1.5 s']);
});

it('gives each line the time it is up, when one leaves before another that came with it', async () => {
  const long = 'Three four five six seven eight nine';
  const { root } = makeFilm([
    { id: 'one', rest: 2, words: ['One two', long] },
    { id: 'two', rest: 3, words: [long] },
  ]);
  const { findings } = await verdictOf(root);
  expect(findings.filter(({ ruleId }) => ruleId === 'film-words-readable')).toEqual([]);
});

it('keeps the way a frame lays itself out', async () => {
  const { page } = await play(
    three.slice(0, 2),
    '.frame, body:has(.frame:target) .frame:target { display: grid; place-items: center } .frame .square { position: static }',
  );
  expect(await squareAt(page, 0.5)).toEqual([140, 70, 40]);
});

it('says when the times add up to another length than the plan’s', async () => {
  const lengths = async (length?: number) =>
    (await verdictOf(makeFilm(looped, '', length).root)).findings
      .filter(({ ruleId }) => ruleId === 'film-length-agrees')
      .map(({ observed }) => observed);
  // The move that closes the loop is part of the film.
  const looped = [
    { id: 'one', rest: 0.5, move: 0.4, from: 'two' },
    { id: 'two', rest: 0.5, move: 0.4 },
  ];
  expect(await lengths(1.5)).toEqual(['1.8 s, and 1.5 s in the plan']);
  expect(await lengths(1.8)).toEqual([]);
  expect(await lengths()).toEqual([]);
});

it('gives a reason when the browser stops answering, or the page dies', async () => {
  const browser = await startBrowser();
  try {
    const quiet = await browser.openPage();
    await expect(evaluate(quiet, 'new Promise(() => {})', 0.2)).rejects.toThrow(
      'did not answer within 0.2 s',
    );
    const dying = await browser.openPage();
    const waiting = evaluate(dying, 'new Promise(() => {})', 4);
    dying('Page.navigate', { url: 'chrome://crash' }).catch(() => {});
    await expect(waiting).rejects.toThrow('page crashed');
    await expect(evaluate(dying, '1', 4)).rejects.toThrow('page crashed');
  } finally {
    await browser.close();
  }
});

it('says at once why a browser would not start', async () => {
  // Node given a browser's options stops with "bad option", as a browser stops that cannot start.
  const started = Date.now();
  await expect(startBrowser(process.execPath)).rejects.toThrow(/could not start: .*bad option/);
  expect(Date.now() - started).toBeLessThan(4000);
});

it('goes on to the next installed browser when one will not start', async () => {
  // A browser named in the environment would be used instead of the list.
  vi.stubEnv('SWASH_BROWSER', '');
  const browser = await startBrowser(undefined, [], [process.execPath, ...CANDIDATES]);
  try {
    expect(await evaluate(await browser.openPage(), '1 + 1')).toBe(2);
  } finally {
    await browser.close();
  }
});

it('gives the reason of every browser when none will start', async () => {
  vi.stubEnv('SWASH_BROWSER', '');
  const twice = [process.execPath, process.execPath];
  const outcome = startBrowser(undefined, [], twice).catch((error: Error) => error.message);
  expect(String(await outcome).match(/could not start: .*bad option/g)).toHaveLength(2);
});

it('keeps every open page on show, since a hidden one can wait many seconds for its picture', async () => {
  const browser = await startBrowser();
  try {
    const pages = [await browser.openPage(), await browser.openPage(), await browser.openPage()];
    const shown = pages.map((page) => evaluate(page, 'document.visibilityState'));
    expect(await Promise.all(shown)).toEqual(['visible', 'visible', 'visible']);
  } finally {
    await browser.close();
  }
});

it('says the browser closed, at once, however late it is asked', async () => {
  const browser = await startBrowser();
  const page = await browser.openPage();
  const waiting = evaluate(page, 'new Promise(() => {})', 4);
  waiting.catch(() => {});
  await browser.close();
  await expect(waiting).rejects.toThrow('browser closed');
  await expect(evaluate(page, '1', 0.5)).rejects.toThrow('browser closed');
});

it('gives up on a browser that never lets it connect', async () => {
  const silent = createServer(() => {});
  await new Promise<void>((done) => void silent.listen(0, '127.0.0.1', done));
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    const { opened, close } = connect(`ws://127.0.0.1:${(silent.address() as AddressInfo).port}`);
    const outcome = Promise.race([
      opened.catch((error: Error) => error.message),
      new Promise((done) => void setTimeout(() => done('still waiting'), 60_000)),
    ]);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(await outcome).toMatch('did not let Swash connect within 30 s');
    close();
  } finally {
    vi.useRealTimers();
    silent.close();
  }
});

const exporter = path.resolve(import.meta.dirname, '../../plugin/scripts/export-video.mjs');
const exportFilm = (page: string, ...args: string[]) => {
  const { stdout, stderr } = spawnSync(
    process.execPath,
    [exporter, page, '--size', '320x180', ...args],
    { encoding: 'utf8' },
  );
  expect(stderr).toBe('');
  return JSON.parse(stdout);
};
it('writes the cover asked for and lays sound for the length of the film', (t) => {
  if (spawnSync('ffmpeg', ['-version']).error) return t.skip('no ffmpeg on this computer');
  const { page } = makeFilm(three.slice(0, 2));
  const folder = path.dirname(page);
  const sound = path.join(folder, 'long.wav');
  spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=d=9', sound]);
  const { file, cover } = exportFilm(page, '--sound', sound, '--cover', 'two');
  const { stderr: about } = spawnSync('ffmpeg', ['-i', file], { encoding: 'utf8' });
  expect(about).toContain('Audio: aac');
  expect(about).toMatch(/Duration: 00:00:01\.9/);
  expect(readFileSync(cover).readUInt32BE(16)).toBe(320);
});

it('pictures each move without writing a film, saying how far it is', () => {
  const { page } = makeFilm(three);
  const { stdout, stderr } = spawnSync(
    process.execPath,
    [exporter, page, '--size', '320x180', '--look'],
    { encoding: 'utf8' },
  );
  expect(JSON.parse(stdout).map((name: string) => path.basename(name))).toEqual([
    'film-look-two.png',
    'film-look-three.png',
  ]);
  expect(stderr.trim().split('\n')).toEqual(['1 of 2 moves: two', '2 of 2 moves: three']);
});
it('writes a still beside a GIF, of the frame asked for', (t) => {
  if (spawnSync('ffmpeg', ['-version']).error) return t.skip('no ffmpeg on this computer');
  const { page } = makeFilm(three.slice(0, 2));
  const { file, still } = exportFilm(page, '--gif', '160', '--cover', 'two');
  expect([file, still].map((name) => path.basename(name))).toEqual(['film.gif', 'film-still.png']);
  expect(readFileSync(still).readUInt32BE(16)).toBe(160);
  const { still: first } = exportFilm(page, '--gif', '160', '--name', 'first');
  expect(readFileSync(still).equals(readFileSync(first))).toBe(false);
});

it('names a frame of the plan that has no still', () => {
  const { page } = makeFilm(three);
  writeFileSync(page, readFileSync(page, 'utf8').replace('id="two"', 'id="gone"'));
  const { status, stderr } = spawnSync(process.execPath, [exporter, page, '--size', '320x180'], {
    encoding: 'utf8',
  });
  expect(status).toBe(1);
  expect(stderr.trim()).toBe(
    'No still for "two" in the page. Every frame of the plan needs a section with its id.',
  );
});

describe.skipIf(spawnSync('ffmpeg', ['-version']).error)('a film recorded without ffmpeg', () => {
  // Three seconds, since a browser slows a hidden page's timers only after a while; made ahead, at the clock's pace.
  let recorded: ReturnType<typeof spawnSync>;
  beforeAll(() => {
    const { page } = makeFilm([
      { id: 'one', rest: 0.1 },
      { id: 'two', rest: 0.1, move: 3 },
    ]);
    recorded = spawnSync(process.execPath, [exporter, page, '--size', '320x180'], {
      encoding: 'utf8',
      env: withoutFfmpeg(),
    });
  });
  // Reading the times of its pictures takes the ffmpeg it was made without.
  it('never holds a picture that should have changed', () => {
    expect(recorded.stderr).toBe('');
    const { file } = JSON.parse(String(recorded.stdout));
    const { stdout } = spawnSync(
      'ffmpeg',
      // prettier-ignore
      ['-loglevel', 'error', '-i', file, '-fps_mode', 'passthrough', '-f', 'framemd5', '-'],
      { encoding: 'utf8' },
    );
    const [, over, under] = /#tb 0: (\d+)\/(\d+)/.exec(stdout)!;
    const times = [...stdout.matchAll(/^0, *\d+, *(\d+)/gm)].map(
      ([, at]) => (Number(at) * Number(over)) / Number(under),
    );
    const gaps = times.slice(1).map((at, i) => at - times[i]!);
    expect(gaps.length).toBeGreaterThan(40);
    expect(Math.max(...gaps)).toBeLessThan(0.3);
  });
});
