// From ../prism src/logic/project/project.ts at e84c223, with the token part of projectListed.ts. It writes and
// cleans only the token projection (the CSS variables, the resolver, the Tailwind and shadcn maps, the token and
// component maps and DESIGN.md); the board and its pages are the surfaces module's.
import {
  BRAND_NOTES_FILE,
  CSS_FILE,
  DESIGN_FILE,
  DesignError,
  KNOWN_DETECTORS,
  MAP_FILE,
  SwashJson,
  REASONS_FILE,
  RESOLVER_FILE,
  THEME_FILE,
  TOKEN_FILE,
  compareText,
  isGenerated,
  loadShippedRules,
  projectDesignMd,
  projectMaps,
  projectTokens,
  validateProject,
  type ListedFile,
  type ProjectFiles,
} from '@swash/design';
import { corpus } from '../corpus';

export interface ProjectResult {
  written: string[];
  removed: string[];
  unchanged: string[];
  /** A file at a generated path that is the person's own, left as it is, with what to do about it. */
  kept: { file: string; why: string }[];
  /** What the projection changes for code that is already there; absent when there is nothing to say. */
  notes?: string[];
}

/** ADR 0019: with the Tailwind map only the brand's colors exist, in v4 and v3 alike. */
const TAILWIND_COLOURS_NOTE =
  "Tailwind's default colors are removed, so classes such as bg-gray-100 in existing code stop working: use the project's own colors instead.";

const KEPT_DESIGN_MD =
  'is your own file (it has no generated header), so it was left as it is. To let Swash write it, move it aside and run project again; reading a hand-written DESIGN.md into design/ is not built yet';

/** The text of a design file, or nothing when it is absent or cannot be read. */
async function readIfThere(files: ProjectFiles, listed: readonly ListedFile[], file: string) {
  return listed.some((item) => item.file === file && !item.unreadable)
    ? files.read(file)
    : undefined;
}

/**
 * Writes the token projection of a valid design folder. A file is written only when it changed; a generated
 * file no longer produced is removed; a hand-written file at a generated path stops the run before any write.
 */
export async function project(files: ProjectFiles): Promise<ProjectResult> {
  await validateProject(files, {
    shipped: await loadShippedRules(),
    detectors: KNOWN_DETECTORS,
    knowledge: corpus,
  });
  const location = await files.locate('design');
  const listed =
    'kind' in location && location.kind === 'folder' ? await files.list(['design']) : [];
  const tokenFiles = await Promise.all(
    listed
      .filter((item) => TOKEN_FILE.test(item.file) || THEME_FILE.test(item.file))
      .map(async ({ file }) => ({ file, data: JSON.parse(await files.read(file)) as unknown })),
  );
  const settings = listed.some((item) => item.file === 'design/swash.json')
    ? SwashJson.parse(JSON.parse(await files.read('design/swash.json')))
    : {};
  const componentFiles = await Promise.all(
    listed
      .filter((item) => /^design\/components\/[^/]+\.md$/.test(item.file) && !item.unreadable)
      .map(async ({ file }) => ({ file, text: await files.read(file) })),
  );
  const notes = {
    brief: await readIfThere(files, listed, 'design/brand/brief.md'),
    guidelines: await readIfThere(files, listed, BRAND_NOTES_FILE),
    reasons: await readIfThere(files, listed, REASONS_FILE),
  };
  const output = new Map([
    ...projectTokens(tokenFiles, settings),
    ...projectMaps(tokenFiles, componentFiles, settings),
    ...projectDesignMd(tokenFiles, componentFiles, notes),
  ]);
  const result: ProjectResult = { written: [], removed: [], unchanged: [], kept: [] };
  if (tokenFiles.length && settings.maps?.includes('tailwind'))
    result.notes = [TAILWIND_COLOURS_NOTE];
  const removals: string[] = [];
  for (const file of output.keys()) await files.checkGenerated(file);
  for (const item of listed.filter(
    (item) =>
      (CSS_FILE.test(item.file) || MAP_FILE.test(item.file) || item.file === RESOLVER_FILE) &&
      !output.has(item.file) &&
      !item.unreadable,
  )) {
    await files.checkGenerated(item.file);
    if (isGenerated(item.file, await files.read(item.file))) removals.push(item.file);
  }
  // DESIGN.md is at the repo root, outside the listed folder: a generated one no longer produced goes too.
  if (!output.has(DESIGN_FILE) && 'kind' in (await files.locate(DESIGN_FILE))) {
    await files.checkGenerated(DESIGN_FILE);
    if (isGenerated(DESIGN_FILE, await files.read(DESIGN_FILE))) removals.push(DESIGN_FILE);
  }
  for (const [file, text] of output) {
    const place = await files.locate(file);
    if ('kind' in place) {
      const existing = await files.read(file);
      if (!isGenerated(file, existing)) {
        // A hand-written DESIGN.md is the person's own file at the repo root: left alone, and the run goes on.
        if (file === DESIGN_FILE) {
          result.kept.push({ file, why: `${file} ${KEPT_DESIGN_MD}` });
          continue;
        }
        throw new DesignError(
          `${file} is not a generated file; move it, then run swash-local project`,
        );
      }
      if (existing === text) {
        result.unchanged.push(file);
        continue;
      }
    }
    result.written.push(file);
  }
  for (const file of result.written) await files.write(file, output.get(file) ?? '');
  for (const file of removals) {
    await files.remove(file);
    result.removed.push(file);
  }
  result.written.sort(compareText);
  result.removed.sort(compareText);
  result.unchanged.sort(compareText);
  return result;
}
