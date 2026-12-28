import { defineTool, type AnywhereTool } from '@swash/registry';
import { z } from 'zod';
import { Bm25Index } from './bm25';
import { defaultCorpusDir, KINDS, loadCorpus, type Entry, type Kind, type Passage } from './corpus';

export { Bm25Index, tokenize } from './bm25';
export {
  defaultCorpusDir,
  loadCorpus,
  parseEntry,
  type AestheticFields,
  type Canvas,
  type Entry,
  type Kind,
  type Passage,
  type Source,
} from './corpus';

const KIND_VALUES = Object.keys(KINDS) as [Kind, ...Kind[]];
const MAX_BODY = 12_000;
const MAX_PASSAGE = 800;
// A search returns the best few; a list returns up to Prism's limit of 50, as many as one call may ask for.
const SEARCH_LIMIT = 5;
const MAX_RESULTS = 50;
const MAX_SUGGESTIONS = 3;

const cut = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 3)}...` : text;
const sourcesOf = (e: Entry) => ({ sources: e.sources, unsourced: e.sources.length === 0 });
const byKindThenId = (a: Entry, b: Entry) =>
  a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

/** The Levenshtein distance between two ids, for naming the nearest ones when an id is not found. */
function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    row = next;
  }
  return row[b.length]!;
}

/** A register or medium id that must name an entry of the corpus; the error lists the ones there are. */
function oneOf(entries: Entry[], kind: 'register' | 'medium') {
  const ids = entries.filter((e) => e.kind === kind).map((e) => e.id);
  return z.string().refine((value) => ids.includes(value), {
    error: (issue) => `No ${kind} "${String(issue.input)}". There are: ${ids.join(', ')}.`,
  });
}

/** Builds the knowledge tools over a loaded corpus. The index is built once, in memory. */
export function knowledgeTools(entries: Entry[] = loadCorpus(defaultCorpusDir())): AnywhereTool[] {
  const index = new Bm25Index(
    entries.map((e) => ({
      fields: [
        { text: `${e.name} ${e.id.replaceAll('-', ' ')}`, weight: 3 },
        { text: e.summary, weight: 2 },
        { text: e.tags.join(' '), weight: 2 },
        { text: e.body, weight: 1 },
      ],
    })),
  );

  // Entries are ranked as a whole (the retrieval eval's unit); passages only choose what each hit shows.
  const passages = entries.flatMap((e, entry) => e.passages.map((p) => ({ entry, passage: p })));
  const passageIndex = new Bm25Index(
    passages.map(({ passage }) => ({
      fields: [
        { text: passage.heading.replaceAll('-', ' '), weight: 2 },
        { text: passage.text, weight: 1 },
      ],
    })),
  );
  const bestPassage = (query: string, hitEntries: Set<number>) => {
    const best = new Map<number, number>();
    for (const [i] of passageIndex.search(query, (i) => hitEntries.has(passages[i]!.entry)))
      if (!best.has(passages[i]!.entry)) best.set(passages[i]!.entry, i);
    return best;
  };

  /**
   * The ids nearest a missing one, among entries of `kind` if given: those sharing a word of it first, then
   * those a few edits away. A display name ("Swiss Modern") is matched as the id it would be.
   */
  const closeIds = (missing: string, kind?: Kind) => {
    const asId = missing.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const words = asId.split('-');
    // One edit per three letters, so a short id is not "close" to every other short one.
    const maxEdits = Math.min(4, Math.floor(asId.length / 3));
    return entries
      .filter((e) => !kind || e.kind === kind)
      .map(({ id }) => ({
        id,
        shared: words.filter((w) => id.split('-').includes(w)).length,
        edits: editDistance(asId, id),
      }))
      .filter(({ shared, edits }) => shared > 0 || edits <= maxEdits)
      .sort((a, b) => b.shared - a.shared || a.edits - b.edits || (a.id < b.id ? -1 : 1))
      .slice(0, MAX_SUGGESTIONS)
      .map(({ id }) => id);
  };

  /** Why no single entry is `id`, with what to ask for instead. */
  const notFound = (id: string, kind: Kind | undefined) => {
    const kinds = entries.filter((e) => e.id === id).map((e) => e.kind);
    if (!kinds.length)
      return { found: false, message: `No entry "${id}".`, suggestions: closeIds(id, kind) };
    const message =
      kind && !kinds.includes(kind)
        ? `No ${kind} entry "${id}". It is of kind: ${kinds.join(', ')}.`
        : `More than one entry is "${id}"; give a kind: ${kinds.join(', ')}.`;
    return { found: false, message, suggestions: [] };
  };

  const search = defineTool({
    id: 'knowledge-search',
    title: 'Search design knowledge',
    kind: 'knowledge',
    runs: 'anywhere',
    example: { query: 'calm trustworthy finance dashboard' },
    description:
      "Keyword search over the design knowledge corpus: aesthetics, sectors (how a sector designs and where an aesthetic may speak), registers (tone), lenses, media and UX patterns. Returns the best few entries (5 unless a limit up to 50 is given), each with the passage that matched best (a requirement or a section) and the entry's sources. With no query it lists every entry of the kind in id order instead (up to 50, with the total). register and medium keep only the aesthetics whose front matter names them, so a list with both finds every aesthetic that suits a tone and a medium. Use it to ground a design choice in a reason instead of a default; read a whole entry, one section or one passage with knowledge-get.",
    input: z
      .strictObject({
        query: z
          .string()
          .max(200)
          .refine((query) => query.length === 0 || query.length >= 2, {
            message: 'Give a query of at least 2 characters, or none to list entries.',
          })
          .optional(),
        kind: z.enum(KIND_VALUES).optional(),
        register: oneOf(entries, 'register').optional(),
        medium: oneOf(entries, 'medium').optional(),
        limit: z.number().int().min(1).max(MAX_RESULTS).optional(),
      })
      .refine(
        ({ kind, register, medium }) => !(register || medium) || !kind || kind === 'aesthetic',
        {
          path: ['kind'],
          message: 'register and medium only filter aesthetics.',
        },
      ),
    run: ({ query = '', kind, register, medium, limit }) => {
      // Only aesthetics carry registers and media, so either filter keeps aesthetics alone.
      const keep = (e: Entry) =>
        (!kind || e.kind === kind) &&
        (!register || e.aesthetic?.registers.includes(register) === true) &&
        (!medium || e.aesthetic?.media.includes(medium) === true);
      if (!query) {
        const listed = entries.filter(keep).sort(byKindThenId);
        // The total says when a list was cut at the limit, so a caller knows to narrow it.
        return {
          total: listed.length,
          results: listed.slice(0, limit ?? MAX_RESULTS).map((e) => ({
            id: e.id,
            kind: e.kind,
            name: e.name,
            summary: e.summary,
            ...sourcesOf(e),
          })),
        };
      }
      const hits = index
        .search(query, kind || register || medium ? (i) => keep(entries[i]!) : undefined)
        .slice(0, limit ?? SEARCH_LIMIT);
      const best = bestPassage(query, new Set(hits.map(([i]) => i)));
      return {
        results: hits.map(([i, score]) => {
          const e = entries[i]!;
          // An entry that matched on its name or tags alone shows its first passage.
          const p = best.has(i) ? passages[best.get(i)!]!.passage : e.passages[0];
          return {
            id: e.id,
            kind: e.kind,
            name: e.name,
            summary: e.summary,
            score: Math.round(score * 100) / 100,
            passage: p ? { id: p.id, heading: p.heading, text: cut(p.text, MAX_PASSAGE) } : null,
            ...sourcesOf(e),
          };
        }),
      };
    },
  });

  const passageResult = (e: Entry, p: Passage) => ({
    found: true,
    id: p.id,
    entry: e.id,
    name: e.name,
    heading: p.heading,
    text: p.text,
    ...sourcesOf(e),
  });

  const get = defineTool({
    id: 'knowledge-get',
    title: 'Read a design knowledge entry',
    kind: 'knowledge',
    runs: 'anywhere',
    example: { id: 'art-deco' },
    description:
      'Read one design knowledge entry in full by its id (a medium with its canvases), one passage by its passage id ("<entry id>#<passage>"), both from knowledge-search, or one section of an entry by its heading (section, any case). Long entries are cut at 12,000 characters.',
    input: z
      .strictObject({
        id: z.string().min(1).max(200),
        kind: z.enum(KIND_VALUES).optional(),
        section: z.string().min(1).max(200).optional(),
      })
      .refine(({ id, section }) => section === undefined || !id.includes('#'), {
        path: ['section'],
        message: 'Give a section or a passage id, not both.',
      }),
    run: ({ id: requested, kind, section }) => {
      const [id = '', part] = requested.split('#', 2);
      const found = entries.filter((e) => e.id === id && (!kind || e.kind === kind));
      if (found.length !== 1) return notFound(id, kind);
      const e = found[0]!;
      if (section !== undefined) {
        const p = e.passages.find((x) => x.heading.toLowerCase() === section.toLowerCase());
        if (!p)
          return {
            found: false,
            message: `No section "${section}" in ${e.id}. Its sections: ${e.passages.map((x) => x.heading).join(', ')}.`,
          };
        return passageResult(e, p);
      }
      if (part !== undefined) {
        const p = e.passages.find((x) => x.id === requested);
        if (!p)
          return {
            found: false,
            message: `Entry "${e.id}" has no passage "${requested}". Its passages: ${e.passages.map((x) => x.id).join(', ')}.`,
          };
        return passageResult(e, p);
      }
      return {
        found: true,
        id: e.id,
        kind: e.kind,
        name: e.name,
        summary: e.summary,
        // A medium's frames, which a work's manifest names one of.
        ...(e.canvases ? { canvases: e.canvases } : {}),
        truncated: e.body.length > MAX_BODY,
        body: e.body.slice(0, MAX_BODY),
        ...sourcesOf(e),
      };
    },
  });

  return [search, get];
}

// apps/local's build embeds the loaded corpus here as JSON text, so the plugin ships one file with no corpus
// folder beside it.
declare const SWASH_CORPUS: string | undefined;

/** The corpus that ships with Swash: embedded in a bundled build, read from the package folder otherwise. */
export function shippedCorpus(): Entry[] {
  return typeof SWASH_CORPUS === 'undefined'
    ? loadCorpus(defaultCorpusDir())
    : (JSON.parse(SWASH_CORPUS) as Entry[]);
}

/** This module's tools over the shipped corpus, for the front doors to compose (see apps/local/src/tools.ts). */
export const tools = knowledgeTools(shippedCorpus());
