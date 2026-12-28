// What variations-on-a-part.feature's one check scenario doesn't pin: what a variation's styles and addresses may do.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openProject } from '@swash/design';
import { afterAll, describe, expect, it } from 'vitest';
import { checkVariation } from '../src/checks/variations';

const made: string[] = [];
afterAll(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

const page = (folder: string, part: string): string =>
  `<!doctype html><title>Home</title><body><img src="${folder}a.png" srcset="${folder}a.png 1x, ${folder}b.png 2x"><div style="background:url(${folder}a.png)"></div><div data-swash-id="p">${part}</div><p>Rest</p></body>`;

/** What the check says of a variation whose part holds `part`. */
async function judge(part: string): Promise<string | undefined> {
  const root = mkdtempSync(path.join(tmpdir(), 'swash-variation-'));
  made.push(root);
  mkdirSync(path.join(root, 'design/work/v'), { recursive: true });
  writeFileSync(path.join(root, 'index.html'), page('', '$32'));
  writeFileSync(path.join(root, 'design/work/v/index.html'), page('../../../', part));
  writeFileSync(
    path.join(root, 'design/work/v/manifest.json'),
    JSON.stringify({
      id: 'v',
      stage: 'build',
      medium: 'web',
      canvas: 'desktop',
      part: { page: 'home', element: 'p', name: 'Price', label: 'B · Price first' },
    }),
  );
  const result = await checkVariation(await openProject(root), 'design/work/v/manifest.json', {
    pages: [{ id: 'home', title: 'Home', file: 'index.html' }],
  });
  return result && 'finding' in result ? result.finding?.message : undefined;
}

const style = (css: string) => `<style>${css}</style><b>$32</b>`;

describe('a variation of a part', () => {
  it.each([
    [
      'the part and what is in it',
      '[data-swash-id="p"] b, [data-swash-id="p"]:hover { color: red }',
    ],
    ['any quoting', "[data-swash-id='p'] b { x: 1 } [data-swash-id=p] > b { x: 1 }"],
    ['rules by width', '@media (min-width: 40em) { [data-swash-id="p"] b { x: 1 } }'],
    ['its own movement', '@keyframes in { from { opacity: 0 } }'],
  ])('may style %s, with addresses rewritten for its folder', async (_what, css) => {
    expect(await judge(style(css))).toBeUndefined();
  });

  it.each([
    ['a rule for the page', 'p { display: none }'],
    ['what comes after the part', '[data-swash-id="p"] ~ p { display: none }'],
    ['what comes next to it', '[data-swash-id="p"]:not(.a) + p { x: 1 }'],
    ['what holds it', 'body:has([data-swash-id="p"]) p { x: 1 }'],
    ['a sheet from elsewhere', '@import url(x.css);'],
    ['a typeface for the whole page', '@font-face { font-family: a; src: url(a.woff) }'],
  ])('is reported for styles that reach %s', async (_what, css) => {
    expect(await judge(style(css))).toContain('reach outside');
  });

  it('is reported, not fatal, when its styles cannot be read', async () => {
    expect(await judge(style('[data-swash-id="p"] {'))).toContain('cannot be read');
  });

  it.each([
    '<script>document.body.textContent = ""</script>',
    '<link rel="stylesheet" href="x.css">',
  ])('is reported for adding %s', async (added) => {
    expect(await judge(added)).toContain('reach outside');
  });
});
