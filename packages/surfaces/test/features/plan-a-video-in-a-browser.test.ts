/* eslint-disable @typescript-eslint/require-await */
// plan-a-video.feature: the plan played, timed and noted in a real browser on the review page the board tool writes,
// and a plan with gaps put to the check.
import { copyFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serveReview } from '../../../../apps/local/src/review-server';
import { allTools, runTool } from '../../../../apps/local/src/tools';
import { files as inboxOf } from '../../../../apps/local/test/features/served-review';
import {
  checkProject,
  launch,
  makeProject,
  projectAndWriteBoard,
  REPO,
  writeBoard,
  writeFiles,
} from '../support';
import { tokens } from './one-review-page';

const feature = loadFeatureFromText(
  readFileSync(path.join(REPO, 'specs/features/plan-a-video.feature'), 'utf8'),
);

let browser: Browser;
let page: Page;

const ids = ['one', 'two', 'three'];

const frameOf = (id: string, rest: number, from?: string) => ({
  id,
  beat: 'count',
  shows: `The number ${id}`,
  words: [`Number ${id}`],
  rest,
  why: 'two words',
  ...(from
    ? {
        move: {
          from,
          stays: 'the ground',
          changes: 'the number',
          seconds: 0,
          tells: 'it counts up',
        },
      }
    : {}),
});

const plan = (rests = [2, 3, 4]) => ({
  story: { viewer: 'someone counting', goal: 'knows it is three', about: 'Counting to three.' },
  through: 'the count',
  beats: [{ id: 'count', name: 'Counting', learns: 'the numbers come in order' }],
  frames: ids.map((id, i) => frameOf(id, rests[i] ?? 0, ids[i - 1])),
});

const stills = (shown: readonly string[]) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Count</title><style>body{margin:0}.frame{width:1920px;height:1080px;background:#fff;font-size:120px}body:has(.frame:target) .frame{display:none}body:has(.frame:target) .frame:target{display:block}</style></head><body>${shown
    .map(
      (id) =>
        `<section class="frame" id="${id}" data-swash-id="${id}"><h1>Number ${id}</h1></section>`,
    )
    .join('')}</body></html>`;

const project = (
  written: object = plan(),
  shown: readonly string[] = ids,
): Record<string, string> => ({
  'design/swash.json': '{}',
  'design/tokens/color.json': tokens,
  'design/work/film/manifest.json': JSON.stringify({
    id: 'film',
    stage: 'build',
    medium: 'video',
    canvas: 'wide',
  }),
  'design/work/film/plan.json': JSON.stringify(written),
  'design/work/film/index.html': stills(shown),
});

async function open(files: Record<string, string>, by = browser): Promise<void> {
  const root = makeProject(files);
  await projectAndWriteBoard(root);
  if (page && !page.isClosed()) await page.context().close();
  page = await by.newPage({ viewport: { width: 1280, height: 800 } });
  // The clock is the test's, so a film of seconds plays at once and exactly.
  await page.clock.install();
  await page.addInitScript(() => {
    const saved: Record<string, string> = {};
    (window as unknown as { saved: typeof saved }).saved = saved;
    function directory(at: string): unknown {
      return {
        queryPermission: async () => 'granted',
        getDirectoryHandle: async (name: string) => directory(at ? `${at}/${name}` : name),
        getFileHandle: async (name: string) => ({
          createWritable: async () => ({
            write: async (text: string) => {
              saved[`${at}/${name}`] = text;
            },
            close: async () => {},
          }),
        }),
      };
    }
    (window as unknown as { showDirectoryPicker: () => Promise<unknown> }).showDirectoryPicker =
      async () => directory('');
  });
  await page.goto(pathToFileURL(path.join(root, 'design/board/review.html')).href);
  // Left alone it runs with the real clock too, and a slow computer would be ahead of the test.
  await page.clock.pauseAt(Date.now() + 60_000);
}

const control = (name: string) => page.getByRole('button', { name, exact: true });
/** Presses a control, failing on an assertion when the review page has none. */
async function press(name: string): Promise<void> {
  await expect.poll(() => control(name).isVisible(), { message: `a ${name} control` }).toBe(true);
  await control(name).click();
}
/** Opens a frame's row in the outline. */
async function openFrame(id: string): Promise<void> {
  const row = page.locator(`#film [data-frame="${id}"] .frame-name`);
  await expect
    .poll(() => row.isVisible(), { message: `the frame "${id}" in the outline` })
    .toBe(true);
  await row.click();
}
/** The frames whose still is on screen. */
async function onScreen(): Promise<string[]> {
  const still = page.frameLocator('#stage iframe[data-key="option:film"]');
  const shown = await Promise.all(ids.map((id) => still.locator(`#${id}`).isVisible()));
  return ids.filter((_, i) => shown[i]);
}
const showing = (id: string) =>
  expect.poll(onScreen, { message: `the still of "${id}"` }).toEqual([id]);

/** Plays from the start and follows each still through its time, to the second. */
async function playsInOrder(rests: readonly (readonly [string, number])[]): Promise<void> {
  await press('Play');
  for (const [at, [id, rest]] of rests.entries()) {
    await showing(id);
    await page.clock.runFor(rest * 1000 - 100);
    expect(await onScreen(), `"${id}" still rests near the end of its ${rest} s`).toEqual([id]);
    await page.clock.runFor(100);
    const next = rests[at + 1];
    if (next) await showing(next[0]);
  }
}

async function save(): Promise<{ notes: unknown[]; timing?: unknown[] }> {
  await page.locator('#save').click();
  const written = () =>
    page.evaluate(() =>
      Object.entries((window as unknown as { saved: Record<string, string> }).saved),
    );
  await expect.poll(async () => (await written()).length, { message: 'a saved file' }).toBe(1);
  return JSON.parse((await written())[0]?.[1] ?? '{}') as { notes: unknown[]; timing?: unknown[] };
}

const thatPlan = async () => {
  await open(project());
  await showing('one');
};

describeFeature(feature, ({ Scenario, BeforeAllScenarios, AfterAllScenarios }) => {
  BeforeAllScenarios(async () => {
    browser = await launch();
  });
  AfterAllScenarios(async () => {
    await browser.close();
  });

  Scenario('plays-the-frames-for-the-time-each-rests', ({ Given, When, Then }) => {
    Given('a plan of three frames resting 2, 3 and 4 seconds', async () => {
      await open(project());
    });
    When('the person plays it in the review page', async () => {
      await showing('one');
    });
    Then('each shows for its time, and the length says 9 seconds', async () => {
      await expect.poll(() => page.locator('#film-length').textContent()).toBe('9 seconds');
      await playsInOrder([
        ['one', 2],
        ['two', 3],
        ['three', 4],
      ]);
      await expect.poll(() => control('Play').isVisible()).toBe(true);
    });
  });

  Scenario('changes-the-pace-and-order-without-claude', ({ Given, When, Then }) => {
    Given('that plan', thatPlan);
    When('the person rests the second frame 5 seconds and moves the third before it', async () => {
      await openFrame('two');
      for (let press_ = 0; press_ < 4; press_++) await press('Rest longer');
      await openFrame('three');
      await press('Earlier');
    });
    Then(
      'it plays that way at once, and the changed times and order are saved with their notes',
      async () => {
        await expect.poll(() => page.locator('#film-length').textContent()).toBe('11 seconds');
        await playsInOrder([
          ['one', 2],
          ['three', 4],
          ['two', 5],
        ]);
        await openFrame('two');
        await press('Note this frame');
        await page.locator('#whole-text').fill('Bigger number.');
        await press('Keep note');
        const saved = await save();
        expect(saved.timing).toEqual([
          {
            artifact: 'film',
            frames: [
              { id: 'one', rest: 2 },
              { id: 'three', rest: 4 },
              { id: 'two', rest: 5 },
            ],
          },
        ]);
        expect(saved.notes).toEqual([
          { artifact: 'film', frame: 'two', width: expect.any(Number), note: 'Bigger number.' },
        ]);
      },
    );
  });

  Scenario('leaves-a-note-on-a-move', ({ Given, When, Then }) => {
    Given('that plan', thatPlan);
    When('the person notes "too sudden" on the move between the first two frames', async () => {
      await openFrame('two');
      await press('Note this move');
      await page.locator('#whole-text').fill('too sudden');
      await press('Keep note');
    });
    Then('the note names the move and both frames', async () => {
      expect((await save()).notes).toEqual([
        {
          artifact: 'film',
          move: { from: 'one', to: 'two' },
          width: expect.any(Number),
          note: 'too sudden',
        },
      ]);
    });
  });

  Scenario('refuses-a-plan-with-a-gap', ({ Given, When, Then }) => {
    let root: string;
    let verdict = '';
    Given('a plan with a frame that has no picture and one that rests no time', async () => {
      root = makeProject(project(plan([2, 3, 0]), ['one', 'three']));
    });
    When('it is checked', async () => {
      // A design folder with a problem is refused whole, with every problem in the reason.
      verdict = await checkProject(root).then(JSON.stringify, (error: Error) => error.message);
    });
    Then('both frames are named with what each needs', async () => {
      expect(verdict).toContain('frame "two" needs a picture');
      expect(verdict).toContain('frame "three" needs the seconds it rests');
    });
  });
});

it('sends the timing from the connected page, and only when the person presses Send', async () => {
  const root = makeProject(project());
  await projectAndWriteBoard(root);
  const server = await serveReview(root);
  // The scenarios have closed theirs by now.
  const own = await launch();
  const connected = await own.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await connected.goto(server.address);
    await connected.locator('#film [data-frame="one"] .frame-name').click();
    await connected.getByRole('button', { name: 'Rest longer', exact: true }).click();
    await connected.waitForTimeout(600);
    expect(inboxOf(root)).toEqual([]);
    await connected.locator('#save').click();
    await expect.poll(() => inboxOf(root)).toHaveLength(1);
    expect(inboxOf(root)[0]).toMatchObject({
      timing: [
        { artifact: 'film', frames: [{ id: 'one', rest: 2.5 }, { id: 'two' }, { id: 'three' }] },
      ],
    });
  } finally {
    await own.close();
    server.close();
  }
});

// What the four scenarios leave out: moves that take time, an outline with no stills, leaving out, a plan that
// changes under the person, and a note half written across a reload.
describe('a video on the review page', () => {
  let own: Browser;
  beforeAll(async () => {
    own = await launch();
  });
  afterAll(async () => {
    await own.close();
  });

  /** Three frames with a move of 1 second into the second and the third. */
  const moving = () => {
    const written = plan();
    for (const frame of written.frames) if (frame.move) frame.move.seconds = 1;
    return written;
  };
  async function served(files: Record<string, string>) {
    const root = makeProject(files);
    await projectAndWriteBoard(root);
    const server = await serveReview(root);
    const connected = await own.newPage({ viewport: { width: 1280, height: 800 } });
    await connected.goto(server.address);
    const close = async () => {
      await connected.close();
      server.close();
    };
    return { root, connected, close };
  }
  const press = (on: Page, name: string) => on.getByRole('button', { name, exact: true }).click();
  const openOn = (on: Page, id: string) =>
    on.locator(`#film [data-frame="${id}"] .frame-name`).click();
  const length = (on: Page) => on.locator('#film-length').textContent();

  it('counts the moves in the length, and keeps them when a frame is retimed or left out', async () => {
    const { connected, close } = await served(project(moving()));
    try {
      expect(await length(connected)).toBe('11 seconds');
      await openOn(connected, 'two');
      await press(connected, 'Rest longer');
      expect(await length(connected)).toBe('11.5 seconds');
      expect(await connected.getByRole('button', { name: 'Note this move' }).count()).toBe(1);
      await press(connected, 'Leave out');
      // Frame two and both moves to and from it are gone: the third was planned to follow the second.
      expect(await length(connected)).toBe('6 seconds');
      await press(connected, 'Put back');
      expect(await length(connected)).toBe('11.5 seconds');
    } finally {
      await close();
    }
  });

  it('plays the moves the page has, back to the first frame of a loop, and gives back the still on pause', async () => {
    const looped = plan();
    looped.frames = [
      frameOf('one', 2, 'three'),
      frameOf('two', 3, 'one'),
      frameOf('three', 4, 'two'),
    ];
    for (const frame of looped.frames) if (frame.move) frame.move.seconds = 1;
    const files = project(looped);
    const at = (id: string, left: number) => `#${id} h1{position:absolute;margin:0;left:${left}px}`;
    const moves = `<style>${at('one', 0)}${at('two', 800)}${at('three', 0)}[data-swash-from] h1{transition:transform 1s linear}</style></head>`;
    files['design/work/film/index.html'] = stills(ids)
      .replaceAll('<h1>', '<h1 data-swash-same="number">')
      .replace('</head>', moves);
    await open(files, own);
    const still = page.frameLocator('#stage iframe[data-key="option:film"]');
    /** Where the number is across the frame, as a share of what it travels. */
    const across = (id: string) =>
      still.locator(`#${id}`).evaluate((frame) => {
        const [frameBox, box] = [frame, frame.querySelector('h1')!].map((el) =>
          el!.getBoundingClientRect(),
        );
        return Math.round(((box!.x - frameBox!.x) / frameBox!.width) * 24) / 10;
      });
    /** Presses Play and waits until the page has heard, since the test's clock doesn't wait for messages. */
    const start = async () => {
      await press(page, 'Play');
      await expect.poll(() => still.locator('[data-swash-on]').count()).toBe(3);
    };
    await showing('one');
    expect(await page.locator('#film-length').textContent()).toBe('12 seconds');
    await start();
    await page.clock.runFor(2500);
    expect(await onScreen()).toEqual(['two']);
    expect(await across('two')).toBeCloseTo(0.5, 1);
    await press(page, 'Pause');
    // The still the move was leaving, which Play then goes on from.
    await showing('one');
    expect(await across('one')).toBe(0);
    await start();
    await page.clock.runFor(12_000);
    await showing('one');
    expect(await control('Play').isVisible()).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await start();
    await page.clock.runFor(2500);
    expect(await onScreen()).toEqual(['one']);
  });

  it('opens an outline that has no stills yet', async () => {
    const files = project();
    delete files['design/work/film/index.html'];
    const { root, connected, close } = await served(files);
    try {
      expect(await checkProject(root).then(JSON.stringify)).toContain('"total":0');
      expect(await length(connected)).toBe('9 seconds');
      expect(await connected.getByRole('button', { name: 'Play' }).isVisible()).toBe(false);
      expect(await connected.locator('#unread').textContent()).toContain('outline');
    } finally {
      await close();
    }
  });

  it('drops unsent timing when the plan changes under it, and says so', async () => {
    const { root, connected, close } = await served(project());
    try {
      await openOn(connected, 'two');
      await press(connected, 'Rest longer');
      writeFiles(root, { 'design/work/film/plan.json': JSON.stringify(plan([2, 6, 4])) });
      await writeBoard(root);
      await expect
        .poll(() => connected.locator('#film-story').textContent())
        .toContain('plan changed');
      expect(await connected.locator('#save').isDisabled()).toBe(true);
    } finally {
      await close();
    }
  });

  it('keeps a half-written frame note as a frame note across a reload', async () => {
    const { connected, close } = await served(project());
    try {
      await openOn(connected, 'two');
      await press(connected, 'Note this frame');
      await connected.locator('#whole-text').fill('Bigger');
      await connected.reload();
      await expect.poll(() => connected.locator('#whole-box').isVisible()).toBe(true);
      await press(connected, 'Keep note');
      await openOn(connected, 'two');
      expect(await connected.locator('#film [data-frame="two"] .kept-note').count()).toBe(1);
    } finally {
      await close();
    }
  });

  it('shows the timing still waiting in the inbox, and reports it once its frames are gone', async () => {
    const waiting = {
      saved: '2026-12-25T10:00:00',
      choices: [],
      notes: [],
      timing: [{ artifact: 'film', frames: ids.map((id) => ({ id, rest: 5 })) }],
    };
    const inbox = 'design/feedback/inbox/notes-20261225-100000.json';
    const { root, connected, close } = await served({
      ...project(),
      [inbox]: JSON.stringify(waiting),
    });
    try {
      expect(await length(connected)).toBe('15 seconds');
      const changed = plan();
      changed.frames.pop();
      writeFiles(root, { 'design/work/film/plan.json': JSON.stringify(changed) });
      const verdict = await checkProject(root).then(
        JSON.stringify,
        (error: Error) => error.message,
      );
      expect(verdict).toContain('is not of the frames');
    } finally {
      await close();
    }
  });

  it('shows a font kept beside the page, from the file and from the connected page', async () => {
    const files = project();
    const face =
      '<style>@font-face{font-family:Own;src:url("own.woff2")}h1{font-family:Own}</style>';
    files['design/work/film/index.html'] = stills(ids).replace('</head>', `${face}</head>`);
    const root = makeProject(files);
    copyFileSync(
      path.join(REPO, 'packages/surfaces/test/fixtures/seedkeep/design/fonts/public-latin.woff2'),
      path.join(root, 'design/work/film/own.woff2'),
    );
    await projectAndWriteBoard(root);
    const server = await serveReview(root);
    const viewer = await own.newPage({ viewport: { width: 1280, height: 800 } });
    const faces = async (address: string) => {
      await viewer.goto(address);
      const still = viewer.locator('iframe[data-key="option:film"]');
      await still.waitFor();
      const frame = await (await still.elementHandle())!.contentFrame();
      await frame!.locator('h1').first().waitFor();
      return frame!.evaluate(async () => {
        await document.fonts.ready;
        return [...document.fonts].filter((f) => f.family === 'Own').map((f) => f.status);
      });
    };
    try {
      const page = pathToFileURL(path.join(root, 'design/board/review.html')).href;
      await expect.poll(() => faces(page)).toEqual(['loaded']);
      await expect.poll(() => faces(server.address)).toEqual(['loaded']);
    } finally {
      await viewer.close();
      server.close();
    }
  });

  it('has verify render each frame at its own address, at the canvas the film is drawn at', async () => {
    const files = project();
    // Frame two runs off its canvas, and frame three is faint only when the address names it.
    const faults =
      '<style>section{position:relative;overflow:hidden}#two p{position:absolute;left:1900px;top:0}#three:target h1{color:#eee}</style>';
    files['design/work/film/index.html'] = stills(ids)
      .replace('</head>', `${faults}</head>`)
      .replace('<h1>Number two</h1>', '<h1>Number two</h1><p>Over the edge of the picture</p>');
    const root = makeProject(files);
    const verify = allTools.find((tool) => tool.id === 'verify')!;
    const { findings } = (await runTool(verify, { detail: 'all' }, root)) as {
      findings: {
        ruleId: string;
        location: { page?: string; selector?: string };
        observed: string;
      }[];
    };
    const onFilm = findings.filter((f) => f.location.page === 'design/work/film/index.html');
    expect(onFilm.map((f) => f.observed)).not.toContain('the page scrolls past its canvas');
    expect(onFilm.map((f) => f.ruleId)).toContain('fits-the-canvas');
    expect(onFilm.map((f) => f.ruleId)).toContain('text-contrast-minimum');
  }, 30_000);

  it('keeps a frame note with Ctrl+Enter, and with Cmd+Enter', async () => {
    const { connected, close } = await served(project());
    try {
      for (const [id, key] of [
        ['one', 'Control+Enter'],
        ['two', 'Meta+Enter'],
      ] as const) {
        await openOn(connected, id);
        await press(connected, 'Note this frame');
        await connected.locator('#whole-text').fill('Bigger');
        await connected.locator('#whole-text').press(key);
        await expect
          .poll(() => connected.locator(`#film [data-frame="${id}"] .kept-note`).count())
          .toBe(1);
      }
    } finally {
      await close();
    }
  });

  it('takes a straight quote in the plan and a curly one in the still as the same', async () => {
    const written = plan();
    written.frames[0]!.words = ['It\'s "one"'];
    const files = project(written);
    files['design/work/film/index.html'] = stills(ids).replace(
      '<h1>Number one</h1>',
      '<h1>It’s “one”</h1>',
    );
    const verdict = await checkProject(makeProject(files)).then(
      JSON.stringify,
      (error: Error) => error.message,
    );
    expect(verdict).not.toContain('doesn');
  });
});
