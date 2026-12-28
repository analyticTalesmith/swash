// From ../prism src/logic/checks/check.ts at e84c223: the part of `checkWithRules` that chooses the design
// files in scope, validates them and resolves the rule layers. The rest of the check stays with the checks
// module, which calls this.
import type { ProjectFiles } from './data/projectFiles';
import { resolveRules } from './data/rules';
import { coversDesignFolder, isDesignFile, validateDesign, type Knowledge } from './data/store';
import type { Coverage } from './schemas/coverage';
import type { KnownDetector, Rule } from './schemas/rule';

export interface DesignValidation extends Pick<Coverage, 'read' | 'skipped'> {
  /** The shipped rules with the project's layer over them. */
  rules: Rule[];
}

/** These are read whatever paths are given, because every file in scope is judged by them. */
const ALWAYS_READ = ['design/rules', 'design/tokens', 'design/swash.json'];

/**
 * Validates the design files under `paths` (the whole design folder when none are given) and resolves the
 * project's rule layer over `shipped`. Throws a DesignFolderError listing every problem.
 */
export async function validateProject(
  files: ProjectFiles,
  {
    paths,
    shipped,
    detectors,
    knowledge,
  }: {
    paths?: readonly string[];
    shipped: readonly Rule[];
    detectors: ReadonlyMap<string, KnownDetector>;
    knowledge: () => Knowledge;
  },
): Promise<DesignValidation> {
  const listed = paths === undefined ? await listDesign(files) : await files.list(paths);
  const designFiles = listed.filter((item) => isDesignFile(item.file));
  if (paths !== undefined) {
    for (const folder of ALWAYS_READ) {
      const location = await files.locate(folder);
      if ('kind' in location) {
        const known = new Set(designFiles.map((item) => item.file));
        designFiles.push(...(await files.list([folder])).filter((item) => !known.has(item.file)));
      }
    }
  }
  const design = await validateDesign(
    files,
    designFiles,
    coversDesignFolder(paths),
    shipped,
    detectors,
    knowledge,
  );
  return { read: design.read, skipped: design.skipped, rules: resolveRules(shipped, design.rules) };
}

async function listDesign(files: ProjectFiles) {
  const location = await files.locate('design');
  return 'kind' in location && location.kind === 'folder' ? files.list(['design']) : [];
}
