// From ../prism src/logic/apply/apply.ts at e84c223, with its input from ../prism src/schemas/apply.ts.
import {
  COMPONENT_SAMPLE,
  DecisionNote,
  DesignError,
  KNOWN_DETECTORS,
  Slug,
  applyProposal,
  compareText,
  loadShippedRules,
  validateProject,
  type ProjectFiles,
} from '@swash/design';
import { corpus } from '../corpus';
import { stringify } from 'yaml';
import { z } from 'zod';
import { project } from '../project/project';

const ApplyNote = DecisionNote.omit({ date: true, files: true }).extend({
  considered: DecisionNote.shape.considered.optional(),
  why: z.string().min(1),
});

export const ApplyInput = z.strictObject({
  proposal: Slug.describe('The proposal folder under design/work/ that the person accepted.'),
  note: ApplyNote.describe(
    'The decision note: id, decision, reasonType (requirement, evidence or preference), why, and optionally the options considered.',
  ),
});

/**
 * Moves an accepted proposal from design/work/ into design/ with a decision note dated by `clock`, then
 * projects the tokens. The result is validated and projected in memory first, so everything is checked before
 * anything is written, and a failed write is undone; a process stopped partway can leave some files written.
 * The proposal folder is left as it is.
 */
export async function apply(
  { proposal, note }: z.output<typeof ApplyInput>,
  files: ProjectFiles,
  clock: () => Date,
) {
  const folder = `design/work/${proposal}`;
  const location = await files.locate(folder);
  if (!('kind' in location) || location.kind !== 'folder')
    throw new DesignError(`${folder}/ does not exist`);
  const listed = await files.list([folder]);
  const applied = listed.filter((item) =>
    /^(tokens|components|contracts|flows|playbooks|rules|brand)\//.test(
      item.file.slice(folder.length + 1),
    ),
  );
  if (!applied.length)
    throw new DesignError(
      `proposal ${proposal} has nothing to apply: put files under tokens/, components/, contracts/, flows/, playbooks/, rules/ or brand/`,
    );
  const changes = new Map<string, string | undefined>();
  const written: string[] = [],
    unchanged: string[] = [];
  for (const item of applied) {
    const inner = item.file.slice(folder.length + 1);
    if (
      !COMPONENT_SAMPLE.test(inner) &&
      !/^(?:tokens\/(?:themes\/[^/]+\/)?[^/]+\.json|(?:components|contracts|flows|playbooks)\/[^/]+\.md|rules\/[^/]+\.yaml|brand\/.+)$/.test(
        inner,
      )
    )
      throw new DesignError(`${inner} would not be a known design file`);
    const dest = `design/${inner}`;
    const text = await files.read(item.file);
    const loc = await files.locate(dest);
    if ('kind' in loc && loc.kind === 'file' && (await files.read(dest)) === text)
      unchanged.push(dest);
    else {
      written.push(dest);
      changes.set(dest, text);
    }
  }
  if (!written.length) throw new DesignError(`proposal ${proposal} changes nothing in design/`);
  const notePath = `design/decisions/${note.id}.md`;
  if ('kind' in (await files.locate(notePath)))
    throw new DesignError(`${notePath} already exists; choose another note id`);
  written.sort(compareText);
  unchanged.sort(compareText);
  const date = clock();
  const day = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart('00'.length, '0'),
    String(date.getDate()).padStart('00'.length, '0'),
  ].join('-');
  changes.set(
    notePath,
    `---\n${stringify({ id: note.id, date: day, decision: note.decision, reasonType: note.reasonType, considered: note.considered ?? [], files: written })}---\n\n${note.why}\n`,
  );
  const designLocation = await files.locate('design');
  const existing = 'kind' in designLocation ? await files.list(['design']) : [];
  const virtual: ProjectFiles = {
    ...files,
    async read(file) {
      return changes.get(file) ?? files.read(file);
    },
    async locate(file) {
      if (changes.has(file))
        return changes.get(file) === undefined
          ? { refused: 'does not exist' }
          : { kind: 'file', real: file };
      return files.locate(file);
    },
    async list(paths) {
      const base = paths?.includes('design') ? existing : await files.list(paths);
      return [
        ...new Map(
          [
            ...base.filter((x) => !changes.has(x.file)),
            ...[...changes]
              .filter(
                ([file, value]) =>
                  value !== undefined &&
                  (!paths || paths.some((path) => file === path || file.startsWith(`${path}/`))),
              )
              .map(([file]) => ({ file })),
          ].map((x) => [x.file, x]),
        ).values(),
      ].sort((a, b) => compareText(a.file, b.file));
    },
    write(file, text) {
      changes.set(file, text);
      return Promise.resolve();
    },
    remove(file) {
      changes.set(file, undefined);
      return Promise.resolve();
    },
  };
  await validateProject(virtual, {
    shipped: await loadShippedRules(),
    detectors: KNOWN_DETECTORS,
    knowledge: corpus,
  });
  const projected = await project(virtual);
  await applyProposal(files, changes);
  return {
    proposal,
    written,
    unchanged,
    left: listed
      .filter((item) => !applied.includes(item))
      .map((item) => item.file)
      .sort(compareText),
    note: notePath,
    projected,
  };
}
