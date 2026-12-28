// From ../prism src/data/sourcePositions.ts at e84c223.
export function decodedPositions(
  raw: string,
  decoded: string,
  offset: number,
  pattern: RegExp,
  decode: (part: string, next: string) => string,
): number[] {
  const positions: number[] = [];
  let index = 0;
  for (const match of raw.matchAll(pattern)) {
    const start = match.index;
    for (; index < start; index++) positions.push(offset + index);
    const value = decode(match[0], raw[start + match[0].length] ?? '');
    for (let i = 0; i < value.length; i++) positions.push(offset + start);
    index = start + match[0].length;
  }
  for (; index < raw.length; index++) positions.push(offset + index);
  if (positions.length !== decoded.length)
    throw new Error('the positions of its decoded text could not be matched to the source');
  return positions;
}
