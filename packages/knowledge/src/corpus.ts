import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

export const KINDS = {
  aesthetic: 'aesthetics',
  lens: 'lenses',
  medium: 'media',
  register: 'registers',
  sector: 'sectors',
  ux: 'ux',
} as const;
export type Kind = keyof typeof KINDS;

/** One retrievable piece of an entry: a requirement or a "##" section. */
export interface Passage {
  /** `<entry id>#<requirement id or heading slug>`. */
  id: string;
  heading: string;
  text: string;
}

/** Where an entry's knowledge came from. Only these three fields ever leave the server. */
export interface Source {
  id: string;
  title: string;
  url: string;
}

export interface Entry {
  id: string;
  kind: Kind;
  name: string;
  summary: string;
  /** Extra short terms from the front matter that describe what the entry is for. */
  tags: string[];
  body: string;
  passages: Passage[];
  sources: Source[];
  /** A medium's canvases: the frames it is seen at, each with its width, and its height where it has one, in CSS pixels. */
  canvases?: Canvas[];
  /** An aesthetic's fit: the registers and media it serves, the lenses it pairs with, its colour schemes. */
  aesthetic?: AestheticFields;
}

// A canvas's height is the screen it is seen on (a page has none, it scrolls); `fixed` marks a canvas that is the
// whole artifact (a slide, an image), so nothing may scroll or spill past it.
const Canvases = z.array(
  z.object({
    name: z.string().min(1),
    width: z.number().int().positive(),
    height: z.number().int().positive().optional(),
    fixed: z.boolean().optional(),
  }),
);
export type Canvas = z.infer<typeof Canvases>[number];

/** A medium's canvases, parsed at the file boundary; a bad list stops the corpus loading. */
function canvasesOf(id: string, value: unknown): Canvas[] {
  const parsed = Canvases.safeParse(value ?? []);
  if (!parsed.success)
    throw new Error(`medium "${id}": canvases are not valid: ${parsed.error.message}`);
  return parsed.data;
}

const Names = z.array(z.string().min(1)).default([]);
const AestheticFront = z.object({
  registers: Names,
  media: Names,
  lenses: Names,
  colour: z.object({ schemeTypes: Names }).default({ schemeTypes: [] }),
});
export interface AestheticFields {
  registers: string[];
  media: string[];
  lenses: string[];
  schemeTypes: string[];
}

/** An aesthetic's fields, parsed at the file boundary; a bad list stops the corpus loading. */
function aestheticOf(id: string, front: Record<string, unknown>): AestheticFields {
  const parsed = AestheticFront.safeParse(front);
  if (!parsed.success)
    throw new Error(`aesthetic "${id}": fields are not valid: ${parsed.error.message}`);
  const { colour, ...fields } = parsed.data;
  return { ...fields, schemeTypes: colour.schemeTypes };
}

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  return [];
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'section';

function splitPassages(
  entryId: string,
  name: string,
  front: Record<string, unknown>,
  body: string,
): Passage[] {
  const raw: { key: string; heading: string; text: string }[] = [];
  if (Array.isArray(front.requirements))
    for (const r of front.requirements as Record<string, unknown>[]) {
      const rule = strings(r?.rule).join(' ').trim();
      if (!rule) continue;
      const when = strings(r?.when).join(' ').trim();
      const key = typeof r.id === 'string' ? r.id : rule;
      raw.push({ key, heading: key, text: when ? `${rule}\nWhen: ${when}` : rule });
    }
  const sections = body.split(/^## +/m);
  const intro = sections.shift()!.trim();
  if (intro) raw.push({ key: 'about', heading: name, text: intro });
  for (const section of sections) {
    const [heading = '', ...rest] = section.split('\n');
    const text = rest.join('\n').trim();
    if (text) raw.push({ key: heading.trim(), heading: heading.trim(), text });
  }
  const seen = new Map<string, number>();
  return raw.map(({ key, heading, text }) => {
    const base = slug(key);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { id: `${entryId}#${n === 1 ? base : `${base}-${n}`}`, heading, text };
  });
}

export function parseEntry(kind: Kind, id: string, text: string): Entry {
  const match = FRONT_MATTER.exec(text);
  const front = (match ? parseYaml(match[1]!) : {}) as Record<string, unknown>;
  const body = (match ? match[2]! : text).trim();
  const requirements = Array.isArray(front.requirements)
    ? front.requirements.flatMap((r) => strings((r as { rule?: unknown }).rule))
    : [];
  // An aesthetic says where it fits (sectors and mood) and a sector lists its products' words; both are searchable.
  const fit = (front.fit ?? {}) as Record<string, unknown>;
  const entryId = typeof front.id === 'string' ? front.id : id;
  const name = typeof front.name === 'string' ? front.name : id;
  return {
    id: entryId,
    kind,
    name,
    summary: typeof front.summary === 'string' ? front.summary : '',
    tags: [
      ...strings(front.registers),
      ...strings(front.media),
      ...strings(front.appliesTo),
      ...strings(front.briefWords),
      ...strings(fit.sectors),
      ...strings(fit.mood),
      ...strings(front.keywords),
    ],
    body: requirements.length ? `${requirements.join('\n')}\n\n${body}` : body,
    passages: splitPassages(entryId, name, front, body),
    sources: [],
    ...(kind === 'medium' ? { canvases: canvasesOf(entryId, front.canvases) } : {}),
    ...(kind === 'aesthetic' ? { aesthetic: aestheticOf(entryId, front) } : {}),
  };
}

// The register's format belongs to library-originality-check; search reads only what it returns.
const Register = z.object({
  sources: z.array(
    z.looseObject({ id: z.string().min(1), title: z.string().min(1), url: z.url() }),
  ),
});

/** Reads an entry's sources register, if it has one. A malformed register stops the corpus loading. */
function readSources(file: string): Source[] {
  if (!existsSync(file)) return [];
  const parsed = Register.safeParse(parseYaml(readFileSync(file, 'utf8')));
  if (!parsed.success)
    throw new Error(`${file}: not a valid sources register: ${parsed.error.message}`);
  return parsed.data.sources.map(({ id, title, url }) => ({ id, title, url }));
}

/** The sources registers sit beside the corpus folder, in `sources/<kind folder>/<entry id>.yaml`. */
export function loadCorpus(dir: string, sourcesDir = path.join(dir, '..', 'sources')): Entry[] {
  const entries: Entry[] = [];
  for (const [kind, folder] of Object.entries(KINDS) as [Kind, string][]) {
    const files = readdirSync(path.join(dir, folder)).filter((f) => f.endsWith('.md'));
    for (const file of files.sort())
      entries.push(
        parseEntry(
          kind,
          path.basename(file, '.md'),
          readFileSync(path.join(dir, folder, file), 'utf8'),
        ),
      );
  }
  for (const e of entries)
    e.sources = readSources(path.join(sourcesDir, KINDS[e.kind], `${e.id}.yaml`));
  return entries;
}

/** The corpus folder that ships with this package. Override with KNOWLEDGE_DIR in a bundled build. */
export function defaultCorpusDir(): string {
  return (
    process.env.KNOWLEDGE_DIR ??
    new URL('../corpus', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
  );
}
