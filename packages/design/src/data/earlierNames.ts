// Swash wrote Prism's names into projects until ADR 0024 renamed them to swash. The earlier names are not read
// (no fallback, so every reader keeps one name); a project that still has them is told once what to rename.
import type { Problem } from '../schemas/designFolder';
import { isGenerated, THEME_FILE, TOKEN_FILE } from './generatedFiles';
import type { ProjectFiles } from './projectFiles';

const EARLIER_SETTINGS = 'design/prism.json';
const SETTINGS = 'design/swash.json';
const EARLIER_ATTRIBUTE = /\bdata-prism-[a-z]/;

function hasEarlierExtension(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  return Object.entries(value).some(
    ([key, inner]) =>
      (key === '$extensions' && typeof inner === 'object' && inner !== null && 'prism' in inner) ||
      hasEarlierExtension(inner),
  );
}

/**
 * The one problem naming every earlier name in the design folder and the rename to make, or undefined when it
 * has none. The whole folder is looked at, whatever paths a tool was given, so the notice is the same each time.
 */
export async function earlierNames(files: ProjectFiles): Promise<Problem | undefined> {
  const location = await files.locate('design');
  if (!('kind' in location) || location.kind !== 'folder') return undefined;
  const listed = (await files.list(['design'])).filter((item) => item.unreadable === undefined);
  const renames: string[] = [];
  const names = new Set(listed.map((item) => item.file));
  if (names.has(EARLIER_SETTINGS) && !names.has(SETTINGS))
    renames.push(`rename ${EARLIER_SETTINGS} to ${SETTINGS}`);
  const attributes: string[] = [];
  const extensions: string[] = [];
  for (const { file } of listed) {
    const tokens = TOKEN_FILE.test(file) || THEME_FILE.test(file);
    if (!file.endsWith('.html') && !tokens) continue;
    const text = await files.read(file);
    // What Swash generated, under either name, is no reason to refuse: the tool that writes it replaces it.
    if (isGenerated(file, text)) continue;
    if (tokens) {
      try {
        if (hasEarlierExtension(JSON.parse(text))) extensions.push(file);
      } catch {
        // A token file that is not JSON is the validation's problem to name.
      }
    } else if (EARLIER_ATTRIBUTE.test(text)) attributes.push(file);
  }
  if (attributes.length > 0)
    renames.push(`rename data-prism-* attributes to data-swash-* in ${attributes.join(', ')}`);
  if (extensions.length > 0)
    renames.push(`rename $extensions.prism to $extensions.swash in ${extensions.join(', ')}`);
  if (renames.length === 0) return undefined;
  return {
    file: 'design',
    field: '(earlier names)',
    message: `has names Swash wrote before it renamed them, and it no longer reads them: ${renames.join('; ')}`,
  };
}
