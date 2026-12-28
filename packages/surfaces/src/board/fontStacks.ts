import type { Token } from '@swash/design';

/** A face the kit names that no font file loads, and the face that stands in for it. */
export type MissingFace = { role: string; face: string; standIn: string };

/** Faces every device has, which need no file; a stack's first one of these is what stands in for a missing face. */
const SYSTEM_FACES = new Set(
  [
    'arial',
    'helvetica',
    'verdana',
    'tahoma',
    'trebuchet ms',
    'georgia',
    'cambria',
    'times new roman',
    'courier new',
    'system-ui',
    'ui-sans-serif',
    'ui-serif',
    'ui-monospace',
    'serif',
    'sans-serif',
    'monospace',
  ].map((f) => f.toLowerCase()),
);
const isSystem = (face: string) => SYSTEM_FACES.has(face.toLowerCase());

/**
 * The font family tokens whose stacks name a face that no loaded font file supplies. A stack is fine when any of its
 * faces is loaded or when it opens with a face every device has; otherwise its first face is missing and the first
 * system face after it stands in.
 */
export function missingFaces(tokens: readonly Token[], loaded: readonly string[]): MissingFace[] {
  const have = new Set(loaded.map((f) => f.toLowerCase()));
  return tokens.flatMap((t) => {
    if (t.type !== 'fontFamily' || !Array.isArray(t.value)) return [];
    const stack = (t.value as unknown[]).map(String);
    const [face = ''] = stack;
    if (!face || isSystem(face) || stack.some((f) => have.has(f.toLowerCase()))) return [];
    return [
      {
        role: t.path.split('.').at(-1) ?? t.path,
        face,
        standIn: stack.find((f) => isSystem(f)) ?? 'the browser’s own face',
      },
    ];
  });
}
