// From ../prism tests/slow/tune.test.ts at e84c223: the rules of tune.feature that need a real browser, on the
// board tool's pages.
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Page } from 'playwright-core';
import { expect } from 'vitest';
import { launch, makeProject, projectAndWriteBoard, REPO } from '../support';

const text = readFileSync(path.join(REPO, 'specs/features/tune.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: Tune tokens\n  Rule: Contrast is shown live${text.split('  Rule: Contrast is shown live')[1]}`,
);
const grey = (n: number) => ({ $value: { colorSpace: 'oklch', components: [n, 0, 0] } });

describeFeature(feature, ({ Rule }) => {
  Rule('Contrast is shown live and never blocks', ({ RuleScenario }) => {
    RuleScenario(
      'a-failing-move-is-counted-and-can-still-be-saved',
      ({ Given, When, Then, And }) => {
        let page: Page;
        const browser = launch();
        Given('the tune page of a project whose foreground passes on its background', async () => {
          const root = makeProject({
            'design/swash.json': '{}',
            'design/tokens/color.json': JSON.stringify({
              color: { $type: 'color', background: grey(1), foreground: grey(0.2) },
            }),
          });
          await projectAndWriteBoard(root);
          page = await (await browser).newPage({ viewport: { width: 1280, height: 900 } });
          await page.goto(pathToFileURL(path.join(root, 'design/board/kit.html')).href);
        });
        When("the foreground's lightness moves close to the background's", async () => {
          await page.click('#swash-tune summary:text("color")');
          await page
            .locator('.swash-tune-token', { hasText: 'color.foreground' })
            .locator('input[type=range]')
            .first()
            .fill('0.9');
          await page.waitForTimeout(200);
        });
        Then(
          'the panel says how many elements are below the contrast floor and names each with its ratio',
          async () => {
            await page.click('.swash-tune-contrast summary');
            expect(await page.locator('.swash-tune-contrast summary').textContent()).toMatch(
              /^\d+ below the contrast floor$/,
            );
            expect(
              (await page.locator('.swash-tune-contrast li').allTextContents()).some((t) =>
                /Text contrast is \d+\.\d+, below the minimum of 4\.5/.test(t),
              ),
            ).toBe(true);
          },
        );
        And('"Save" is still enabled', async () => {
          expect(await page.locator('.swash-tune-save').isDisabled()).toBe(false);
          await (await browser).close();
        });
      },
    );
    RuleScenario(
      'the-panel-s-own-controls-never-hide-a-failure-on-the-page',
      ({ Given, When, Then }) => {
        let page: Page;
        const browser = launch();
        Given(
          "the tune page of a project whose border is too faint for a field's edge",
          async () => {
            const root = makeProject({
              'design/swash.json': '{}',
              'design/tokens/color.json': JSON.stringify({
                color: {
                  $type: 'color',
                  background: grey(1),
                  foreground: grey(0.2),
                  border: grey(0.95),
                  ...Object.fromEntries(
                    Array.from({ length: 12 }, (_, i) => [`step-${i}`, grey(i / 12)]),
                  ),
                },
              }),
            });
            await projectAndWriteBoard(root);
            page = await (await browser).newPage({ viewport: { width: 1280, height: 900 } });
            await page.goto(pathToFileURL(path.join(root, 'design/board/kit.html')).href);
          },
        );
        When('every group in the panel is opened', async () => {
          for (const summary of await page.locator('#swash-tune details > summary').all())
            await summary.click();
          await page
            .locator('.swash-tune-token', { hasText: 'color.step-0' })
            .locator('input[type=range]')
            .first()
            .fill('0.01');
          await page.waitForTimeout(200);
        });
        Then("the panel still counts the page's field edges below the contrast floor", async () => {
          const items = await page.locator('.swash-tune-contrast li').allTextContents();
          expect(items.some((t) => t.includes('input.kit-input'))).toBe(true);
          expect(items.some((t) => t.includes('swash-tune'))).toBe(false);
          await (await browser).close();
        });
      },
    );
  });
  Rule('The panel finds tokens and follows the person to their pages', ({ RuleScenario }) => {
    const browser = launch();
    const tunePageOf = async (extra: Record<string, string>, at = '') => {
      const root = makeProject({
        'design/swash.json': '{}',
        'design/tokens/color.json': JSON.stringify({
          color: { $type: 'color', background: grey(1), foreground: grey(0.2) },
        }),
        'design/tokens/space.json': JSON.stringify({
          space: { $type: 'dimension', '4': { $value: { value: 1, unit: 'rem' } } },
        }),
        ...extra,
      });
      await projectAndWriteBoard(root);
      const page = await (await browser).newPage({ viewport: { width: 1280, height: 900 } });
      await page.goto(pathToFileURL(path.join(root, 'design/board/kit.html')).href + at);
      // The standard controls the panel works on sit in a collapsed detail, as they are not part of the guidelines.
      await page.evaluate(() => {
        for (const d of document.querySelectorAll<HTMLDetailsElement>('.guide-tuning'))
          d.open = true;
      });
      return page;
    };
    RuleScenario('search-shows-only-the-tokens-that-match', ({ Given, When, Then }) => {
      let page: Page;
      Given('the tune page of a project with colour and space tokens', async () => {
        page = await tunePageOf({});
      });
      When('"fore" is typed into "Find a token"', async () => {
        await page.getByRole('searchbox', { name: 'Find a token' }).fill('fore');
      });
      Then('only the row "color.foreground" is shown', async () => {
        const shown = await page
          .locator('.swash-tune-token:visible')
          .evaluateAll((rows) => rows.map((r) => (r as HTMLElement).dataset.path));
        expect(shown).toEqual(['color.foreground']);
        await page.close();
      });
    });
    RuleScenario('a-move-carries-over-to-a-saved-page-s-copy', ({ Given, When, Then }) => {
      let page: Page;
      Given('the tune page of a project with a saved page "home"', async () => {
        page = await tunePageOf({
          'design/swash.json': JSON.stringify({
            pages: [{ id: 'home', title: 'Home', file: 'index.html', widths: [390, 1280] }],
          }),
          'index.html': '<!doctype html><html><body><p>Home</p></body></html>',
        });
      });
      When('the foreground\'s lightness moves and "Preview on: Home" is followed', async () => {
        await page.click('#swash-tune summary:text("color")');
        await page
          .locator('.swash-tune-token', { hasText: 'color.foreground' })
          .locator('input[type=range]')
          .first()
          .fill('0.5');
        await page.locator('.swash-tune-pages a', { hasText: 'Home' }).click();
        await page.waitForURL(/tune\/home\.html$/);
      });
      Then('the page copy opens with the moved value on its root and "Save" enabled', async () => {
        expect(
          await page.evaluate(() =>
            document.documentElement.style.getPropertyValue('--color-foreground'),
          ),
        ).toBe('oklch(0.5 0 0)');
        expect(await page.locator('.swash-tune-save').isDisabled()).toBe(false);
        await page.close();
      });
    });
    RuleScenario('a-move-repaints-the-components-in-every-theme', ({ Given, When, Then }) => {
      let page: Page;
      const fills = () =>
        page.$$eval('.kit-theme .kit-primary', (buttons) =>
          ['light', 'dark'].map((theme) => {
            const button = buttons.find(
              (b) => b.closest('[data-theme]')?.getAttribute('data-theme') === theme,
            );
            return button ? getComputedStyle(button).backgroundColor : '';
          }),
        );
      let before: string[] = [];
      Given('the brand kit page of a project with "color.primary" and a dark theme', async () => {
        page = await tunePageOf({
          'design/tokens/color.json': JSON.stringify({
            color: {
              $type: 'color',
              teal: { '600': { $value: { colorSpace: 'oklch', components: [0.5, 0.1, 180] } } },
              primary: { $value: '{color.teal.600}' },
              'on-primary': grey(1),
              background: grey(1),
              foreground: grey(0.2),
            },
          }),
          'design/tokens/themes/dark/color.json': JSON.stringify({
            color: { $type: 'color', background: grey(0.15), foreground: grey(0.95) },
          }),
        });
        before = await fills();
      });
      When('the hue of the reference colour "color.primary" points at moves', async () => {
        await page.click('#swash-tune summary:text("color")');
        await page
          .locator('.swash-tune-token', { hasText: 'color.teal.600' })
          .locator('input[type=range]')
          .nth(2)
          .fill('30');
      });
      Then("the primary button's fill changes in the light and the dark panel", async () => {
        const after = await fills();
        expect(after[0]).not.toBe(before[0]);
        expect(after[1]).not.toBe(before[1]);
        await page.close();
      });
    });
    RuleScenario('notes-are-counted-and-saved-from-the-panel', ({ Given, When, Then }) => {
      let page: Page;
      Given('the brand kit page of a project', async () => {
        page = await tunePageOf({}, '#components');
        expect(await page.locator('.swash-tune-notes button').isDisabled()).toBe(true);
      });
      When('a note is written in the button\'s "Note for Claude" box', async () => {
        const box = page.locator('details.kit-note[data-part="button"]');
        await box.locator('summary').click();
        await box.locator('textarea').fill('The hover is too dark.');
      });
      Then('the panel shows "1 note" and "Save notes" is enabled', async () => {
        expect(await page.locator('.swash-tune-notes span').textContent()).toBe('1 note');
        expect(await page.getByRole('button', { name: 'Save notes' }).isDisabled()).toBe(false);
        await page.close();
      });
    });
    RuleScenario(
      'a-token-named-under-a-component-opens-its-control-in-the-panel',
      ({ Given, When, Then }) => {
        let page: Page;
        Given('the brand kit page of a project', async () => {
          page = await tunePageOf({}, '#components');
        });
        When('"color.foreground" is pressed under the button', async () => {
          await page
            .locator('[data-component="button"] .kit-chip[data-token="color.foreground"]')
            .click();
        });
        Then('its row in the panel is shown and its first control has focus', async () => {
          const row = page.locator('.swash-tune-token[data-path="color.foreground"]');
          expect(await row.isVisible()).toBe(true);
          expect(await row.evaluate((r) => r.contains(document.activeElement))).toBe(true);
          await page.close();
        });
      },
    );
    RuleScenario(
      'themes-are-picked-as-cards-painted-in-their-own-colours',
      ({ Given, When, Then }) => {
        let page: Page;
        Given('the brand kit page of a project with a dark theme', async () => {
          page = await tunePageOf({
            'design/tokens/themes/dark/color.json': JSON.stringify({
              color: { $type: 'color', background: grey(0.1), foreground: grey(0.9) },
            }),
          });
        });
        When('the "dark" theme card is picked', async () => {
          await page.locator('.swash-tune-theme-card').filter({ hasText: 'dark' }).click();
        });
        Then(
          "the page's root has data-theme \"dark\" and the dark card's preview has the dark theme's ground",
          async () => {
            expect(await page.locator('html').getAttribute('data-theme')).toBe('dark');
            const background = (selector: string) =>
              page
                .locator(selector)
                .first()
                .evaluate((el) => getComputedStyle(el).backgroundColor);
            expect(await background('.swash-tune-theme-card [data-theme="dark"]')).toBe(
              await background('.kit-theme[data-theme="dark"]'),
            );
            await page.close();
          },
        );
      },
    );
    RuleScenario('the-panel-counts-the-moves-not-yet-saved', ({ Given, When, Then }) => {
      let page: Page;
      Given('the brand kit page of a project', async () => {
        page = await tunePageOf({});
        expect(await page.locator('.swash-tune-count').textContent()).toBe('No changes');
      });
      When("the foreground's lightness moves", async () => {
        await page.click('#swash-tune summary:text("color")');
        await page
          .locator('.swash-tune-token', { hasText: 'color.foreground' })
          .locator('input[type=range]')
          .first()
          .fill('0.5');
      });
      Then('the panel\'s action bar says "1 change"', async () => {
        expect(await page.locator('.swash-tune-actions .swash-tune-count').textContent()).toBe(
          '1 change',
        );
        await page.close();
      });
    });
    RuleScenario(
      'a-colour-s-tracks-show-what-each-slider-changes',
      ({ Given, When, Then, And }) => {
        let page: Page;
        Given('the brand kit page of a project', async () => {
          page = await tunePageOf({});
        });
        When('the colour "color.foreground"\'s hue is typed as 30', async () => {
          await page.click('#swash-tune summary:text("color")');
          const row = page.locator('.swash-tune-token', { hasText: 'color.foreground' });
          const hue = row.locator('input[type=number]').nth(2);
          await hue.fill('30');
          await hue.press('Enter');
        });
        Then('its Lightness track runs from black to white at hue 30', async () => {
          const background = await page
            .locator('.swash-tune-token', { hasText: 'color.foreground' })
            .locator('input[type=range]')
            .first()
            .evaluate((input) => (input as HTMLElement).style.background);
          expect(background).toContain('oklch(0 ');
          expect(background).toContain('oklch(1 ');
          expect(background).toContain(' 30)');
        });
        And('its Hue slider sits at 30 and the action bar says "1 change"', async () => {
          expect(
            await page
              .locator('.swash-tune-token', { hasText: 'color.foreground' })
              .locator('input[type=range]')
              .nth(2)
              .inputValue(),
          ).toBe('30');
          expect(await page.locator('.swash-tune-count').textContent()).toBe('1 change');
          await page.close();
        });
      },
    );
    RuleScenario('an-undone-move-can-be-redone', ({ Given, When, Then }) => {
      let page: Page;
      Given('the brand kit page of a project', async () => {
        page = await tunePageOf({});
      });
      When("the foreground's lightness moves and the move is undone", async () => {
        await page.click('#swash-tune summary:text("color")');
        await page
          .locator('.swash-tune-token', { hasText: 'color.foreground' })
          .locator('input[type=range]')
          .first()
          .fill('0.5');
        await page.click('.swash-tune-actions button:text-is("Undo")');
        expect(await page.locator('.swash-tune-count').textContent()).toBe('No changes');
      });
      Then('Redo puts the move back and the action bar says "1 change"', async () => {
        await page.click('.swash-tune-actions button:text-is("Redo")');
        expect(await page.locator('.swash-tune-count').textContent()).toBe('1 change');
        expect(await page.locator('.swash-tune-actions button:text-is("Redo")').isDisabled()).toBe(
          true,
        );
        await (await browser).close();
      });
    });
  });
});
