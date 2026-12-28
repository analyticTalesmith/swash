#!/usr/bin/env node
// Usage: node export-publication.mjs <source.html|source.tex> [--out <pdf>] [--fragment <id>] [--browser <path>] [--impose]
// Prints a publication to a PDF at the trim its source sets, and prints one line of JSON:
// { pdf, pages, trim: { width, height }, engine } with the trim in inches and the engine "browser" or the TeX
// program that built it. An HTML source (print CSS: @page size and margins) is printed by the browser the plugin
// already finds, as export-deck.mjs does. A .tex source is built with a TeX engine found on the PATH (latexmk
// first, else xelatex, lualatex or pdflatex); TeX is never required, so with none the script stops, says what to
// install and offers the HTML route. An index style the source names through imakeidx (`options=-s <style>`) is
// passed to the indexer, which latexmk would otherwise run without it. The PDF goes beside the source unless --out says otherwise, and is replaced
// only when a build succeeds, so a failed one leaves the last good PDF as it was. --impose, on the TeX route only,
// also writes <name>-booklet.pdf: the pages folded into one signature, two to a landscape sheet side, for a
// printer that prints both sides. --fragment prints an HTML source as it stands at that #address: a box's cuts and folds
// shown over its art, from the page that hides them. Nothing is sent anywhere; the source is never changed.

import { execFile } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { printToPdf } from './lib/browser-pdf.mjs';
import { isFile } from './lib/is-file.mjs';

const run = promisify(execFile);
// A TeX build can be slow, and a run that waits on a prompt (a missing package) would never end.
const BUILD_LIMIT_MS = 120_000;
const ENGINES = ['latexmk', 'xelatex', 'lualatex', 'pdflatex'];

/** The full path of a program on the PATH, or undefined. */
export function findOnPath(name, env = process.env) {
  const extensions = process.platform === 'win32' ? ['.exe', ''] : [''];
  for (const dir of (env.PATH ?? env.Path ?? '').split(path.delimiter).filter(Boolean))
    for (const extension of extensions) {
      const candidate = path.join(dir, name + extension);
      if (existsSync(candidate)) return candidate;
    }
  return undefined;
}

/** The first TeX program found, as { name, file }, or undefined. */
export function findEngine(env = process.env) {
  for (const name of ENGINES) {
    const file = findOnPath(name, env);
    if (file) return { name, file };
  }
  return undefined;
}

/** The page sizes of a PDF in points, one per page, from its page boxes. */
export function pageSizes(pdf) {
  return [
    ...readFileSync(pdf, 'latin1').matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g),
  ].map((box) => ({ width: Number(box[1]), height: Number(box[2]) }));
}

/** The page sizes of a PDF; throws when none can be read, so a build is never reported with no pages. */
function readPages(pdf) {
  const sizes = pageSizes(pdf);
  if (!sizes.length)
    throw new Error(`Could not read the pages of ${pdf}: it has no page boxes in plain text.`);
  return sizes;
}

/** A page's size in inches, to two places: a PDF point is 1/72 in. */
export const inches = ({ width, height }) => ({
  width: Math.round((width / 72) * 100) / 100,
  height: Math.round((height / 72) * 100) / 100,
});

/** The program a source asks for in a `% !TEX program = xelatex` line, else pdflatex. */
export function requestedProgram(tex) {
  return /^%\s*!TEX\s+program\s*=\s*(pdflatex|xelatex|lualatex)\s*$/im.exec(tex)?.[1] ?? 'pdflatex';
}

/**
 * The index style a source asks makeindex for through imakeidx, `\\makeindex[options=-s course.ist]`, or undefined.
 * latexmk runs makeindex itself and passes no style, so the export hands this one on.
 */
export function indexStyle(tex) {
  // A commented-out line is not read, and -s counts only as an option of its own, not inside a word ("key-subjects").
  const live = tex.replace(/(^|[^\\])%.*$/gm, '$1');
  return /\\makeindex\s*\[[^\]]*?(?:^|[\s{=,])-s\s*([^\s,\]}]+)/.exec(live)?.[1];
}

// TeX breaks every line it writes to its log and terminal at this many characters (max_print_line), so a long
// "file:line: message" arrives in pieces.
const TEX_LINE = 79;

/** TeX's output with each line it broke at its line length joined back to the next. */
export function unwrapTexLines(text) {
  const lines = text.split(/\r?\n/);
  const joined = [];
  let carry = '';
  for (const line of lines) {
    if (line.length === TEX_LINE) carry += line;
    else {
      joined.push(carry + line);
      carry = '';
    }
  }
  if (carry) joined.push(carry);
  return joined.join('\n');
}

/** The first error of a TeX run, "book.tex line 6: Undefined control sequence.", from its log or its output. */
export function firstTexError(output) {
  const text = unwrapTexLines(output);
  // With -file-line-error the engine writes "./book.tex:6: Undefined control sequence.", or the file's full path.
  const located = /^(.+?):(\d+): (.+)$/m.exec(text);
  if (located) return `${path.basename(located[1])} line ${located[2]}: ${located[3].trim()}`;
  const bang = /^! (.+)$/m.exec(text);
  return bang ? bang[1].trim() : undefined;
}

const NO_TEX =
  'This source is LaTeX and no TeX engine is on the PATH. Install TeX Live (any system), MiKTeX (Windows) or MacTeX (macOS) to build it, or write the publication as HTML with print CSS instead: the HTML route prints with the browser you already have.';

/** Runs one TeX tool in `cwd`; on failure throws the engine's first error, else the tail of what it said. */
async function runTex(tool, args, cwd, logFile) {
  try {
    await run(tool, args, { cwd, timeout: BUILD_LIMIT_MS, maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    if (error.killed)
      throw new Error(
        `The TeX build ran longer than ${BUILD_LIMIT_MS / 1000} seconds and was stopped.`,
      );
    const log = logFile && existsSync(logFile) ? readFileSync(logFile, 'latin1') : '';
    const said = `${error.stdout ?? ''}\n${error.stderr ?? ''}`;
    throw new Error(
      `The LaTeX build failed: ${firstTexError(log) ?? firstTexError(said) ?? said.trim().split('\n').slice(-5).join('\n')}`,
    );
  }
}

/** Builds the source's PDF in `work`, run from the source's folder so its figures and files are found. */
async function buildTex(engine, source, work) {
  const base = path.basename(source, path.extname(source));
  const flags = ['-interaction=nonstopmode', '-file-line-error', '-halt-on-error'];
  const cwd = path.dirname(source);
  const log = path.join(work, `${base}.log`);
  const tex = readFileSync(source, 'utf8');
  // makeindex runs in the build folder, so a style beside the source is named by its full path.
  const named = indexStyle(tex);
  const style = named && existsSync(path.resolve(cwd, named)) ? path.resolve(cwd, named) : named;
  if (engine.name === 'latexmk') {
    const mode = { pdflatex: '-pdf', xelatex: '-xelatex', lualatex: '-lualatex' }[
      requestedProgram(tex)
    ];
    const indexer = style
      ? ['-e', `$makeindex = q{makeindex -s "${style.replaceAll('\\', '/')}" %O -o %D %S}`]
      : [];
    await runTex(
      engine.file,
      [mode, ...indexer, ...flags, `-outdir=${work}`, path.basename(source)],
      cwd,
      log,
    );
    return engine.name;
  }
  // Without latexmk: the engine, the index, then the engine twice for contents and references.
  const args = [...flags, `-output-directory=${work}`, path.basename(source)];
  await runTex(engine.file, args, cwd, log);
  const makeindex = findOnPath('makeindex');
  if (makeindex && existsSync(path.join(work, `${base}.idx`)))
    await runTex(
      makeindex,
      [...(style ? ['-s', style] : []), `${base}.idx`],
      work,
      path.join(work, `${base}.ilg`),
    );
  await runTex(engine.file, args, cwd, log);
  await runTex(engine.file, args, cwd, log);
  return engine.name;
}

/** Folds a built PDF into one signature of landscape sheets with pdfpages, and returns the file made. */
async function impose(engine, pdf, work) {
  const [first, ...rest] = pageSizes(pdf);
  const pages = rest.length + 1;
  const sheet = Math.ceil(pages / 4) * 4;
  copyFileSync(pdf, path.join(work, 'built.pdf'));
  writeFileSync(
    path.join(work, 'booklet.tex'),
    `\\documentclass{article}\n\\usepackage[paperwidth=${first.width * 2}bp,paperheight=${first.height}bp,margin=0pt]{geometry}\n\\usepackage{pdfpages}\n\\begin{document}\n\\includepdf[pages=-,signature=${sheet}]{built.pdf}\n\\end{document}\n`,
  );
  const tool =
    engine.name === 'latexmk'
      ? [
          engine.file,
          ['-pdf', '-interaction=nonstopmode', '-file-line-error', '-halt-on-error', 'booklet.tex'],
        ]
      : [
          engine.file,
          ['-interaction=nonstopmode', '-file-line-error', '-halt-on-error', 'booklet.tex'],
        ];
  await runTex(tool[0], tool[1], work, path.join(work, 'booklet.log'));
  return path.join(work, 'booklet.pdf');
}

/** Moves a finished file into place beside its target under a temporary name first, so it replaces whole. */
function place(from, to) {
  const part = `${to}.part`;
  copyFileSync(from, part);
  renameSync(part, to);
}

async function main(argv) {
  const args = {};
  const files = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--impose') args.impose = true;
    else if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[++i];
    else files.push(argv[i]);
  }
  const source = files[0] && path.resolve(files[0]);
  const extension = source && path.extname(source).toLowerCase();
  if (!source || !['.html', '.htm', '.tex'].includes(extension))
    throw new Error(
      'Usage: export-publication.mjs <source.html|source.tex> [--out <pdf>] [--fragment <id>] [--browser <path>] [--impose]',
    );
  if (!isFile(source)) throw new Error(`No such file: ${source}`);
  const pdf = path.resolve(args.out ?? source.replace(/\.[^.]+$/, '.pdf'));
  mkdirSync(path.dirname(pdf), { recursive: true });

  if (extension === '.tex') {
    const engine = findEngine();
    if (!engine) throw new Error(NO_TEX);
    const work = mkdtempSync(path.join(tmpdir(), 'swash-tex-'));
    try {
      const name = await buildTex(engine, source, work);
      const built = path.join(work, `${path.basename(source, extension)}.pdf`);
      const sizes = readPages(built);
      const report = { pdf, pages: sizes.length, trim: inches(sizes[0]), engine: name };
      // Both files are made before either replaces an earlier one.
      const booklet = args.impose ? await impose(engine, built, work) : undefined;
      place(built, pdf);
      if (booklet) {
        report.booklet = pdf.replace(/\.pdf$/i, '-booklet.pdf');
        place(booklet, report.booklet);
      }
      console.log(JSON.stringify(report));
    } finally {
      rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    return;
  }

  if (args.impose)
    throw new Error(
      "Imposition is offered on the LaTeX route only. Print the PDF and use the printer's booklet setting, or write the publication in LaTeX.",
    );
  const { marginBoxes } = await printToPdf(source, pdf, {
    browser: args.browser,
    fragment: args.fragment,
  });
  if (!marginBoxes && /@(?:top|bottom|left|right)-[a-z-]+\s*\{/.test(readFileSync(source, 'utf8')))
    console.error(
      'This browser does not support @page margin boxes, so the running heads and page numbers the source asks for are not in the PDF.',
    );
  const sizes = readPages(pdf);
  console.log(
    JSON.stringify({ pdf, pages: sizes.length, trim: inches(sizes[0]), engine: 'browser' }),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
