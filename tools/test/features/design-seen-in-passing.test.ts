import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findBrowser } from '../../../plugin/scripts/lib/browser-pdf.mjs';
// @ts-expect-error As above.
import { inches, pageSizes } from '../../../plugin/scripts/export-publication.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/design-seen-in-passing.feature'));
const [search, get] = knowledgeTools(shippedCorpus());

const firstMedium = (query: string): string | undefined =>
  (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any).results[0]?.id;

// A machine without Chrome or Edge skips the scenario that prints, as the publication export's tests do.
let hasBrowser = true;
try {
  findBrowser();
} catch {
  hasBrowser = false;
  console.warn('design-seen-in-passing: the print scenario is skipped, no Chrome or Edge');
}

/** An 18 x 24 in poster: the page is 1/8 in larger on every side, and the color runs to its edge. */
const POSTER = `<!doctype html><meta charset="utf-8"><title>Night market</title>
<style>
  @page { size: 18.25in 24.25in; margin: 0; }
  body { margin: 0; }
  section { width: 18.25in; height: 24.25in; background: #14213d; color: #fff; overflow: hidden; }
  h1 { margin: 0; padding: 1in; font-size: 2in; }
</style>
<section data-canvas="poster"><h1>Night market</h1></section>`;

describeFeature(feature, ({ Scenario }) => {
  Scenario('finds-how-to-make-a-poster', ({ Given, When, Then }) => {
    let found: string[] = [];
    Given('a request for an event poster', () => {});
    When('Claude looks up its medium', () => {
      found = ['an event poster', 'a flyer to hand out', 'a highway billboard', 'a web ad'].map(
        (query) => firstMedium(query) ?? '',
      );
    });
    Then(
      'it gets the entry on designs seen in passing, with paper sizes and a success to judge by',
      () => {
        expect(found).toEqual(['poster', 'poster', 'poster', 'poster']);
        const entry = get!.run(get!.input.parse({ id: 'poster' })) as any;
        expect(entry.body).toContain('18 × 24 in');
        expect(entry.body).toContain('**Success:**');
      },
    );
  });

  Scenario('prints-a-poster-at-its-paper-size', ({ Given, When, Then }) => {
    let dir = '';
    let pdf = '';
    Given('a poster page set for 18 by 24 inch paper with artwork past the edge', () => {
      dir = mkdtempSync(path.join(os.tmpdir(), 'swash-poster-'));
      pdf = path.join(dir, 'poster.pdf');
      writeFileSync(path.join(dir, 'poster.html'), POSTER);
    });
    When('it is exported as a PDF', () => {
      if (!hasBrowser) return;
      const run = spawnSync(
        process.execPath,
        [path.join(REPO, 'plugin/scripts/export-publication.mjs'), path.join(dir, 'poster.html')],
        { encoding: 'utf8', timeout: 120_000 },
      );
      expect(run.status, run.stderr).toBe(0);
    });
    Then('the PDF is one page at that size plus the extra on every side', () => {
      if (hasBrowser) expect(pageSizes(pdf).map(inches)).toEqual([{ width: 18.25, height: 24.25 }]);
      rmSync(dir, { recursive: true, force: true });
    });
  });

  Scenario('keeps-a-feed-post-a-social-image', ({ Given, When, Then }) => {
    // However the post is worded: a feed or story post is called an ad, a poster or an event too.
    const asked = [
      'an Instagram announcement',
      'a Facebook event announcement',
      'an event announcement',
      'a social media ad',
      'an Instagram ad',
      'an Instagram poster',
    ];
    let found: (string | undefined)[] = [];
    Given('a request for an Instagram announcement', () => {});
    When('Claude looks up its medium', () => {
      found = asked.map(firstMedium);
    });
    Then('it gets the social image entry, not the poster entry', () => {
      expect(found).toEqual(asked.map(() => 'social-image'));
    });
  });
});
