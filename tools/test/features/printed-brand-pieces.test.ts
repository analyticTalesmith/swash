import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, describe, expect, it } from 'vitest';
import { verifyTool, type Verdict } from '@swash/checks';
import { knowledgeTools, shippedCorpus } from '@swash/knowledge';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findBrowser } from '../../../plugin/scripts/lib/browser-pdf.mjs';
// @ts-expect-error As above.
import { inches, pageSizes } from '../../../plugin/scripts/export-publication.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/printed-brand-pieces.feature'));
const [search, get] = knowledgeTools(shippedCorpus());
const firstMedium = (query: string): string | undefined =>
  (search!.run(search!.input.parse({ query, kind: 'medium', limit: 3 })) as any).results[0]?.id;

// A machine without Chrome or Edge skips what draws or prints, as the other exports' tests do.
let hasBrowser = true;
try {
  findBrowser();
} catch {
  hasBrowser = false;
  console.warn('printed-brand-pieces: the scenarios that draw are skipped, no Chrome or Edge');
}

const made: string[] = [];
afterAll(() => {
  for (const folder of made.splice(0))
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});
function folder(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), 'swash-print-'));
  made.push(root);
  return root;
}

const CARD = `<!doctype html><meta charset="utf-8"><title>Card</title>
<style>
  @page { size: 3.75in 2.25in; margin: 0; }
  body { margin: 0; }
  section { width: 3.75in; height: 2.25in; background: #14213d; color: #fff; overflow: hidden; }
  p { margin: 0; padding: 0.3in; font-size: 10pt; }
  .proof { display: none; }
  #proof:target ~ section .proof { display: block; }
</style>
<i id="proof"></i>
<section><p>Ines Aldana</p><p class="proof">Cut here</p></section>
<section><p>555 0100</p></section>`;

function print(html: string, ...args: string[]) {
  const dir = folder();
  const source = path.join(dir, 'piece.html');
  const pdf = path.join(dir, 'piece.pdf');
  writeFileSync(source, html);
  const run = spawnSync(
    process.execPath,
    [path.join(REPO, 'plugin/scripts/export-publication.mjs'), source, '--out', pdf, ...args],
    { encoding: 'utf8', timeout: 120_000 },
  );
  expect(run.status, run.stderr).toBe(0);
  return pdf;
}

/**
 * A 10 by 6 in flat sheet: a front panel and a side panel that share the fold at 480px, inside one cut. `body` is
 * its art, `zoom` how large the page shows it.
 */
const flat = (body: string, zoom = 1) => `<!doctype html><meta charset="utf-8"><title>Box</title>
<style>
  body { margin: 0; font: 16px Arial, sans-serif; }
  [data-flat] { position: relative; width: 960px; height: 576px; zoom: ${zoom}; }
  [data-flat] > * { position: absolute; }
  p { margin: 0; white-space: nowrap; }
</style>
<section data-flat="10x6">
  <div data-panel="front" style="left:96px;top:48px;width:384px;height:480px"></div>
  <div data-panel="side" style="left:480px;top:48px;width:288px;height:480px"></div>
  ${body}
  <svg data-dieline="" style="inset:0" width="960" height="576" viewBox="0 0 960 576" fill="none" stroke="red">
    <g data-cut=""><path d="M96 48H768V528H96z"/></g><path data-fold="" d="M480 48V528"/>
    <text x="478" y="300" font-size="9">fold</text>
  </svg>
</section>`;
const at = (left: number, top: number, words: string, style = '') =>
  `<p style="left:${left}px;top:${top}px;${style}">${words}</p>`;

/** What `verify` says of a project's files, drawn in a real browser. */
async function verify(files: Record<string, string>): Promise<Verdict> {
  const root = folder();
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  mkdirSync(path.join(root, 'node_modules'));
  symlinkSync(
    path.join(REPO, 'node_modules/playwright-core'),
    path.join(root, 'node_modules/playwright-core'),
    'junction',
  );
  return (await verifyTool().run({ detail: 'all' }, root)) as Verdict;
}
const observed = (verdict: Verdict, rule: string) => [
  ...new Set(verdict.findings.filter((f) => f.ruleId === rule).map((f) => f.observed)),
];
/** The pages a rule reported, in order. */
const reported = (verdict: Verdict, rule: string) =>
  [
    ...new Set(
      verdict.findings
        .filter((f) => f.ruleId === rule)
        .map(({ location }) => ('page' in location ? location.page : location.file)),
    ),
  ].sort();

/** What the paper rules, and the screen's text size rule, say about a page. */
async function judge(html: string) {
  const verdict = await verify({ 'index.html': html });
  return {
    paper: observed(verdict, 'words-hold-on-paper'),
    folds: observed(verdict, 'folds-stay-whole'),
    screenSize: observed(verdict, 'text-size-relative'),
    unverified: verdict.coverage.unverified.filter((u) => u.ruleId === 'words-hold-on-paper'),
  };
}

/** The average height in a picture, from its top, of each color, named by the channels it is strong in (`#ff0` is 110). */
async function heights(png: string): Promise<Record<string, number>> {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: findBrowser() });
  try {
    const page = await browser.newPage();
    return await page.evaluate(
      async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const { data } = context.getImageData(0, 0, image.width, image.height);
        const seen: Record<string, { sum: number; count: number }> = {};
        for (let i = 0; i < data.length; i += 4) {
          const color = [...data.subarray(i, i + 3)];
          const name = color.map((c) => (c > Math.max(...color) / 2 ? 1 : 0)).join('');
          const total = (seen[name] ??= { sum: 0, count: 0 });
          total.sum += Math.floor(i / 4 / image.width);
          total.count++;
        }
        return Object.fromEntries(
          Object.entries(seen).map(([name, { sum, count }]) => [name, sum / count]),
        );
      },
      `data:image/png;base64,${readFileSync(png).toString('base64')}`,
    );
  } finally {
    await browser.close();
  }
}

describeFeature(feature, ({ Scenario }) => {
  const drawn = hasBrowser ? Scenario : Scenario.skip;

  Scenario('finds-how-to-design-a-printed-brand-piece', ({ Given, When, Then }) => {
    const pieces = [
      'a business card',
      'a product box',
      'packaging for my tea',
      'a label for a jar',
      'a letterhead and envelope',
      'a sticker to put on parcels',
      'business cards for our studio',
      'a printed swing tag for clothes',
    ];
    const passing = ['an event flyer', 'a poster for a concert', 'a flyer to hand out'];
    let found: (string | undefined)[] = [];
    Given('requests for a business card and for a product box', () => {});
    When('Claude looks up each medium', () => {
      found = [...pieces, ...passing].map(firstMedium);
    });
    Then(
      'each gets the printed pieces entry, and a request for an event flyer still gets the poster entry',
      () => {
        expect(found).toEqual([
          ...pieces.map(() => 'printed-piece'),
          ...passing.map(() => 'poster'),
        ]);
        const { body } = get!.run(get!.input.parse({ id: 'printed-piece' })) as any;
        expect(body).toContain('**Success:**');
      },
    );
  });

  drawn('prints-both-sides-of-a-card-at-its-real-size', ({ Given, When, Then }) => {
    let pdf = '';
    Given('a two-sided card of 3.5 by 2 inches with artwork past the edge', () => {});
    When('it is exported as a PDF', () => {
      pdf = print(CARD);
    });
    Then('the PDF has two pages, each at that size plus the extra on every side', () => {
      const side = { width: 3.75, height: 2.25 };
      expect(pageSizes(pdf).map(inches)).toEqual([side, side]);
    });
  });

  drawn('reports-words-too-near-a-cut-or-fold', ({ Given, When, Then }) => {
    let html = '';
    let found: string[] = [];
    Given('a box layout with a word crossing a marked fold and another too near the cut', () => {
      html = flat(
        at(400, 200, 'Smoked paprika') + at(490, 508, 'Best before') + at(200, 300, 'Hot'),
      );
    });
    When('it is checked', async () => {
      found = (await judge(html)).paper;
    });
    Then('both words are reported with their panel', () => {
      expect(found).toEqual([
        '"Smoked paprika" on front crosses a fold',
        '"Best before" on side is 0.03 in from a cut',
      ]);
    });
  });
});

describe.skipIf(!hasBrowser)('words on paper', () => {
  it('measures in inches however large the page is shown', async () => {
    // Shown at half size, 0.2 in from the cut is 10px, which would be too near at full size.
    expect((await judge(flat(at(116, 300, 'Hot'), 0.5))).paper).toEqual([]);
    expect((await judge(flat(at(102, 300, 'Hot'), 2))).paper).toHaveLength(1);
  });

  it('holds type to what paper can hold, and not to the minimum for a screen', async () => {
    const { paper, screenSize } = await judge(
      flat(at(200, 200, 'Net weight', 'font-size:7pt') + at(200, 300, 'Origin', 'font-size:5pt')),
    );
    expect(paper).toEqual(['"Origin" on front is 5 pt']);
    expect(screenSize).toEqual([]);
  });

  it('says so when a layout shows no cut or fold to judge by', async () => {
    const hidden = flat(at(400, 200, 'Smoked paprika')).replace('<svg ', '<svg hidden ');
    const { paper, unverified } = await judge(
      hidden.replace('[data-flat] > *', 'svg[hidden] { display: none } [data-flat] > *'),
    );
    expect(paper).toEqual([]);
    expect(unverified[0]?.reason).toContain('data-cut');
  });

  it('reports a cut drawn along a fold, and not one that meets or crosses it', async () => {
    const line = (mark: string, d: string) => `<path ${mark}="" d="${d}"/>`;
    const withLines = (lines: string) => flat('').replace('<text ', `${lines}<text `);
    // The side panel's flap folds at y 528 from 480 to 768, where the sheet's outline is also cut.
    expect((await judge(withLines(line('data-fold', 'M480 528H768')))).folds).toEqual([
      'a cut runs along a fold for 3 in, at side',
    ]);
    expect(
      (
        await judge(
          withLines(
            line('data-fold', 'M768 528V570') + line('data-cut', 'M200 100V300M400 90H560'),
          ),
        )
      ).folds,
    ).toEqual([]);
  });

  it('judges a piece at its own canvas only, and still reports what runs past it', async () => {
    const piece = (id: string, width: number) => ({
      [`design/work/${id}/manifest.json`]: JSON.stringify({
        id,
        stage: 'build',
        medium: 'printed-piece',
        canvas: 'business-card',
      }),
      [`design/work/${id}/index.html`]: `<!doctype html><title>Card</title><style>body{margin:0}section{width:${width}px;height:216px}</style><section><h1>Ines</h1></section>`,
    });
    const verdict = await verify({
      'design/swash.json': '{}',
      ...piece('right', 360),
      ...piece('wide', 420),
    });
    const wide = ['design/work/wide/index.html'];
    expect(reported(verdict, 'fits-the-canvas')).toEqual(wide);
    expect(reported(verdict, 'content-fits')).toEqual(wide);
  });

  it("leaves Swash's own pictures of a finished piece out, and no other page", async () => {
    const skill = path.join(REPO, 'plugin/skills/design-social-image');
    const [inPlace, asObject] = ['in-place.html', 'as-object.html'].map((file) =>
      readFileSync(path.join(skill, file), 'utf8'),
    ) as [string, string];
    const wide = '<h1 style="width:2000px">Too wide</h1>';
    const marked = `<!doctype html><html data-swash-preview><title>Page</title>${wide}</html>`;
    const verdict = await verify({
      'design/swash.json': '{}',
      'design/work/card/in-place-home.html': inPlace,
      'design/work/card/as-object.html': asObject,
      'design/work/card/other.html': `<!doctype html><title>Page</title>${wide}`,
      // The mark excuses nothing that is a design or a page of the project itself.
      'design/work/card/index.html': marked,
      'index.html': marked,
    });
    expect(reported(verdict, 'content-fits')).toEqual([
      'design/work/card/index.html',
      'design/work/card/other.html',
      'index.html',
    ]);
    expect(verdict.coverage.skipped.map((s) => s.file)).toEqual(
      expect.arrayContaining([
        'design/work/card/as-object.html',
        'design/work/card/in-place-home.html',
      ]),
    );
  });

  it('prints the state of the page an address names, for the PDF that shows the cuts', () => {
    const text = (pdf: string) => readFileSync(pdf).length;
    expect(text(print(CARD, '--fragment', 'proof'))).toBeGreaterThan(text(print(CARD)));
  });

  it('stands a box up from faces that lie turned on its sheet', async () => {
    // Each face is one color over another as it stands, so where the two are seen says whether it is the right way up.
    const face = (
      left: number,
      top: number,
      w: number,
      h: number,
      turned: number,
      upper: string,
      lower: string,
    ) =>
      `<div style="position:absolute;left:${left + w / 2}px;top:${top + h / 2}px;width:${turned % 180 ? h : w}px;height:${turned % 180 ? w : h}px;translate:-50% -50%;rotate:${turned}deg;background:linear-gradient(${upper} 50%, ${lower} 50%)"></div>`;
    const sheet = `<!doctype html><title>Sheet</title><style>body{margin:0;position:relative}</style>
      ${face(192, 0, 288, 192, 180, '#f00', '#ff0')}${face(192, 400, 288, 96, 180, '#0f0', '#0ff')}${face(500, 192, 96, 192, 90, '#00f', '#f0f')}`;
    const dir = folder();
    writeFileSync(path.join(dir, 'sheet.html'), sheet);
    const values = `const box = {
      picture: 'sheet-art.png', inch: 96,
      front: { x: 2, y: ${400 / 96}, width: 3, height: 1, turn: 180 },
      side: { x: ${500 / 96}, y: 2, width: 1, height: 2, turn: 270 },
      lid: { x: 2, y: 0, width: 3, height: 2, turn: 0, hinge: 'back' },
    };`;
    const template = readFileSync(
      path.join(REPO, 'plugin/skills/design-social-image/as-object.html'),
      'utf8',
    );
    writeFileSync(
      path.join(dir, 'as-object.html'),
      template
        .replace(/const show = '\w+'/, "const show = 'box'")
        .replace(/const box = \{[\s\S]*?\n {6}\};/, values),
    );
    for (const [file, shot] of [
      ['sheet.html', 'art=600x500'],
      ['as-object.html', 'seen=1080x720'],
    ]) {
      const run = spawnSync(
        process.execPath,
        [
          path.join(REPO, 'plugin/scripts/export-image.mjs'),
          path.join(dir, file!),
          '--shot',
          shot!,
        ],
        { encoding: 'utf8', timeout: 120_000 },
      );
      expect(run.status, run.stderr).toBe(0);
    }
    const at = await heights(path.join(dir, 'as-object-seen.png'));
    expect({
      lid: at['100']! < at['110']!,
      front: at['010']! < at['011']!,
      side: at['001']! < at['101']!,
    }).toEqual({ lid: true, front: true, side: true });
  });
});
