/* eslint-disable @typescript-eslint/require-await */
// variations-on-a-part.feature in a real browser; the check's rule runs through the check tool.
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  checkProject,
  launch,
  makeProject,
  projectAndWriteBoard,
  REPO,
  writeBoard,
  writeFiles,
} from '../support';
import { html, listed, options, tokens } from './one-review-page';
import { project, twoParts, variations } from './variations-on-a-part';

const feature = loadFeatureFromText(
  readFileSync(path.join(REPO, 'specs/features/variations-on-a-part.feature'), 'utf8'),
);

let browser: Browser;
let page: Page;
let root: string;

async function open(files: Record<string, string>): Promise<void> {
  root = makeProject(files);
  await projectAndWriteBoard(root);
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

const frame = (key: string) => page.frameLocator(`#stage iframe[data-key="${key}"]`);
const inHome = () => frame('page:home');

interface Saved {
  choices: unknown[];
  notes: Record<string, unknown>[];
  asks?: Record<string, unknown>[];
}
/** Presses Save and answers the file it wrote, after the check has read it without a complaint of its own. */
async function save(): Promise<Saved> {
  await page.locator('#save').click();
  await expect.poll(() => page.locator('#status').textContent()).toContain('Saved');
  const saved = await page.evaluate(
    () => (window as unknown as { saved: Record<string, string> }).saved,
  );
  const [file = '', text = ''] = Object.entries(saved)[0] ?? [];
  writeFiles(root, { [`design/${file}`]: text });
  const verdict = await checkProject(root);
  expect(verdict.findings.filter((f) => f.ruleId === 'feedback-inbox-empty')).toHaveLength(1);
  return JSON.parse(text) as Saved;
}

const threeVariations = () => ({ ...project(), ...variations() });
const PART = 'part:home:kit-summary';

describeFeature(
  feature,
  ({ Rule, BeforeAllScenarios, AfterAllScenarios }) => {
    BeforeAllScenarios(async () => {
      browser = await launch();
    });
    AfterAllScenarios(async () => {
      await browser.close();
    });

    Rule('A part is picked on the review page and asked for', ({ RuleScenario }) => {
      RuleScenario('asks-for-other-ways-to-do-a-part', ({ Given, When, Then }) => {
        let saved: Saved;
        Given('the review page open on the home page', async () => {
          await open(project());
        });
        When('the person picks the price block, asks for 7 other ways and saves', async () => {
          await inHome().locator('.cost').click();
          await inHome().getByRole('button', { name: 'Other ways' }).click();
          for (let i = 0; i < 4; i++)
            await inHome().getByRole('button', { name: 'More ways' }).click();
          await inHome().locator('#swash-review-note').fill('Make the price easier to weigh.');
          await inHome().getByRole('button', { name: 'Ask for 7' }).click();
          saved = await save();
        });
        Then(
          'the saved request names the page, the part, the number 7 and their words',
          async () => {
            expect(saved.notes).toMatchObject([
              {
                page: 'home',
                route: '/index.html',
                element: 'Text: $32 + $5 shipping',
                name: 'Price, in Starter kit, in First screen',
                selector: 'body > main > div > div > div > p:nth-of-type(2)',
                request: { kind: 'other-ways', count: 7 },
                note: 'Make the price easier to weigh.',
              },
            ]);
          },
        );
      });

      RuleScenario('moves-outward-from-the-picked-part', ({ Given, When, Then }) => {
        Given('a price picked inside the starter kit block', async () => {
          await open(project());
          await inHome().locator('.cost').click();
          await expect
            .poll(() => inHome().locator('#swash-review-picked').textContent())
            .toContain('Price');
        });
        When('the person moves outward once from the keyboard', async () => {
          await page.keyboard.press('Alt+ArrowUp');
        });
        Then(
          'the starter kit block is picked, and the bar names it and what it sits in',
          async () => {
            await expect
              .poll(() => inHome().locator('#swash-review-picked').innerText())
              .toMatch(/^\s*\d?\s*Starter kit,?\s+in First screen\s*$/);
            expect(await inHome().locator('.kit').getAttribute('data-swash-review-picked')).toBe(
              '',
            );
          },
        );
      });

      RuleScenario('moves-back-inward-one-step', ({ Given, When, Then }) => {
        Given('a price picked inside the starter kit block', async () => {
          await open(project());
          await inHome().locator('.cost').click();
        });
        When('the person moves out to the first screen and presses the way back once', async () => {
          await inHome().getByRole('button', { name: 'Pick First screen' }).click();
          await inHome()
            .getByRole('button', { name: /^Back to/ })
            .click();
        });
        Then('the starter kit block is picked', async () => {
          await expect
            .poll(() => inHome().locator('#swash-review-picked').innerText())
            .toContain('Starter kit');
          expect(await inHome().locator('.kit').getAttribute('data-swash-review-picked')).toBe('');
        });
      });

      RuleScenario('asks-to-add-something', ({ Given, When, Then }) => {
        let saved: Saved;
        Given('the review page open on the home page', async () => {
          await open(project());
        });
        When(
          'the person picks the price block, asks to add something, one way, and saves',
          async () => {
            await inHome().locator('.cost').click();
            await inHome().getByRole('button', { name: 'Add something' }).click();
            for (let i = 0; i < 2; i++)
              await inHome().getByRole('button', { name: 'Fewer ways' }).click();
            await inHome().locator('#swash-review-note').fill('A line about refills.');
            await inHome().getByRole('button', { name: 'Ask for 1' }).click();
            saved = await save();
          },
        );
        Then('the saved request says what to add, and that one is enough', async () => {
          expect(saved.notes).toMatchObject([
            { request: { kind: 'add', count: 1 }, note: 'A line about refills.' },
          ]);
        });
      });
    });

    Rule('A variation keeps the rest of the page', ({ RuleScenario }) => {
      RuleScenario('changes-nothing-outside-the-part', ({ Given, When, Then }) => {
        let findings: { observed: string; location: unknown; message: string }[];
        Given('three variations of the price block on the home page', async () => {
          root = makeProject({ ...project(), ...variations('Keep it') });
          await projectAndWriteBoard(root);
        });
        When('they are checked', async () => {
          findings = (await checkProject(root)).findings.filter(
            (f) => f.ruleId === 'feedback-change-in-target',
          );
        });
        Then(
          'a variation that differs from the home page outside the price block is reported, with where',
          async () => {
            expect(findings).toMatchObject([
              {
                observed: 'kit-summary',
                location: { file: 'design/work/price-d/index.html', line: 1 },
                message: 'the variation price-d reaches outside kit-summary of the page home',
              },
            ]);
          },
        );
      });
    });

    Rule('Variations and options are answered on the review page', ({ RuleScenario }) => {
      RuleScenario('shows-the-variations-in-place-with-the-original', ({ Given, When, Then }) => {
        Given('three variations of the price block', async () => {
          root = '';
        });
        When('the person opens them in the review page', async () => {
          await open(threeVariations());
        });
        Then(
          'they flip between four versions of the home page, the original among them, at the same scroll position',
          async () => {
            const name = () => page.getByRole('tab', { selected: true }).textContent();
            await expect.poll(name).toBe('A · As it is now');
            expect(await page.getByRole('tab').count()).toBe(4);
            await frame('page:home').locator('main h2').waitFor();
            await frame('page:home')
              .locator('body')
              .evaluate(() => window.scrollTo(0, 300));
            const at = (key: string) =>
              frame(key)
                .locator('body')
                .evaluate(() => Math.round(window.scrollY));
            const seen: (string | null)[] = [];
            for (const id of ['price-b', 'price-c', 'price-d']) {
              await page
                .getByRole('tab')
                .nth(seen.length + 1)
                .click();
              seen.push(await name());
              await expect.poll(() => at(`option:${id}`)).toBe(300);
            }
            expect(seen).toEqual(['B · Price first', 'C · One line', 'D · Spelled out']);
          },
        );
      });

      RuleScenario('puts-two-options-together', ({ Given, When, Then }) => {
        let saved: Saved;
        Given('a set of three options', async () => {
          await open({
            'design/swash.json': '{}',
            'design/tokens/color.json': tokens,
            ...options(['one', 'two', 'three']),
          });
        });
        When(
          'the person asks to put A and C together with "A\'s layout, C\'s color" and saves',
          async () => {
            await page.getByRole('button', { name: 'Something else' }).click();
            await page.getByRole('button', { name: 'Put these together' }).click();
            await page.getByRole('checkbox', { name: 'C · three' }).check();
            await page.locator('#ask-text').fill("A's layout, C's color");
            await page.getByRole('button', { name: 'Keep', exact: true }).click();
            saved = await save();
          },
        );
        Then('the saved answer names A, C and their words, and the set stays open', async () => {
          expect(saved.asks).toEqual([
            {
              set: 'layout',
              ask: 'together',
              options: ['one', 'three'],
              note: "A's layout, C's color",
            },
          ]);
          expect(saved.choices).toEqual([]);
          await projectAndWriteBoard(root);
          await page.reload();
          expect(await page.getByRole('tab', { name: 'A · one' }).count()).toBe(1);
        });
      });

      RuleScenario('picks-a-variation-or-keeps-the-original', ({ Given, When, Then }) => {
        const choices: unknown[] = [];
        Given('three variations of the price block', async () => {
          await open(threeVariations());
        });
        When(
          'the person goes with B and saves, then goes with the page as it is and saves',
          async () => {
            await page.getByRole('tab', { name: 'B · Price first' }).click();
            await page.locator('#go').click();
            choices.push(...(await save()).choices);
            // Claude has read the first file and deleted it, as the skill says.
            rmSync(path.join(root, 'design/feedback/inbox'), { recursive: true });
            await page.evaluate(() => {
              const { saved } = window as unknown as { saved: Record<string, string> };
              for (const file of Object.keys(saved)) delete saved[file];
              document.getElementById('status')!.textContent = '';
            });
            await page.getByRole('tab', { name: 'A · As it is now' }).click();
            await page.locator('#go').click();
            choices.push(...(await save()).choices);
          },
        );
        Then(
          'each saved choice names the page and the part, first B and then the original',
          async () => {
            const part = { set: 'part', page: 'home', element: 'kit-summary' };
            expect(choices).toEqual([
              { ...part, option: 'price-b' },
              { ...part, option: 'original' },
            ]);
          },
        );
      });

      RuleScenario('sees-just-the-part-side-by-side', ({ Given, When, Then }) => {
        Given('three variations of the price block', async () => {
          await open(threeVariations());
        });
        When('the person compares them all', async () => {
          await page.locator('#all').click();
        });
        Then('four pictures show the part alone, the original first', async () => {
          expect(await page.locator('#compare figcaption strong').allTextContents()).toEqual([
            'A · As it is now',
            'B · Price first',
            'C · One line',
            'D · Spelled out',
          ]);
          const frames = page.locator('#compare iframe');
          expect(await frames.count()).toBe(4);
          // The frame is cut to the part, so it has been told where the part is.
          await expect
            .poll(() => frames.evaluateAll((all) => all.every((f) => f.style.clipPath !== '')))
            .toBe(true);
        });
      });

      RuleScenario('shows-new-variations-after-a-reload', ({ Given, When, Then }) => {
        Given('the review page open on the home page with no variations yet', async () => {
          await open(project());
        });
        When('three variations are written and the person reloads', async () => {
          writeFiles(root, variations());
          await projectAndWriteBoard(root);
          await page.reload();
        });
        Then('the page as it is opens among its variations', async () => {
          await expect
            .poll(() => page.getByRole('tab', { selected: true }).textContent())
            .toBe('A · As it is now');
          expect(await page.getByRole('tab').count()).toBe(4);
        });
      });

      RuleScenario('takes-back-an-answer-before-saving', ({ Given, When, Then }) => {
        let saved: Saved;
        const ask = async (name: string, words: string) => {
          await page.getByRole('button', { name: 'Something else' }).click();
          await page.getByRole('button', { name, exact: true }).click();
          await page.locator('#ask-text').fill(words);
          await page.getByRole('button', { name: 'Keep', exact: true }).click();
        };
        Given('a set of three options', async () => {
          await open({
            'design/swash.json': '{}',
            'design/tokens/color.json': tokens,
            ...options(['one', 'two', 'three']),
          });
        });
        When(
          'the person asks to start over, takes it back and asks for more like this one',
          async () => {
            await ask('Start over', 'Too busy.');
            await page.getByRole('button', { name: 'Something else' }).click();
            await page.getByRole('button', { name: 'Take back: Start over' }).click();
            await page.getByRole('button', { name: 'Cancel' }).click();
            await ask('More like this one', '');
            saved = await save();
          },
        );
        Then('the saved file holds only the second ask', async () => {
          expect(saved.asks).toEqual([
            { set: 'layout', ask: 'more-like', options: ['one'], note: '' },
          ]);
        });
      });

      RuleScenario('says-which-variations-cannot-be-shown', ({ Given, When, Then }) => {
        let problems: unknown;
        Given('a variation of a page that is not listed', async () => {
          root = makeProject({ ...project(), ...variations(), 'design/swash.json': '{}' });
        });
        When('the board is written', async () => {
          problems = (await writeBoard(root)).problems;
        });
        Then("it reports the variation's manifest and why", async () => {
          expect(problems).toContainEqual({
            file: 'design/work/price-b/manifest.json',
            field: 'part.page',
            message: 'names a page the review page cannot show, so this variation is not on it',
          });
        });
      });
    });
    Rule(
      'The list holds places, and the ways to do the open one sit above the page',
      ({ RuleScenario }) => {
        const places = () => page.locator('#list button .label').allTextContents();
        const ways = () => page.locator('#tabs [role="tab"]').allTextContents();
        const open_ = () => page.locator('#list [aria-current] .label').textContent();
        const home_ = () => page.locator('#list button', { hasText: 'Home page' });
        const twoPages = () => ({
          ...threeVariations(),
          'design/swash.json': listed(
            { id: 'home', title: 'Home page', file: 'index.html' },
            { id: 'prices', title: 'Pricing', file: 'prices.html' },
          ),
          'prices.html': html('Pricing', '<main><h1>What it costs</h1></main>'),
        });

        RuleScenario('lists-each-place-once', ({ Given, When, Then }) => {
          let files: Record<string, string>;
          Given(
            "a project with two pages, a component and a brand kit, and three other ways to do the home page's price",
            () => {
              files = {
                ...twoPages(),
                'design/components/price-card.html': html('Price card', '<p>$32</p>'),
              };
            },
          );
          When('the person opens the review page', () => open(files));
          Then(
            'the list holds those four places, and the home page says there are 4 ways to choose from',
            async () => {
              expect(await places()).toEqual(['Home page', 'Pricing', 'Price card', 'Brand kit']);
              expect(await home_().textContent()).toContain('4 ways to choose from');
            },
          );
        });

        RuleScenario('switches-between-the-ways-above-the-page', ({ Given, When, Then }) => {
          const scrolled = (key: string) =>
            frame(key)
              .locator('body')
              .evaluate(() => Math.round(window.scrollY));
          Given(
            'the home page with three other ways to do its price, scrolled to the price',
            async () => {
              await open(threeVariations());
              await frame('page:home').locator('main h2').waitFor();
              await frame('page:home')
                .locator('body')
                .evaluate(() => window.scrollTo(0, 300));
              await expect.poll(() => scrolled('page:home')).toBe(300);
            },
          );
          When('the person presses the second way in the row', async () => {
            expect(await ways()).toEqual([
              'A · As it is now',
              'B · Price first',
              'C · One line',
              'D · Spelled out',
            ]);
            await page.getByRole('tab', { name: 'B · Price first' }).click();
          });
          Then(
            'that way shows at the same scroll position, and the list still shows the home page as the open place',
            async () => {
              await expect.poll(() => scrolled('option:price-b')).toBe(300);
              expect(await page.getByRole('tab', { selected: true }).textContent()).toBe(
                'B · Price first',
              );
              expect(await open_()).toBe('Home page');
            },
          );
        });

        RuleScenario('shows-no-row-where-there-is-nothing-to-choose', ({ Given, When, Then }) => {
          Given(
            'the home page has other ways to do its price and the pricing page has none',
            async () => {
              await open(twoPages());
              expect(await ways()).toHaveLength(4);
              expect(await page.locator('#ways').isVisible()).toBe(true);
            },
          );
          When('the person opens the pricing page', async () => {
            await page.locator('#list button', { hasText: 'Pricing' }).click();
          });
          Then('no row of ways is above it, and the arrow keys move between places', async () => {
            expect(await page.locator('#ways').isHidden()).toBe(true);
            await page.keyboard.press('ArrowRight');
            await expect.poll(open_).toBe('Brand kit');
            await page.keyboard.press('ArrowLeft');
            await page.keyboard.press('ArrowLeft');
            await expect.poll(open_).toBe('Home page');
          });
        });

        RuleScenario('switches-between-two-parts-with-ways', ({ Given, When, Then }) => {
          Given(
            'the home page has other ways to do its price and its header, and a note on the page as it is now',
            async () => {
              await open(twoParts());
              expect(await home_().textContent()).toContain('2 parts to choose');
              await inHome().locator('h1').click();
              await inHome().locator('#swash-review-note').fill('Shorter.');
              await inHome().getByRole('button', { name: 'Add note' }).click();
            },
          );
          When(
            'the person switches the row from the price to the header and presses the page as it is now',
            async () => {
              await page.getByRole('tab', { name: 'B · Price first' }).click();
              await page.getByRole('combobox', { name: 'Part' }).selectOption({ label: 'Header' });
              await page.getByRole('tab', { name: 'A · As it is now' }).click();
            },
          );
          Then(
            "the row holds the header's ways, and the page shows the same note once",
            async () => {
              expect(await ways()).toEqual([
                expect.stringContaining('A · As it is now'),
                'B · Shops first',
              ]);
              await expect.poll(() => inHome().locator('.swash-review-pin').count()).toBe(1);
              expect(await home_().textContent()).toContain('1 note');
              expect(await page.locator('#save').textContent()).toBe('Save notes (1)');
            },
          );
        });

        RuleScenario('keeps-choices-made-before-a-page-in-one-place', ({ Given, When, Then }) => {
          let files: Record<string, string>;
          Given('three layouts to choose from and no finished page', () => {
            files = { 'design/swash.json': '{}', ...options(['one', 'two', 'three']) };
          });
          When('the person opens the review page', () => open(files));
          Then(
            'the list holds one place, "Choose a layout", and the row holds the three layouts',
            async () => {
              expect(await places()).toEqual(['Choose a layout']);
              expect(await ways()).toEqual(['A · one', 'B · two', 'C · three']);
            },
          );
        });
      },
    );
  },
  { excludeTags: ['acceptance'] },
);

describe('where a set of variations opens', () => {
  beforeAll(async () => {
    browser = await launch();
  });
  afterAll(async () => {
    await browser.close();
  });

  /** The three variations with the part's mark moved from the starter kit block to `tag`. */
  const marking = (tag: string) =>
    Object.fromEntries(
      Object.entries(threeVariations()).map(([file, text]) => [
        file,
        text
          .replace(' data-swash-id="kit-summary"', '')
          .replace(`<${tag}`, `<${tag} data-swash-id="kit-summary"`),
      ]),
    );
  const place = () =>
    frame('page:home')
      .locator('[data-swash-id="kit-summary"]')
      .evaluate((part) => {
        const { top, bottom } = part.getBoundingClientRect();
        return { top, middle: (top + bottom) / 2 - innerHeight / 2, scrolled: scrollY };
      });

  it.each(['body', 'main'])('at the top of a part taller than the frame: %s', async (tag) => {
    await open(marking(tag));
    await expect.poll(async () => Math.abs((await place()).top)).toBeLessThan(10);
  });

  it('with a part that fits in the middle', async () => {
    const low = threeVariations();
    for (const file of Object.keys(low))
      low[file] = (low[file] ?? '').replace(
        '<div class="buy">',
        '<div style="height:900px"></div><div class="buy">',
      );
    await open(low);
    await expect.poll(async () => Math.abs((await place()).middle)).toBeLessThan(2);
    expect((await place()).scrolled).toBeGreaterThan(0);
  });
});

// What the card asks of the row and of the page's one item that no scenario walks.
describe('the page as it is, one place among its ways', () => {
  beforeAll(async () => {
    browser = await launch();
  });
  afterAll(async () => {
    await browser.close();
  });

  const openWay = () => page.getByRole('tab', { selected: true }).textContent();

  it('moves through the ways with the arrows, the focus going with the open one', async () => {
    await open(threeVariations());
    await page.getByRole('tab', { name: 'A · As it is now' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(openWay).toBe('D · Spelled out');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(openWay).toBe('B · Price first');
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe('B · Price first');
    expect(await page.locator('#announce').textContent()).toBe(
      'Home page, B · Price first, 2 of 4',
    );
  });

  it('opens a link to the page as it was once listed, on that part', async () => {
    await open(twoParts());
    await page.goto(page.url().replace(/#.*$/, '#part%3Ahome%3Asite-header%3Aoriginal'));
    await page.reload();
    await expect.poll(openWay).toBe('A · As it is now');
    expect(await page.getByRole('combobox', { name: 'Part' }).inputValue()).toBe(
      'part:home:site-header',
    );
    expect(page.url()).toContain('#page%3Ahome');
  });

  it('shows a saved note and a saved choice of the page as it is once', async () => {
    await open({
      ...threeVariations(),
      'design/feedback/inbox/notes-20270101-090000.json': JSON.stringify({
        saved: '2027-01-01T09:00:00',
        choices: [{ set: 'part', page: 'home', element: 'kit-summary', option: 'original' }],
        notes: [{ page: 'home', route: '/index.html', width: 1280, note: 'Shorter.' }],
      }),
    });
    const place = page.locator('#list button', { hasText: 'Home page' });
    expect(await place.textContent()).toContain('✓ Going with A · 1 note');
    expect(await page.locator('#list button').count()).toBe(2);
    expect(await page.getByRole('tab', { selected: true }).textContent()).toBe(
      'A · As it is now✓ Chosen · 1 note',
    );
    // Nothing of it is unsaved.
    expect(await page.locator('#save').isDisabled()).toBe(true);
  });
});

describe('a row with more ways than fit', () => {
  beforeAll(async () => {
    browser = await launch();
  });
  afterAll(async () => {
    await browser.close();
  });

  /** Ten ways of each of the two parts, the page as it is among them. */
  const many = (): Record<string, string> => {
    const files = twoParts();
    for (const [from, to] of [
      ['price-b', 'price'],
      ['header-b', 'header'],
    ])
      for (let i = 1; i <= 8; i++) {
        const manifest = JSON.parse(files[`design/work/${from}/manifest.json`] ?? '') as {
          id: string;
          part: { label: string };
        };
        manifest.id = `${to}-more-${i}`;
        manifest.part.label = `Z${i} · Another way`;
        files[`design/work/${manifest.id}/manifest.json`] = JSON.stringify(manifest);
        files[`design/work/${manifest.id}/index.html`] =
          files[`design/work/${from}/index.html`] ?? '';
      }
    return files;
  };
  /** Whether the open way is inside what the row shows. */
  const inSight = () =>
    page.locator('#tabs').evaluate((row) => {
      const view = row.getBoundingClientRect();
      const open = row.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
      return open.left >= view.left - 1 && open.right <= view.right + 1;
    });
  const faded = () => page.locator('#tabs').getAttribute('class');

  it('shows where it goes on, and keeps the open way in sight', async () => {
    await open(many());
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(faded).toBe('more-after');
    await page.getByRole('tab').last().click();
    await expect.poll(faded).toBe('more-before');
    expect(await inSight()).toBe(true);
    await page.getByRole('tab').first().click();
    // The row scrolled by hand, nothing opened; then the other part, whose row holds the same open page.
    await page.locator('#tabs').evaluate((row) => (row.scrollLeft = row.scrollWidth));
    await page.getByRole('combobox', { name: 'Part' }).selectOption({ label: 'Header' });
    await expect.poll(inSight).toBe(true);
  });
});

describe('a place with ways, at a phone’s width and in the list', () => {
  beforeAll(async () => {
    browser = await launch();
  });
  afterAll(async () => {
    await browser.close();
  });

  /** The home page with a round behind it, so History is offered beside the sliders. */
  async function openWithHistory(files: Record<string, string>): Promise<void> {
    await open(files);
    writeFiles(root, {
      'index.html': (files['index.html'] ?? '').replace('Keep the bottle', 'Keep it'),
    });
    await projectAndWriteBoard(root);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.locator('#earlier').waitFor();
  }

  it.each([
    ['one part', threeVariations],
    ['two parts', twoParts],
  ])('leaves the page most of a phone’s screen, with %s', async (_, files) => {
    await openWithHistory(files());
    const top = await page.locator('#stage').evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeLessThanOrEqual(230);
    // Every control is still there, and big enough to touch.
    const sizes = await page
      .locator('header button, #ways button, #ways select, #under button')
      .evaluateAll((all) =>
        all
          .filter((el) => el.checkVisibility())
          .map((el) => {
            const { width, height } = el.getBoundingClientRect();
            return { name: el.textContent!.trim().slice(0, 30), width, height };
          }),
      );
    expect(sizes.filter(({ width, height }) => width < 44 || height < 44)).toEqual([]);
    expect(sizes.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['Compare all', 'Still', 'Live', 'Ask for sliders', 'History']),
    );
  });

  it('keeps the whole of a long open way clear of the fades', async () => {
    const files = twoParts();
    const manifest = 'design/work/price-c/manifest.json';
    files[manifest] = (files[manifest] ?? '').replace('C · One line', 'C · What you pay today');
    await open(files);
    // The name just fits, so it is set in a font as wide on every computer.
    await page.addStyleTag({ content: 'body { font-family: Arial, sans-serif; }' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('tab', { name: 'C · What you pay today' }).click();
    await page.locator('#go').click();
    await expect
      .poll(() => page.getByRole('tab', { selected: true }).textContent())
      .toBe('C · What you pay today✓ Chosen');
    const outside = () =>
      page.locator('#tabs').evaluate((row) => {
        const view = row.getBoundingClientRect();
        const open = row.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
        const fade = parseFloat(getComputedStyle(row).scrollPaddingLeft);
        return Math.max(view.left + fade - open.left, open.right - (view.right - fade), 0);
      });
    await expect.poll(outside).toBeLessThan(1);
  });

  it('says how many parts have a choice, with the note count on one line', async () => {
    await open(twoParts());
    const place = page.locator('#list button', { hasText: 'Home page' });
    await page.getByRole('tab', { name: 'B · Price first' }).click();
    await page.locator('#go').click();
    expect(await place.textContent()).toContain('1 of 2 chosen');
    await page.getByRole('combobox', { name: 'Part' }).selectOption({ label: 'Header' });
    await page.getByRole('tab', { name: 'B · Shops first' }).click();
    await page.locator('#go').click();
    await page.locator('#whole').click();
    await page.locator('#whole-text').fill('Nearly.');
    await page.getByRole('button', { name: 'Keep note' }).click();
    await expect.poll(() => place.textContent()).toContain('2 of 2 chosen · 1 note');
    // Squeezed, the line breaks wherever it may; the count is not one of those places.
    const lines = await place.locator('b').evaluate((el) => {
      el.parentElement!.style.width = '1px';
      const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let text = texts.nextNode(); text; text = texts.nextNode()) {
        const at = text.textContent!.indexOf('1 note');
        if (at < 0) continue;
        const range = document.createRange();
        range.setStart(text, at);
        range.setEnd(text, at + '1 note'.length);
        return range.getClientRects().length;
      }
    });
    expect(lines).toBe(1);
  });
});
