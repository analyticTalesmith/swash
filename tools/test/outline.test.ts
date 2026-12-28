// plugin/scripts/outline.mjs turns a logo's live text into shapes with the installed browser.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error The plugin's scripts are plain JavaScript with no types; they are read as the plugin ships them.
import { findBrowser } from '../../plugin/scripts/lib/browser-pdf.mjs';
// @ts-expect-error As above.
import { outline } from '../../plugin/scripts/outline.mjs';

// A machine without Chrome or Edge skips these, as the publication export's tests do.
let hasBrowser = true;
try {
  findBrowser();
} catch {
  hasBrowser = false;
  console.warn('outline: skipped, no Chrome or Edge');
}

const dir = mkdtempSync(path.join(os.tmpdir(), 'swash-outline-test-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

async function outlined(body: string, size = 'viewBox="100 0 200 60"') {
  const file = path.join(dir, 'logo.svg');
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" ${size}>${body}</svg>`);
  return (await outline(file)) as { svg: string; fonts: string[] };
}

/** Every x and every y the path data names. */
function points(svg: string) {
  const numbers = [...svg.matchAll(/ d="([^"]+)"/g)].flatMap((m) =>
    (m[1]!.match(/-?[\d.]+/g) ?? []).map(Number),
  );
  return {
    xs: numbers.filter((_, i) => i % 2 === 0),
    ys: numbers.filter((_, i) => i % 2 === 1),
  };
}

describe.skipIf(!hasBrowser)('turning a logo’s text into shapes', () => {
  it('puts each letter’s outline where the text stood, and leaves the rest alone', async () => {
    const { svg, fonts } = await outlined(
      '<rect id="ground" x="100" width="200" height="60" fill="#eee"/>' +
        '<g transform="translate(1000 0)" font-family="Georgia, serif" font-size="40">' +
        '<text x="120" y="50" fill="#c00" transform="scale(1)">HI</text></g>',
    );
    expect(svg).not.toContain('<text');
    expect(svg).toContain('<rect id="ground"');
    // The groups around the text and the text's own paint and transform are kept, so it is drawn as before.
    expect(svg).toMatch(
      /<g transform="translate\(1000 0\)"[^>]*><g fill="#c00" transform="scale\(1\)"><path d="M/,
    );
    const { xs, ys } = points(svg);
    // Capitals stand on the baseline, start just right of x, and are about 0.7 em tall.
    expect(Math.max(...ys)).toBeCloseTo(50, 0);
    expect(Math.min(...ys)).toBeGreaterThan(20);
    expect(Math.min(...ys)).toBeLessThan(24);
    expect(Math.min(...xs)).toBeGreaterThan(120);
    expect(Math.min(...xs)).toBeLessThan(124);
    expect(Math.max(...xs)).toBeLessThan(180);
    expect(fonts.join()).toMatch(/\w/);
  });

  it('turns text knocked out in a mask into shapes too, since a one-color mark cuts letters that way', async () => {
    const { svg } = await outlined(
      '<mask id="cut"><rect width="400" height="60" fill="#fff"/><text x="120" y="40" font-size="30">A</text></mask>' +
        '<rect x="100" width="200" height="60" mask="url(#cut)"/>',
    );
    expect(svg).not.toContain('<text');
    expect(svg).toMatch(/<mask id="cut">.*<path d="M.*<\/mask>/s);
  });

  const WORD = '<text x="120" y="40" font-size="30" font-family="Georgia, serif">HI</text>';
  const data = (svg: string) => / d="([^"]+)"/.exec(svg)?.[1];

  it('draws the letters at their size when the SVG gives a width and height but no viewBox', async () => {
    const { svg } = await outlined(WORD, 'width="200" height="60"');
    expect(Math.max(...points(svg).ys)).toBeCloseTo(40, 0);
    expect(Math.min(...points(svg).xs)).toBeGreaterThan(120);
  });

  it.each([
    ['a background on the SVG', '<style>svg{background:#111}</style>' + WORD],
    [
      'a script',
      WORD +
        '<script>addEventListener("DOMContentLoaded",()=>document.querySelectorAll("text").forEach((t)=>(t.textContent="WWWW")))</script>',
    ],
    ['a CSS transform on a group', '<g style="transform:translate(30px,0px)">' + WORD + '</g>'],
  ])('is not thrown off by %s', async (_name, body) => {
    const plain = await outlined(WORD);
    expect(data((await outlined(body)).svg)).toBe(data(plain.svg));
  });

  it('keeps the type a style rule sets by the id of a group', async () => {
    const styled = await outlined(
      '<style>#word text{font-size:30px;font-family:Georgia,serif}</style><g id="word"><text x="120" y="40">HI</text></g>',
    );
    expect(data(styled.svg)).toBe(data((await outlined(WORD)).svg));
  });
});

describe.skipIf(!hasBrowser)('saying when letters overlap', () => {
  const set = (spacing: number) =>
    outlined(
      `<text x="120" y="40" font-size="30" font-family="Georgia, serif" letter-spacing="${spacing}">OO</text>`,
    ) as Promise<{ svg: string; overlaps: boolean }>;

  it('says so when outlines cross, since an even-odd cut would show holes there', async () => {
    expect((await set(-12)).overlaps).toBe(true);
  });

  it('says so when crossbars at one height run together, sharing their edge lines', async () => {
    const drawn = await outlined(
      '<text x="120" y="40" font-size="30" font-family="Arial, sans-serif" letter-spacing="-6">TT</text>',
    );
    expect((drawn as { overlaps: boolean }).overlaps).toBe(true);
  });

  it('says nothing of letters that stand apart', async () => {
    expect((await set(2)).overlaps).toBe(false);
  });
});
