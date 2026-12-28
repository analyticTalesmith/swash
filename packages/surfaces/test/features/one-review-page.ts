// The projects review-page.feature's one-page rules are about: built pages, a brand kit and a set of options.
import { read } from '../support';

export const tokens = JSON.stringify({
  color: {
    primary: { $type: 'color', $value: { colorSpace: 'srgb', components: [0, 0.3, 0.6] } },
  },
});
export const html = (title: string, body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;
export const listed = (...pages: { id: string; title: string; url?: string; file?: string }[]) =>
  JSON.stringify({ media: ['web'], pages });

/** A project with tokens and the pages Home and Prices. */
export const twoPages = (): Record<string, string> => ({
  'design/swash.json': listed(
    { id: 'home', title: 'Home', file: 'index.html' },
    { id: 'prices', title: 'Prices', file: 'prices.html' },
  ),
  'design/tokens/color.json': tokens,
  'index.html': html('Home', '<main><h1>Keep the bottle</h1><p>Refill it.</p></main>'),
  'prices.html': html('Prices', '<main><h1>What it costs</h1></main>'),
});

/** Options of one stage in design/work, each with its label: `ids` become "A · …", "B · …". */
export function options(ids: readonly string[], stage = 'layout'): Record<string, string> {
  return Object.fromEntries(
    ids.flatMap((id, i) => {
      const letter = String.fromCharCode(65 + i);
      return [
        [
          `design/work/${id}/index.html`,
          html(
            id,
            `<p data-swash-id="option-label">${letter} · ${id}</p><h1 data-swash-id="heading">Heading ${letter}</h1>`,
          ),
        ],
        [
          `design/work/${id}/manifest.json`,
          JSON.stringify({ id, stage, medium: 'web', canvas: 'phone' }),
        ],
      ];
    }),
  );
}

export interface Listed {
  key: string;
  group: string;
  name: string;
  copy?: string;
  reason?: string;
}

/** What the written review page lists, in its order. */
export function items(root: string): Listed[] {
  const page = read(root, 'design/board/review.html');
  const json = /<script type="application\/json" id="review-data">(.*?)<\/script>/s.exec(page)?.[1];
  return (JSON.parse(json ?? '') as { items: Listed[] }).items;
}
