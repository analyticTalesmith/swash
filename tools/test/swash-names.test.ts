import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, it } from 'vitest';

// Card swash-names-what-it-writes (ADR 0024): what Swash ships is named swash. Where code came from stays true,
// so provenance keeps "Prism". The plugin's built files are not read: they are compiled from these sources (the
// check fails when they are stale) and carry the vendored ThemeWorks colour names, some of which are "Prism ...".
const REPO = path.resolve(import.meta.dirname, '../..');
const SHIPPED = ['plugin', 'apps/local/src', 'apps/api/src', 'packages'];
const NOT_SHIPPED =
  /^(?:plugin\/(?:test|dist)\/|packages\/[^/]+\/(?:test|scripts)\/|packages\/engine\/vendor\/)/;

/** Files that may name Prism anywhere, each with its reason. */
const ALLOWED: Record<string, string> = {
  'plugin/sources.yaml': "provenance: where the plugin's parts came from",
  'packages/checks/src/data/sources.yaml': "provenance: where the detectors' names came from",
  'packages/design/sources.yaml': "provenance: where the design module's wording came from",
  'packages/design/src/data/earlierNames.ts':
    'finds the earlier names to say what to rename (ADR 0024)',
  'packages/design/src/data/generatedFiles.ts':
    'knows the headers Swash wrote under the earlier name, to replace those files (ADR 0024)',
  'packages/knowledge/corpus/README.md': 'provenance: the corpus was copied from Prism',
  'packages/knowledge/corpus/aesthetics/glassmorphism.md': 'the English word "prismatic"',
  'packages/knowledge/corpus/aesthetics/italian-futurism.md': 'the English word "prisms"',
  'packages/knowledge/corpus/ux/visual-micro-craft-polish.md':
    "knowledge text naming Prism's compiled kit",
};

/**
 * A provenance note: a comment, or a line of a Markdown file, that names Prism (or a path in the ../prism source
 * repo) as where something came from. Any other "prism" on the line still counts.
 */
function withoutProvenance(file: string, line: string): string {
  const comment = /^\s*(?:\/\/|\/\*|\*|#|<!--)/.test(line);
  if (!comment && !file.endsWith('.md')) return line;
  return line.replaceAll('../prism', '').replaceAll(/\bPrism\b/g, '');
}

it('ships no file outside provenance that names prism', () => {
  const files = execFileSync('git', ['ls-files', '-z', ...SHIPPED], { cwd: REPO, encoding: 'utf8' })
    .split('\0')
    .filter((file) => file !== '' && !NOT_SHIPPED.test(file) && !(file in ALLOWED));
  const named: string[] = [];
  for (const file of files) {
    const text = readFileSync(path.join(REPO, file), 'utf8');
    if (/prism/i.test(file)) named.push(file);
    text.split('\n').forEach((line, index) => {
      if (/prism/i.test(withoutProvenance(file, line))) named.push(`${file}:${index + 1}`);
    });
  }
  expect(named).toEqual([]);
});
