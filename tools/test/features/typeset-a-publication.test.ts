import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { afterAll, beforeAll, expect, vi } from 'vitest';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findBrowser } from '../../../plugin/scripts/lib/browser-pdf.mjs';

const REPO = path.resolve(import.meta.dirname, '../../..');
const feature = await loadFeature(path.join(REPO, 'specs/features/typeset-a-publication.feature'));
const EXPORT = path.join(REPO, 'plugin/scripts/export-publication.mjs');
const FIXTURES = path.join(REPO, 'plugin/test/fixtures/publication');
const FIGURE = path.join(REPO, 'plugin/scripts/figure-pdf.mjs');
const PAGES = path.join(REPO, 'plugin/scripts/pdf-pages.mjs');

/** Whether a program of this name is on the PATH, found the way the export finds a TeX engine. */
function onPath(name: string): boolean {
  const extensions = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  return (process.env.PATH ?? process.env.Path ?? '')
    .split(path.delimiter)
    .some((dir) => dir && extensions.some((ext) => existsSync(path.join(dir, name + ext))));
}
const HAS_TEX = ['latexmk', 'pdflatex', 'xelatex', 'lualatex'].some(onPath);
// A machine without TeX skips the scenarios that build with it, as export-image's tests do without a browser.
const withTex = HAS_TEX ? undefined : 'no TeX engine on the PATH';
if (withTex) console.warn(`typeset-a-publication: TeX scenarios skipped, ${withTex}`);

/** The browser the plugin finds, or undefined: a machine without one skips the scenarios that draw. */
function installedBrowser(): string | undefined {
  try {
    return findBrowser();
  } catch {
    return undefined;
  }
}
const withBrowser = installedBrowser() ? undefined : 'no Chrome or Edge in a usual place';
const HAS_RENDERER = ['pdftoppm', 'mutool'].some(onPath);
const withPages = withBrowser ?? (HAS_RENDERER ? undefined : 'no pdftoppm or mutool on the PATH');
if (withPages)
  console.warn(`typeset-a-publication: page and figure scenarios may skip, ${withPages}`);

let scratch: string;
beforeAll(() => {
  scratch = mkdtempSync(path.join(os.tmpdir(), 'swash-publication-'));
});
afterAll(() => {
  if (scratch) rmSync(scratch, { recursive: true, force: true });
});

/** A folder of its own holding the given fixture files (or text), so each run's output is its alone. */
function folder(name: string, files: Record<string, string>): string {
  const dir = path.join(scratch, name);
  mkdirSync(dir, { recursive: true });
  for (const [file, content] of Object.entries(files)) writeFileSync(path.join(dir, file), content);
  return dir;
}

/** Runs a plugin script with the same Node as the tests; `env` replaces variables of the environment. */
function runScript(script: string, args: string[], env: Record<string, string> = {}) {
  const run = spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    env: { ...process.env, ...env },
    timeout: 120_000,
  });
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
}
const exportPublication = (args: string[], env: Record<string, string> = {}) =>
  runScript(EXPORT, args, env);

/** The text of a PDF as pdftotext reads it, or undefined when pdftotext is not installed. */
function pdfText(pdf: string): string | undefined {
  if (!onPath('pdftotext')) return undefined;
  return spawnSync('pdftotext', [pdf, '-'], { encoding: 'utf8' }).stdout;
}

/** PNG width and height, read from the IHDR chunk. */
function pngSize(file: string) {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** The width and height in points of every page of a PDF, from its page boxes. */
function pageBoxes(pdf: string): { width: number; height: number }[] {
  const text = readFileSync(pdf, 'latin1');
  return [...text.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)].map((m) => ({
    width: Number(m[1]),
    height: Number(m[2]),
  }));
}

const LATEX = String.raw`\documentclass[10pt]{book}
\usepackage[paperwidth=6in,paperheight=9in]{geometry}
\usepackage{microtype}
\usepackage{makeidx}\makeindex
\begin{document}
A short book that names its term\index{term}.
\printindex
\end{document}
`;

// A real TeX build (two passes, plus imposition) takes several seconds and more under the full suite's load,
// so this file's steps get a limit that fits a real build; no assertion changes. Seen 2026-12-19: the imposition
// step timed out at the 5 s default in two full runs and passed alone.
vi.setConfig({ testTimeout: 60_000 });

describeFeature(
  feature,
  ({ Scenario }) => {
    Scenario('prints-a-publication-to-pdf-at-its-trim', ({ Given, When, Then }) => {
      let dir = '';
      let before = '';
      let run: ReturnType<typeof exportPublication>;
      Given('an HTML publication whose print CSS sets a 6 × 9 in page', () => {
        dir = folder('html-trim', {});
        copyFileSync(path.join(FIXTURES, 'guide.html'), path.join(dir, 'guide.html'));
        before = readFileSync(path.join(dir, 'guide.html'), 'utf8');
      });
      When('Claude runs the publication export', () => {
        run = exportPublication([path.join(dir, 'guide.html')]);
      });
      Then(
        "a PDF is written beside it with every page at 6 × 9 in, the export prints the PDF's path and page count, and the HTML is unchanged",
        () => {
          expect(run.stderr).toBe('');
          expect(run.status).toBe(0);
          const report = JSON.parse(run.stdout);
          const pdf = path.join(dir, 'guide.pdf');
          expect(path.resolve(report.pdf)).toBe(pdf);
          expect(existsSync(pdf)).toBe(true);
          // Three chapters, each opening a page: the print CSS was applied.
          expect(report.pages).toBe(3);
          expect(report.trim).toEqual({ width: 6, height: 9 });
          expect(report.engine).toBe('browser');
          const boxes = pageBoxes(pdf);
          expect(boxes).toHaveLength(3);
          for (const box of boxes) expect(box).toEqual({ width: 432, height: 648 });
          expect(readFileSync(path.join(dir, 'guide.html'), 'utf8')).toBe(before);
          // An output folder that does not exist yet is made.
          const nested = exportPublication([
            path.join(dir, 'guide.html'),
            '--out',
            path.join(dir, 'export', 'guide.pdf'),
          ]);
          expect(nested.status).toBe(0);
          expect(existsSync(path.join(dir, 'export', 'guide.pdf'))).toBe(true);
        },
      );
    });

    (withTex ? Scenario.skip : Scenario)(
      'typesets-with-latex-when-tex-is-installed',
      ({ Given, When, Then }) => {
        let dir = '';
        let run: ReturnType<typeof exportPublication>;
        Given('a publication source in LaTeX and a TeX engine on the PATH', () => {
          dir = folder('tex-build', { 'book.tex': LATEX });
        });
        When('Claude runs the publication export', () => {
          run = exportPublication([path.join(dir, 'book.tex')]);
        });
        Then(
          "the engine builds the PDF, including its index, and the export prints the PDF's path and page count",
          () => {
            expect(run.stderr).not.toMatch(/error/i);
            expect(run.status).toBe(0);
            const report = JSON.parse(run.stdout);
            const pdf = path.join(dir, 'book.pdf');
            expect(path.resolve(report.pdf)).toBe(pdf);
            expect(existsSync(pdf)).toBe(true);
            // One page of text and one of index: the index pass ran (without it the book is one page).
            expect(report.pages).toBe(2);
            expect(report.engine).toMatch(/^(latexmk|pdflatex|xelatex|lualatex)$/);
            expect(report.trim).toEqual({ width: 6, height: 9 });
            // The build's own files stay out of the folder.
            expect(readdirSync(dir).sort()).toEqual(['book.pdf', 'book.tex']);
          },
        );
      },
    );

    Scenario('says-when-latex-is-asked-for-without-tex', ({ Given, When, Then }) => {
      let dir = '';
      let run: ReturnType<typeof exportPublication>;
      Given('a publication source in LaTeX and no TeX engine on the PATH', () => {
        dir = folder('no-tex', { 'book.tex': LATEX });
      });
      When('Claude runs the publication export', () => {
        // A PATH with nothing on it; Node itself is started by its full path.
        const empty = folder('no-tex-path', {});
        run = exportPublication([path.join(dir, 'book.tex')], { PATH: empty, Path: empty });
      });
      Then(
        'it stops with a message that names what to install, offers the HTML route, and writes no PDF',
        () => {
          expect(run.status).toBe(1);
          expect(run.stdout).toBe('');
          expect(run.stderr).toMatch(/TeX Live|MiKTeX|MacTeX/);
          expect(run.stderr).toMatch(/HTML/);
          expect(readdirSync(dir)).toEqual(['book.tex']);
        },
      );
    });

    (withTex ? Scenario.skip : Scenario)(
      'reports-a-latex-build-that-fails',
      ({ Given, When, Then }) => {
        let dir = '';
        let lastGood = '';
        let run: ReturnType<typeof exportPublication>;
        Given('a LaTeX source with an error', () => {
          const broken = LATEX.replace('A short book', '\\notacommand A short book');
          dir = folder('tex-fails', { 'book.tex': broken, 'book.pdf': 'the last good pdf' });
          lastGood = readFileSync(path.join(dir, 'book.pdf'), 'utf8');
        });
        When('Claude runs the publication export', () => {
          run = exportPublication([path.join(dir, 'book.tex')]);
        });
        Then(
          "it stops with the engine's first error and its line, and leaves no half-written PDF in place of the last good one",
          () => {
            expect(run.status).toBe(1);
            expect(run.stdout).toBe('');
            expect(run.stderr).toMatch(/Undefined control sequence/);
            // The error is on line 6 of the source above.
            expect(run.stderr).toMatch(/line 6\b/);
            expect(readFileSync(path.join(dir, 'book.pdf'), 'utf8')).toBe(lastGood);
            expect(readdirSync(dir).sort()).toEqual(['book.pdf', 'book.tex']);
          },
        );
      },
    );

    (withTex ? Scenario.skip : Scenario)(
      'imposes-a-booklet-on-the-latex-route',
      ({ Given, When, Then }) => {
        let dir = '';
        let run: ReturnType<typeof exportPublication>;
        Given('a publication source in LaTeX and a TeX engine on the PATH', () => {
          dir = folder('tex-impose', { 'book.tex': LATEX });
        });
        When('Claude runs the publication export asking for imposition', () => {
          run = exportPublication([path.join(dir, 'book.tex'), '--impose']);
        });
        Then(
          "a booklet PDF is written beside the PDF, its sheets landscape at twice the trim's width",
          () => {
            expect(run.status).toBe(0);
            const report = JSON.parse(run.stdout);
            expect(path.resolve(report.booklet)).toBe(path.join(dir, 'book-booklet.pdf'));
            // Two pages fold into one signature of four: two sheet sides, each a 12 × 9 in landscape page.
            const boxes = pageBoxes(report.booklet);
            expect(boxes).toHaveLength(2);
            for (const box of boxes) expect(box).toEqual({ width: 864, height: 648 });
            expect(readdirSync(dir).sort()).toEqual(['book-booklet.pdf', 'book.pdf', 'book.tex']);
          },
        );
      },
    );

    Scenario('offers-imposition-on-the-latex-route-only', ({ Given, When, Then }) => {
      let dir = '';
      let run: ReturnType<typeof exportPublication>;
      Given('an HTML publication whose print CSS sets a 6 × 9 in page', () => {
        dir = folder('html-impose', {});
        copyFileSync(path.join(FIXTURES, 'guide.html'), path.join(dir, 'guide.html'));
      });
      When('Claude runs the publication export asking for imposition', () => {
        run = exportPublication([path.join(dir, 'guide.html'), '--impose']);
      });
      Then(
        'it stops saying imposition is offered on the LaTeX route only, and writes no PDF',
        () => {
          expect(run.status).toBe(1);
          expect(run.stderr).toMatch(/LaTeX route only/);
          expect(readdirSync(dir)).toEqual(['guide.html']);
        },
      );
    });
    (withBrowser ? Scenario.skip : Scenario)(
      'turns-an-svg-figure-into-a-pdf-for-a-latex-build',
      ({ Given, When, Then }) => {
        let dir = '';
        let before = '';
        let run: ReturnType<typeof runScript>;
        Given('an SVG figure and a browser on the machine', () => {
          dir = folder('figure', {});
          copyFileSync(path.join(FIXTURES, 'figure.svg'), path.join(dir, 'figure.svg'));
          before = readFileSync(path.join(dir, 'figure.svg'), 'utf8');
        });
        When('the figure step runs', () => {
          run = runScript(FIGURE, [path.join(dir, 'figure.svg')]);
        });
        Then('a vector PDF of the figure is written beside it with the same size and text', () => {
          expect(run.stderr).toBe('');
          expect(run.status).toBe(0);
          const pdf = path.join(dir, 'figure.pdf');
          const report = JSON.parse(run.stdout);
          expect(path.resolve(report.pdf)).toBe(pdf);
          expect(report).toMatchObject({ width: 360, height: 200 });
          // One page at the SVG's size: 360 × 200 CSS pixels are 270 × 150 points.
          const boxes = pageBoxes(pdf);
          expect(boxes).toHaveLength(1);
          expect(boxes[0]!.width).toBeCloseTo(270, 0);
          expect(boxes[0]!.height).toBeCloseTo(150, 0);
          // Vector: the words are set as text in a font, and nothing was drawn as a picture.
          const bytes = readFileSync(pdf, 'latin1');
          expect(bytes).toMatch(/\/Font\b/);
          expect(bytes).not.toMatch(/\/Subtype\s*\/Image/);
          const text = pdfText(pdf);
          if (text !== undefined) {
            expect(text).toContain('Reading order');
            expect(text).toContain('Second look');
          }
          expect(readFileSync(path.join(dir, 'figure.svg'), 'utf8')).toBe(before);
          expect(readdirSync(dir).sort()).toEqual(['figure.pdf', 'figure.svg']);
        });
      },
    );

    (withTex ? Scenario.skip : Scenario)(
      'names-a-wrapped-tex-error-and-its-line',
      ({ Given, When, Then }) => {
        let dir = '';
        let run: ReturnType<typeof runScript>;
        // A file name longer than a TeX log line (79 characters), so wherever the folder's path ends, the
        // engine breaks the "file:line: message" line inside the name or its line number.
        const NAME =
          'lesson-three-where-the-eye-goes-a-table-of-the-reading-order-by-size-weight-and-place';
        Given(
          "a TeX build whose engine wraps its first error's file and line across two lines",
          () => {
            dir = folder('tex-wrapped', {
              'book.tex': LATEX.replace('A short book', `\\input{${NAME}}A short book`),
              [`${NAME}.tex`]: 'A table.\n\\notacommand\n',
              'book.pdf': 'the last good pdf',
            });
          },
        );
        When('the publication export runs', () => {
          run = exportPublication([path.join(dir, 'book.tex')]);
        });
        Then('it reports that error and its line, and leaves the last good PDF in place', () => {
          expect(run.status).toBe(1);
          expect(run.stdout).toBe('');
          expect(run.stderr).toContain(`${NAME}.tex line 2: Undefined control sequence.`);
          expect(readFileSync(path.join(dir, 'book.pdf'), 'utf8')).toBe('the last good pdf');
        });
      },
    );

    (withPages ? Scenario.skip : Scenario)(
      'renders-a-publications-pages-to-look-at',
      ({ Given, When, Then }) => {
        let dir = '';
        let run: ReturnType<typeof runScript>;
        Given('an exported publication PDF and a page renderer on the machine', () => {
          dir = folder('pages', {});
          copyFileSync(path.join(FIXTURES, 'guide.html'), path.join(dir, 'guide.html'));
          expect(exportPublication([path.join(dir, 'guide.html')]).status).toBe(0);
        });
        When('the page step runs', () => {
          run = runScript(PAGES, [path.join(dir, 'guide.pdf')]);
        });
        Then('it writes one PNG per page and a row of thumbnails, and prints their paths', () => {
          expect(run.status).toBe(0);
          const report = JSON.parse(run.stdout);
          const out = path.join(dir, 'guide-pages');
          expect(report.pages.map((page: string) => path.resolve(page))).toEqual([
            path.join(out, 'page-01.png'),
            path.join(out, 'page-02.png'),
            path.join(out, 'page-03.png'),
          ]);
          // Each page is a 6 × 9 in page drawn upright, and the sheet is a row wider than it is tall.
          for (const page of report.pages) {
            const { width, height } = pngSize(page);
            expect(height / width).toBeCloseTo(1.5, 1);
          }
          expect(path.resolve(report.sheet)).toBe(path.join(out, 'sheet.png'));
          const sheet = pngSize(report.sheet);
          expect(sheet.width).toBeGreaterThan(sheet.height);
          expect(readdirSync(out).sort()).toEqual([
            'page-01.png',
            'page-02.png',
            'page-03.png',
            'sheet.png',
          ]);
        });
      },
    );

    Scenario('says-what-to-install-when-no-page-renderer-is-found', ({ Given, When, Then }) => {
      let dir = '';
      let run: ReturnType<typeof runScript>;
      Given('an exported publication PDF and no page renderer on the machine', () => {
        dir = folder('no-renderer', { 'guide.pdf': '%PDF-1.4 a stand-in for an exported PDF' });
      });
      When('the page step runs', () => {
        // A PATH with nothing on it; Node itself is started by its full path.
        const empty = folder('no-renderer-path', {});
        run = runScript(PAGES, [path.join(dir, 'guide.pdf')], { PATH: empty, Path: empty });
      });
      Then('it names what to install and exits without writing anything', () => {
        expect(run.status).toBe(1);
        expect(run.stdout).toBe('');
        expect(run.stderr).toMatch(/pdftoppm/);
        expect(run.stderr).toMatch(/Poppler|TeX Live|MiKTeX/);
        expect(readdirSync(dir)).toEqual(['guide.pdf']);
      });
    });
  },
  // The acceptance scenarios are the owner's read of samples, not asserted here.
  { excludeTags: ['acceptance'] },
);
