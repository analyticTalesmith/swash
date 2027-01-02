import { shippedCorpus } from '@swash/knowledge';
import { defineTool, type LocalTool } from '@swash/registry';
import { z } from 'zod';
import { KNOWN_DETECTORS } from './data/detectors';
import { openProject, type ProjectFiles } from './data/projectFiles';
import { loadShippedRules } from './data/shipped';
import type { Knowledge } from './data/store';
import { validateProject } from './validate';

/** In words, when what was asked about held no file to validate, so a success is not read as a pass on it. */
async function nothingValidated(
  files: ProjectFiles,
  paths: readonly string[] | undefined,
  read: readonly { file: string }[],
): Promise<string | undefined> {
  if (paths === undefined)
    return read.length === 0 ? 'Nothing was validated: no design file was read.' : undefined;
  const named = new Set((await files.list(paths)).map(({ file }) => file));
  if (read.some(({ file }) => named.has(file))) return undefined;
  const none = 'No design file under the paths given was validated.';
  return read.length === 0
    ? none
    : `${none} Only the files that are always read (the settings, tokens and rules) were.`;
}

/**
 * Validates a project's design folder and resolves its rule layer, as the first half of Prism's `check`
 * does. It reads the user's files, so it runs locally only (ADR 0015), in the folder the front door started
 * in. An invalid folder throws a DesignFolderError naming every problem, so the command line exits as a
 * failed tool and MCP answers with an error, as Prism's check did.
 */
export function validateDesignTool(knowledge: () => Knowledge = shippedCorpus): LocalTool {
  return defineTool({
    id: 'validate-design',
    title: 'Validate the design folder',
    kind: 'verifier',
    runs: 'local',
    description:
      "Validates the project's design/ folder: its settings, brief, decisions, components, contracts, flows, tokens and themes, and its rule layer in design/rules/. When the folder is valid, returns which files were read and skipped and how many rules run, with a note when nothing asked about was validated (with listRules, every rule in effect with the layer it comes from and whether it is off); otherwise fails with every problem as `file: field: message`. Give paths to validate only those files (the rule layer, tokens and settings are always read).",
    input: z.strictObject({
      paths: z
        .array(z.string().min(1))
        .min(1)
        .optional()
        .describe('Files or folders to validate, relative to the project root.'),
      listRules: z
        .boolean()
        .optional()
        .describe('List every rule in effect with its layer; by default only their count.'),
    }),
    example: {},
    run: async ({ paths, listRules }, root) => {
      const files = await openProject(root);
      const result = await validateProject(files, {
        ...(paths ? { paths } : {}),
        shipped: await loadShippedRules(),
        detectors: KNOWN_DETECTORS,
        knowledge,
      });
      const note = await nothingValidated(files, paths, result.read);
      return {
        ...(note ? { note } : {}),
        read: result.read,
        skipped: result.skipped,
        // A rule the project's layer turns off is in effect but does not run.
        rulesRun: result.rules.filter((rule) => rule.off === undefined).length,
        ...(listRules
          ? {
              rules: result.rules.map(({ record, layer, off }) => ({
                id: record.id,
                tier: record.tier,
                layer,
                ...(off === undefined ? {} : { off }),
              })),
            }
          : {}),
      };
    },
  });
}
