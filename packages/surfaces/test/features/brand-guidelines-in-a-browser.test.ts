// The rule of brand-guidelines.feature that needs a real browser: the kit page printed to PDF.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeatureFromText } from '@amiceli/vitest-cucumber';
import type { Browser, Page } from 'playwright-core';
import { expect } from 'vitest';
import { launch, REPO, sampleWithBoard } from '../support';

const text = readFileSync(path.join(REPO, 'specs/features/brand-guidelines.feature'), 'utf8');
const feature = loadFeatureFromText(
  `Feature: Brand guidelines\n${text.slice(text.indexOf('  Rule: The guidelines print'))}`,
);
const SECTIONS = 9;

describeFeature(feature, ({ Rule }) => {
  Rule('The guidelines print one section to a page and read well', ({ RuleScenario }) => {
    RuleScenario('reads-the-labels-on-the-logo-tiles', ({ Given, Then }) => {
      let browser: Browser | undefined;
      let page: Page;
      Given('the brand kit page for the full-flow kit', async () => {
        const root = await sampleWithBoard('seedkeep');
        browser = await launch();
        page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        await page.goto(pathToFileURL(path.join(root, 'design/board/kit.html')).href);
      });
      Then('each label on a logo tile reads against its tile at the contrast floor', async () => {
        try {
          const ratios = await page.evaluate(() => {
            // Computed colours come as rgb(0-255) or color(srgb 0-1).
            const channels = (css: string) =>
              (css.match(/[\d.]+/g) ?? [])

                .slice(0, 3)
                .map((v) => Number(v) * (css.startsWith('color(') ? 255 : 1));
            const light = (rgb: number[]) => {
              const [r = 0, g = 0, b = 0] = rgb.map((v) => {
                const c = v / 255;
                return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            return [...document.querySelectorAll('#logo .brand-tile')].map((tile) => {
              const label = tile.querySelector('figcaption');
              if (!label) return 0;
              let ground: Element | null = tile;
              while (ground && /, 0\)$|transparent/.test(getComputedStyle(ground).backgroundColor))
                ground = ground.parentElement;
              const a = light(channels(getComputedStyle(ground ?? tile).backgroundColor));
              const b = light(channels(getComputedStyle(label).color));
              // A label faded by opacity is not at full contrast.
              if (Number(getComputedStyle(label).opacity) < 1) return 0;
              return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
            });
          });
          expect(ratios.length).toBeGreaterThan(1);
          for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(4.5);
        } finally {
          await browser?.close();
        }
      });
    });
    RuleScenario('prints-one-section-per-page', ({ Given, When, Then }) => {
      let browser: Browser | undefined;
      let page: Page;
      let pdf: Buffer;
      Given('the brand kit page for the full-flow kit', async () => {
        const root = await sampleWithBoard('seedkeep');
        browser = await launch();
        page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        await page.goto(pathToFileURL(path.join(root, 'design/board/kit.html')).href);
      });
      When('it is printed to PDF', async () => {
        pdf = await page.pdf({ preferCSSPageSize: true });
      });
      Then('each section starts a new page, and no page is mostly blank on screen', async () => {
        try {
          // A PDF lists each page once as /Type /Page (the page tree is /Type /Pages).
          const pages = pdf.toString('latin1').match(/\/Type\s*\/Page(?![s\w])/g) ?? [];
          expect(pages.length).toBeGreaterThanOrEqual(SECTIONS);
          await page.emulateMedia({ media: 'print' });
          const breaks = await page.evaluate(() =>
            [...document.querySelectorAll('main>section')].map(
              (s) => getComputedStyle(s).breakBefore,
            ),
          );
          expect(breaks.slice(1)).toEqual(Array(SECTIONS - 1).fill('page'));
          await page.emulateMedia({ media: 'screen' });
          // On screen each section is as tall as its content: nothing but its padding below the last child.
          const slack = await page.evaluate(() =>
            [...document.querySelectorAll('main>section')].map((s) => {
              const last = s.lastElementChild?.getBoundingClientRect().bottom ?? 0;
              const style = getComputedStyle(s);
              return [
                s.id,
                s.getBoundingClientRect().bottom - last - parseFloat(style.paddingBottom),
              ] as const;
            }),
          );
          for (const [id, gap] of slack) expect(gap, id).toBeLessThan(2);
        } finally {
          await browser?.close();
        }
      });
    });
  });
});
