// Originality check (ADR 0012): refuses a library entry that shares a long run of wording with one of its
// registered sources, quotes a source whose licence forbids it, or has fewer than two sources. It works on
// texts, not files, so the rules can be tested without a file system or a network; the caller reads the
// entries, the registers and the cached source copies.

import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { htmlToText } from './fetch.mjs';

/** Refuse a run of this many consecutive words shared with a source (a starting threshold). */
export const RUN = 8;
/** ADR 0012: a quote is short when it is under this many words. */
export const QUOTE_LIMIT = 15;
/** How many shared words a refusal shows, so the report never prints a source's text at length. */
const SHOWN = 4;

// Function words: a shared run made only of these is ordinary English, not someone's wording.
const COMMON = new Set(
  `a about after all also an and any are as at be because been before being but by can could do does each for
  from had has have how i if in into is it its just may more most must no not of on one only or other our out
  over same should so some such than that the their them then there these they this those through to too up
  us very was we were what when where which while who will with would you your`.split(/\s+/),
);

// The register's format, one file per entry. Search reads only id, title and url (packages/knowledge/src/corpus.ts).
const Source = z.object({
  // The id names the cached copy, `.cache/sources/<id>.txt`, so it must be safe as a file name.
  id: z.string().regex(/^[a-z0-9][a-z0-9._-]*$/, 'lowercase letters, digits, ".", "_" or "-"'),
  url: z.url(),
  title: z.string().min(1),
  licence: z.enum(['quote', 'facts-only']),
  read: z.iso.date(),
  informed: z.string().min(1),
});
const Register = z.object({ sources: z.array(Source) });

// A folder register (`sources.yaml`) covers every prose file below it. It lists the sources the folder was written
// from, or says `own: true`: our own work, drawn from no outside source. `extensions` opts in file types beyond
// PROSE, for a folder whose guidance lives in data or rules files (`.ts`, `.yaml`, `.feature`).
const FolderRegister = z
  .object({
    own: z.literal(true).optional(),
    extensions: z
      .array(z.string().regex(/^\.[a-z0-9]+$/, 'a file extension such as ".ts"'))
      .default([]),
    sources: z.array(Source).default([]),
  })
  .refine((r) => r.own || r.sources.length > 0, 'list at least one source, or say own: true')
  // Own work is never compared, so sources listed beside it would silently go unchecked.
  .refine((r) => !(r.own && r.sources.length > 0), 'say own: true or list sources, not both');

/** Parses a register's YAML text. Returns `{ sources }` or `{ error }`. */
export function parseRegister(text) {
  return parseWith(Register, text);
}

/** Parses a folder register's YAML text. Returns `{ own, sources }` or `{ error }`. */
export function parseFolderRegister(text) {
  return parseWith(FolderRegister, text);
}

function parseWith(schema, text) {
  let data;
  try {
    data = parseYaml(text);
  } catch (error) {
    return { error: `not valid YAML: ${error.message.split('\n')[0]}` };
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    return {
      error: parsed.error.issues
        .map((i) => `${i.path.join('.') || '(top)'}: ${i.message}`)
        .join('; '),
    };
  return parsed.data;
}

const normalise = (word) =>
  word.normalize('NFKD').replace(/\p{M}/gu, '').replace(/’/g, "'").toLowerCase();

/**
 * Words of a text, lowercased without accents or punctuation, each with its 1-based line and its column in
 * that line of the original text.
 */
export function words(text) {
  const out = [];
  text.split(/\r?\n/).forEach((line, i) => {
    for (const m of line.matchAll(/[\p{L}\p{N}\p{M}]+(?:['’][\p{L}\p{N}\p{M}]+)*/gu))
      out.push({ word: normalise(m[0]), line: i + 1, index: m.index });
  });
  return out;
}

const gram = (ws, i) =>
  ws
    .slice(i, i + RUN)
    .map((w) => w.word)
    .join(' ');

/** Every RUN-word window of a source, for lookup. */
function grams(text) {
  const ws = words(text);
  const set = new Set();
  for (let i = 0; i + RUN <= ws.length; i++) set.add(gram(ws, i));
  return set;
}

/**
 * Runs of RUN or more consecutive entry words that also appear, in order, in the source. Words inside a quote
 * credited to this source (`quotes` is its id) never match it; they still match every other source. A run
 * made only of common words is ignored.
 */
function sharedRuns(entryWords, sourceGrams, sourceId) {
  const hit = (i) =>
    i + RUN <= entryWords.length &&
    !entryWords.slice(i, i + RUN).some((w) => w.quotes === sourceId) &&
    sourceGrams.has(gram(entryWords, i));
  const runs = [];
  for (let i = 0; i < entryWords.length; i++) {
    if (!hit(i)) continue;
    let j = i;
    while (hit(j + 1)) j++;
    const run = entryWords.slice(i, j + RUN);
    if (!run.every((w) => COMMON.has(w.word))) runs.push(run);
    i = j + RUN - 1;
  }
  return runs;
}

// A quote: text in straight or curly double quotes on one line, followed by a source id, optionally in
// brackets or after a dash: `"…" (id)`, `"…" [id]`, `"…" — id`.
const QUOTE = /["“]([^"”\n]+)["”][ \t]*(?:[([]|[—–-][ \t]*)?[ \t]*([a-z0-9][a-z0-9._-]*)/giu;

/**
 * Finds the entry's quotes attributed to a registered source and marks their words with that source's id, so
 * a quote is judged as a quote of the source it credits, and as shared wording against any other. Refuses a
 * quote from a facts-only source or of QUOTE_LIMIT words or more.
 */
function attributedQuotes(text, entryWords, sources, reasons) {
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
  const lineOf = (offset) => lineStarts.findLastIndex((s) => s <= offset) + 1;
  for (const m of text.matchAll(QUOTE)) {
    const source = sources.find((s) => s.id === m[2].toLowerCase());
    if (!source) continue;
    const line = lineOf(m.index);
    const count = words(m[1]).length;
    if (source.licence !== 'quote')
      reasons.push(
        `line ${line}: quotes ${source.id}, whose licence is ${source.licence}: state the fact in our own words`,
      );
    else if (count >= QUOTE_LIMIT)
      reasons.push(
        `line ${line}: a ${count}-word quote from ${source.id}; quotes must be under ${QUOTE_LIMIT} words`,
      );
    const start = m.index + 1 - lineStarts[line - 1];
    const end = start + m[1].length;
    for (const w of entryWords)
      if (w.line === line && w.index >= start && w.index < end) w.quotes = source.id;
  }
}

/**
 * Checks one text against its parsed register and the cache. A library entry needs at least two independent
 * sources (ADR 0012); a folder of notes needs one, since a spike is often written from a single guide.
 */
function checkEntry(key, text, register, cache, minSources) {
  if (!register)
    return {
      entry: key,
      status: 'refused',
      reasons: ['no sources register: it needs at least two independent sources'],
    };
  if (register.error)
    return { entry: key, status: 'refused', reasons: [`sources register: ${register.error}`] };
  const { sources } = register;
  const reasons = [];
  if (new Set(sources.map((s) => s.id)).size < minSources)
    reasons.push(
      `${sources.length} registered source(s): it needs at least two independent sources`,
    );
  // A link is a citation, not wording (owner, 2026-12-11), even when its path repeats the page's title. Blanking
  // it keeps every other word's line and column.
  const prose = text.replace(/https?:\/\/\S+/g, (url) => ' '.repeat(url.length));
  const entryWords = words(prose);
  attributedQuotes(prose, entryWords, sources, reasons);
  const missing = [];
  const unreadable = [];
  for (const source of sources) {
    if (!(source.id in cache)) {
      missing.push(source.id);
      continue;
    }
    // A PDF saved as-is has no words to compare, so it would pass anything: it counts as not checked.
    if (cache[source.id].startsWith('%PDF')) {
      unreadable.push(`${source.id} is a PDF, not text: save its text by hand`);
      continue;
    }
    for (const run of sharedRuns(entryWords, grams(cache[source.id]), source.id)) {
      const shown = run
        .slice(0, SHOWN)
        .map((w) => w.word)
        .join(' ');
      reasons.push(
        `line ${run[0].line}: shares ${run.length} words with ${source.id}: "${shown} …"`,
      );
    }
  }
  if (reasons.length) return { entry: key, status: 'refused', reasons };
  if (missing.length || unreadable.length)
    return {
      entry: key,
      status: 'not-checked',
      reasons: [
        ...(missing.length ? [`sources not in the cache: ${missing.join(', ')}`] : []),
        ...unreadable,
      ],
    };
  return { entry: key, status: 'passed', reasons: [] };
}

/**
 * Checks entries against their registers and the cached sources.
 * - `entries`: [{ kind, id, text }], the entries to check (`kind` is the corpus folder, e.g. `ux`).
 * - `registers`: [{ kind, id, text }], every register file, by folder and entry id.
 * - `cache`: { [source id]: text }, the cached copies.
 * - `known`: every `<kind>/<id>` in the corpus, when `entries` is only some of it. Defaults to the entries.
 * Returns one result per entry, then one per register whose entry doesn't exist:
 * { entry: '<kind>/<id>', status: 'passed' | 'refused' | 'not-checked', reasons: string[] }.
 */
export function checkLibrary({ entries, registers, cache, known }) {
  const parsed = new Map(registers.map((r) => [`${r.kind}/${r.id}`, parseRegister(r.text)]));
  const results = entries.map((e) => {
    const key = `${e.kind}/${e.id}`;
    // An aesthetic is our own design synthesis and needs no register (ADR 0013); one that has a register is
    // still compared with it.
    if (e.kind === 'aesthetics' && !parsed.has(key))
      return { entry: key, status: 'passed', reasons: ['our own synthesis (ADR 0013)'] };
    // A sector entry is our own synthesis too (ADR 0014).
    if (e.kind === 'sectors' && !parsed.has(key))
      return { entry: key, status: 'passed', reasons: ['our own synthesis (ADR 0014)'] };
    return checkEntry(key, e.text, parsed.get(key), cache, 2);
  });
  const exists = known ?? new Set(entries.map((e) => `${e.kind}/${e.id}`));
  for (const key of parsed.keys())
    if (!exists.has(key))
      results.push({
        entry: key,
        status: 'refused',
        reasons: ['a sources register for an entry that does not exist'],
      });
  return results;
}

/** The files the folder check reads by default: prose. Code, data and results are out of scope unless a register opts in. */
export const PROSE = ['.md', '.txt', '.html'];

const parseRegisters = (registers) =>
  registers
    .map((r) => ({ dir: r.dir, register: parseFolderRegister(r.text) }))
    .sort((a, b) => b.dir.length - a.dir.length);
/** The deepest register above a file governs it. */
const governingOf = (parsed, path) => parsed.find((r) => path.startsWith(`${r.dir}/`));

/**
 * The paths the folder check reads: prose, and the types the governing register opts into. A `sources.yaml` is a
 * register, never read as text.
 */
export function checkedFiles(paths, registers) {
  const parsed = parseRegisters(registers);
  return paths.filter(
    (p) =>
      !p.endsWith('/sources.yaml') &&
      [...PROSE, ...(governingOf(parsed, p)?.register.extensions ?? [])].some((ext) =>
        p.endsWith(ext),
      ),
  );
}

/**
 * Checks the prose files under the covered folders against their folder registers and the cache.
 * - `paths`: repo-relative file paths, any kind; only `checkedFiles` are read, through `read(path)`.
 * - `registers`: [{ dir, text }], each `sources.yaml` by its repo-relative folder. The deepest one above a file
 *   governs it.
 * - `cache`: { [source id]: text }, the cached copies.
 * Returns one result per prose file, as checkLibrary does, keyed by its path.
 */
export function checkFolders({ paths, read, registers, cache }) {
  const parsed = parseRegisters(registers);
  return checkedFiles(paths, registers)
    .sort()
    .map((path) => {
      const governing = governingOf(parsed, path);
      if (!governing)
        return {
          entry: path,
          status: 'refused',
          reasons: [
            'no register: it needs a sources.yaml in its folder or above, listing its sources or saying own: true',
          ],
        };
      const { register } = governing;
      if (register.error)
        return {
          entry: path,
          status: 'refused',
          reasons: [`${governing.dir}/sources.yaml: ${register.error}`],
        };
      if (register.own) return { entry: path, status: 'passed', reasons: ['our own work'] };
      const raw = read(path);
      // HTML is checked as the text a reader sees, so line numbers are the text's lines, not the markup's.
      const text = path.endsWith('.html') ? htmlToText(raw) : raw;
      return checkEntry(path, text, register, cache, 1);
    });
}

/**
 * The report the CLI prints, one line per result or reason, and whether the run passes. Only a refusal
 * fails it; an entry not checked is listed as such and never counted as passing.
 */
export function formatReport(results, name = 'library') {
  const lines = [];
  const count = { passed: 0, refused: 0, 'not-checked': 0 };
  for (const r of results) {
    count[r.status]++;
    const label = `${r.status === 'not-checked' ? 'not checked' : r.status} ${r.entry}`;
    if (r.reasons.length === 0) lines.push(label);
    for (const reason of r.reasons) lines.push(`${label}: ${reason}`);
  }
  lines.push(
    `${name}: ${count.passed} passed, ${count.refused} refused, ${count['not-checked']} not checked`,
  );
  return { lines, ok: count.refused === 0 };
}
