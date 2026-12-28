import { isDesignFile, type ProjectFiles, type Rule } from '@swash/design';
import { parse } from 'parse5';
import { position } from '../data/sourceCss';
import type { Finding } from '../schemas/finding';

type Node = {
  nodeName?: string;
  tagName?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
  sourceCodeLocation?: { startOffset: number; endOffset: number } | null;
};

interface Tag {
  value: string;
  offset: number;
}
/** A page and the sharing tags in its HTML, by name (`og:image`), as a service that draws a preview reads them. */
interface SharedPage {
  file?: string;
  address?: string;
  text: string;
  headAt: number;
  /** Whether a template fills in part of the head, so a tag that isn't there may still be sent. */
  templated: boolean;
  tags: Map<string, Tag>;
}

const NEEDED = ['og:title', 'og:description', 'og:url', 'og:image'];
/** A value or a whole tag that a template fills in: what it will say can't be read from the file. */
const TEMPLATE = /\{\{|\{%|<%|<\?php|\$\{|%[A-Z_]+%/;
const ERROR_PAGE = /(?:^|\/)[45]\d\d\.html?$/i;
/** Where a build puts its copy of a page, and where its source sits: neither is part of the page's address. */
const NOT_IN_ADDRESS = /^(?:build|dist|out|_site|public|src)$/;
const FETCH_LIMIT_MS = 10_000;

/** A file's head as written, without its scripts and styles, whose own `${` or `{{` fill in no tag. */
function headSource(text: string): string {
  const end = text.search(/<\/head\s*>|<body[\s>]/i);
  return (end < 0 ? text : text.slice(0, end)).replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, '');
}

/**
 * The sharing tags of a page's HTML; undefined when it is no page to share: a redirect, or a file that holds only part
 * of a page. What a server sent is whole, and nothing is left for a template to fill in.
 */
function readPage(
  text: string,
  sent: boolean,
): Pick<SharedPage, 'headAt' | 'templated' | 'tags'> | undefined {
  const tags = new Map<string, Tag>();
  let headAt = 0;
  let whole = sent;
  let redirects = false;
  const walk = (node: Node): void => {
    // The parser makes up <html> and <head> for a fragment; ones that were written have a place in the source.
    if (node.nodeName === '#documentType') whole = true;
    if ((node.tagName === 'html' || node.tagName === 'head') && node.sourceCodeLocation) {
      whole = true;
      headAt = node.sourceCodeLocation.startOffset;
    }
    if (node.tagName === 'meta') {
      const attrs = new Map((node.attrs ?? []).map(({ name, value }) => [name, value]));
      const name = (attrs.get('property') ?? attrs.get('name') ?? '').toLowerCase();
      if (/^(?:og|twitter):/.test(name) && !tags.has(name))
        tags.set(name, {
          value: (attrs.get('content') ?? '').trim(),
          offset: node.sourceCodeLocation?.startOffset ?? 0,
        });
      redirects ||= attrs.get('http-equiv')?.toLowerCase() === 'refresh';
    }
    node.childNodes?.forEach(walk);
  };
  walk(parse(text, { sourceCodeLocationInfo: true }) as Node);
  if (!whole || redirects) return undefined;
  return { headAt, templated: !sent && TEMPLATE.test(headSource(text)), tags };
}

/**
 * The pages a person could share: the project's HTML files outside design/, and each running page as the server sends
 * it, before any script runs. A page that can't be fetched is returned with its reason.
 */
export async function sharedPages(
  files: ProjectFiles,
  listed: readonly { file: string; unreadable?: string }[],
  addresses: readonly string[] = [],
): Promise<{ pages: SharedPage[]; unreachable: { file: string; reason: string }[] }> {
  const pages: SharedPage[] = [];
  const unreachable: { file: string; reason: string }[] = [];
  const add = (text: string, from: { file: string } | { address: string }): void => {
    const read = readPage(text, 'address' in from);
    if (read) pages.push({ ...from, text, ...read });
  };
  for (const { file, unreadable } of listed)
    if (/\.html?$/i.test(file) && !unreadable && !isDesignFile(file) && !ERROR_PAGE.test(file))
      add(await files.read(file), { file });
  for (const address of addresses) {
    try {
      // Only local addresses reach this point; a redirect is not followed, so it can't lead off this machine.
      const answer = await fetch(address, {
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_LIMIT_MS),
      });
      if (answer.ok) add(await answer.text(), { address });
      else unreachable.push({ file: address, reason: `answered ${answer.status}` });
    } catch {
      unreachable.push({ file: address, reason: 'did not answer; is the site running?' });
    }
  }
  return { pages: pages.sort((a, b) => depth(a) - depth(b)), unreachable };
}

/** How far under the home page a page is, so one that repeats the tags of a page above it is the one reported. */
function depth(page: SharedPage): number {
  return route(page).split('/').filter(Boolean).length;
}

/** The address a page is likely served at, the same for a source file and the copy a build made of it. */
function route({ file, address }: SharedPage): string {
  return (file ?? new URL(address ?? '').pathname)
    .replace(/(?:^|\/)index\.html?$/i, '')
    .replace(/\.html?$/i, '')
    .split('/')
    .filter((part) => part && !NOT_IN_ADDRESS.test(part))
    .join('/');
}

/** Why an address in a tag shows nothing to the person a link is sent to; undefined when it is fine. */
function addressProblem(value: string): string | undefined {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "is not a full address, so a chat app can't fetch it; write it from https:// on";
  }
  if (!/^https?:$/.test(url.protocol)) return 'is not a web address; write it from https:// on';
  if (/^(?:localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(url.hostname))
    return "points at this machine, so nobody else can open it; use the site's public https:// address (a dev server may fill this in: check the built site)";
  return undefined;
}

/** One finding for each tag a page lacks, can't be used, or repeats from another page. */
export function shareTags(pages: readonly SharedPage[], rule: Rule): Finding[] {
  const findings: Finding[] = [];
  const nameOf = (page: SharedPage) => page.file ?? page.address ?? '';
  const report = (page: SharedPage, name: string, message: string, tag?: Tag): void => {
    const location: Finding['location'] = page.file
      ? { file: page.file, ...position(page.text, tag?.offset ?? page.headAt) }
      : { page: page.address ?? '', selector: tag ? `meta[property="${name}"]` : 'head' };
    findings.push({
      ruleId: rule.record.id,
      tier: rule.record.tier,
      layer: rule.layer,
      detector: 'html-share-tags',
      location,
      observed: tag ? `${name} ${tag.value}` : name,
      message,
    });
  };
  const firstWith = new Map<string, SharedPage>();
  for (const page of pages)
    for (const name of NEEDED) {
      const tag = page.tags.get(name);
      if (!tag?.value) {
        if (!page.templated)
          report(
            page,
            name,
            `has no ${name}, so its shared link shows less than it should; add it`,
          );
        continue;
      }
      if (page.file && TEMPLATE.test(tag.value)) continue;
      const problem = /url|image/.test(name) ? addressProblem(tag.value) : undefined;
      if (problem) {
        report(page, name, `its ${name} ${problem}`, tag);
        continue;
      }
      // One picture may serve every page; a title or an address that does makes every link look like one page.
      if (name !== 'og:title' && name !== 'og:url') continue;
      // A running page is a file's own page, built: the two are never compared.
      const key = `${page.file ? 'file' : 'running'} ${name} ${tag.value}`;
      const first = firstWith.get(key);
      if (first && route(first) !== route(page))
        report(page, name, `has the same ${name} as ${nameOf(first)}; give this page its own`, tag);
      else if (!first) firstWith.set(key, page);
    }
  return findings;
}
