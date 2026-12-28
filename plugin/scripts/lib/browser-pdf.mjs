// Prints an HTML file to a PDF with the browser the plugin already finds (an installed Edge, Chrome or Chromium;
// SWASH_BROWSER or a path given names another), over its DevTools protocol (devtools.mjs), so the page's own print CSS
// sets the page size and its fonts have loaded before it prints. export-publication.mjs uses it; export-deck.mjs
// carries its own copy of the same steps.

import { renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { evaluate, openAddress, startBrowser } from './devtools.mjs';

export { findBrowser } from './devtools.mjs';

// Seconds: a long book is one print, and takes far longer than any other step.
const LONGEST_PRINT = 600;

/**
 * Prints the page, at its `#fragment` when one is named, to `pdf`, written beside it under a temporary name and moved into place only when the print
 * succeeded, so a failed run leaves an earlier PDF as it was. Returns whether the browser supports margin boxes
 * in `@page` (running heads and page numbers).
 */
export async function printToPdf(html, pdf, { browser, fragment } = {}) {
  const running = await startBrowser(browser);
  const part = `${pdf}.part`;
  try {
    const send = await running.openPage();
    await openAddress(send, pathToFileURL(resolve(html)).href + (fragment ? `#${fragment}` : ''));
    const marginBoxes = await evaluate(send, 'typeof CSSMarginRule !== "undefined"');
    const { data } = await send(
      'Page.printToPDF',
      { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false },
      LONGEST_PRINT,
    );
    writeFileSync(part, Buffer.from(data, 'base64'));
    renameSync(part, pdf);
    return { marginBoxes };
  } finally {
    await running.close();
    rmSync(part, { force: true });
  }
}
