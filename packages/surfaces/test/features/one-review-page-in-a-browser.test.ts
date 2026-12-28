/* eslint-disable @typescript-eslint/require-await */
// The rules of review-page.feature's one review page that need a real browser.
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import {
  checkProject,
  launch,
  makeProject,
  projectAndWriteBoard,
  REPO,
  writeFiles,
} from '../support';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { html, listed, options, tokens, twoPages } from './one-review-page';

const source = readFileSync(path.join(REPO, 'specs/features/review-page.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: Review page\n${source.slice(source.indexOf('  Rule: The review page works'))}`,
);

let browser: Browser;
let page: Page;
let root: string;
let server: Server | undefined;

/** The review page of `files`, opened from disk in a browser that can write to the project's design folder. */
async function open(files: Record<string, string>): Promise<void> {
  root = makeProject(files);
  await projectAndWriteBoard(root);
  await reopen();
}

async function reopen(): Promise<void> {
  if (page && !page.isClosed()) await page.context().close();
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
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

const frame = (key: string) => page.frameLocator(`iframe[data-key="${key}"]`);
const heading = () => page.locator('#name');
const show = (name: string) => page.locator('#list button', { hasText: name }).click();
const way = (name: string) => page.getByRole('tab', { name }).click();
const mark = () => page.getByRole('button', { name: 'Go with this one' });
async function pin(key: string, words: string) {
  await frame(key).locator('h1').click();
  await frame(key).locator('#swash-review-note').fill(words);
  await frame(key).getByRole('button', { name: 'Add note' }).click();
}

interface Saved {
  choices: { set: string; option: string | null }[];
  notes: Record<string, unknown>[];
}
/** Presses Save and answers the one file it wrote, after the check has read it without a complaint. */
async function save(): Promise<Saved> {
  await page.locator('#save').click();
  await expect.poll(() => page.locator('#status').textContent()).toContain('Saved');
  const saved = await page.evaluate(
    () => (window as unknown as { saved: Record<string, string> }).saved,
  );
  const [file = '', text = ''] = Object.entries(saved)[0] ?? [];
  expect(file).toMatch(/^feedback\/inbox\/notes-\d{8}-\d{6}\.json$/);
  writeFiles(root, { [`design/${file}`]: text });
  const verdict = await checkProject(root);
  expect(verdict.findings.filter((f) => f.ruleId === 'feedback-inbox-empty')).toHaveLength(1);
  return JSON.parse(text) as Saved;
}

const three = () => ({
  'design/swash.json': '{}',
  'design/tokens/color.json': tokens,
  ...options(['one', 'two', 'three']),
});

describeFeature(feature, ({ Rule, BeforeAllScenarios, AfterAllScenarios }) => {
  BeforeAllScenarios(async () => {
    browser = await launch();
  });
  AfterAllScenarios(async () => {
    server?.close();
    await browser.close();
  });

  Rule('The review page works in a real browser', ({ RuleScenario }) => {
    RuleScenario('saves-notes-from-several-pages-together', ({ Given, When, Then }) => {
      let saved: Saved;
      Given(
        'the review page open in a browser with a note on the home page and one on the brand kit',
        async () => {
          await open(twoPages());
          await pin('page:home', 'Make the heading shorter.');
          await show('Brand kit');
          await frame('brand-kit').locator('h2').first().click();
          await frame('brand-kit').locator('#swash-review-note').fill('A warmer blue.');
          await frame('brand-kit').getByRole('button', { name: 'Add note' }).click();
        },
      );
      When('the person saves', async () => {
        saved = await save();
      });
      Then(
        'both notes wait in design/feedback/inbox, each naming its page and the part it points at',
        () => {
          expect(saved.notes).toMatchObject([
            {
              page: 'home',
              route: '/index.html',
              element: 'Heading: Keep the bottle',
              selector: 'body > main > h1',
              note: 'Make the heading shorter.',
            },
            { brandKit: true, note: 'A warmer blue.' },
          ]);
          expect(saved.notes[1]?.element).toEqual(expect.stringMatching(/^Heading: /));
        },
      );
    });

    RuleScenario('moves-between-pages-from-the-keyboard', ({ Given, When, Then }) => {
      Given('the review page open on the first of three pages', async () => {
        await open(twoPages());
        await pin('page:home', 'Kept.');
      });
      When('the person presses the right arrow key twice', async () => {
        // Focus is still inside the page after its note, where the panel passes the arrow keys on.
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
      });
      Then(
        'the third page is shown, its name is announced, and notes on the first are kept',
        async () => {
          await expect.poll(() => heading().textContent()).toBe('Brand kit');
          expect(await page.locator('[aria-live="polite"]').first().textContent()).toContain(
            'Brand kit, 3 of 3',
          );
          await page.keyboard.press('ArrowLeft');
          await page.keyboard.press('ArrowLeft');
          await expect.poll(() => heading().textContent()).toBe('Home');
          expect(await frame('page:home').locator('#swash-review-count').textContent()).toBe('1');
        },
      );
    });

    RuleScenario('marks-up-a-page-a-framework-serves', ({ Given, When, Then }) => {
      let url = '';
      Given('an app whose home page is drawn by script and its dev server running', async () => {
        server = createServer((_request, response) => {
          response.setHeader('content-type', 'text/html');
          response.end(
            html(
              'App',
              `<div id="root"></div><script>const main = document.createElement('main'); main.innerHTML = '<h1>Drawn by script</h1><button onclick="alert(1)">Order</button>'; document.getElementById('root').append(main);</script>`,
            ),
          );
        });
        await new Promise<void>((done) => server?.listen(0, '127.0.0.1', done));
        url = `http://127.0.0.1:${(server?.address() as AddressInfo).port}/`;
      });
      When("the board is written with the page's address", async () => {
        await open({
          'design/swash.json': listed({ id: 'home', title: 'Home', url }),
          'design/tokens/color.json': tokens,
        });
        server?.close();
      });
      Then(
        'the review page shows the home page as drawn, and a note on its heading names the route and a selector for it',
        async () => {
          expect(await frame('page:home').locator('h1').textContent()).toBe('Drawn by script');
          expect(await page.locator('#hint').textContent()).toContain("don't work here");
          await pin('page:home', 'Say what it does.');
          const saved = await save();
          expect(saved.notes).toMatchObject([
            { page: 'home', route: '/', selector: '#root > main > h1' },
          ]);
        },
      );
    });

    RuleScenario('sends-a-choice-with-its-notes', ({ Given, When, Then }) => {
      let saved: Saved;
      Given('the review page open on a set of three options', async () => {
        await open(three());
        // The toolbar says in words what a first note needs; the other ways to pick wait behind More.
        const tool = (name: string) =>
          frame('option:one').getByRole('button', { name, exact: true });
        await expect.poll(() => tool('More').isVisible()).toBe(true);
        expect(await tool('Several parts').isVisible()).toBe(false);
        expect(await frame('option:one').locator('#swash-review-count').isVisible()).toBe(false);
        await tool('More').click();
        expect(await tool('Several parts').isVisible()).toBe(true);
        await tool('One part').click();
        expect(await tool('Several parts').isVisible()).toBe(false);
      });
      When(
        "the person marks B as the one to go with, pins a note on A's heading and saves",
        async () => {
          await way('B · two');
          await mark().click();
          await way('A · one');
          await pin('option:one', "I like A's heading.");
          saved = await save();
        },
      );
      Then(
        'the saved file names B as the choice in that set and holds the note on A with the part it points at',
        () => {
          expect(saved.choices).toEqual([{ set: 'layout', option: 'two' }]);
          expect(saved.notes).toMatchObject([
            { artifact: 'one', element: 'heading', note: "I like A's heading." },
          ]);
        },
      );
    });

    RuleScenario('saves-notes-without-a-choice', ({ Given, When, Then }) => {
      let saved: Saved;
      Given('the review page open on a set of three options', async () => {
        await open(three());
      });
      When('the person writes a note about the whole of C and saves', async () => {
        await way('C · three');
        await page.getByRole('button', { name: 'Note on all of it' }).click();
        await page.locator('#whole-text').fill('Too busy.');
        await page.getByRole('button', { name: 'Keep note' }).click();
        saved = await save();
      });
      Then('the note is saved for C, and the set has no choice', () => {
        expect(saved.choices).toEqual([]);
        expect(saved.notes).toEqual([{ artifact: 'three', width: 1280, note: 'Too busy.' }]);
      });
    });

    RuleScenario('changes-the-choice-to-another-option', ({ Given, When, Then }) => {
      Given('a set where A is marked as the one to go with', async () => {
        await open(three());
        await mark().click();
      });
      When('the person marks B', async () => {
        await way('B · two');
        await mark().click();
      });
      Then('only B is marked', async () => {
        // A choice with no notes can be saved, and the button says so.
        await expect.poll(() => page.locator('#save').textContent()).toBe('Save choice');
        expect(await page.locator('#tabs [data-chosen]').allTextContents()).toEqual([
          expect.stringContaining('B · two'),
        ]);
        expect((await save()).choices).toEqual([{ set: 'layout', option: 'two' }]);
      });
    });
    RuleScenario('opens-the-list-from-the-place-s-name-on-a-phone', ({ Given, When, Then }) => {
      Given("the review page at a phone's width", async () => {
        await open(twoPages());
        await page.setViewportSize({ width: 390, height: 844 });
      });
      When("the person presses the open place's name and picks another place", async () => {
        const name = page.getByRole('button', { name: 'Home', exact: true, expanded: false });
        expect(await name.count()).toBe(1);
        await name.click();
        await show('Prices');
      });
      Then('the list closes and that place is open', async () => {
        expect(await page.locator('#list').isHidden()).toBe(true);
        expect(await page.locator('#menu').textContent()).toBe('Prices');
        await expect.poll(() => frame('page:prices').locator('h1').isVisible()).toBe(true);
      });
    });
  });
});

// What the card asks of the page that no scenario walks.
describe('the review page in a browser', () => {
  beforeAll(async () => {
    browser = await launch();
  });
  afterAll(async () => {
    await browser.close();
  });

  it('shows a set side by side, each option with its own note and choice', async () => {
    await open({ ...twoPages(), ...options(['one', 'two']) });
    await page.getByRole('button', { name: 'Compare all' }).click();
    await expect.poll(() => page.locator('#compare figure').count()).toBe(2);
    expect(await page.locator('#go').isVisible()).toBe(false);
    expect(await page.locator('#whole').isVisible()).toBe(false);
    await page.locator('#compare figure').nth(1).getByRole('button', { name: 'Go with' }).click();
    await expect.poll(() => page.locator('#save').textContent()).toBe('Save choice');
  });

  it('marks a page changed since the person last looked, until they look', async () => {
    await open(twoPages());
    const prices = page.locator('#list button', { hasText: 'Prices' });
    expect(await prices.textContent()).not.toContain('Changed');
    writeFiles(root, { 'prices.html': html('Prices', '<main><h1>New prices</h1></main>') });
    await projectAndWriteBoard(root);
    await page.reload();
    await expect.poll(() => prices.textContent()).toContain('Changed');
    await show('Prices');
    await page.reload();
    await expect.poll(() => prices.textContent()).not.toContain('Changed');
  });

  it('keeps a followed link from taking the page out of its copy', async () => {
    await open({
      ...twoPages(),
      'index.html': html('Home', '<main><h1>Keep</h1><a href="prices.html">See prices</a></main>'),
    });
    await page.getByRole('button', { name: 'Live', exact: true }).click();
    await expect.poll(() => frame('page:home').locator('html.swash-live').count()).toBe(1);
    await frame('page:home').getByRole('link', { name: 'See prices' }).click();
    await page.waitForTimeout(500);
    expect(await frame('page:home').locator('h1').textContent()).toBe('Keep');
  });
});
