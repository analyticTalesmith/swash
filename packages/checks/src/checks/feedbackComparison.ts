// From ../prism src/logic/checks/feedbackComparison.ts at e84c223.
import { posix } from 'node:path';
import { parse } from 'parse5';

const ADDRESS = new Set(['href', 'src', 'poster']);
/** An address within the project: not a scheme, a root path, an anchor or a query. */
const RELATIVE = /^(?![a-z][a-z\d+.-]*:|\/|#|\?)./i;

type Node = {
  nodeName: string;
  value?: string;
  data?: string;
  name?: string;
  publicId?: string;
  systemId?: string;
  attrs?: { name: string; value: string; namespace?: string; prefix?: string }[];
  childNodes?: Node[];
  content?: Node;
  sourceCodeLocation?: { startLine: number; startCol: number };
};
type Place = { line: number; column: number };

/**
 * Compare pages outside a marked element; missing targets give no comparison. `folders` says where each page sits,
 * so a copy kept elsewhere may write the same relative address its own way.
 */
export function compareFeedbackPages(
  before: string,
  current: string,
  targets: string[],
  folders?: { before: string; current: string },
): Place | undefined {
  const oldPage = parse(before, { sourceCodeLocationInfo: true }) as Node;
  const newPage = parse(current, { sourceCodeLocationInfo: true }) as Node;
  const marked = (node: Node) =>
    node.attrs?.some((a) => a.name === 'data-swash-id' && targets.includes(a.value)) ?? false;
  const hasTarget = (node: Node, target: string): boolean =>
    (node.attrs?.some((a) => a.name === 'data-swash-id' && a.value === target) ?? false) ||
    children(node).some((child) => hasTarget(child, target));
  if (!targets.every((target) => hasTarget(oldPage, target) && hasTarget(newPage, target)))
    return undefined;
  const compare = (
    a: Node | undefined,
    b: Node | undefined,
    fallback: Place,
  ): Place | undefined => {
    const place = b?.sourceCodeLocation
      ? { line: b.sourceCodeLocation.startLine, column: b.sourceCodeLocation.startCol }
      : fallback;
    if (!a || !b) return place;
    if (marked(a) && marked(b)) return undefined;
    const attrs = (node: Node, folder: string | undefined) =>
      [...(node.attrs ?? [])]
        .map((attr) =>
          JSON.stringify([
            attr.namespace,
            attr.prefix,
            attr.name,
            resolved(attr.name, attr.value, folder),
          ]),
        )
        .sort();
    if (
      a.nodeName !== b.nodeName ||
      resolved('', a.value, folders?.before) !== resolved('', b.value, folders?.current) ||
      a.data !== b.data ||
      a.name !== b.name ||
      a.publicId !== b.publicId ||
      a.systemId !== b.systemId ||
      JSON.stringify(attrs(a, folders?.before)) !== JSON.stringify(attrs(b, folders?.current))
    )
      return place;
    const left = children(a);
    const right = children(b);
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      const difference = compare(left[i], right[i], place);
      if (difference) return difference;
    }
    return undefined;
  };
  return compare(oldPage, newPage, { line: 1, column: 1 });
}
/** An attribute or a text with its relative addresses written from the project's root; unchanged with no folder. */
function resolved(name: string, value: string | undefined, folder: string | undefined) {
  if (value === undefined || folder === undefined) return value;
  const from = (address: string) =>
    RELATIVE.test(address) ? posix.join(folder, address) : address;
  if (ADDRESS.has(name)) return from(value);
  if (name === 'srcset')
    return value
      .split(',')
      .map((source) => source.trim().replace(/^\S+/, from))
      .join(',');
  return value.replace(
    /url\(\s*(["']?)([^"')]*)\1\s*\)/g,
    (_, quote: string, address: string) => `url(${quote}${from(address)}${quote})`,
  );
}
function children(node: Node): Node[] {
  return [...(node.childNodes ?? []), ...(node.content?.childNodes ?? [])].filter(
    (child) => child.nodeName !== '#text' || !/^\s*$/.test(child.value ?? ''),
  );
}
