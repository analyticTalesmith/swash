// Draws a page a server serves, for the review page's copy of it. Not a check: its sizes and waits are how a page is
// read, not thresholds a rule judges by.
import { openBrowser, type Page } from '../render/playwright';
import { SNAPSHOT_SCRIPT } from './snapshot';

/** A page a server serves, as the browser drew it, or why it could not be read. */
export type Drawn = { html: string } | { reason: string };

/**
 * Draws the page at a local address and answers a copy that opens from disk (snapshot.ts). The address is asked
 * first, so a server that isn't running costs no browser.
 */
export async function drawPage(root: string, url: string): Promise<Drawn> {
  try {
    const answer = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!answer.ok) return { reason: `${url} answered ${answer.status}.` };
  } catch {
    return { reason: `Nothing answered at ${url}. Is the app running?` };
  }
  try {
    const browser = await openBrowser(root);
    try {
      const page = (await browser.newPage()) as Page & {
        waitForLoadState(state: 'networkidle', options: { timeout: number }): Promise<void>;
      };
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(url);
      // What a script fetches after load; a page that never goes quiet (a live connection) is read as it stands.
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      return { html: (await page.evaluate(SNAPSHOT_SCRIPT)) as string };
    } finally {
      await browser.close();
    }
  } catch (error) {
    return { reason: `${url} could not be drawn: ${(error as Error).message.split('\n')[0]}` };
  }
}
