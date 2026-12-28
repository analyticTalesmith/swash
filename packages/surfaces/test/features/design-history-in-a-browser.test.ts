// design-history.feature, on the board tool run as a front door runs it; a round's pictures need a real browser.
import { existsSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import type { Browser, Page } from 'playwright-core';
import { afterAll, beforeAll, expect } from 'vitest';
import { boardTool } from '../../src';
import { launch, makeProject, read, REPO, writeBoard, writeFiles } from '../support';

const feature = await loadFeature(path.join(REPO, 'specs/features/design-history.feature'));

let browser: Browser;
beforeAll(async () => {
  browser = await launch();
});
afterAll(async () => {
  await browser.close();
});

const styles = (color: string): string => `h1 { color: ${color}; }`;
const html = (heading: string, sheet = 'home.css'): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Home</title><link rel="stylesheet" href="${sheet}"></head><body><h1>${heading}</h1></body></html>`;

/** A project with the pages Home and Prices, each with a style sheet of its own, and its board written once. */
async function seen(files: Record<string, string> = {}): Promise<string> {
  const root = makeProject({
    'design/swash.json': JSON.stringify({
      media: ['web'],
      pages: [
        { id: 'home', title: 'Home', file: 'index.html' },
        { id: 'prices', title: 'Prices', file: 'prices.html' },
      ],
    }),
    'index.html': html('First'),
    'home.css': styles('red'),
    'prices.html': html('Prices', 'prices.css'),
    'prices.css': styles('black'),
    ...files,
  });
  await writeBoard(root);
  return root;
}

const note = (id: string, words: string, status = 'open', change = ''): string =>
  `---\nid: ${id}\ndate: 2026-12-23\nstatus: ${status}\ntarget:\n  route: /index.html\n  selector: h1\n---\n\n## Note\n\n${words}\n${change && `\n## Change\n\n${change}\n`}`;
const say = (root: string, id: string, words: string, status?: string, change?: string): void =>
  writeFiles(root, { [`design/feedback/${id}.md`]: note(id, words, status, change) });

/** Home on its third round: two notes, each followed by a change. */
async function thirdRound(): Promise<string> {
  const root = await seen();
  say(root, 'shorter', 'Make the heading shorter.');
  await writeBoard(root);
  writeFiles(root, { 'index.html': html('Second'), 'home.css': styles('green') });
  say(root, 'shorter', 'Make the heading shorter.', 'changed', 'Cut it to one word.');
  await writeBoard(root);
  say(root, 'warmer', 'Make it feel warmer.');
  await writeBoard(root);
  writeFiles(root, { 'index.html': html('Third'), 'home.css': styles('blue') });
  await writeBoard(root);
  return root;
}

interface Kept {
  rounds: {
    n: number;
    files: Record<string, string>;
    pictures: number[];
    notes: { id: string; words: string }[];
    from?: number;
  }[];
}
const kept = (root: string): Kept['rounds'] =>
  existsSync(path.join(root, 'design/history/home/history.json'))
    ? (JSON.parse(read(root, 'design/history/home/history.json')) as Kept).rounds
    : [];
const copy = (root: string, round: Kept['rounds'][number] | undefined, file: string): string =>
  read(root, `design/history/home/files/${round?.files[file]}`);
const goBack = async (root: string, round: number, shared?: 'restore' | 'keep') =>
  (await boardTool.run(
    { restore: { page: 'home', round, ...(shared ? { shared } : {}) } },
    root,
  )) as { restore?: { restored: string[]; ask?: true; shared: unknown[] } };

describeFeature(feature, ({ Scenario }) => {
  Scenario('keeps-the-round-before-a-change', ({ Given, When, Then }) => {
    let root: string;
    Given('a home page the person has seen and a saved note on it', async () => {
      root = await seen();
      say(root, 'shorter', 'Make the heading shorter.');
    });
    When('the note is acted on', async () => {
      await writeBoard(root);
      writeFiles(root, { 'index.html': html('Second') });
      await writeBoard(root);
    });
    Then("the round holds the page as it was, its pictures and the note's words", () => {
      const [first] = kept(root);
      expect(first?.pictures).toEqual([1280, 390]);
      expect(copy(root, first, 'index.html')).toBe(html('First'));
      expect(copy(root, first, 'home.css')).toBe(styles('red'));
      expect(first?.notes.map((n) => n.id)).toEqual(['shorter']);
      for (const width of [1280, 390])
        expect(
          readFileSync(path.join(root, `design/history/home/1-${width}.png`)).subarray(1, 4),
        ).toEqual(Buffer.from('PNG'));
      expect(read(root, 'design/board/review.html')).toContain('Make the heading shorter.');
      // The check tool's before-copy is this round's, so Claude copies nothing.
      expect(read(root, 'design/feedback/shorter.before.html')).toBe(html('First'));
    });
  });

  Scenario('keeps-one-round-while-the-notes-are-worked-on', ({ Given, When, Then }) => {
    let root: string;
    Given('a home page the person has seen and two saved notes on it', async () => {
      root = await seen();
      say(root, 'shorter', 'Make the heading shorter.');
      say(root, 'warmer', 'Make it feel warmer.');
    });
    When('the notes are acted on one after the other', async () => {
      // The change comes before the board is run again, as it does when Claude skips a step.
      writeFiles(root, { 'index.html': html('Shorter') });
      await writeBoard(root);
      writeFiles(root, { 'home.css': styles('orange') });
      await writeBoard(root);
    });
    Then(
      'there are two rounds: the page they saw, with both notes, and the page as it is now',
      () => {
        const rounds = kept(root);
        expect(rounds.map((r) => r.notes.map((n) => n.id))).toEqual([['shorter', 'warmer'], []]);
        expect(copy(root, rounds[0], 'index.html')).toBe(html('First'));
        expect(copy(root, rounds[1], 'home.css')).toBe(styles('orange'));
      },
    );
  });

  Scenario('shows-two-rounds-side-by-side', ({ Given, When, Then }) => {
    let root: string;
    let page: Page;
    Given('a home page with three rounds', async () => {
      root = await thirdRound();
      expect(kept(root).map((r) => r.n)).toEqual([1, 2, 3]);
    });
    When('the person picks the first and the third in the review page', async () => {
      page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await page.goto(pathToFileURL(path.join(root, 'design/board/review.html')).href);
      await page.click('#earlier', { timeout: 3000 });
      await page.check('[data-version="1"] input', { timeout: 3000 });
      await page.check('[data-version="3"] input', { timeout: 3000 });
      await page.click('#side-by-side', { timeout: 3000 });
    });
    Then(
      'both are shown at the same width, each with its date and the notes that followed it',
      async () => {
        const shown = page.locator('#pair figure');
        expect(await shown.count()).toBe(2);
        const first = shown.nth(0);
        const third = shown.nth(1);
        expect(await first.innerText()).toContain('Version 1');
        expect(await first.innerText()).toContain('Make the heading shorter.');
        expect(await first.innerText()).toMatch(/\d{1,2}:\d{2}/);
        expect(await third.innerText()).toContain('Version 3');
        const widths = await page
          .locator('#pair iframe')
          .evaluateAll((frames) => frames.map((f) => (f as HTMLIFrameElement).clientWidth));
        expect(new Set(widths).size).toBe(1);
        // The pictures start level, just below the longer column of notes.
        const edges = await page.locator('#pair figure').evaluateAll((figures) =>
          figures.map((figure) => {
            const caption = figure.querySelector('figcaption')!;
            return {
              said: Math.min(
                caption.lastElementChild!.getBoundingClientRect().bottom,
                caption.getBoundingClientRect().bottom,
              ),
              picture: figure.querySelector('iframe')!.getBoundingClientRect().top,
            };
          }),
        );
        const [one, other] = edges;
        expect(one?.picture).toBe(other?.picture);
        expect((one?.picture ?? 0) - Math.max(...edges.map((e) => e.said))).toBeLessThan(24);
        const headings = await Promise.all(
          [0, 1].map((i) =>
            page
              .frameLocator(`#pair figure:nth-of-type(${i + 1}) iframe`)
              .locator('img')
              .evaluate((img) => (img as HTMLImageElement).naturalWidth),
          ),
        );
        expect(headings).toEqual([1280, 1280]);
        await page.close();
      },
    );
  });

  Scenario('goes-back-without-losing-the-current-one', ({ Given, When, Then }) => {
    let root: string;
    let other: string;
    Given('a home page on its third round', async () => {
      root = await thirdRound();
      other = read(root, 'prices.html') + read(root, 'prices.css');
    });
    When('the person says "go back to round 2"', async () => {
      await goBack(root, 2);
    });
    Then(
      'the page is as it was in round 2, other pages are unchanged, and round 3 can still be chosen',
      async () => {
        expect(read(root, 'index.html')).toBe(html('Second'));
        expect(read(root, 'home.css')).toBe(styles('green'));
        expect(read(root, 'prices.html') + read(root, 'prices.css')).toBe(other);
        expect(kept(root).map((r) => r.n)).toEqual([1, 2, 3, 4]);
        expect(kept(root).at(-1)?.from).toBe(2);
        await goBack(root, 3);
        expect(read(root, 'index.html')).toBe(html('Third'));
        expect(read(root, 'home.css')).toBe(styles('blue'));
      },
    );
  });

  Scenario('says-what-else-would-change-before-going-back', ({ Given, When, Then }) => {
    let root: string;
    let answer: Awaited<ReturnType<typeof goBack>>;
    Given('a home page whose earlier round used styles another page uses too', async () => {
      root = await seen({ 'prices.html': html('Prices', 'home.css') });
      say(root, 'warmer', 'Make it feel warmer.');
      await writeBoard(root);
      writeFiles(root, { 'index.html': html('Second'), 'home.css': styles('orange') });
      await writeBoard(root);
    });
    When('the person asks to go back to it', async () => {
      answer = await goBack(root, 1);
    });
    Then('nothing is written until they have heard which pages would change', async () => {
      expect(answer.restore?.ask).toBe(true);
      expect(answer.restore?.shared).toEqual([{ file: 'home.css', pages: ['Prices'] }]);
      expect(read(root, 'index.html')).toBe(html('Second'));
      expect(read(root, 'home.css')).toBe(styles('orange'));
      await goBack(root, 1, 'keep');
      expect(read(root, 'index.html')).toBe(html('First'));
      expect(read(root, 'home.css')).toBe(styles('orange'));
    });
  });

  Scenario('goes-back-only-inside-the-project', ({ Given, When, Then }) => {
    let root: string;
    let outside: string;
    let refused: unknown;
    Given('a round whose record names a hidden file and a file outside the project', async () => {
      root = await seen();
      outside = path.join(path.dirname(root), `${path.basename(root)}-outside.txt`);
      writeFiles(root, { '.secret/config': 'as it was' });
      // A harmless name that leads into the hidden folder, for a file that isn't there yet.
      symlinkSync(path.join(root, '.secret'), path.join(root, 'notes'), 'junction');
      const history = JSON.parse(read(root, 'design/history/home/history.json')) as Kept;
      const [first] = history.rounds;
      if (first)
        first.files = {
          '.secret/config': first.files['index.html'] ?? '',
          [`../${path.basename(outside)}`]: first.files['index.html'] ?? '',
        };
      writeFiles(root, { 'design/history/home/history.json': JSON.stringify(history) });
    });
    When('the person asks to go back to it', async () => {
      refused = await goBack(root, 1).catch((error: unknown) => error);
    });
    Then('neither file is written', async () => {
      expect(refused).toBeInstanceOf(Error);
      expect(read(root, '.secret/config')).toBe('as it was');
      expect(existsSync(outside)).toBe(false);
      rmSync(outside, { force: true });
      const history = JSON.parse(read(root, 'design/history/home/history.json')) as Kept;
      const [first] = history.rounds;
      if (first) first.files = { 'notes/new': Object.values(first.files)[0] ?? '' };
      writeFiles(root, { 'design/history/home/history.json': JSON.stringify(history) });
      await expect(goBack(root, 1)).rejects.toThrow('hidden');
      expect(existsSync(path.join(root, '.secret/new'))).toBe(false);
    });
  });

  Scenario('keeps-the-round-a-second-word-was-about', ({ Given, When, Then }) => {
    let root: string;
    Given(
      'a change the person has seen and answered with more words on the same note',
      async () => {
        root = await seen();
        say(root, 'warmer', 'Make it warmer.');
        await writeBoard(root);
        writeFiles(root, { 'index.html': html('Second') });
        say(root, 'warmer', 'Make it warmer.', 'changed', 'A warmer red.');
        await writeBoard(root);
        say(root, 'warmer', 'Make it warmer.\n\nCloser, but softer.');
      },
    );
    When('that note is acted on again', async () => {
      await writeBoard(root);
      writeFiles(root, { 'index.html': html('Third') });
      await writeBoard(root);
    });
    Then('the round they answered is kept, with only the new words on it', () => {
      const rounds = kept(root);
      expect(rounds.map((r) => copy(root, r, 'index.html'))).toEqual(
        ['First', 'Second', 'Third'].map((heading) => html(heading)),
      );
      expect(read(root, 'design/board/review.html')).toContain('"words":"Closer, but softer."');
    });
  });

  Scenario('keeps-an-app-page-s-files-listed-after-it-was-first-shown', ({ Given, When, Then }) => {
    let root: string;
    const app = createServer((_request, response) => {
      response.writeHead(200, { 'content-type': 'text/html' });
      response.end(readFileSync(path.join(root, 'app.html')));
    });
    const settings = (sources?: string[]) =>
      JSON.stringify({
        media: ['web'],
        pages: [
          {
            id: 'home',
            title: 'Home',
            url: `http://127.0.0.1:${(app.address() as AddressInfo).port}/`,
            ...(sources ? { sources } : {}),
          },
        ],
      });
    Given('a note on an app page whose source files are not yet listed', async () => {
      await new Promise<void>((resolve) => app.listen(0, '127.0.0.1', resolve));
      root = makeProject({ 'app.html': html('First') });
      writeFiles(root, { 'design/swash.json': settings() });
      await writeBoard(root);
      writeFiles(root, {
        'design/feedback/shorter.md': note('shorter', 'Make it shorter.').replace(
          '/index.html',
          '/',
        ),
      });
    });
    When('they are listed and the note is acted on', async () => {
      writeFiles(root, { 'design/swash.json': settings(['app.html']) });
      await writeBoard(root);
      writeFiles(root, { 'app.html': html('Second') });
      await writeBoard(root);
      app.closeAllConnections();
      app.close();
    });
    Then('the round they saw holds the files as they were before the change', () => {
      const rounds = kept(root);
      expect(rounds.map((r) => r.n)).toEqual([1, 2]);
      expect(copy(root, rounds[0], 'app.html')).toBe(html('First'));
    });
  });

  Scenario('keeps-accepted-notes', ({ Given, When, Then }) => {
    let root: string;
    Given('a note that led to a new round', async () => {
      root = await thirdRound();
    });
    When('the person accepts it', async () => {
      writeFiles(root, {
        'design/feedback/warmer.md': note(
          'warmer',
          'Make it feel warmer.',
          'accepted',
          'Blue now.',
        ).replace('status: accepted', 'status: accepted\naccepted: 2026-12-23'),
      });
      await writeBoard(root);
    });
    Then('the history still shows its words on the round they were said about', () => {
      expect(kept(root)[1]?.notes.map((n) => n.id)).toEqual(['warmer']);
      expect(read(root, 'design/board/review.html')).toContain('"words":"Make it feel warmer."');
    });
  });

  Scenario('keeps-the-other-pages-rounds-when-shared-files-go-back', ({ Given, When, Then }) => {
    let root: string;
    Given('a home page whose earlier round used styles another page uses too', async () => {
      root = await seen({ 'prices.html': html('Prices', 'home.css') });
      say(root, 'warmer', 'Make it feel warmer.');
      await writeBoard(root);
      // The other page has changed once since it was first shown, with nothing said about it.
      writeFiles(root, { 'home.css': styles('purple') });
      await writeBoard(root);
      writeFiles(root, { 'index.html': html('Second'), 'home.css': styles('orange') });
      await writeBoard(root);
    });
    When('the person says the shared styles go back as well', async () => {
      await goBack(root, 1, 'restore');
      await writeBoard(root);
    });
    Then("the other page's history still holds how it looked", () => {
      expect(read(root, 'home.css')).toBe(styles('red'));
      const prices = (
        JSON.parse(read(root, 'design/history/prices/history.json')) as Kept
      ).rounds.map((r) => read(root, `design/history/prices/files/${r.files['home.css']}`));
      expect(prices).toContain(styles('orange'));
    });
  });

  Scenario('refuses-a-record-that-was-tampered-with', ({ Given, When, Then }) => {
    let root: string;
    let settingsBefore: string;
    const failures: unknown[] = [];
    Given(
      'a round whose copy was altered, and one that names a design file by another spelling',
      async () => {
        root = await thirdRound();
        settingsBefore = read(root, 'design/swash.json');
        const history = JSON.parse(read(root, 'design/history/home/history.json')) as Kept;
        const [first, second] = history.rounds;
        writeFiles(root, { [`design/history/home/files/${first?.files['index.html']}`]: '' });
        if (second) second.files = { './design/swash.json': second.files['index.html'] ?? '' };
        writeFiles(root, { 'design/history/home/history.json': JSON.stringify(history) });
      },
    );
    When('the person asks to go back to each', async () => {
      for (const round of [1, 2])
        failures.push(await goBack(root, round).catch((error: unknown) => error));
    });
    Then('nothing is written', () => {
      expect(failures.map((f) => f instanceof Error)).toEqual([true, true]);
      expect(read(root, 'index.html')).toBe(html('Third'));
      expect(read(root, 'design/swash.json')).toBe(settingsBefore);
    });
  });

  Scenario('says-which-record-is-broken-and-shows-the-rest', ({ Given, When, Then }) => {
    let root: string;
    let result: { problems: { file: string }[] } | Error;
    const broken = '<<<<<<< HEAD';
    Given('a page whose history file cannot be read', async () => {
      root = await seen();
      writeFiles(root, { 'design/history/home/history.json': broken });
    });
    When('the board is written', async () => {
      result = await writeBoard(root).catch((error: unknown) => error as Error);
    });
    Then('the review page is written, the file is named as a problem and is left as it was', () => {
      expect('problems' in result ? result.problems.map((p) => p.file) : result).toContain(
        'design/history/home/history.json',
      );
      expect(read(root, 'design/history/home/history.json')).toBe(broken);
    });
  });

  Scenario('does-not-count-a-page-s-own-source-as-another-page', ({ Given, When, Then }) => {
    let root: string;
    let answer: Awaited<ReturnType<typeof goBack>>;
    Given(
      'app pages whose listed sources are HTML files, one sharing styles with this page',
      async () => {
        // Nothing listens at these addresses: the rounds hold the listed files, without pictures.
        const app = (id: string, title: string, sources: string[]) => ({
          id,
          title,
          url: `http://127.0.0.1:9/${id}`,
          sources,
        });
        root = makeProject({
          'design/swash.json': JSON.stringify({
            media: ['web'],
            pages: [
              app('home', 'Home', ['src/Plans.html', 'src/shared.css']),
              app('prices', 'Prices', ['src/Prices.html']),
            ],
          }),
          'src/Plans.html': html('First'),
          'src/shared.css': styles('red'),
          'src/Prices.html': html('Prices', 'shared.css'),
        });
        await writeBoard(root);
        writeFiles(root, {
          'design/feedback/shorter.md': note('shorter', 'Shorter.').replace('/index.html', '/home'),
        });
        await writeBoard(root);
        writeFiles(root, { 'src/Plans.html': html('Second'), 'src/shared.css': styles('green') });
        await writeBoard(root);
      },
    );
    When('the person goes back on the first page', async () => {
      answer = await goBack(root, 1);
    });
    Then("only the shared file is asked about, under the other page's title", () => {
      expect(answer.restore?.shared).toEqual([{ file: 'src/shared.css', pages: ['Prices'] }]);
    });
  });

  Scenario('has-one-width-switch-for-history', ({ Given, When, Then }) => {
    const opened: Page[] = [];
    Given('the history of a home page open on a laptop and on a phone', async () => {
      const root = await thirdRound();
      for (const size of [
        { width: 1280, height: 800 },
        { width: 390, height: 844 },
      ]) {
        const page = await browser.newPage({ viewport: size });
        await page.goto(pathToFileURL(path.join(root, 'design/board/review.html')).href);
        await page.click('#earlier', { timeout: 3000 });
        opened.push(page);
      }
    });
    When('the person picks the other width at the top', async () => {
      const [laptop, phone] = opened;
      await laptop?.click('header [data-width="390"]', { timeout: 3000 });
      await phone?.click('header [data-width="1280"]', { timeout: 3000 });
    });
    Then('the pictures change to it, and there is no second switch', async () => {
      const [laptop, phone] = opened;
      const shown = (page: Page | undefined) =>
        page!.locator('#versions iframe').first().getAttribute('src');
      expect(await shown(laptop)).toContain('-390.html');
      expect(await shown(phone)).toContain('-1280.html');
      for (const page of opened) {
        expect(await page.getByRole('button', { name: 'Laptop', exact: true }).count()).toBe(1);
        await page.close();
      }
    });
  });
});
