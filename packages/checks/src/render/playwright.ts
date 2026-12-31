// From ../prism src/front/playwright.ts at e84c223.
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DesignError } from '@swash/design';
import type { ScriptedPlan } from '../schemas/renderPlan';
import type { Evidence } from '../schemas/evidence';
import { filmFlash, type FilmPage, type FlashParams } from './filmFlash';

type Browser = { newPage(options?: object): Promise<Page>; close(): Promise<void> };
export type Page = {
  goto(url: string): Promise<unknown>;
  close(): Promise<void>;
  setViewportSize(size: { width: number; height: number }): Promise<void>;
  evaluate(expression: string): Promise<unknown>;
};
type Playwright = { chromium: { launch(options?: { channel: string }): Promise<Browser> } };

/** No browser on this computer could be started: the one rendering failure `verify` can work around. */
export class NoBrowserError extends DesignError {
  constructor() {
    super(
      'No browser could be started: install Microsoft Edge or Google Chrome; the project needs nothing added.',
    );
  }
}

export async function renderWithPlaywright(root: string, plan: ScriptedPlan): Promise<Evidence[]> {
  const browser = await openBrowser(root);
  try {
    return await renderPages(root, plan, browser);
  } finally {
    await browser.close();
  }
}

export async function openBrowser(root: string): Promise<Browser> {
  const playwright = projectPlaywright(root) ?? (await pluginPlaywright());
  let browser: Browser | undefined;
  for (const channel of [undefined, 'msedge', 'chrome']) {
    try {
      browser = await playwright.chromium.launch(channel ? { channel } : undefined);
      break;
    } catch {
      /* Try the next installed browser. */
    }
  }
  if (!browser) throw new NoBrowserError();
  return browser;
}

/** The project's own playwright or playwright-core, which wins over the plugin's: it is the version the project tests with. */
function projectPlaywright(root: string): Playwright | undefined {
  const require = createRequire(path.join(root, 'package.json'));
  for (const name of ['playwright', 'playwright-core']) {
    try {
      return require(name) as Playwright;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
    }
  }
  return undefined;
}

/**
 * The plugin's own playwright-core, installed with it from plugin/package.json (ADR 0023), so a project that is not
 * a Node project renders too. It downloads no browser: it drives the installed Edge or Chrome by channel.
 */
async function pluginPlaywright(): Promise<Playwright> {
  try {
    return (await import('playwright-core')) as Playwright;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ERR_MODULE_NOT_FOUND') throw error;
    throw new DesignError(
      "Swash's playwright-core is missing: reinstall the plugin, or install playwright in the project.",
    );
  }
}

export async function renderPages(
  root: string,
  plan: ScriptedPlan,
  browser: Browser,
): Promise<Evidence[]> {
  const results: Evidence[] = [];
  for (const entry of plan.pages) {
    const url = entry.url ?? pathToFileURL(path.resolve(root, entry.page)).href;
    const measured: Evidence[] = [];
    const page = await browser.newPage();
    try {
      await page.goto(url);
      await page.evaluate(plan.script);
      for (const { width, height } of entry.canvases) {
        await page.setViewportSize({ width, height });
        for (const run of entry.runs ?? (entry.run ? [{ run: entry.run }] : []))
          measured.push((await page.evaluate(run.run)) as Evidence);
      }
    } finally {
      await page.close();
    }
    const film = plan.films?.[entry.page];
    const size = entry.canvases[0];
    if (film && size) {
      const open = (options: object) =>
        browser.newPage(options) as Promise<unknown> as Promise<FilmPage>;
      const params = film.params as unknown as FlashParams;
      const findings = await filmFlash(open, url, film.plan, size, params);
      measured[0]?.findings.push(...findings);
      for (const item of measured)
        item.unverified = item.unverified.filter(({ ruleId }) => ruleId !== 'film-does-not-flash');
    }
    results.push(...measured);
  }
  return results;
}
