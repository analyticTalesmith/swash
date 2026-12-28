// The projects make-one-component.feature is about: a small design system and the samples of components.
export const tokens = JSON.stringify({
  color: {
    $type: 'color',
    primary: { $value: { colorSpace: 'srgb', components: [0, 0.3, 0.6] } },
    ink: { $value: { colorSpace: 'srgb', components: [0.1, 0.1, 0.1] } },
  },
});

/** A component's sample as the skills write one: a small page on the system's CSS, marked while it is a mockup. */
export const sample = (title: string, body: string, mockup = true): string =>
  `<!doctype html><html lang="en"${mockup ? ' data-swash-mockup' : ''}><head><meta charset="utf-8"><title>${title}</title><link rel="stylesheet" href="../css/index.css"></head><body>${body}</body></html>`;

export const priceCard = (price = '<p>$32</p>', color = 'var(--color-primary)'): string =>
  sample(
    'Price card',
    `<style>.price-card strong { color: ${color}; }</style><h2>Try it</h2><article class="price-card" data-swash-id="price-card"><strong>Starter kit</strong><div data-swash-id="price">${price}</div></article><h2>States</h2><p>Resting</p><p>Pointed at</p><p>Off</p>`,
  );
