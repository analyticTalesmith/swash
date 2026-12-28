// From ../prism src/logic/catalog/words.ts at e84c223.
const stop = new Set([
  'a',
  'an',
  'the',
  'to',
  'of',
  'on',
  'in',
  'for',
  'and',
  'or',
  'with',
  'is',
  'it',
  'my',
  'this',
  'that',
]);
/** The distinct words of a text, lower case, without stop words and with a plural -s dropped. */
export function words(text: string): string[] {
  return [
    ...new Set(
      (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
        .filter((word) => !stop.has(word))
        .map((word) => word.replace(/^(.{3,})s$/u, '$1')),
    ),
  ];
}
