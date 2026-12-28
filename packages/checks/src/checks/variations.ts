// A variation (an artifact whose manifest names a `part`) is a copy of a listed page, or of a component's sample,
// that differs in that part only, so the person judges each one where it will live.
import { posix } from 'node:path';
import { ArtifactManifest, type ProjectFiles, type SwashJson } from '@swash/design';
import { parse } from 'parse5';
import postcss, { type AtRule, type Root } from 'postcss';
import { compareFeedbackPages } from './feedbackComparison';

export type VariationResult =
  | { skipped: string }
  | { read: string; finding?: { line: number; column: number; observed: string; message: string } };

/** Judges one variation's manifest. A chosen or set-aside variation carries a `decision` and is history. */
export async function checkVariation(
  files: ProjectFiles,
  manifestFile: string,
  settings: SwashJson,
): Promise<VariationResult | undefined> {
  const manifest = ArtifactManifest.parse(JSON.parse(await files.read(manifestFile)));
  const { part, id, decision } = manifest;
  if (!part || decision) return undefined;
  const file = manifestFile.replace(/manifest\.json$/, 'index.html');
  const original = await originalFile(files, part.page, settings);
  if ('skipped' in original) return original;
  const [before, current] = [await files.read(original.file), await files.read(file)];
  const found = (line: number, column: number, message: string): VariationResult => ({
    read: file,
    finding: { line, column, observed: part.element, message },
  });
  if (![before, current].every((html) => hasPart(html, part.element)))
    return found(1, 1, `the variation ${id} or the page ${part.page} has no ${part.element}`);
  const difference = compareFeedbackPages(before, current, [part.element], {
    before: posix.dirname(original.file),
    current: posix.dirname(file),
  });
  if (difference)
    return found(
      difference.line,
      difference.column,
      `the variation ${id} reaches outside ${part.element} of the page ${part.page}`,
    );
  const inside = whatReachesOut(before, current, part.element);
  if (inside) return found(1, 1, `the variation ${id} ${inside}`);
  return { read: file };
}

/** The file a variation is a copy of: a listed page's, else the sample of the component by that id. */
async function originalFile(
  files: ProjectFiles,
  id: string,
  settings: SwashJson,
): Promise<{ file: string } | { skipped: string }> {
  const page = settings.pages?.find((other) => other.id === id);
  if (page)
    return page.file === undefined
      ? { skipped: `the page ${id} has no file to compare with` }
      : { file: page.file };
  const sample = `design/components/${id}.html`;
  return 'kind' in (await files.locate(sample))
    ? { file: sample }
    : { skipped: `the page ${id} is not listed in design/swash.json` };
}

type Node = {
  nodeName: string;
  value?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
};

function partOf(html: string, element: string): Node | undefined {
  const find = (node: Node): Node | undefined =>
    node.attrs?.some((a) => a.name === 'data-swash-id' && a.value === element)
      ? node
      : node.childNodes?.reduce<Node | undefined>(
          (found, child) => found ?? find(child),
          undefined,
        );
  return find(parse(html) as Node);
}

const hasPart = (html: string, element: string): boolean => partOf(html, element) !== undefined;

/** The text of each `<style>`, `<script>` and `<link>` written inside a part, by what it is. */
function carried(html: string, element: string): { tag: string; text: string }[] {
  const find = (node: Node): { tag: string; text: string }[] => {
    if (!['style', 'script', 'link'].includes(node.nodeName))
      return (node.childNodes ?? []).flatMap(find);
    const text = (node.childNodes ?? []).map((child) => child.value ?? '').join('');
    return [{ tag: node.nodeName, text: text + JSON.stringify(node.attrs) }];
  };
  const part = partOf(html, element);
  return part ? find(part) : [];
}

/**
 * The page comparison skips what is inside the part, so what a variation adds there that works on the whole page is
 * judged here: a script, a linked sheet, or a style that is not held to the part.
 */
function whatReachesOut(before: string, current: string, element: string): string | undefined {
  const had = new Set(carried(before, element).map((item) => item.tag + item.text));
  const added = carried(current, element).filter((item) => !had.has(item.tag + item.text));
  if (added.some((item) => item.tag !== 'style'))
    return `adds a script or a linked sheet, which can reach outside ${element}`;
  const part = partOf(current, element);
  for (const sheet of part ? styleSheets(part) : []) {
    if (had.has('style' + sheet.text)) continue;
    let root: Root;
    try {
      root = postcss.parse(sheet.css);
    } catch {
      return 'has styles that cannot be read';
    }
    if (reaches(root, element)) return `has styles that reach outside ${element}`;
  }
  return undefined;
}

function styleSheets(part: Node): { css: string; text: string }[] {
  if (part.nodeName !== 'style') return (part.childNodes ?? []).flatMap(styleSheets);
  const css = (part.childNodes ?? []).map((child) => child.value ?? '').join('');
  return [{ css, text: css + JSON.stringify(part.attrs) }];
}

// At-rules that only group or time rules. Any other (`@import`, `@font-face`) changes what the whole page has.
const HARMLESS = /^(?:media|supports|container|keyframes|-webkit-keyframes)$/i;

function reaches(root: Root, element: string): boolean {
  let outside = false;
  root.walkAtRules((rule) => {
    if (!HARMLESS.test(rule.name)) outside = true;
  });
  root.walkRules((rule) => {
    const parent = rule.parent;
    // A keyframe's steps are not selectors, and a nested rule is already under its parent's.
    if (parent?.type === 'rule') return;
    if (parent?.type === 'atrule' && /keyframes$/i.test((parent as AtRule).name)) return;
    if (!rule.selectors.every((selector) => heldTo(selector, element))) outside = true;
  });
  return outside;
}

/** Whether a selector starts at the part and only goes into it, never to what sits beside it. */
function heldTo(selector: string, element: string): boolean {
  const escaped = element.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const start = new RegExp(`^\\[data-swash-id=(["']?)${escaped}\\1\\]`).exec(selector.trim());
  if (!start) return false;
  // The rest of the part's own compound selector (`:hover`, `.a`, `:not(...)`), then the first combinator.
  const rest = selector
    .trim()
    .slice(start[0].length)
    .replace(/^(?:\((?:[^()]|\([^()]*\))*\)|\[[^\]]*\]|[^\s>+~([])*/, '')
    .trimStart();
  return !/^[+~]/.test(rest);
}
