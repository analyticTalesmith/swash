// The brand kit page sets an inline error's help text in the kit's danger color. Since the colour generator's
// `color.danger` is a fill and `color.danger-text` its text shade, the
// page must take the text shade, or the error text misses the text floor.
import { formatHex, oklch, wcagContrast } from 'culori';
import { expect, it } from 'vitest';
import { generateTool } from '@swash/system';
import { makeProject, projectAndWriteBoard, read, writeFiles } from './support';

type Answer = { files: { path: string; tokens: { color: Record<string, { $value: Value }> } }[] };
type Value = { colorSpace: string; components: [number, number, number] };

const toColor = ({ colorSpace, components: [a, b, c] }: Value) =>
  colorSpace === 'srgb'
    ? { mode: 'rgb' as const, r: a, g: b, b: c }
    : oklch({ mode: 'oklch', l: a, c: b, h: c });

it('sets an inline error in a colour that meets the text floor on the ground, light and dark', async () => {
  const root = makeProject({ 'design/swash.json': '{}' });
  const answer = (await generateTool.run(
    generateTool.input.parse({
      generator: 'colour',
      input: { brand: '#f97316', scheme: 'dark-with-accent' },
    }),
    root,
  )) as Answer;
  for (const file of answer.files)
    writeFiles(root, { [`design/tokens/${file.path}`]: JSON.stringify(file.tokens) });
  await projectAndWriteBoard(root);
  const html = read(root, 'design/board/kit.html');

  const role = /\.kit-field\[data-state=error\] \.kit-help\{color:var\((--k-[a-z-]+)\)\}/.exec(
    html,
  )?.[1];
  const token = new RegExp(`${role}:var\\(--color-([a-z-]+)\\)`).exec(html)?.[1];
  expect(token).toBeDefined();
  for (const file of answer.files) {
    const colors = file.tokens.color;
    const ink = toColor(colors[token!]!.$value);
    for (const ground of ['ground', 'surface', 'surface-raised'])
      expect(
        wcagContrast(ink, toColor(colors[ground]!.$value)),
        `${file.path} ${token} ${formatHex(ink)} on ${ground}`,
      ).toBeGreaterThanOrEqual(4.5);
  }
});
