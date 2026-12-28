// From ../prism src/data/frontMatter.ts at e84c223.
import { parse as parseYaml } from 'yaml';

type FieldProblem = { field: string; message: string };

export function parseFrontMatter(
  text: string,
  id: string,
): { data: object; body: string } | { problem: FieldProblem } {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const end = lines.indexOf('---', 1);
  if (lines[0] !== '---' || end === -1) {
    return {
      problem: {
        field: '(file)',
        message: `must start with front matter between two "---" lines, with id: ${id}`,
      },
    };
  }
  let data: unknown;
  try {
    data = parseYaml(lines.slice(1, end).join('\n'));
  } catch (error) {
    return {
      problem: {
        field: '(file)',
        message: `has front matter that is not valid YAML: ${firstLine(error)}`,
      },
    };
  }
  if (!isMapping(data)) {
    return {
      problem: { field: '(file)', message: 'must have front matter that is a mapping of fields' },
    };
  }
  return { data, body: lines.slice(end + 1).join('\n') };
}

function isMapping(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function firstLine(error: unknown): string {
  return ((error as Error).message.split('\n')[0] ?? '').trim();
}
