import { applyProposal, DesignFolderError, earlierNames, type ProjectFiles } from '@swash/design';

const SETTINGS = 'design/swash.json';

/**
 * Writes the settings file as `{}` when the project has none, and returns it if written. A proposal is written
 * into `design/`, and a design folder without its settings file is invalid, so apply would refuse it.
 */
export async function writeMissingSettings(files: ProjectFiles): Promise<string[]> {
  // Sync writes without validating first; a new settings file beside the earlier one would hide the notice.
  const earlier = await earlierNames(files);
  if (earlier) throw new DesignFolderError([earlier]);
  if ('kind' in (await files.locate(SETTINGS))) return [];
  await applyProposal(files, new Map([[SETTINGS, '{}\n']]));
  return [SETTINGS];
}
