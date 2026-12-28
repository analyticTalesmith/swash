/* eslint-disable @typescript-eslint/require-await */
// From ../prism tests/slow/review-page.test.ts at e84c223: the rules of review-page.feature that need a real
// browser, on the board tool's review copies.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';
import { launch, makeProject, projectAndWriteBoard, REPO } from '../support';

const source = readFileSync(path.join(REPO, 'specs/features/review-page.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: Review page\n${source.slice(source.indexOf('  Rule: The review copy works'), source.indexOf('  Rule: Saved notes wait'))}${source.slice(source.indexOf('  Rule: The review copy saves'), source.indexOf('  Rule: One review page'))}`,
);
let browser: Browser;
let page: Page;
let previousPage: Page | undefined;
let root: string;
const markup = `<html><head><style>body { margin: 0; background: magenta; color: lime; } section, footer { margin: 24px; width: 240px; height: 90px; } </style></head><body><section data-swash-id="hero"><h1>Heading for review</h1><a href="#destination">Link</a></section><section data-swash-id="features">Features</section><footer data-swash-id="footer">Footer</footer><p>Unmarked</p><div id="destination">Destination</div></body></html>`;
function setup() {
  beforeAll(async () => {
    root = makeProject({
      'design/swash.json': '{}',
      'design/tokens/color.json': JSON.stringify({
        color: {
          primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [1, 0, 0] } },
        },
      }),
      'design/work/sample/index.html': markup,
      'design/work/other/index.html': markup,
    });
    await projectAndWriteBoard(root);
    browser = await launch();
  });

  afterAll(async () => {
    await browser.close();
  });
}
async function open(
  width = 1280,
  scheme?: 'light' | 'dark',
  mode?: 'valid' | 'invalid' | 'cancel' | 'download',
) {
  if (previousPage && !previousPage.isClosed()) await previousPage.context().close();
  page = await browser.newPage({ viewport: { width, height: 800 } });
  previousPage = page;
  if (scheme) await page.emulateMedia({ colorScheme: scheme });
  if (mode) {
    await page.addInitScript((kind) => {
      if (kind === 'download') {
        delete (window as unknown as Record<string, unknown>).showDirectoryPicker;
        return;
      }
      const saved: Record<string, string> = {};
      (window as unknown as { saved: typeof saved }).saved = saved;
      function directory(path: string): unknown {
        return {
          name: path.split('/').pop() || 'design',
          queryPermission: async () => 'granted',
          requestPermission: async () => 'granted',
          getDirectoryHandle: async (name: string, options?: { create: boolean }) => {
            const next = path ? `${path}/${name}` : name;
            if (!options?.create && !['board', 'board/review'].includes(next))
              throw new Error('missing');
            return directory(next);
          },
          getFileHandle: async (name: string, options?: { create: boolean }) => {
            if (
              !options?.create &&
              (kind === 'invalid' || path !== 'board/review' || name !== 'sample.html')
            )
              throw new Error('missing');
            return {
              createWritable: async () => ({
                write: async (text: string) => {
                  saved[`${path}/${name}`] = text;
                },
                close: async () => {},
              }),
            };
          },
        };
      }
      (window as unknown as { showDirectoryPicker: () => Promise<unknown> }).showDirectoryPicker =
        async () => {
          (window as unknown as { hint: string }).hint =
            document.querySelector('#swash-review-status')?.textContent ?? '';
          if (kind === 'cancel')
            throw new DOMException('The user aborted a request.', 'AbortError');
          return directory('');
        };
    }, mode);
  }
  await page.goto(pathToFileURL(path.join(root, 'design/board/review/sample.html')).href);
}
const part = (id: string) => page.locator(`[data-swash-id="${id}"]`);
async function add(id = 'hero', words = 'A note') {
  await part(id).click();
  await page.locator('#swash-review-note').fill(words);
  await page.getByRole('button', { name: 'Add note' }).click();
}
async function drag(x: number, y: number) {
  const box = await page.getByRole('button', { name: 'Move toolbar' }).boundingBox();
  if (!box) throw new Error('No grip');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 12 });
  await page.mouse.up();
}
async function rect(selector: string) {
  return page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return {
      left: r.left,
      right: r.right,
      top: r.top,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    };
  });
}
function separate(a: Awaited<ReturnType<typeof rect>>, b: Awaited<ReturnType<typeof rect>>) {
  return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
}
async function colour(selector: string) {
  return page.locator(selector).evaluate((el) => ({
    background: getComputedStyle(el).backgroundColor,
    color: getComputedStyle(el).color,
  }));
}
async function area() {
  await page.getByRole('button', { name: 'Area', exact: true }).click();
  const b = await part('hero').boundingBox();
  if (!b) throw new Error('No hero');
  await page.mouse.move(b.x + 30, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + 130, b.y + 70, { steps: 10 });
  await page.mouse.up();
}
async function wordPoint(start: number, end: number) {
  return page.locator('h1').evaluate(
    (el, offsets) => {
      const range = document.createRange();
      if (!el.firstChild || offsets[0] === undefined || offsets[1] === undefined)
        throw new Error('No text or offsets');
      range.setStart(el.firstChild, offsets[0]);
      range.setEnd(el.firstChild, offsets[1]);
      const r = range.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width };
    },
    [start, end],
  );
}
async function dragWords() {
  const first = await wordPoint(0, 7),
    last = await wordPoint(12, 18);
  await page.mouse.move(first.x, first.y);
  await page.mouse.down();
  await page.mouse.move(last.x, last.y, { steps: 5 });
  await page.mouse.up();
}
async function finish(words = 'A note') {
  await page.locator('#swash-review-note').fill(words);
  await page.getByRole('button', { name: 'Add note' }).click();
}

describeFeature(feature, ({ Rule }) => {
  Rule('The review copy works in a real browser', ({ RuleScenario, RuleScenarioOutline }) => {
    setup();
    const openAreaNote = async () => {
      await open(1280, undefined, 'valid');
      await area();
      await finish();
      await page.getByRole('button', { name: 'Edit note 1' }).click();
    };
    const dragControl = async (name: string, dx: number, dy: number) => {
      const b = await page.getByRole('button', { name, exact: true }).boundingBox();
      if (!b) throw new Error('Missing control ' + name);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 5 });
      await page.mouse.up();
    };
    RuleScenario('resizes-and-moves-an-area-with-its-handles', ({ Given, When, Then }) => {
      let before: Awaited<ReturnType<typeof rect>>;
      Given('the review copy with an area note on "hero" opened from its pin', async () => {
        await openAreaNote();
        before = await rect('.swash-review-area');
      });
      When(
        "the person drags the area's bottom right handle outward and drags the inside of the box to the left",
        async () => {
          await dragControl('Resize area from bottom right', 20, 10);
          await dragControl('Move area', -10, 0);
        },
      );
      Then(
        'the box is larger and further left, still inside "hero", and the note\'s area holds the new percent values after Save',
        async () => {
          const r = await rect('.swash-review-area');
          expect(r.width).toBeGreaterThan(before.width);
          expect(r.left).toBeLessThan(before.left);
          await page.getByRole('button', { name: 'Save', exact: true }).click();
          await page.getByRole('button', { name: 'Edit note 1' }).click();
          expect((await rect('.swash-review-area')).width).toBeCloseTo(r.width, 0);
        },
      );
      When("the person drags the top left handle past the part's edge", async () => {
        await dragControl('Resize area from top left', -500, -500);
      });
      Then('the box stops at the edge of "hero"', async () => {
        const r = await rect('.swash-review-area'),
          h = await rect('[data-swash-id="hero"]');
        expect(r.left).toBeCloseTo(h.left, 0);
        expect(r.top).toBeCloseTo(h.top, 0);
      });
    });
    RuleScenario('changes-the-picked-words-with-their-handles', ({ Given, When, Then }) => {
      Given('the review copy with a note on two words in "hero" opened from its pin', async () => {
        await open();
        await page.getByRole('button', { name: 'Words', exact: true }).click();
        const a = await wordPoint(0, 7),
          b = await wordPoint(8, 11);
        await page.mouse.move(a.x, a.y);
        await page.mouse.down();
        await page.mouse.move(b.x, b.y);
        await page.mouse.up();
        await finish();
        await page.getByRole('button', { name: 'Edit note 1' }).click();
      });
      When('the person drags the end handle across the next word', async () => {
        const b = await page.getByRole('button', { name: 'Move end of words' }).boundingBox();
        const p = await wordPoint(12, 18);
        if (!b) throw new Error('No handle');
        await dragControl('Move end of words', p.x - b.x - b.width / 2, p.y - b.y - b.height / 2);
      });
      Then('three words are highlighted and the note box quotes all three', async () => {
        expect(await page.locator('#swash-review-picked').innerText()).toContain(
          'Heading for review',
        );
      });
      When('the person drags the start handle past the end handle', async () => {
        const b = await page.getByRole('button', { name: 'Move start of words' }).boundingBox();
        const p = await wordPoint(12, 18);
        if (!b) throw new Error('No handle');
        await dragControl('Move start of words', p.x - b.x - b.width / 2, p.y - b.y - b.height / 2);
      });
      Then('one word stays highlighted and quoted', async () => {
        expect(await page.locator('#swash-review-picked').innerText()).toContain('review');
        expect(await page.locator('#swash-review-picked').innerText()).not.toContain('Heading');
      });
      When('the person presses Cancel', async () =>
        page.getByRole('button', { name: 'Cancel' }).click(),
      );
      Then('the note quotes the first two words again', async () => {
        await page.getByRole('button', { name: 'Edit note 1' }).click();
        expect(await page.locator('#swash-review-picked').innerText()).toContain('Heading for');
        expect(await page.locator('#swash-review-picked').innerText()).not.toContain('review?');
      });
    });
    RuleScenario('adjusts-the-handles-from-the-keyboard', ({ Given, When, Then }) => {
      let before: Awaited<ReturnType<typeof rect>>;
      Given('the review copy with an area note on "hero" opened from its pin', async () => {
        await openAreaNote();
        before = await rect('.swash-review-area');
      });
      When(
        'the person tabs to "Resize area from bottom right" and presses the right arrow twice and Shift with the down arrow once',
        async () => {
          await page.getByRole('button', { name: 'Resize area from bottom right' }).focus();
          await page.keyboard.press('ArrowRight');
          await page.keyboard.press('ArrowRight');
          await page.keyboard.press('Shift+ArrowDown');
        },
      );
      Then('the area is 2 percent wider and 10 percent taller', async () => {
        const r = await rect('.swash-review-area'),
          h = await rect('[data-swash-id="hero"]');
        expect(r.width - before.width).toBeCloseTo(h.width * 0.02, 0);
        expect(r.height - before.height).toBeCloseTo(h.height * 0.1, 0);
      });
    });
    RuleScenario('changes-the-parts-of-a-note-on-several-parts', ({ Given, When, Then }) => {
      Given('the review copy with a note on "hero" and "footer" opened from its pin', async () => {
        await open();
        await page.getByRole('button', { name: 'Several parts' }).click();
        await part('hero').click();
        await part('footer').click();
        await page.getByRole('button', { name: 'Write note' }).click();
        await finish();
        await page.getByRole('button', { name: 'Edit note 1' }).click();
      });
      When('the person clicks "features" and removes "hero" in the tray, then saves', async () => {
        await part('features').click();
        await page.getByRole('button', { name: 'Remove hero' }).click();
        await page.getByRole('button', { name: 'Save', exact: true }).click();
      });
      Then('the note points at "footer" and "features", in that order', async () => {
        await page.getByRole('button', { name: 'Edit note 1' }).click();
        expect(await page.locator('#swash-review-picked').innerText()).toContain(
          'footer, features',
        );
      });
    });
    RuleScenario(
      'moves-a-pin-clear-of-what-it-hides-and-it-follows-its-target',
      ({ Given, When, Then }) => {
        let before: Awaited<ReturnType<typeof rect>>, after: Awaited<ReturnType<typeof rect>>;
        Given('the review copy with a note on "hero"', async () => {
          await open();
          await page.evaluate(() => {
            document.body.style.paddingTop = '200px';
          });
          await add();
        });
        When('the person drags pin 1 40 pixels left', async () => {
          before = await rect('[data-swash-review-pin="1"]');
          await dragControl('Edit note 1', -40, 0);
        });
        Then(
          'pin 1 sits 40 pixels left of where it was and its note box did not open',
          async () => {
            after = await rect('[data-swash-review-pin="1"]');
            expect(after.left).toBeCloseTo(before.left - 40, 0);
            expect(await page.locator('#swash-review-box').isVisible()).toBe(false);
          },
        );
        When('the page scrolls by 100 pixels', async () => {
          await page.evaluate(() => {
            document.body.style.height = '2000px';
            scrollBy(0, 100);
          });
        });
        Then('pin 1 moves with "hero"', async () => {
          await page.waitForFunction((top) => {
            const pin = document.querySelector('[data-swash-review-pin="1"]');
            return !!pin && pin.getBoundingClientRect().top < top;
          }, after.top);
        });
        When('the person presses pin 1 without dragging', async () => {
          await page.getByRole('button', { name: 'Edit note 1' }).click();
        });
        Then('its note box opens', async () => {
          expect(await page.locator('#swash-review-box').isVisible()).toBe(true);
        });
      },
    );
    RuleScenario(
      'picks-a-marked-part-pins-the-note-and-copies-it-in-the-review-format',
      ({ Given, When, Then, And }) => {
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(800),
        );
        When(
          'the person clicks inside the part "hero", writes "The heading is too long for a phone." and adds it',
          async () => add('hero', 'The heading is too long for a phone.'),
        );
        Then(
          'pin 1 sits at the top right corner of "hero" and the list holds the note',
          async () => {
            const p = await rect('[data-swash-review-pin="1"]');
            const h = await rect('[data-swash-id="hero"]');
            expect(Math.abs((p.left + p.right) / 2 - h.right)).toBeLessThan(2);
            expect(Math.abs((p.top + p.bottom) / 2 - h.top)).toBeLessThan(2);
            await page.getByRole('button', { name: 'Notes', exact: true }).click();
            expect(await page.locator('#swash-review-list').innerText()).toContain(
              'The heading is too long for a phone.',
            );
          },
        );
        When('the person clicks an unmarked spot', async () => {
          await page.getByText('Unmarked').click();
          await page.getByText('Unmarked').click();
        });
        Then('the panel says the spot has no name and no note box opens', async () => {
          expect(await page.locator('#swash-review-status').innerText()).toContain('no name');
          expect(await page.locator('#swash-review-box').isVisible()).toBe(false);
        });
        And(
          'the copied text is the review format naming the artifact, "hero", the window width and the note',
          async () => {
            expect(await page.locator('#swash-review-text').inputValue()).toBe(
              'Swash review notes for sample\n\n[hero · 800 wide]\nThe heading is too long for a phone.',
            );
          },
        );
      },
    );
    RuleScenarioOutline(
      'picks-several-parts-an-area-or-words',
      ({ Given, When, And, Then }, variables) => {
        const v = variables as Record<string, string>;
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(),
        );
        When('the person chooses the pick "<pick>" and <does>', async () => {
          if (v.pick === 'Several parts') {
            await page.getByRole('button', { name: 'Several parts' }).click();
            for (const id of ['hero', 'features', 'features', 'footer']) await part(id).click();
            await page.getByRole('button', { name: 'Write note' }).click();
          } else if (v.pick === 'Area') await area();
          else {
            await page.getByRole('button', { name: 'Words', exact: true }).click();
            await dragWords();
          }
        });
        And('writes a note and adds it', async () => finish());
        Then(
          'the note points at <points at>, and its pin uses the <colour> pin colour',
          async () => {
            const text = await page.locator('#swash-review-text').inputValue();
            if (v.pick === 'Several parts') expect(text).toContain('[hero, footer ·');
            else if (v.pick === 'Area') expect(text).toContain('[area 13 33 42 44 in hero ·');
            else expect(text).toContain('["Heading for review" in hero ·');
            expect((await colour('[data-swash-review-pin="1"]')).background).toBe(
              v.colour === 'first' ? 'rgb(37, 99, 235)' : 'rgb(15, 118, 110)',
            );
          },
        );
      },
    );
    RuleScenario(
      'picking-several-parts-keeps-the-note-box-out-of-the-way-and-shows-what-is-picked',
      ({ Given, When, Then }) => {
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(),
        );
        When(
          'the person chooses Several parts and clicks "hero", "features" and "footer"',
          async () => {
            await page.getByRole('button', { name: 'Several parts' }).click();
            for (const id of ['hero', 'features', 'footer']) await part(id).click();
          },
        );
        Then(
          'no note box is open, each of the three is outlined with its id, and the tray lists "hero", "features" and "footer"',
          async () => {
            expect(await page.locator('#swash-review-box').isVisible()).toBe(false);
            expect(await page.locator('[data-swash-review-picked]').count()).toBe(3);
            for (const id of ['hero', 'features', 'footer']) {
              expect(await page.getByRole('button', { name: 'Remove ' + id }).count()).toBe(1);
              expect(await page.locator('.swash-review-hover-label').allTextContents()).toContain(
                id,
              );
            }
          },
        );
        When('the person removes "features" from the tray and presses Write note', async () => {
          await page.getByRole('button', { name: 'Remove features' }).click();
          expect(await colour('#swash-review-write')).toEqual(await colour('#swash-review-add'));
          await page.getByRole('button', { name: 'Write note' }).click();
        });
        Then(
          'the note box names "2 parts" with "hero, footer" and covers neither part',
          async () => {
            expect(await page.locator('#swash-review-picked').innerText()).toContain(
              '2 parts hero, footer',
            );
            for (const id of ['hero', 'footer'])
              expect(
                separate(
                  await rect('#swash-review-box'),
                  await rect('[data-swash-id="' + id + '"]'),
                ),
              ).toBe(true);
            expect(await page.locator('.swash-review-hover-label').allTextContents()).toEqual(
              expect.arrayContaining(['hero', 'footer']),
            );
          },
        );
      },
    );
    RuleScenario('each-control-has-a-tooltip-saying-what-it-does', ({ Given, When, Then }) => {
      Given('the review copy of a sample artifact opened from disk in a browser', async () =>
        open(),
      );
      When('the person hovers "Words" for half a second', async () => {
        await page.getByRole('button', { name: 'Words' }).hover();
        await page.waitForTimeout(550);
      });
      Then(
        'a tooltip shows "Words" and "Select words on the page to note on them", wholly inside the window and not over the toolbar',
        async () => {
          expect(await page.locator('#swash-review-tip').innerText()).toContain(
            'Select words on the page to note on them',
          );
          const tip = await rect('#swash-review-tip');
          expect(tip.left).toBeGreaterThanOrEqual(0);
          expect(tip.right).toBeLessThanOrEqual(1280);
          expect(tip.top).toBeGreaterThanOrEqual(0);
          expect(tip.bottom).toBeLessThanOrEqual(800);
          expect(separate(tip, await rect('#swash-review'))).toBe(true);
          await drag(5, 400);
          await page.getByRole('button', { name: 'Words' }).hover();
          await page.waitForTimeout(550);
          const railTip = await rect('#swash-review-tip');
          const button = await rect('#swash-review-words');
          expect(
            Math.abs((railTip.top + railTip.bottom - button.top - button.bottom) / 2),
          ).toBeLessThan(2);
        },
      );
      When('the person tabs to "Area"', async () => {
        await page.getByRole('button', { name: 'Several parts' }).focus();
        await page.keyboard.press('Tab');
      });
      Then('the tooltip shows "Area" and "Drag a box over part of the page"', async () => {
        expect(await page.locator('#swash-review-tip').innerText()).toContain(
          'Drag a box over part of the page',
        );
      });
    });
    RuleScenario(
      'menus-close-when-the-person-clicks-away-moves-focus-away-or-presses-esc',
      ({ Given, When, Then }) => {
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(),
        );
        When('the person opens Pin colours and clicks the page', async () => {
          await page.getByRole('button', { name: 'Pin colours' }).click();
          await part('hero').click();
        });
        Then('Pin colours is closed and nothing on the page is picked', async () => {
          expect(await page.locator('#swash-review-colours').isVisible()).toBe(false);
          expect(await page.locator('#swash-review-box').isVisible()).toBe(false);
        });
        When('the person opens Notes and presses Esc', async () => {
          await page.getByRole('button', { name: 'Notes', exact: true }).click();
          await page.keyboard.press('Escape');
        });
        Then('the list is closed and focus is on Notes', async () => {
          expect(await page.locator('#swash-review-list').isVisible()).toBe(false);
          expect(
            await page
              .getByRole('button', { name: 'Notes', exact: true })
              .evaluate((e) => e === document.activeElement),
          ).toBe(true);
        });
        When('the person opens the move menu and tabs out of it', async () => {
          await page.getByRole('button', { name: 'Move toolbar' }).click();
          await part('hero').focus();
        });
        Then('the move menu is closed', async () => {
          expect(await page.locator('#swash-review-menu').isVisible()).toBe(false);
        });
      },
    );
    RuleScenario(
      'words-shows-the-word-under-the-pointer-and-keeps-the-picked-words-highlighted',
      ({ Given, When, Then }) => {
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(),
        );
        When('the person chooses Words and hovers a word in "hero"', async () => {
          await page.getByRole('button', { name: 'Words' }).click();
          const point = await wordPoint(0, 7);
          await page.mouse.move(point.x, point.y);
        });
        Then(
          'the panel says "Select words on the page to note on them.", that word alone is highlighted and no part is outlined',
          async () => {
            expect(await page.locator('#swash-review-status').innerText()).toBe(
              'Select words on the page to note on them.',
            );
            expect(await page.locator('.swash-review-hover-label').count()).toBe(0);
            expect(await page.locator('.swash-review-quote').count()).toBe(1);
            expect((await rect('.swash-review-quote')).width).toBeCloseTo(
              (await wordPoint(0, 7)).width,
              0,
            );
          },
        );
        When('the person drags from that word across the next two words and lets go', async () =>
          dragWords(),
        );
        Then(
          'the note box quotes those three words and they stay highlighted while the person types the note',
          async () => {
            await page.locator('#swash-review-note').fill('A note');
            expect(await page.locator('#swash-review-picked').innerText()).toContain(
              'Heading for review',
            );
            expect(await page.locator('.swash-review-quote').count()).toBeGreaterThan(0);
            await page.getByRole('button', { name: 'Cancel' }).click();
            expect(await page.locator('.swash-review-quote').count()).toBe(0);
          },
        );
      },
    );
    RuleScenario('a-click-in-words-picks-one-word', ({ Given, When, Then }) => {
      Given('the review copy of a sample artifact opened from disk in a browser', async () =>
        open(),
      );
      When('the person chooses Words and clicks a word in "hero"', async () => {
        await page.getByRole('button', { name: 'Words' }).click();
        const point = await wordPoint(8, 11);
        await page.mouse.click(point.x, point.y);
      });
      Then('the note box quotes that word alone', async () => {
        expect(await page.locator('#swash-review-picked').innerText()).toContain('“for”');
      });
    });
    RuleScenario(
      'area-shows-the-box-and-the-part-that-will-hold-it-while-dragging',
      ({ Given, When, Then }) => {
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(),
        );
        When('the person chooses Area and hovers "hero"', async () => {
          await page.getByRole('button', { name: 'Area', exact: true }).click();
          await part('hero').hover();
        });
        Then('nothing is outlined', async () => {
          expect(await page.locator('.swash-review-mark').count()).toBe(0);
        });
        When('the person presses inside "hero" and drags without letting go', async () => {
          const b = await part('hero').boundingBox();
          if (!b) throw new Error('No hero');
          await page.mouse.move(b.x + 30, b.y + 30);
          await page.mouse.down();
          await page.mouse.move(b.x + 130, b.y + 70);
        });
        Then('the box is drawn and "hero" is faintly outlined with its id', async () => {
          expect(await page.locator('.swash-review-area').count()).toBe(1);
          expect(await page.locator('.swash-review-hover-label').innerText()).toBe('hero');
        });
      },
    );
    RuleScenario('browse-lets-the-artifact-work-and-comment-picks', ({ Given, When, Then }) => {
      Given(
        'the review copy of a sample artifact opened from disk in a browser, in Comment mode',
        async () => open(),
      );
      When('the person switches to Browse and clicks a link inside a marked part', async () => {
        await page.getByRole('button', { name: 'Browse' }).click();
        await page.getByText('Link', { exact: true }).click();
      });
      Then('the page follows the link and nothing is picked', async () => {
        expect(page.url()).toContain('#destination');
        expect(await page.locator('[data-swash-review-picked]').count()).toBe(0);
      });
    });
    RuleScenario('the-note-box-never-covers-what-is-picked', ({ Given, When, Then }) => {
      Given(
        'the review copy of a sample artifact opened from disk in a browser at widths 1280 and 390',
        async () => open(),
      );
      When('the person picks each marked part in turn', async () => {});
      Then(
        'the note box and what is picked do not overlap, and the box is wholly inside the window',
        async () => {
          for (const width of [1280, 390]) {
            await page.setViewportSize({ width, height: 800 });
            for (const id of ['hero', 'features', 'footer']) {
              await part(id).click();
              const a = await rect('#swash-review-box');
              const b = await rect(`[data-swash-id="${id}"]`);
              expect(separate(a, b)).toBe(true);
              expect(a.left).toBeGreaterThanOrEqual(0);
              expect(a.right).toBeLessThanOrEqual(width);
              expect(a.top).toBeGreaterThanOrEqual(0);
              expect(a.bottom).toBeLessThanOrEqual(800);
              await page.getByRole('button', { name: 'Cancel' }).click();
            }
          }
        },
      );
    });
    RuleScenario(
      'pressing-a-pin-changes-or-removes-its-note-and-the-rest-are-numbered-again',
      ({ Given, When, Then }) => {
        Given('the review copy with three notes added', async () => {
          await open();
          for (const id of ['hero', 'features', 'footer']) await add(id, id);
        });
        When(
          'the person presses pin 1, removes the note, then presses pin 1 again and changes its words',
          async () => {
            await page.getByRole('button', { name: 'Edit note 1' }).click();
            await page.getByRole('button', { name: 'Remove' }).click();
            await page.getByRole('button', { name: 'Edit note 1' }).click();
            await page.locator('#swash-review-note').fill('Changed');
            await page.getByRole('button', { name: 'Save', exact: true }).click();
          },
        );
        Then('two notes remain, numbered 1 and 2, and the first holds the new words', async () => {
          expect(await page.locator('[data-swash-review-pin]').allTextContents()).toEqual([
            '1',
            '2',
          ]);
          expect(await page.locator('#swash-review-text').inputValue()).toContain(
            '[features · 1280 wide]\nChanged',
          );
        });
      },
    );
    RuleScenario(
      'clicking-a-link-in-the-artifact-picks-it-instead-of-following-it',
      ({ Given, When, Then }) => {
        Given('the review copy of a sample artifact opened from disk in a browser', async () =>
          open(),
        );
        When('the person clicks a link inside a marked part', async () =>
          page.getByText('Link', { exact: true }).click(),
        );
        Then('the page has not navigated and the part is picked', async () => {
          expect(page.url()).not.toContain('#destination');
          expect(
            await page.locator('[data-swash-review-picked]').getAttribute('data-swash-id'),
          ).toBe('hero');
        });
      },
    );
  });
  Rule('The toolbar can sit where the person wants it', ({ RuleScenario, RuleScenarioOutline }) => {
    setup();
    RuleScenarioOutline(
      'docks-the-toolbar-to-an-edge-and-makes-room-for-it',
      ({ Given, When, Then, And }, variables) => {
        const v = variables as Record<string, string>;
        Given(
          'the review copy of a sample artifact opened from disk in a browser 1280 wide',
          async () => open(),
        );
        When('the person drags the toolbar grip to the <edge> edge', async () => {
          const positions: Record<string, [number, number]> = {
            top: [640, 5],
            bottom: [640, 795],
            left: [5, 400],
            right: [1275, 400],
          };
          const position = positions[v.edge ?? 'top'];
          if (!position) throw new Error('Unknown edge');
          await drag(...position);
        });
        Then(
          'the toolbar is a <shape> along that edge and the page is padded by its size on that side',
          async () => {
            const r = await rect('#swash-review');
            const vertical = v.shape === 'rail';
            expect(vertical ? r.width : r.height).toBe(vertical ? 56 : 52);
            const edge = v.edge ?? '';
            expect(
              await page.evaluate(
                (side) =>
                  getComputedStyle(document.documentElement).getPropertyValue(`padding-${side}`),
                edge,
              ),
            ).toBe(vertical ? '56px' : '52px');
            expect(
              (
                JSON.parse(
                  (await page.evaluate(() => localStorage.getItem('swash-review-place'))) ?? '{}',
                ) as { edge: string }
              ).edge,
            ).toBe(edge);
          },
        );
        And("no part of the artifact's flowing content sits under the toolbar", async () => {
          const bar = await rect('#swash-review');
          for (const id of ['hero', 'features', 'footer'])
            expect(separate(bar, await rect(`[data-swash-id="${id}"]`))).toBe(true);
        });
      },
    );
    const settled = () =>
      page.evaluate(() =>
        Promise.all(
          (document.getElementById('swash-review') as HTMLElement)
            .getAnimations()
            .map((running) => running.finished),
        ),
      );
    const tilt = () =>
      page.evaluate(() => {
        const m = new DOMMatrix(
          getComputedStyle(document.getElementById('swash-review') as HTMLElement).transform,
        );
        return (Math.atan2(m.b, m.a) * 180) / Math.PI;
      });
    const pickUp = async () => {
      const box = await page.getByRole('button', { name: 'Move toolbar' }).boundingBox();
      if (!box) throw new Error('No grip');
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
    };
    const pillUnderPointer = async () => {
      await settled();
      const grip = await page.getByRole('button', { name: 'Move toolbar' }).boundingBox();
      if (!grip) throw new Error('No grip');
      expect(Math.abs(grip.x + grip.width / 2 - 640)).toBeLessThan(12);
      expect(Math.abs(grip.y + grip.height / 2 - 400)).toBeLessThan(12);
      expect(Math.abs(await tilt())).toBeCloseTo(2, 0);
      const r = await rect('#swash-review');
      expect(r.width).toBeGreaterThan(r.height);
    };
    const padding = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).paddingRight);
    RuleScenario(
      'fills-an-edge-while-dragged-over-it-and-returns-to-the-pointer-when-it-leaves',
      ({ Given, When, Then }) => {
        Given(
          'the review copy of a sample artifact opened from disk in a browser 1280 wide',
          async () => open(),
        );
        When('the person starts dragging the toolbar grip to the middle of the page', async () => {
          await pickUp();
          await page.mouse.move(640, 400, { steps: 12 });
        });
        Then('the toolbar is a tilted pill under the pointer', pillUnderPointer);
        When('the pointer moves over the right edge without letting go', async () => {
          await page.mouse.move(1275, 400, { steps: 8 });
        });
        Then(
          'the toolbar, untilted, fills the 56px rail along the whole right edge, with the page not yet padded',
          async () => {
            await settled();
            const r = await rect('#swash-review');
            expect([r.left, r.right, r.top, r.bottom]).toEqual([1224, 1280, 0, 800]);
            expect(await tilt()).toBe(0);
            expect(await padding()).toBe('0px');
          },
        );
        When('the pointer moves back to the middle of the page without letting go', async () => {
          await page.mouse.move(640, 400, { steps: 8 });
        });
        Then('the toolbar is a tilted pill under the pointer again', pillUnderPointer);
        When('the pointer moves over the right edge again and the person lets go', async () => {
          await page.mouse.move(1275, 400, { steps: 8 });
          await page.mouse.up();
        });
        Then(
          'the toolbar is a rail along the right edge and the page is padded by 56px on the right',
          async () => {
            await settled();
            const r = await rect('#swash-review');
            expect([r.left, r.right, r.top, r.bottom]).toEqual([1224, 1280, 0, 800]);
            expect(await padding()).toBe('56px');
          },
        );
      },
    );
    RuleScenario(
      'animates-between-the-pill-and-the-edge-unless-reduced-motion-is-asked-for',
      ({ Given, When, Then }) => {
        Given(
          'the review copy of a sample artifact opened from disk in a browser 1280 wide, with no preference for reduced motion',
          async () => {
            await open();
            await page.emulateMedia({ reducedMotion: 'no-preference' });
          },
        );
        When('the person drags the toolbar grip over the right edge', async () => {
          await pickUp();
          await page.mouse.move(640, 400, { steps: 8 });
          await settled();
          await page.mouse.move(1275, 400);
        });
        Then(
          'the toolbar moves into the rail over about 220ms, part way there after 60ms',
          async () => {
            const timing = await page.evaluate(() =>
              (document.getElementById('swash-review') as HTMLElement)
                .getAnimations()
                .map((running) => running.effect?.getComputedTiming().duration),
            );
            expect(timing).toEqual([220]);
            await page.waitForTimeout(60);
            const r = await rect('#swash-review');
            expect(r.left).toBeLessThan(1224);
            await settled();
            expect((await rect('#swash-review')).left).toBe(1224);
            await page.mouse.up();
          },
        );
        When(
          'the browser asks for reduced motion and the person drags the toolbar grip over the top edge',
          async () => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await pickUp();
            await page.mouse.move(640, 400, { steps: 8 });
            await page.mouse.move(640, 5);
          },
        );
        Then('the toolbar is the full top bar at once', async () => {
          const r = await rect('#swash-review');
          expect([r.left, r.right, r.top, r.height]).toEqual([0, 1280, 0, 52]);
          await page.mouse.up();
        });
      },
    );
    RuleScenario(
      'moves-the-toolbar-from-the-keyboard-and-remembers-the-place',
      ({ Given, When, And, Then }) => {
        Given(
          'the review copy of a sample artifact opened from disk in a browser 1280 wide',
          async () => open(),
        );
        When('the person presses the grip with Enter and picks "Right" from the menu', async () => {
          await page.getByRole('button', { name: 'Move toolbar' }).focus();
          await page.keyboard.press('Enter');
          await page.getByRole('menuitemradio', { name: 'Right' }).click();
          expect(await page.evaluate(() => localStorage.getItem('swash-review-place'))).toContain(
            'right',
          );
        });
        And('opens the review copy of another artifact', async () => {
          await page.goto(pathToFileURL(path.join(root, 'design/board/review/other.html')).href);
        });
        Then('the toolbar is a rail along the right edge there too', async () => {
          const r = await rect('#swash-review');
          expect(r.right).toBe(1280);
          expect(r.width).toBe(56);
        });
      },
    );
    RuleScenario(
      'floats-the-toolbar-where-it-is-dropped-inside-the-window',
      ({ Given, When, Then }) => {
        Given(
          'the review copy of a sample artifact opened from disk in a browser 1280 wide',
          async () => open(),
        );
        When(
          "the person drops the toolbar grip just left of the right drop zone, where the pill would run past the window's right edge",
          async () => {
            await drag(1200, 400);
          },
        );
        Then(
          'the toolbar floats as a pill, wholly inside the window with a 16px gutter',
          async () => {
            const r = await rect('#swash-review');
            expect(r.width).toBeGreaterThan(r.height);
            expect(r.left).toBeGreaterThanOrEqual(16);
            expect(r.right).toBeLessThanOrEqual(1264);
            expect(r.top).toBeGreaterThanOrEqual(16);
            expect(r.bottom).toBeLessThanOrEqual(784);
          },
        );
      },
    );
    RuleScenario('keeps-the-toolbar-along-the-bottom-on-a-phone', ({ Given, When, Then }) => {
      Given('the review copy, with the toolbar docked to the left', async () => {
        await open();
        await drag(5, 400);
      });
      When('the window is 390 wide', async () => page.setViewportSize({ width: 390, height: 800 }));
      Then(
        'the toolbar is a pill along the bottom with no grip and every control at least 44 by 44',
        async () => {
          const r = await rect('#swash-review');
          expect(r.bottom).toBeGreaterThan(750);
          expect(r.width).toBeGreaterThan(r.height);
          expect(await page.getByRole('button', { name: 'Move toolbar' }).isVisible()).toBe(false);
          for (const b of await page.locator('#swash-review button:visible').all()) {
            const box = await b.boundingBox();
            expect(box?.width).toBeGreaterThanOrEqual(44);
            expect(box?.height).toBeGreaterThanOrEqual(44);
          }
        },
      );
      When('the window is 1280 wide again', async () =>
        page.setViewportSize({ width: 1280, height: 800 }),
      );
      Then('the toolbar is a rail along the left edge', async () => {
        await page.waitForFunction(
          () => document.querySelector('#swash-review')?.getAttribute('data-place') === 'left',
        );
        const r = await rect('#swash-review');
        expect(r.left).toBe(0);
        expect(r.width).toBe(56);
      });
    });
  });
  Rule(
    "The panel suits the person's setting and colours",
    ({ RuleScenario, RuleScenarioOutline }) => {
      setup();
      RuleScenarioOutline('follows-the-light-or-dark-setting', ({ Given, Then }, variables) => {
        const v = variables as Record<string, string>;
        Given(
          'the review copy of a sample artifact opened in a browser set to <setting>',
          async () => {
            await open(1280, v.setting as 'light' | 'dark');
            await part('hero').click();
            await page.getByRole('button', { name: 'Notes', exact: true }).click();
          },
        );
        Then(
          "the toolbar, note box and list use the <setting> colours whatever the artifact's own colours are",
          async () => {
            for (const selector of ['#swash-review', '#swash-review-box', '#swash-review-list']) {
              const c = await colour(selector);
              expect(c.background).toBe(
                v.setting === 'light' ? 'rgb(255, 255, 255)' : 'rgb(24, 24, 27)',
              );
              expect(c.color).toBe(
                v.setting === 'light' ? 'rgb(24, 24, 27)' : 'rgb(244, 244, 245)',
              );
            }
          },
        );
      });
      RuleScenario(
        'changes-the-pin-colours-at-once-and-keeps-them',
        ({ Given, When, Then, And }) => {
          Given('the review copy with a note on one part and a note on an area', async () => {
            await open(1280, undefined, 'valid');
            await add();
            await area();
            await finish();
          });
          When('the person picks the pair "Red and ink" from Pin colours', async () => {
            await page.getByRole('button', { name: 'Pin colours' }).click();
            await page.getByRole('button', { name: 'Red and ink' }).click();
          });
          Then(
            'the first pin is red and the second is ink, each number in the colour that contrasts more, before the choice closes',
            async () => {
              expect(await page.locator('#swash-review-colours').isVisible()).toBe(true);
              expect(await colour('[data-swash-review-pin="1"]')).toEqual({
                background: 'rgb(194, 38, 27)',
                color: 'rgb(255, 255, 255)',
              });
              expect(await colour('[data-swash-review-pin="2"]')).toEqual({
                background: 'rgb(28, 25, 23)',
                color: 'rgb(255, 255, 255)',
              });
            },
          );
          When('the person picks "Your own" and sets the first colour to "#ffe45c"', async () => {
            await page.getByRole('button', { name: 'Your own' }).click();
            await page.locator('#swash-review-first').fill('#ffe45c');
          });
          Then('the first pin is that yellow with a near-black number', async () => {
            expect(await colour('[data-swash-review-pin="1"]')).toEqual({
              background: 'rgb(255, 228, 92)',
              color: 'rgb(24, 24, 27)',
            });
            expect(
              await page.evaluate(() => localStorage.getItem('swash-review-colours')),
            ).toContain('#ffe45c');
          });
          And(
            "after reloading, a new note's pin keeps that colour, and a saved notes file holds no colour",
            async () => {
              await page.reload();
              await add();
              expect((await colour('[data-swash-review-pin="1"]')).background).toBe(
                'rgb(255, 228, 92)',
              );
              await page.getByRole('button', { name: 'Save notes' }).click();
              await page.waitForFunction(
                () => Object.keys((window as unknown as { saved: object }).saved).length > 0,
              );
              const saved = await page.evaluate(
                () => (window as unknown as { saved: Record<string, string> }).saved,
              );
              expect(Object.values(saved)[0]).not.toMatch(/colou?r/i);
            },
          );
        },
      );
    },
  );
  Rule('The review copy saves notes in a real browser', ({ RuleScenario }) => {
    setup();
    RuleScenario('saves-notes-into-the-picked-design-folder', ({ Given, When, Then, And }) => {
      Given(
        'the review copy of a sample artifact opened from disk in a browser that can write to a picked folder',
        async () => open(800, undefined, 'valid'),
      );
      When(
        'the person adds a note on "hero", presses Save notes and picks the project\'s design folder',
        async () => {
          await add();
          await page.getByRole('button', { name: 'Save notes' }).click();
        },
      );
      Then('a review notes file with that note is in "design/feedback/inbox/"', async () => {
        await page.waitForFunction(
          () => Object.keys((window as unknown as { saved: object }).saved).length > 0,
        );
        const saved = await page.evaluate(
          () => (window as unknown as { saved: Record<string, string> }).saved,
        );
        expect(Object.keys(saved)[0]).toMatch(/^feedback\/inbox\/review-sample-\d{8}-\d{6}\.json$/);
        expect((JSON.parse(Object.values(saved)[0] ?? '') as { notes: unknown }).notes).toEqual([
          { element: 'hero', width: 800, note: 'A note' },
        ]);
      });
      And('the panel says where it was saved and the list is empty', async () => {
        expect(await page.locator('#swash-review-status').innerText()).toContain(
          'Saved 1 note to design/feedback/inbox/',
        );
        expect(await page.locator('#swash-review-list').innerText()).not.toContain('A note');
      });
    });
    RuleScenario(
      'refuses-a-folder-that-is-not-this-project-s-design-folder',
      ({ Given, When, Then }) => {
        Given(
          'the review copy of a sample artifact opened from disk in a browser that can write to a picked folder',
          async () => open(800, undefined, 'invalid'),
        );
        When('the person adds a note, presses Save notes and picks another folder', async () => {
          await add();
          await page.getByRole('button', { name: 'Save notes' }).click();
        });
        Then(
          "the panel says that is not this project's design folder and nothing is saved",
          async () => {
            await page.waitForFunction(() =>
              document.querySelector('#swash-review-status')?.textContent.startsWith('That is not'),
            );
            expect(await page.locator('#swash-review-status').innerText()).toBe(
              "That is not this project's design folder.",
            );
            expect(
              await page.evaluate(() => (window as unknown as { saved: object }).saved),
            ).toEqual({});
          },
        );
      },
    );
    RuleScenario(
      'names-the-folder-to-pick-and-saves-nothing-when-the-picker-is-cancelled',
      ({ Given, When, Then, And }) => {
        let downloaded = false;
        Given(
          'the review copy of a sample artifact opened from disk in a browser that can write to a picked folder',
          async () => {
            await open(800, undefined, 'cancel');
            page.on('download', () => {
              downloaded = true;
            });
          },
        );
        When('the person adds a note, presses Save notes and cancels the picker', async () => {
          await add();
          await page.getByRole('button', { name: 'Save notes' }).click();
        });
        Then(
          "the panel named the full path of the project's design folder before the picker opened",
          async () => {
            await page.waitForFunction(
              () => (window as unknown as { hint?: string }).hint !== undefined,
            );
            const hint = await page.evaluate(() => (window as unknown as { hint: string }).hint);
            expect(hint).toMatch(
              /^Pick the folder .+[\\/]design, so notes can be saved into it\.$/,
            );
            expect(hint).not.toContain('%');
          },
        );
        And(
          'the panel says nothing was saved, nothing is downloaded and the note is still listed',
          async () => {
            await page.waitForFunction(() =>
              document.querySelector('#swash-review-status')?.textContent.includes('Nothing saved'),
            );
            expect(await page.locator('#swash-review-status').innerText()).toContain(
              'Nothing saved',
            );
            expect(downloaded).toBe(false);
            expect(await page.locator('#swash-review-list').innerText()).toContain('A note');
          },
        );
      },
    );
    RuleScenario(
      'downloads-the-notes-where-the-browser-cannot-write-to-a-folder',
      ({ Given, When, Then }) => {
        let downloaded: import('playwright-core').Download;
        Given(
          'the review copy of a sample artifact opened from disk in a browser without folder access',
          async () => open(800, undefined, 'download'),
        );
        When('the person adds a note on "hero" and presses Save notes', async () => {
          await add();
          const pending = page.waitForEvent('download');
          await page.getByRole('button', { name: 'Save notes' }).click();
          downloaded = await pending;
        });
        Then(
          'a review notes file with that note is downloaded under its review notes name',
          async () => {
            expect(downloaded.suggestedFilename()).toMatch(/^review-sample-\d{8}-\d{6}\.json$/);
            expect(
              (JSON.parse(readFileSync(await downloaded.path(), 'utf8')) as { notes: unknown })
                .notes,
            ).toEqual([{ element: 'hero', width: 800, note: 'A note' }]);
          },
        );
      },
    );
  });
});
