// plugin/scripts/look.mjs drawing several candidates at once, so they are compared side by side.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findBrowser } from '../../plugin/scripts/lib/devtools.mjs';
// @ts-expect-error As above.
import { lookPage } from '../../plugin/scripts/look.mjs';

const LOOK = path.resolve(import.meta.dirname, '../../plugin/scripts/look.mjs');

// A machine without Chrome or Edge skips these, as the look step's scenarios do.
let hasBrowser = true;
try {
  findBrowser();
} catch {
  hasBrowser = false;
  console.warn('look-compare: skipped, no Chrome or Edge');
}

const dir = mkdtempSync(path.join(os.tmpdir(), 'swash-compare-test-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** A solid square of one color, filling its own box. */
function square(name: string, color: string): string {
  const file = path.join(dir, name);
  writeFileSync(
    file,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="${color}"/></svg>`,
  );
  return file;
}

/** How many pixels of each color the browser's PNG (8 bit, RGB or RGBA, not interlaced) holds. */
function colors(file: string): Map<string, number> {
  const png = readFileSync(file);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const channels = png[25] === 6 ? 4 : 3;
  const data: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at))
    if (png.toString('latin1', at + 4, at + 8) === 'IDAT')
      data.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * channels;
  let previous = Buffer.alloc(stride);
  const counts = new Map<string, number>();
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels]! : 0;
      const b = previous[x]!;
      const c = x >= channels ? previous[x - channels]! : 0;
      const p = a + b - c;
      const paeth =
        Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c)
          ? a
          : Math.abs(p - b) <= Math.abs(p - c)
            ? b
            : c;
      line[x] = (line[x]! + [0, a, b, (a + b) >> 1, paeth][filter!]!) & 255;
    }
    for (let x = 0; x < stride; x += channels) {
      const color = line.toString('hex', x, x + 3);
      counts.set(color, (counts.get(color) ?? 0) + 1);
    }
    previous = line;
  }
  return counts;
}

const run = (files: string[], ...more: string[]) => {
  const out = path.join(dir, 'compare.png');
  execFileSync(process.execPath, [LOOK, ...files, ...more, '--out', out], { stdio: 'pipe' });
  const png = readFileSync(out);
  return { out, counts: colors(out), width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};

describe.skipIf(!hasBrowser)('comparing pictures at small sizes', () => {
  const sizes = ['--size', 'small=32x32', '--size', 'tab=16x16'];

  it('draws every picture at every size, a row for each size, with nothing over any of them', () => {
    const files = [square('a.svg', '#ff00ff'), square('b.svg', '#00ffff')];
    const { counts, width, height } = run(files, ...sizes);
    for (const color of ['ff00ff', '00ffff']) expect(counts.get(color)).toBe(32 * 32 + 16 * 16);
    // Two cells of 160 and their gaps wide; a heading, a label, the picture and a gap for each of two rows high.
    expect({ width, height }).toEqual({ width: 392, height: 248 });
  });

  it('keeps one picture’s small sizes clear of their labels', () => {
    const { counts, width } = run([square('a.svg', '#ff00ff')], ...sizes);
    // Each size keeps a cell of 160, so neighboring labels don't run into each other.
    expect(width).toBe(392);
    expect(counts.get('ff00ff')).toBe(32 * 32 + 16 * 16);
  });

  it('keeps each picture in its own styles when they are set inline for a font', () => {
    const styled = (name: string, color: string) => {
      const file = path.join(dir, name);
      writeFileSync(
        file,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.a{fill:${color}}</style><rect class="a" width="10" height="10"/></svg>`,
      );
      return file;
    };
    const fonts = path.join(dir, 'fonts.css');
    writeFileSync(fonts, '');
    const files = [styled('red.svg', '#ff0000'), styled('blue.svg', '#0000ff')];
    const { counts } = run(files, '--size', 'a=32x32', '--fonts', fonts);
    for (const color of ['ff0000', '0000ff']) expect(counts.get(color)).toBe(32 * 32);
  });

  it('labels pictures of one name by their folders', () => {
    const page = lookPage(
      [path.join(dir, 'one', 'mark.svg'), path.join(dir, 'two', 'mark.svg')],
      [{ label: 'a', width: 32, height: 32 }],
    ) as string;
    expect(page).toContain('<figcaption>one/mark</figcaption>');
    expect(page).toContain('<figcaption>two/mark</figcaption>');
  });

  it('draws on white, or on the ground named', () => {
    const file = square('a.svg', '#ff00ff');
    const onWhite = run([file], '--size', 'a=64x32').counts;
    expect(onWhite.get('008000')).toBeUndefined();
    // The square sits in the middle of a box twice its width, so half the box is ground.
    const onGreen = run([file], '--size', 'a=64x32', '--ground', '#008000').counts;
    expect(onGreen.get('008000')).toBe(32 * 32);
  });
});
