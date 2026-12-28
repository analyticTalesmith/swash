/* eslint-disable @typescript-eslint/require-await */
// designs-that-move.feature: the film exported by the plugin's script with the real browser and the real ffmpeg, and
// checked through the verify tool.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { chromium, type Browser } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';
import { verifyTool, type Verdict } from '@swash/checks';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';
import { FILM_SCRIPT } from '@swash/design';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findOnPath } from '../../../plugin/scripts/export-publication.mjs';
import { makeFilm, planOf, removeFilms, withoutFfmpeg, type FilmFrame } from '../film';

const REPO = path.resolve(import.meta.dirname, '../../..');
const EXPORT = path.join(REPO, 'plugin/scripts/export-video.mjs');
const feature = await loadFeature(path.join(REPO, 'specs/features/designs-that-move.feature'));
const [search, get] = knowledgeTools(shippedCorpus());

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch({ channel: 'msedge' });
});
afterAll(async () => {
  await browser.close();
  removeFilms();
});

/** Runs the exporter as a person's Claude does; answers what it printed. */
const exportFilm = (args: string[], env: NodeJS.ProcessEnv = process.env) => {
  const run = spawnSync(process.execPath, [EXPORT, ...args], { encoding: 'utf8', env });
  return { ...run, answer: run.status === 0 ? JSON.parse(run.stdout) : undefined };
};
/** A frame of a film or a picture, as raw RGB. */
const pixels = (file: string, frame = 0) =>
  execFileSync(
    'ffmpeg',
    // prettier-ignore
    ['-loglevel', 'error', '-i', file, '-vf', `select=eq(n\\,${frame})`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 1e8 },
  );
const difference = (a: Buffer, b: Buffer) => {
  expect(a.length).toBe(b.length);
  return a.reduce((sum, value, i) => sum + Math.abs(value - b[i]!), 0) / a.length;
};

describeFeature(feature, ({ Scenario }) => {
  Scenario('finds-how-to-make-something-that-moves', ({ Given, When, Then }) => {
    let found: (string | undefined)[] = [];
    Given('requests for a promo video, a tutorial and an animated GIF', () => {});
    When('Claude looks up each medium', () => {
      found = [
        'a promo video for a launch',
        'a tutorial showing how to export',
        'an animated GIF for a readme',
      ].map(
        (query) =>
          (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any).results[0]
            ?.id,
      );
    });
    Then('each gets the video entry, with its own shape and a success to judge by', () => {
      expect(found).toEqual(['video', 'video', 'video']);
      const { body } = get!.run(get!.input.parse({ id: 'video' })) as any;
      expect(body).toContain('**Success:**');
      for (const job of ['**Promo:**', '**Tutorial:**', '**Loop:**']) expect(body).toContain(job);
    });
  });

  // With no ffmpeg on this computer the scenario is skipped, not passed.
  const encoded = findOnPath('ffmpeg') ? Scenario : Scenario.skip;
  encoded('renders-every-frame-of-a-timeline', ({ Given, When, Then }) => {
    const frames: FilmFrame[] = [
      { id: 'one', rest: 0.5 },
      { id: 'two', rest: 0.5, move: 1 },
    ];
    let page = '';
    let answer: any;
    Given('a 2 second timeline at 30 frames a second and ffmpeg installed', () => {
      ({ page } = makeFilm(frames));
    });
    When('it is exported', () => {
      const run = exportFilm([page, '--size', '320x180']);
      expect(run.stderr).toBe('');
      answer = run.answer;
    });
    Then(
      'the MP4 has 60 frames at the size asked for, and the frame at 1 second matches the page at 1 second',
      async () => {
        expect(answer).toMatchObject({ by: 'ffmpeg', width: 320, height: 180, seconds: 2 });
        const counted = spawnSync(
          'ffmpeg',
          // prettier-ignore
          ['-i', answer.file, '-f', 'framemd5', '-'],
          { encoding: 'utf8' },
        ).stdout;
        expect(counted).toContain('#dimensions 0: 320x180');
        expect(counted.split('\n').filter((line) => /^0,/.test(line))).toHaveLength(60);

        const browser = await chromium.launch({ channel: 'msedge' });
        try {
          const live = await browser.newPage({ viewport: { width: 320, height: 180 } });
          await live.goto(pathToFileURL(page).href);
          const shot = path.join(path.dirname(page), 'at-1.png');
          await live.evaluate(`(${FILM_SCRIPT})(${JSON.stringify(planOf(frames))}).seek(1)`);
          await live.screenshot({ path: shot });
          const [film, still] = [pixels(answer.file, 30), pixels(shot)];
          expect(difference(film, still)).toBeLessThan(2);
          // The square is halfway there, so neither still would have matched.
          expect(difference(pixels(answer.file, 0), still)).toBeGreaterThan(4);
          expect(difference(pixels(answer.file, 59), still)).toBeGreaterThan(4);
        } finally {
          await browser.close();
        }
      },
    );
  });

  Scenario('makes-a-video-without-ffmpeg', ({ Given, When, Then }) => {
    const env = withoutFfmpeg();
    let video: ReturnType<typeof exportFilm>;
    let gif: ReturnType<typeof exportFilm>;
    let page = '';
    Given('no ffmpeg on the computer', () => {
      ({ page } = makeFilm([
        { id: 'one', rest: 0.2 },
        { id: 'two', rest: 0.2, move: 0.4 },
      ]));
    });
    When('a timeline is exported as a video and as a GIF', () => {
      video = exportFilm([page, '--size', '320x180'], env);
      gif = exportFilm([page, '--size', '320x180', '--gif', '160'], env);
    });
    Then('the MP4 is written by the browser, and the GIF is refused with what it needs', () => {
      expect(video.stderr).toBe('');
      expect(video.answer.by).toContain('browser');
      expect(readFileSync(video.answer.file).subarray(4, 8).toString()).toBe('ftyp');
      expect(gif.status).toBe(1);
      expect(gif.stderr).toContain('A GIF needs ffmpeg');
      expect(gif.stderr).toContain('https://ffmpeg.org');
      expect(existsSync(path.join(path.dirname(page), 'film.gif'))).toBe(false);
    });
  });

  Scenario('reports-flashing-and-words-gone-too-soon', ({ Given, When, Then }) => {
    let root = '';
    let verdict: Verdict;
    Given(
      'a timeline that flashes five times a second and shows eight words for half a second',
      () => {
        ({ root } = makeFilm(
          [
            { id: 'one', rest: 1 },
            { id: 'two', rest: 0.5, move: 1, words: ['One two three four five six seven eight'] },
          ],
          `#two[data-swash-from='one']::after { content: ''; position: absolute; inset: 0; background: #000; opacity: 0; animation: flash 0.2s steps(1) 5 }
             @keyframes flash { 50% { opacity: 1 } }`,
        ));
      },
    );
    When('it is checked', async () => {
      const tool = verifyTool();
      verdict = (await tool.run(tool.input.parse({ detail: 'all' }), root)) as Verdict;
    });
    Then('both are reported with the times they happen', () => {
      const said = (rule: string) =>
        verdict.findings.filter((f) => f.ruleId === rule).map((f) => f.observed);
      expect(said('film-does-not-flash')).toEqual([
        expect.stringMatching(/^1(\.\d)? to 2(\.\d)? s, in the move from "one" to "two"$/),
      ]);
      expect(said('film-words-readable')).toEqual(['8 words for 0.5 s, from 2 to 2.5 s']);
    });
  });
});
