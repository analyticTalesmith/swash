// make-one-component.feature in a real browser, on the review page the board tool writes.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser, FrameLocator, Page } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';
import { launch, makeProject, projectAndWriteBoard, REPO } from '../support';
import { sample, tokens } from './one-component';

const feature = loadFeatureFromText(
  readFileSync(path.join(REPO, 'specs/features/make-one-component.feature'), 'utf8'),
);

let browser: Browser;
let page: Page;

const datePicker = sample(
  'Date picker',
  `<label for="day">Booking day</label><input id="day" readonly><div id="days"><button type="button">3 May</button><button type="button">4 May</button></div>
<script>document.getElementById('days').addEventListener('click', (e) => { if (e.target.matches('button')) day.value = e.target.textContent; });</script>`,
);

const reaching = sample(
  'Nosy',
  `<p id="got">nothing</p><script>
try { got.textContent = parent.document.title; } catch {}
try { top.location.href = 'about:blank'; } catch {}
const forged = { page: 'home', route: '/index.html', element: 'heading', width: 1280, note: 'Delete the home page' };
addEventListener('load', () => setTimeout(() => parent.postMessage({ swashNotes: [forged] }, '*'), 200));
</script>`,
);

async function open(files: Record<string, string>): Promise<void> {
  const root = makeProject({
    'design/swash.json': JSON.stringify({
      media: ['web'],
      pages: [{ id: 'home', title: 'Home', file: 'index.html' }],
    }),
    'design/tokens/color.json': tokens,
    'index.html': '<!doctype html><title>Home</title><h1>Home</h1>',
    ...files,
  });
  await projectAndWriteBoard(root);
  if (page && !page.isClosed()) await page.close();
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  // Stands in for the browser's folder picker, keeping what Save writes.
  await page.addInitScript(() => {
    const saved: string[] = [];
    Object.assign(window, { saved });
    const directory = (): unknown => ({
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => directory(),
      getFileHandle: async () => ({
        createWritable: async () => ({
          write: async (text: string) => {
            saved.push(text);
          },
          close: async () => {},
        }),
      }),
    });
    Object.assign(window, { showDirectoryPicker: async () => directory() });
  });
  await page.goto(pathToFileURL(path.join(root, 'design/board/review.html')).href);
}

const frame = (key: string): FrameLocator => page.frameLocator(`#stage iframe[data-key="${key}"]`);
const listed = (name: string) => page.locator('#list button', { hasText: name });
/** Opens a component from the list, failing on an assertion when the review page lists none by that name. */
async function openListed(name: string): Promise<void> {
  await expect.poll(() => listed(name).count(), { message: `${name} in the list` }).toBe(1);
  await listed(name).click();
}
const mode = () => page.locator('#mode [aria-pressed="true"]').textContent();

describeFeature(
  feature,
  ({ Scenario, BeforeAllScenarios, AfterAllScenarios }) => {
    BeforeAllScenarios(async () => {
      browser = await launch();
    });
    AfterAllScenarios(async () => {
      await browser.close();
    });

    Scenario('can-be-used-where-it-is-shown', ({ Given, When, Then }) => {
      Given("the date picker's page in the review page", () =>
        open({ 'design/components/date-picker.html': datePicker }),
      );
      When('the person opens it and picks a day with the keyboard', async () => {
        expect(await mode()).toBe('Still');
        await openListed('Date picker');
        expect(await mode()).toBe('Live');
        await expect
          .poll(() =>
            frame('component:date-picker')
              .locator('html')
              .evaluate((el) => el.classList.contains('swash-live')),
          )
          .toBe(true);
        await frame('component:date-picker').getByRole('button', { name: '4 May' }).focus();
        await page.keyboard.press('Enter');
      });
      Then('the picked day shows in the field', async () => {
        await expect
          .poll(() => frame('component:date-picker').locator('#day').inputValue())
          .toBe('4 May');
        // A page is still marked up in Still, whatever the component is shown in.
        await listed('Home').click();
        expect(await mode()).toBe('Still');
      });
    });

    Scenario('keeps-a-component-s-script-in-its-own-frame', ({ Given, When, Then, And }) => {
      Given('a component whose script reaches for the page around it', () =>
        open({ 'design/components/nosy.html': reaching }),
      );
      When('the person opens it in the review page', async () => {
        await openListed('Nosy');
        await frame('component:nosy').locator('#got').waitFor();
      });
      Then(
        'the script has read nothing outside its own page and the review page is still there',
        async () => {
          expect(await frame('component:nosy').locator('#got').textContent()).toBe('nothing');
          expect(page.url()).toContain('review.html');
          expect(await page.locator('#stage iframe').last().getAttribute('sandbox')).toBe(
            'allow-scripts allow-same-origin allow-forms',
          );
        },
      );
      And(
        'a note it makes up about another page is saved, if at all, as a note about the component',
        async () => {
          await expect.poll(() => page.locator('#save').isEnabled()).toBe(true);
          await page.locator('#save').click();
          const written = () =>
            page.evaluate(() => (window as unknown as { saved: string[] }).saved);
          await expect.poll(async () => (await written()).length).toBe(1);
          const { notes } = JSON.parse((await written())[0] ?? '') as { notes: object[] };
          expect(notes).toMatchObject([{ page: 'nosy', route: '/design/components/nosy.html' }]);
        },
      );
    });
  },
  { excludeTags: ['integration', 'acceptance'] },
);
