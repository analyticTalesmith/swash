// From ../prism src/data/sourceCss.ts at e84c223.
import postcss, {
  AtRule,
  Rule,
  type Declaration as CssDeclaration,
  type Node,
  type Root,
} from 'postcss';

export interface Declaration {
  property: string;
  value: string;
  offset: number;
  numeric?: boolean;
  positions?: number[];
  motion?: { start: number; text: string; noPreference: boolean };
  /** The selectors and at-rule conditions the declaration sits under, innermost first. */
  context?: string[];
}
interface SourceText {
  text: string;
  offset: number;
  positions?: number[];
}
export interface Source {
  text: string;
  root?: Root;
  declarations: Declaration[];
  classes: SourceText[];
  reducedMotion?: boolean;
}
function contextOf(declaration: CssDeclaration): string[] {
  const context: string[] = [];
  for (let parent: Node | undefined = declaration.parent; parent; parent = parent.parent)
    if (parent instanceof Rule) context.push(parent.selector);
    else if (parent instanceof AtRule) context.push(`@${parent.name} ${parent.params}`);
  return context;
}
function insideNoPreference(declaration: CssDeclaration): boolean {
  for (let parent: Node | undefined = declaration.parent; parent; parent = parent.parent)
    if (
      parent instanceof AtRule &&
      parent.name.toLowerCase() === 'media' &&
      /\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/i.test(parent.params)
    )
      return true;
  return false;
}
export function cssDeclarations(
  text: string,
  base = 0,
): { root: Root; declarations: Declaration[]; reducedMotion: boolean } {
  const root = postcss.parse(text);
  // postcss drops a leading byte-order mark from its offsets; the source text keeps it.
  const mark = text.startsWith('\uFEFF') ? 1 : 0;
  const declarations: Declaration[] = [];
  let reducedMotion = false;
  root.walkAtRules(/^media$/i, (rule) => {
    if (rule.nodes && /\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/i.test(rule.params))
      reducedMotion = true;
  });
  root.walkDecls((d) => {
    const start = d.source?.start?.offset ?? 0;
    const raw = d.toString();
    const colon = raw.indexOf(':');
    const after = raw.slice(colon + 1);
    const leading = after.length - after.trimStart().length;
    declarations.push({
      motion: {
        start: base + mark + start,
        text: raw,
        noPreference: insideNoPreference(d),
      },
      property: d.prop.toLowerCase(),
      value: after.slice(leading).replace(/\s*!important\s*$/i, ''),
      offset: base + mark + start + colon + 1 + leading,
      context: contextOf(d),
    });
  });
  return { root, declarations, reducedMotion };
}
export function readCss(text: string): Source {
  return { text, ...cssDeclarations(text), classes: [] };
}
export function position(text: string, offset: number): { line: number; column: number } {
  const lines = text
    .slice(0, offset)
    .replace(/^\uFEFF/, '')
    .split(/\r\n?|\n/);
  return { line: lines.length, column: (lines.at(-1) ?? '').length + 1 };
}
