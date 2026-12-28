// From ../prism src/data/structuredProse.ts at e84c223.
const columns = ['state', 'trigger', 'shows', 'actions', 'exit'] as const;

function cells(line: string): string[] {
  return line
    .trim()
    .slice(1)
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, '|').trim());
}

export function readStates(text: string) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith('|'));
  const block: string[] = [];
  if (start >= 0) {
    for (const line of lines.slice(start)) {
      if (!line.startsWith('|')) break;
      block.push(line);
    }
  }
  const header = cells(block[0] ?? '');
  const wrong = columns.find((column, index) => header[index]?.toLowerCase() !== column);
  const separator = block[1] ?? '';
  const validSeparator =
    /^\|[\s:|-]+$/.test(separator) &&
    cells(separator).length === columns.length &&
    cells(separator).every((cell) => /^:?-+:?$/.test(cell));
  const rows = block.slice(1 + 1).map(cells);
  return {
    found: block.length > 0,
    wrong,
    extra: header.length > columns.length,
    validSeparator,
    rows,
    columns,
  };
}

export function readSteps(text: string): string[] {
  const steps: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const item = /^\d+\.\s+(.+)$/.exec(line);
    if (item) steps.push((item[1] ?? '').trim());
    else if (/^\s+\S/.test(line) && steps.length > 0)
      steps[steps.length - 1] = `${steps.at(-1) ?? ''} ${line.trim()}`;
  }
  return steps;
}
