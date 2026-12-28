/* eslint-disable @typescript-eslint/require-await */
// see-it-still-or-live.feature in a real browser, on the review page the board tool writes. The running apps are
// small servers in this process: a page with a counter is all a dev server has to be here.
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser, FrameLocator, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { launch, makeProject, projectAndWriteBoard, read, REPO } from '../support';
import { html, listed, tokens } from './one-review-page';

const feature = loadFeatureFromText(
  readFileSync(path.join(REPO, 'specs/features/see-it-still-or-live.feature'), 'utf8'),
);

let browser: Browser;
let page: Page;
let root: string;
const servers: Server[] = [];

async function serve(headers: Record<string, string> = {}): Promise<{ url: string; stop(): void }> {
  const server = createServer((_, answer) => {
    answer.writeHead(200, { 'content-type': 'text/html', ...headers });
    answer.end(
      html(
        'App',
        '<h1>The app</h1><button id="count">Count 0</button><script>let n=0;count.onclick=()=>count.textContent="Count "+ ++n</script>',
      ),
    );
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const stop = () => {
    server.closeAllConnections();
    server.close();
  };
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, stop };
}

async function open(files: Record<string, string>, reducedMotion?: 'reduce'): Promise<void> {
  root = makeProject(files);
  await projectAndWriteBoard(root);
  if (page && !page.isClosed()) await page.context().close();
  page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    ...(reducedMotion ? { reducedMotion } : {}),
  });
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
}

const frame = (key: string): FrameLocator => page.frameLocator(`#stage iframe[data-key="${key}"]`);
const app = (): FrameLocator => page.frameLocator('#stage iframe.app');
const control = (name: string) => page.getByRole('button', { name, exact: true });
/**
 * A person's click on something in the running app: Playwright's own click misses inside a scaled frame from
 * another origin, so the pointer is moved to where the element is drawn.
 */
async function clickInApp(selector: string): Promise<void> {
  const at = await app()
    .locator(selector)
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: (r.x + r.width / 2) / innerWidth, y: (r.y + r.height / 2) / innerHeight };
    });
  const box = await page.locator('#stage iframe.app').boundingBox();
  if (!box) throw new Error('the app is not on screen');
  await page.mouse.click(box.x + at.x * box.width, box.y + at.y * box.height);
}
/** Presses the switch or a live control, failing on an assertion when the review page has none. */
async function press(name: string): Promise<void> {
  await expect.poll(() => control(name).isVisible(), { message: `a ${name} control` }).toBe(true);
  await control(name).click();
}
const opacity = (key: string, selector: string) =>
  frame(key)
    .locator(selector)
    .evaluate((el) => Number(getComputedStyle(el).opacity));

const project = (body: string, style = ''): Record<string, string> => ({
  'design/swash.json': listed({ id: 'home', title: 'Home', file: 'index.html' }),
  'design/tokens/color.json': tokens,
  'index.html': html('Home', `<style>${style}</style>${body}`),
});

const fading = (seconds: number) =>
  `@keyframes arrive { from { opacity: 0 } to { opacity: 1 } } h1 { animation: arrive ${seconds}s linear both }`;

const listedApp = (url: string): Record<string, string> => ({
  'design/swash.json': listed({ id: 'home', title: 'Home', url }),
  'design/tokens/color.json': tokens,
});

const slide = (body: string) => `<section data-swash-id="s" class="slide">${body}</section>`;
const deck = (): Record<string, string> => {
  const script = readFileSync(path.join(REPO, 'plugin/skills/design-deck/present.js'), 'utf8');
  return {
    'design/swash.json': '{}',
    'design/tokens/color.json': tokens,
    'design/work/talk/manifest.json': JSON.stringify({
      id: 'talk',
      stage: 'build',
      medium: 'deck',
      canvas: 'slide',
    }),
    'design/work/talk/index.html': `<!doctype html><html lang="en" data-reading="talk"><head><meta charset="utf-8"><title>Talk</title><style>body{margin:0}.slide{width:1920px;height:1080px;zoom:0.5;background:#fff;font-size:64px}[data-build]{transition:opacity .2s}</style></head><body>${slide('<h1>One</h1>')}${slide('<h2>Two</h2><p data-build>First point</p><p data-build>Second point</p>')}${slide('<h2>Three</h2>')}<script>${script}</script></body></html>`,
  };
};

describeFeature(feature, ({ Scenario, BeforeAllScenarios, AfterAllScenarios }) => {
  BeforeAllScenarios(async () => {
    browser = await launch();
  });
  AfterAllScenarios(async () => {
    await browser.close();
    for (const server of servers) server.close();
  });

  Scenario('switches-from-still-to-live-in-place', ({ Given, When, Then }) => {
    let before: { scroll: number; background: string };
    const state = async () =>
      frame('page:home')
        .locator('#buy')
        .evaluate((el) => ({ scroll: scrollY, background: getComputedStyle(el).backgroundColor }));
    Given('the home page shown still in the review page, scrolled to the price', async () => {
      await open(
        project(
          '<main><h1>Keep</h1><div style="height:1400px"></div><p>$32</p><button id="buy">Order</button><div style="height:900px"></div></main>',
          '#buy { background: rgb(0, 0, 255); transition: background-color .1s } #buy:hover { background: rgb(0, 128, 0) }',
        ),
      );
      await expect.poll(() => control('Still').getAttribute('aria-pressed')).toBe('true');
      await frame('page:home').locator('#buy').scrollIntoViewIfNeeded();
      before = await state();
    });
    When('the person switches to Live and points at the button', async () => {
      await press('Live');
      await frame('page:home').locator('#buy').hover();
    });
    Then('the button shows its hover, at the same place on the page', async () => {
      await expect.poll(async () => (await state()).background).toBe('rgb(0, 128, 0)');
      expect((await state()).scroll).toBe(before.scroll);
      // The switch takes the place of the panel's own two modes.
      expect(await frame('page:home').locator('#swash-review').isVisible()).toBe(false);
    });
  });

  Scenario('replays-an-entrance', ({ Given, When, Then }) => {
    Given('a page whose heading fades in', async () => {
      await open(project('<h1>Keep the bottle</h1>', fading(1.5)));
      // Still holds still: the heading is simply there.
      await expect.poll(() => opacity('page:home', 'h1')).toBe(1);
      await press('Live');
    });
    When('the person presses Replay', async () => {
      await press('Replay');
    });
    Then('the heading fades in again', async () => {
      await expect.poll(() => opacity('page:home', 'h1')).toBeLessThan(0.8);
      await expect.poll(() => opacity('page:home', 'h1'), { timeout: 4000 }).toBe(1);
    });
  });

  Scenario('plays-a-deck-with-its-transitions', ({ Given, When, Then }) => {
    const points = () =>
      frame('option:talk')
        .locator('[data-build]')
        .evaluateAll((all) => all.map((el) => Number(getComputedStyle(el).opacity)));
    const seen: number[] = [];
    Given('a deck of three slides whose second slide reveals two points in turn', async () => {
      await open(deck());
      expect(await page.locator('#list button', { hasText: 'Talk' }).count()).toBe(1);
    });
    When('the person plays it and presses next four times', async () => {
      await press('Live');
      await expect.poll(() => page.locator('#position').textContent()).toBe('Slide 1 of 3');
      for (let n = 0; n < 4; n++) {
        await press('Next slide');
        if (n === 1 || n === 2) {
          await expect.poll(async () => (await points()).filter((o) => o === 1).length).toBe(n);
          seen.push(n);
        }
      }
    });
    Then('they have seen both points appear and stand on the third slide', async () => {
      expect(seen).toEqual([1, 2]);
      await expect.poll(() => page.locator('#position').textContent()).toBe('Slide 3 of 3');
      expect(await frame('option:talk').getByRole('heading', { name: 'Three' }).isVisible()).toBe(
        true,
      );
    });
  });

  Scenario('shows-the-running-app-live', ({ Given, When, Then }) => {
    Given('a listed page whose dev server is running', async () => {
      await open(listedApp((await serve()).url));
    });
    When('the person switches to Live', async () => {
      await press('Live');
    });
    Then('the app itself is shown, and its counter counts', async () => {
      await expect.poll(() => page.locator('#stage iframe.app').count()).toBe(1);
      await clickInApp('#count');
      await expect.poll(() => app().locator('#count').textContent()).toBe('Count 1');
      // The app is walled off: it can neither read the review page nor steer it away.
      expect(await page.locator('#stage iframe.app').getAttribute('sandbox')).not.toContain(
        'allow-top-navigation',
      );
    });
  });

  Scenario('says-when-the-app-is-not-running', ({ Given, When, Then }) => {
    Given('a listed page whose dev server is stopped', async () => {
      const server = await serve();
      await open(listedApp(server.url));
      server.stop();
    });
    When('the person switches to Live', async () => {
      await press('Live');
    });
    Then("the page says it isn't running and keeps the still copy", async () => {
      await expect.poll(() => page.locator('#hint').textContent()).toContain("isn't running");
      expect(await page.locator('#stage iframe.app').count()).toBe(0);
      expect(await frame('page:home').getByRole('heading', { name: 'The app' }).isVisible()).toBe(
        true,
      );
    });
  });

  Scenario('opens-an-app-that-refuses-a-frame-in-its-own-tab', ({ Given, When, Then }) => {
    let url: string;
    Given(
      'a listed page whose app does not allow itself to be shown inside another page',
      async () => {
        url = (await serve({ 'x-frame-options': 'DENY' })).url;
        await open(listedApp(url));
      },
    );
    When('the person switches to Live', async () => {
      await press('Live');
    });
    Then('the page says so and offers the app in its own tab', async () => {
      await expect.poll(() => page.locator('#hint').textContent()).toContain("can't be shown here");
      const link = page.getByRole('link', { name: 'Open it in its own tab' });
      expect(await link.getAttribute('href')).toBe(url);
      expect(await link.getAttribute('target')).toBe('_blank');
      expect(await page.locator('#stage iframe.app').count()).toBe(0);
    });
  });

  Scenario('leaves-a-note-about-a-moment-of-motion', ({ Given, When, Then }) => {
    let note: string;
    Given('a page whose heading slowly fades in, shown live', async () => {
      await open(project('<h1>Keep the bottle</h1>', fading(30)));
      await press('Live');
      await press('Replay');
    });
    When('the person notes the moment while it fades and saves', async () => {
      await page.waitForTimeout(300);
      await press('Note this moment');
      await frame('page:home').locator('#swash-review-note').fill('Too slow.');
      await frame('page:home').getByRole('button', { name: 'Add note' }).click();
      await page.getByRole('button', { name: 'Save notes' }).click();
      const written = () =>
        page.evaluate(() =>
          Object.values((window as unknown as { saved: Record<string, string> }).saved),
        );
      await expect.poll(async () => (await written()).length).toBe(1);
      note = (JSON.parse((await written())[0] ?? '{}') as { notes: { note: string }[] }).notes[0]!
        .note;
    });
    Then('the saved note says which moment of which part it is about', () => {
      expect(note).toMatch(
        /^In motion, \d+(\.\d)? s into 30 s of Heading: Keep the bottle\. Too slow\.$/,
      );
    });
  });

  Scenario('shows-motion-anyway-on-a-device-that-asks-for-less', ({ Given, When, Then }) => {
    Given(
      'a device that asks for less motion and a page that respects it, shown live',
      async () => {
        await open(
          project(
            '<h1>Keep the bottle</h1>',
            '@keyframes arrive { from { opacity: 0 } } @media (prefers-reduced-motion: no-preference) { h1 { animation: arrive 1.5s linear both } }',
          ),
          'reduce',
        );
        await press('Live');
        await expect.poll(() => page.locator('#calm').textContent()).toContain('less motion');
        expect(await control('Replay').isVisible()).toBe(false);
      },
    );
    When('the person asks to see the motion anyway and presses Replay', async () => {
      await press('Show motion anyway');
      await press('Replay');
    });
    Then('the heading fades in', async () => {
      await expect.poll(() => opacity('page:home', 'h1')).toBeLessThan(0.8);
    });
  });

  Scenario('tries-the-kit-s-controls', ({ Given, When, Then }) => {
    const kit = () => frame('brand-kit').locator('[data-component="in-use"]').first();
    Given('the brand kit shown live', async () => {
      await open({ 'design/swash.json': '{}', 'design/tokens/color.json': tokens });
      await press('Live');
    });
    When('the person presses a switch and picks a tab', async () => {
      await expect.poll(() => kit().isVisible(), { message: 'the controls' }).toBe(true);
      await kit().getByRole('switch', { name: 'Product news' }).click();
      await kit().getByRole('tab', { name: 'Billing' }).click();
    });
    Then('the switch turns and the tab is picked', async () => {
      const product = kit().getByRole('switch', { name: 'Product news' });
      expect(await product.getAttribute('aria-checked')).toBe('true');
      const tabs = await kit()
        .getByRole('tab')
        .evaluateAll((all) => all.map((tab) => tab.getAttribute('aria-selected')));
      expect(tabs).toEqual(['false', 'false', 'true']);
    });
  });

  Scenario('shows-the-kit-s-motion-moving', ({ Given, When, Then }) => {
    let kit: string;
    Given('a design system with two motion tokens', async () => {
      root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': tokens,
        'design/tokens/motion.json': JSON.stringify({
          duration: {
            quick: {
              $type: 'duration',
              $value: { value: 200, unit: 'ms' },
              $description: 'Panels open.',
            },
          },
          ease: { arrive: { $type: 'cubicBezier', $value: [0.2, 0.8, 0.2, 1] } },
        }),
      });
    });
    When('the board is written', async () => {
      await projectAndWriteBoard(root);
      kit = read(root, 'design/board/kit.html');
    });
    Then('each is shown on a moving sample, with its plain name and use', () => {
      expect(kit).toContain('Panels open: quick, 200 ms');
      expect(kit).toContain('>Arrive</');
      expect(kit.match(/class="guide-motion-dot"/g)).toHaveLength(2);
      expect(kit).toMatch(/\.guide-motion-dot\{[^}]*animation:/);
    });
  });
});

// What the card asks that no scenario walks.
describe('still and live in a browser', () => {
  beforeAll(async () => {
    browser = await launch();
  });
  afterAll(async () => {
    await browser.close();
    for (const server of servers) server.close();
  });
  const rates = () =>
    frame('page:home')
      .locator('h1')
      .evaluate(() => document.getAnimations().map((a) => a.playbackRate));
  const position = () => page.locator('#position').textContent();

  it('starts a deck at the slide on screen when a tall window shows every slide at once', async () => {
    await open(deck());
    await page.setViewportSize({ width: 1280, height: 2400 });
    await page.waitForTimeout(500);
    await press('Live');
    await expect.poll(position).toBe('Slide 1 of 3');
  });

  it('turns a playing deck with Back and the arrow keys', async () => {
    await open(deck());
    await press('Live');
    await expect.poll(position).toBe('Slide 1 of 3');
    await control('Live').focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(position).toBe('Slide 2 of 3');
    await press('Back a slide');
    await expect.poll(position).toBe('Slide 1 of 3');
  });

  it('stays usable on a deck whose own script does not run', async () => {
    const files = deck();
    const talk = 'design/work/talk/index.html';
    files[talk] = (files[talk] ?? '').replace(/<script>[\s\S]*<\/script>/, '');
    await open(files);
    await press('Live');
    await press('Still');
    await expect.poll(() => control('Still').getAttribute('aria-pressed')).toBe('true');
  });

  it('plays a video again in Live that Still had paused', async () => {
    // A stand-in that keeps count of being played and paused: the test needs no video file.
    await open(
      project(
        '<video muted autoplay loop></video><script>const v=document.querySelector("video");let off=false;Object.defineProperty(v,"paused",{get:()=>off});v.pause=()=>{off=true};v.play=()=>{off=false;return Promise.resolve()}</script>',
      ),
    );
    const paused = () =>
      frame('page:home')
        .locator('video')
        .evaluate((v) => (v as HTMLVideoElement).paused);
    await expect.poll(paused).toBe(true);
    await press('Live');
    await expect.poll(paused).toBe(false);
  });

  it('slows motion to a quarter of its speed', async () => {
    await open(project('<h1>Keep</h1>', fading(30)));
    await press('Live');
    await press('Slow');
    await expect.poll(rates).toEqual([0.25]);
    await press('Slow');
    await expect.poll(rates).toEqual([1]);
  });

  it('notes the movement being watched, not the one that never stops', async () => {
    await open(
      project(
        '<h1>Keep the bottle</h1><button class="spin">Loading</button>',
        `${fading(30)} @keyframes turn { to { rotate: 1turn } } .spin { animation: turn 1s linear infinite }`,
      ),
    );
    await press('Live');
    await press('Replay');
    await press('Note this moment');
    await expect
      .poll(() => frame('page:home').locator('#swash-review-picked').textContent())
      .toContain('Heading: Keep the bottle');
  });

  it('offers Replay for motion that only starts when something is pressed', async () => {
    await open(
      project(
        "<h1>Keep</h1><button onclick=\"document.querySelector('h1').className='in'\">Go</button>",
        '@keyframes arrive { from { opacity: 0 } } h1.in { animation: arrive 1s }',
      ),
    );
    await press('Live');
    await frame('page:home').getByRole('button', { name: 'Go' }).click();
    await expect.poll(() => control('Replay').isVisible()).toBe(true);
  });

  it('keeps a half-written note through Live and back', async () => {
    await open(project('<h1>Keep</h1>'));
    await frame('page:home').locator('h1').click();
    await frame('page:home').locator('#swash-review-note').fill('Half a thought');
    await press('Live');
    await press('Still');
    await expect
      .poll(() => frame('page:home').locator('#swash-review-note').isVisible())
      .toBe(true);
    expect(await frame('page:home').locator('#swash-review-note').inputValue()).toBe(
      'Half a thought',
    );
  });

  it('lists what was noted about a running app, to take back before saving', async () => {
    await open(listedApp((await serve()).url));
    await press('Live');
    await press('Note this moment');
    await page.locator('#whole-text').fill('It jumps.');
    await press('Keep note');
    await press('Notes from Live (1)');
    await press('Take back');
    await expect.poll(() => page.locator('#save').isDisabled()).toBe(true);
  });

  it('does not say motion is reduced on a page that does not reduce it', async () => {
    await open(project('<h1>Keep</h1>', fading(30)), 'reduce');
    await press('Live');
    await expect.poll(() => control('Replay').isVisible()).toBe(true);
    expect(await page.locator('#calm').isVisible()).toBe(false);
  });

  it('keeps an imported web font when it carries linked sheets for "Show motion anyway"', async () => {
    const font = "@import url('https://fonts.example/css?family=Alegreya:wght@400;700');";
    root = makeProject({
      ...project('<h1>Keep</h1>'),
      'index.html': html('Home', '<link rel="stylesheet" href="styles.css"><h1>Keep</h1>'),
      'styles.css': `${font}\n@import "more.css";\n@media (prefers-reduced-motion: reduce) { h1 { animation: none } }`,
      'more.css': 'h1 { color: red }',
    });
    await projectAndWriteBoard(root);
    const copy = read(root, 'design/board/review/page.home.html');
    const sheets = /id="swash-review-sheets">(.*?)<\/script>/.exec(copy)?.[1] ?? '{}';
    const [css] = Object.values(JSON.parse(sheets) as Record<string, string>);
    expect(css?.startsWith(font)).toBe(true);
    expect(css).toContain('color: red');
    expect(css).not.toContain('more.css');
  });
});
