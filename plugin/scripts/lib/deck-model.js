// A browser script, not a Node one: export-deck.mjs runs its whole text in the open deck, at the slide canvas, and
// reads the value, which is a promise of the deck's model for the PowerPoint file (ADR 0018). It measures, and
// writes nothing. A slide's text, boxes and images become items in the slide's own pixels. A slide with something
// that has no native PowerPoint form (a figure, a canvas, a transform, a filter) gets a `picture` reason instead,
// and the export draws it as a picture.
(async () => {
  await document.fonts.ready;
  const slides = [...document.querySelectorAll('section[data-swash-id]')];
  const canvas = slides[0]?.getBoundingClientRect();
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const hex = (r, g, b) =>
    [r, g, b]
      .map((v) => Math.round(v).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();

  /** A CSS colour as { hex, alpha }; the browser computes colours as rgb() unless the page used a newer space. */
  function colour(css) {
    const plain = /^rgba?\(([^)]+)\)$/.exec(css);
    if (plain) {
      const [r, g, b, a = 1] = plain[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(Number);
      return { hex: hex(r, g, b), alpha: a };
    }
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = css;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return { hex: hex(r, g, b), alpha: a / 255 };
  }

  const FIGURES = new Set(['SVG', 'CANVAS', 'VIDEO', 'IFRAME', 'OBJECT', 'EMBED']);
  const inlineLevel = (el) =>
    ['inline', 'inline-block', 'contents'].includes(getComputedStyle(el).display);
  const hidden = (el, style) =>
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.opacity === '0' ||
    el.hidden ||
    el.matches('aside.notes, script, style, template');
  /** True when everything inside is text-level, so the element is one block of text with runs. */
  const textLevel = (el) =>
    [...el.children].every(
      (child) =>
        child.tagName === 'BR' ||
        (!FIGURES.has(child.tagName.toUpperCase()) &&
          child.tagName !== 'IMG' &&
          inlineLevel(child) &&
          textLevel(child)),
    );

  const firstFamily = (style) =>
    style.fontFamily
      .split(',')[0]
      .trim()
      .replace(/^["']|["']$/g, '');
  const align = (style) =>
    ({ start: 'left', end: 'right', center: 'center', justify: 'justify', right: 'right' })[
      style.textAlign
    ] ?? 'left';
  const transform = (text, style) =>
    style.textTransform === 'uppercase'
      ? text.toUpperCase()
      : style.textTransform === 'lowercase'
        ? text.toLowerCase()
        : style.textTransform === 'capitalize'
          ? text.replace(/\b\p{L}/gu, (c) => c.toUpperCase())
          : text;

  /** The runs of text in some nodes of an element, each in the style of the element it sits in. */
  function runsOf(nodes, owner) {
    const runs = [];
    const keep = /^pre/.test(getComputedStyle(owner).whiteSpace);
    const visit = (node) => {
      if (node.nodeType === 3) {
        const style = getComputedStyle(node.parentElement);
        const text = transform(keep ? node.data : node.data.replace(/\s+/g, ' '), style);
        if (!text) return;
        const color = colour(style.color);
        const spacing = parseFloat(style.letterSpacing);
        runs.push({
          text,
          font: firstFamily(style),
          size: parseFloat(style.fontSize),
          bold: Number(style.fontWeight) >= 600,
          italic: style.fontStyle === 'italic',
          underline: style.textDecorationLine.includes('underline'),
          color: color.hex,
          alpha: color.alpha,
          spacing: Number.isNaN(spacing) ? 0 : spacing,
        });
      } else if (node.nodeType === 1 && node.tagName === 'BR') {
        runs.push({ lineBreak: true });
      } else if (node.nodeType === 1 && !hidden(node, getComputedStyle(node))) {
        node.childNodes.forEach(visit);
      }
    };
    nodes.forEach(visit);
    // Collapsed white space is trimmed at each end of a line, as the browser draws it.
    const words = runs.filter((r) => !r.lineBreak);
    if (!keep && words.length) {
      words[0].text = words[0].text.trimStart();
      words.at(-1).text = words.at(-1).text.trimEnd();
    }
    return runs.filter((r) => r.lineBreak || r.text);
  }

  function textItem(runs, box, style) {
    const words = runs.filter((r) => !r.lineBreak);
    if (!words.some((r) => r.text.trim())) return null;
    const lineHeight = parseFloat(style.lineHeight);
    const line = Number.isNaN(lineHeight) ? words[0].size * 1.2 : lineHeight;
    return {
      kind: 'text',
      ...box,
      align: align(style),
      lineHeight: Number.isNaN(lineHeight) ? null : lineHeight,
      oneLine: box.h < line * 1.5 && !runs.some((r) => r.lineBreak),
      runs,
    };
  }

  function convert(slide) {
    const slideBox = slide.getBoundingClientRect();
    const k = canvas.width / slideBox.width;
    const rectOf = (rect) => ({
      x: (rect.left - slideBox.left) * k,
      y: (rect.top - slideBox.top) * k,
      w: rect.width * k,
      h: rect.height * k,
    });
    const items = [];
    let picture = null;

    function walk(el) {
      const style = getComputedStyle(el);
      if (hidden(el, style)) return;
      if (FIGURES.has(el.tagName.toUpperCase())) {
        picture ??= `an inline ${el.tagName.toLowerCase()} figure has no native PowerPoint form`;
        return;
      }
      for (const [on, why] of [
        [style.transform !== 'none', 'a transformed element'],
        [style.filter !== 'none', 'a filter'],
        [style.clipPath !== 'none', 'a clip path'],
        [style.writingMode !== 'horizontal-tb', 'vertical text'],
      ])
        if (on) picture ??= `${why} has no native PowerPoint form`;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (el.tagName === 'IMG') {
        items.push({ kind: 'image', ...rectOf(rect), src: el.currentSrc || el.src, alt: el.alt });
        return;
      }
      if (el !== slide) {
        const fill = colour(style.backgroundColor);
        const widths = ['Top', 'Right', 'Bottom', 'Left'].map((s) =>
          parseFloat(style[`border${s}Width`]),
        );
        const edge =
          widths.every((w) => w > 0 && w === widths[0]) && style.borderTopStyle !== 'none';
        if (fill.alpha > 0 || edge)
          items.push({
            kind: 'box',
            ...rectOf(rect),
            fill:
              fill.alpha > 0
                ? { color: fill.hex, alpha: fill.alpha * Number(style.opacity) }
                : null,
            line: edge ? { color: colour(style.borderTopColor).hex, width: widths[0] } : null,
          });
      }
      if (!el.textContent.trim() && !el.querySelector('img')) return;
      if (textLevel(el)) {
        // The text sits inside the element's padding and border, and where centring puts it vertically: take the
        // content box across and the drawn text down.
        const edge = (side) =>
          parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`]);
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = range.getBoundingClientRect();
        const content = {
          left: rect.left + edge('Left'),
          width: rect.width - edge('Left') - edge('Right'),
          top: lines.height > 0 ? lines.top : rect.top + edge('Top'),
          height: lines.height > 0 ? lines.height : rect.height - edge('Top') - edge('Bottom'),
        };
        const item = textItem(runsOf(el.childNodes, el), rectOf(content), style);
        if (item) items.push(item);
        return;
      }
      for (const node of el.childNodes) {
        if (node.nodeType === 1) walk(node);
        else if (node.nodeType === 3 && node.data.trim()) {
          const range = document.createRange();
          range.selectNode(node);
          const item = textItem(runsOf([node], el), rectOf(range.getBoundingClientRect()), style);
          if (item) items.push(item);
        }
      }
    }
    [...slide.children].forEach(walk);

    let ground = colour(getComputedStyle(slide).backgroundColor);
    for (const el of [document.body, document.documentElement])
      if (ground.alpha === 0) ground = colour(getComputedStyle(el).backgroundColor);
    const heading = slide.querySelector('h1, h2, h3');
    const notes = (slide.querySelector('aside.notes')?.textContent ?? '')
      .trim()
      .replace(/\s+/g, ' ');
    const page = {
      x: slideBox.left + scrollX,
      y: slideBox.top + scrollY,
      width: slideBox.width,
      height: slideBox.height,
    };
    return {
      id: slide.getAttribute('data-swash-id'),
      title: slide.getAttribute('aria-label') ?? heading?.textContent.trim() ?? '',
      background: ground.alpha === 0 ? 'FFFFFF' : ground.hex,
      notes,
      picture,
      page,
      items,
    };
  }

  // The kit: the colours its custom properties name, in the order the page writes them.
  const kitColours = [];
  const rootStyle = getComputedStyle(document.documentElement);
  for (const sheet of document.styleSheets) {
    let rules = [];
    try {
      rules = [...sheet.cssRules];
    } catch {
      // A sheet from another origin can't be read; the deck has none.
    }
    for (const rule of rules) {
      if (!rule.selectorText || !/^(:root|html)$/.test(rule.selectorText.trim())) continue;
      for (const name of [...rule.style].filter((n) => n.startsWith('--'))) {
        const raw = rootStyle.getPropertyValue(name).trim();
        if (!raw || !CSS.supports('color', raw) || /^(var|inherit|initial|unset)/.test(raw))
          continue;
        const found = colour(raw);
        if (found.alpha === 1 && !kitColours.includes(found.hex)) kitColours.push(found.hex);
      }
    }
  }
  const family = (selector) => {
    const el = document.querySelector(selector);
    return el ? firstFamily(getComputedStyle(el)) : null;
  };
  const bodyFont = firstFamily(getComputedStyle(document.body));
  return {
    canvas: { width: canvas.width, height: canvas.height },
    theme: {
      headFont: family('h1') ?? family('h2') ?? bodyFont,
      bodyFont,
      colours: kitColours,
      ink: colour(getComputedStyle(document.body).color).hex,
    },
    slides: slides.map(convert),
  };
})();
