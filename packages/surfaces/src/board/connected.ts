// What the local server gives out while the review page is served on this computer (ADR 0025): the page itself, and
// the project files its copies show.
import { posix } from 'node:path';
import { PageControls, VideoPlan, type ProjectFiles } from '@swash/design';
import { parse } from 'parse5';
import { z } from 'zod';
import { renderReviewPage } from './reviewPage';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const LocalAddress = z.url({ protocol: /^https?$/ }).refine((value) => {
  return LOCAL_HOSTS.includes(new URL(value).hostname);
});
/** The parts of an item that become addresses; the rest is text the page shows. */
const Items = z.object({
  items: z.array(
    z.looseObject({
      key: z.string(),
      option: z.string().optional(),
      copy: z
        .string()
        .regex(/^review\/[\w.-]+\.html$/)
        .optional(),
      url: LocalAddress.optional(),
      /** What a page's CSS is given, so an edited file can't give it more than Claude's own could. */
      sliders: PageControls.optional(),
      /** A video's plan and the size of its frames, which the player reads. */
      plan: VideoPlan.optional(),
      canvas: z.object({ width: z.number().positive(), height: z.number().positive() }).optional(),
      history: z
        .array(
          z.looseObject({
            pictures: z.record(z.string(), z.string().regex(/^history\/[\w-]+\.html$/)),
          }),
        )
        .optional(),
    }),
  ),
});

export type BoardItem = z.output<typeof Items>['items'][number];

/** The list of items a written design/board/review.html holds. Fails on a file still being written. */
export function boardItems(written: string): BoardItem[] {
  const data = /<script type="application\/json" id="review-data">(.*?)<\/script>/s.exec(written);
  return Items.parse(JSON.parse(data?.[1] ?? 'null')).items;
}

/**
 * The review page as served, with its copies at `pagesAt`. Only the list of items is taken from the written file:
 * the page's script is Swash's own, so an edited file can't put its script beside the secret.
 */
export function connectedPage(written: string, pagesAt: string): string {
  return renderReviewPage(boardItems(written), pagesAt);
}

/** The kinds of file a page shows. Nothing else is given out, whatever a page names. */
export const SHOWN_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
};

/**
 * The project files the review page's copies and round pictures show: what they name, and what that names. Each name
 * leads to the file it really is, since a link can give a hidden file a harmless name.
 */
export async function shownFiles(
  files: ProjectFiles,
  written: string,
): Promise<Map<string, string>> {
  const shown = boardItems(written).flatMap((item) => [
    ...(item.copy ? [item.copy] : []),
    ...(item.history ?? []).flatMap((round) => Object.values(round.pictures)),
  ]);
  return namedFiles(
    files,
    shown.map((address) => `design/board/${address}`),
  );
}

/** The files of the shown kinds that `starts` are or name, by the path each is named by, with the path it really is. */
export async function namedFiles(
  files: ProjectFiles,
  starts: readonly string[],
): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  const follow = async (file: string): Promise<void> => {
    if (found.has(file)) return;
    const place = await files.locate(file);
    if (!('kind' in place) || place.kind !== 'file') return;
    const type = posix.extname(place.real).toLowerCase();
    if (!(type in SHOWN_TYPES) || [file, place.real].some(isHidden)) return;
    found.set(file, place.real);
    const named =
      type === '.html'
        ? namedInHtml(await files.read(file))
        : type === '.css'
          ? namedInCss(await files.read(file))
          : type === '.js' || type === '.mjs'
            ? namedInScript(await files.read(file))
            : [];
    for (const address of named) {
      const target = targetOf(file, address);
      if (target !== undefined) await follow(target);
    }
  };
  for (const start of starts) await follow(start);
  return found;
}

/** Whether a path goes through a file or folder whose name starts with a dot. */
export const isHidden = (file: string): boolean => /(?:^|[\\/])\./.test(file);

/** The project file an address in `file` leads to, or undefined when it leads elsewhere. */
function targetOf(file: string, address: string): string | undefined {
  const bare = address.trim().split(/[?#]/)[0] ?? '';
  if (bare === '' || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(bare)) return undefined;
  try {
    const path = decodeURIComponent(bare);
    return posix.normalize(
      path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(file), path),
    );
  } catch {
    return undefined;
  }
}

type Node = {
  tagName?: string;
  value?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
  content?: Node;
};

/** What a page loads to show itself. Where its links lead is not part of it. */
function namedInHtml(html: string): string[] {
  const named: string[] = [];
  const visit = (node: Node): void => {
    const link = node.tagName === 'a' || node.tagName === 'area';
    for (const { name, value } of node.attrs ?? []) {
      if (name === 'src' || name === 'poster' || (name === 'href' && !link)) named.push(value);
      else if (name === 'srcset')
        named.push(...value.split(',').map((part) => part.trim().split(/\s/)[0] ?? ''));
      else if (name === 'style') named.push(...namedInCss(value));
    }
    const text = node.childNodes?.[0]?.value ?? '';
    if (node.tagName === 'style') named.push(...namedInCss(text));
    if (node.tagName === 'script') named.push(...namedInScript(text));
    for (const child of [...(node.childNodes ?? []), ...(node.content?.childNodes ?? [])])
      visit(child);
  };
  visit(parse(html) as Node);
  return named;
}

const namedInCss = (css: string): string[] =>
  [
    ...css.matchAll(
      /url\(\s*(?:"([^"]*)"|'([^']*)'|([^"')\s]+))\s*\)|@import\s+(?:"([^"]*)"|'([^']*)')/gi,
    ),
  ].map((match) => match.slice(1).find((address) => address !== undefined) ?? '');

/** Module imports written as addresses; a bare name is a package, which a page can't load by itself. */
const namedInScript = (script: string): string[] =>
  [...script.matchAll(/\b(?:from|import)\s*(?:\(\s*)?["'](\.{0,2}\/[^"']+)["']/g)].map(
    (match) => match[1] ?? '',
  );
