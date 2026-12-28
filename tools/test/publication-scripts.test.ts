// The publication scripts' parts that no scenario pins: reading an index style from a source and passing it to
// the indexer, and the look step's page when it is given the work's fonts.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findEngine, indexStyle } from '../../plugin/scripts/export-publication.mjs';
// @ts-expect-error As above.
import { figurePage } from '../../plugin/scripts/figure-pdf.mjs';
// @ts-expect-error As above.
import { lookPage } from '../../plugin/scripts/look.mjs';

const REPO = path.resolve(import.meta.dirname, '../..');
const EXPORT = path.join(REPO, 'plugin/scripts/export-publication.mjs');
const HERO = path.join(REPO, 'plugin/test/fixtures/look/hero.svg');

const scratch: string[] = [];
const folder = () => {
  const made = mkdtempSync(path.join(tmpdir(), 'swash-publication-scripts-'));
  scratch.push(made);
  return made;
};
afterAll(() => {
  for (const made of scratch) rmSync(made, { recursive: true, force: true });
});

describe('indexStyle', () => {
  it('reads the style imakeidx passes to makeindex', () => {
    expect(indexStyle(String.raw`\makeindex[options=-s course.ist]`)).toBe('course.ist');
    expect(
      indexStyle(String.raw`\makeindex[intoc, options={-c -s styles/course}, columns=2]`),
    ).toBe('styles/course');
  });
  it('finds none when the source names no style', () => {
    expect(indexStyle(String.raw`\makeindex[intoc=false,columns=3]`)).toBeUndefined();
    expect(
      indexStyle(String.raw`\makeindex[name=key-subjects,title=Key subjects]`),
    ).toBeUndefined();
    expect(indexStyle('% \\makeindex[options=-s old.ist]\n\\makeindex')).toBeUndefined();
    expect(indexStyle(String.raw`\usepackage{makeidx}\makeindex`)).toBeUndefined();
  });
});

describe('the export passes an index style to the indexer', () => {
  // A style whose preamble adds a page before the index's entries, so the page count shows it was used.
  const STYLE = 'preamble "\\\\begin{theindex}\\n\\\\clearpage\\\\mbox{}\\\\clearpage\\n"\n';
  const source = (options: string) => String.raw`\documentclass[10pt]{book}
\usepackage[paperwidth=6in,paperheight=9in]{geometry}
\usepackage{imakeidx}
\makeindex${options}
\begin{document}
A short book that names its term\index{term}.
\printindex
\end{document}
`;
  const pages = (options: string) => {
    const dir = folder();
    writeFileSync(path.join(dir, 'course.ist'), STYLE);
    writeFileSync(path.join(dir, 'book.tex'), source(options));
    const run = spawnSync(process.execPath, [EXPORT, path.join(dir, 'book.tex')], {
      encoding: 'utf8',
      timeout: 120_000,
    });
    expect(run.stderr).not.toMatch(/failed/i);
    return JSON.parse(run.stdout).pages as number;
  };

  it.skipIf(!findEngine())(
    'builds the index with the style the source names',
    () => {
      expect(pages('[options=-s course.ist]')).toBe(pages('') + 1);
    },
    60_000,
  );
});

describe('lookPage', () => {
  it('draws through <img> when no fonts are given', () => {
    const page = lookPage(HERO, [{ label: 'thumb', width: 96, height: 54 }]);
    expect(page).toMatch(/<img src="file:/);
    expect(page).not.toMatch(/<link/);
  });
  it("sets the picture inline at each size, under the work's fonts, when a stylesheet is given", () => {
    const fonts = path.join(folder(), 'fonts.css');
    writeFileSync(fonts, "@font-face{font-family:'Work Serif';src:url('serif.otf')}");
    const page = lookPage(
      HERO,
      [
        { label: 'desktop', width: 1440, height: 810 },
        { label: 'thumb', width: 96, height: 54 },
      ],
      fonts,
    );
    expect(page).toContain('<link rel="stylesheet" href="file:');
    expect(page).toContain(encodeURI(path.basename(fonts)));
    expect(page).not.toMatch(/<img/);
    expect(page.match(/<svg width="1440" height="810"/g)).toHaveLength(1);
    expect(page.match(/<svg width="96" height="54"/g)).toHaveLength(1);
  });
});

describe('figurePage', () => {
  it("resolves the figure's relative links from the figure's own folder", () => {
    const figure = path.join(folder(), 'figures', 'step.svg');
    const page = figurePage(figure, '<svg width="10" height="10"><image href="shot.png"/></svg>', {
      width: 10,
      height: 10,
    });
    expect(page).toContain(`<base href="${pathToFileURL(path.dirname(figure)).href}/">`);
  });
});
