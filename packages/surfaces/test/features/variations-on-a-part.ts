// The project variations-on-a-part.feature is about: a home page whose price sits in a starter kit block, and
// variations of that block, each a copy of the page in design/work.
import { html, listed, tokens } from './one-review-page';

const block = (body: string): string =>
  `<div class="kit" data-swash-id="kit-summary">${body}</div>`;

export const ORIGINAL = block(
  '<p><strong>Starter kit</strong> <span>A bottle and three concentrates</span></p><p class="cost"><span style="font-size:32px">$32</span> <span>+ $5 shipping</span></p>',
);

/** The home page, long enough to scroll, with `kit` as its starter kit block. */
export const home = (kit: string, folder = '', headline = 'Keep the bottle'): string =>
  html(
    'Home',
    `<header><a href="${folder}shops.html">Our shops</a></header><main><div class="hero" style="min-height:700px"><h1>${headline}</h1><div class="buy">${kit}<p>Refills are $6 each.</p></div></div><section style="height:1600px"><h2>How it works</h2></section></main>`,
  );

export const project = (): Record<string, string> => ({
  'design/swash.json': listed({ id: 'home', title: 'Home page', file: 'index.html' }),
  'design/tokens/color.json': tokens,
  'index.html': home(ORIGINAL),
});

const LABELS = ['B · Price first', 'C · One line', 'D · Spelled out'];
const WAYS = [
  block('<p><strong>$32</strong> Starter kit</p>'),
  block('<p>Starter kit, $32 plus $5 shipping</p>'),
  block('<dl><dt>Starter kit</dt><dd>$32</dd><dt>Shipping</dt><dd>$5</dd></dl>'),
];

/** Three variations of the starter kit block, each a copy of the home page with addresses that work from its folder. */
export function variations(headline?: string): Record<string, string> {
  return Object.fromEntries(
    WAYS.flatMap((way, i) => {
      const id = `price-${'bcd'.charAt(i)}`;
      return [
        [`design/work/${id}/index.html`, home(way, '../../../', i === 2 ? headline : undefined)],
        [
          `design/work/${id}/manifest.json`,
          JSON.stringify({
            id,
            stage: 'build',
            medium: 'web',
            canvas: 'desktop',
            part: {
              page: 'home',
              element: 'kit-summary',
              name: 'Starter kit',
              label: LABELS[i],
            },
          }),
        ],
      ];
    }),
  );
}

/**
 * The price's variations and one of the header's, on a home page whose header is marked as a part too.
 */
export function twoParts(): Record<string, string> {
  const marked = (page: string): string =>
    page.replace('<header>', '<header data-swash-id="site-header">');
  const files = { ...project(), ...variations() };
  const header = home(ORIGINAL, '../../../').replace('Our shops', 'Find a shop');
  return {
    ...Object.fromEntries(
      Object.entries(files).map(([file, text]) => [file, marked(text)] as const),
    ),
    'design/work/header-b/index.html': marked(header),
    'design/work/header-b/manifest.json': JSON.stringify({
      id: 'header-b',
      stage: 'build',
      medium: 'web',
      canvas: 'desktop',
      part: { page: 'home', element: 'site-header', name: 'Header', label: 'B · Shops first' },
    }),
  };
}
