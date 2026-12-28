// From ../prism src/data/artifactMarks.ts at e84c223.
import { parse } from 'parse5';

type Node = {
  tagName?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: Node[];
  content?: Node;
  sourceCodeLocation?: { attrs?: Record<string, { startLine: number; startCol: number }> };
};
/**
 * A component's sample is a mockup, one not yet kept in the project, when any of its elements is marked
 * `data-swash-mockup`. A mockup is checked against the system and stays off the brand kit page. The mark's value
 * names the idea it tries, and may be empty; undefined when there is no mark.
 */
export function mockupIdea(html: string): string | undefined {
  const find = (node: Node): string | undefined =>
    node.attrs?.find((attr) => attr.name === 'data-swash-mockup')?.value ??
    [...(node.childNodes ?? []), ...(node.content?.childNodes ?? [])].reduce<string | undefined>(
      (found, child) => found ?? find(child),
      undefined,
    );
  return find(parse(html) as Node);
}

export const isMockup = (html: string): boolean => mockupIdea(html) !== undefined;

/**
 * A page of ours that shows finished pictures as they will be met (an icon among tabs, a box on a table) marks its
 * <html> `data-swash-preview`. It is a stage for a design and not one, so it is not judged. The mark counts only beside
 * a design in design/work/, never on the design's own page.
 */
export function isPreview(file: string, html: string): boolean {
  if (!/^design\/work\/[^/]+\/(?!index\.html$)[^/]+\.html$/i.test(file)) return false;
  const root = (parse(html) as Node).childNodes?.find((node) => node.tagName === 'html');
  return !!root?.attrs?.some((attr) => attr.name === 'data-swash-preview');
}

export function artifactMarks(
  text: string,
): { name: string; value: string; line: number; column: number }[] {
  const marks: { name: string; value: string; line: number; column: number }[] = [];
  const walk = (node: Node): void => {
    for (const attr of node.attrs ?? []) {
      const location = node.sourceCodeLocation?.attrs?.[attr.name];
      if (
        location &&
        ['data-swash-id', 'data-swash-component', 'data-swash-tokens'].includes(attr.name)
      )
        marks.push({
          name: attr.name,
          value: attr.value,
          line: location.startLine,
          column: location.startCol,
        });
    }
    for (const child of [...(node.childNodes ?? []), ...(node.content?.childNodes ?? [])])
      walk(child);
  };
  walk(parse(text, { sourceCodeLocationInfo: true }) as Node);
  return marks;
}
