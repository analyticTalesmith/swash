import { compareText } from './projectFiles';

type Note = { id: string; supersedes?: string | undefined };

/**
 * Which note replaced each replaced decision note, by id. A note names the note it replaces in `supersedes`, and
 * the old note's file is never edited, so a replacement is read from the newer note. A note missing from the map
 * is current. Notes that replace each other in a loop are left out, since none of them can stand over the others;
 * so following the map from any note always ends.
 */
export function replacements(notes: readonly Note[]): Map<string, string> {
  const looped = new Set(replacementLoops(notes).flat());
  return new Map(
    notes.flatMap((note) =>
      note.supersedes === undefined || looped.has(note.supersedes)
        ? []
        : [[note.supersedes, note.id]],
    ),
  );
}

/** Each loop of notes that replace each other (A replaces B, which replaces A), its ids in order. */
export function replacementLoops(notes: readonly Note[]): string[][] {
  const replaces = new Map(
    notes.flatMap((note) => (note.supersedes === undefined ? [] : [[note.id, note.supersedes]])),
  );
  const loops = new Map<string, string[]>();
  for (const start of replaces.keys()) {
    const seen: string[] = [];
    let id: string | undefined = start;
    while (id !== undefined && !seen.includes(id)) {
      seen.push(id);
      id = replaces.get(id);
    }
    if (id === start) {
      const loop = seen.sort(compareText);
      loops.set(loop.join(' '), loop);
    }
  }
  return [...loops.values()];
}
