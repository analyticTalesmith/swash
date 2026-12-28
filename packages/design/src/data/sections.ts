// From ../prism src/data/sections.ts at e84c223.
/** One level-two section of a markdown body: its heading and its trimmed text. */
export interface Section {
  title: string;
  text: string;
}

/**
 * The level-two sections of a markdown body, in order. Lines inside fenced code blocks are never
 * headings, and the text before the first heading belongs to no section.
 */
export function readSections(body: string): Section[] {
  const sections: Section[] = [];
  let title: string | undefined;
  let lines: string[] = [];
  let fence: string | undefined;
  const close = () => {
    if (title !== undefined) sections.push({ title, text: lines.join('\n').trim() });
  };
  for (const line of body.split(/\r\n?|\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker !== undefined && (fence === undefined || line.trim().startsWith(fence)))
      fence = fence === undefined ? marker : undefined;
    const heading = fence === undefined ? /^##[ \t]+(.+?)[ \t#]*$/.exec(line) : null;
    if (heading) {
      close();
      title = (heading[1] ?? '').trim();
      lines = [];
    } else lines.push(line);
  }
  close();
  return sections;
}

/** The text of the first section whose heading matches, ignoring letter case; empty when none. */
export function sectionText(sections: readonly Section[], title: string): string {
  return sections.find((s) => s.title.toLowerCase() === title.toLowerCase())?.text ?? '';
}
