/**
 * Runs in the drawn page and answers its HTML as the browser drew it, made to be opened from disk after the server
 * stops: styles written into the page (the server's own style sheets as the browser holds them), same-origin
 * pictures and fonts as data addresses, what was typed or drawn kept, and nothing left that runs. A string, not a
 * function, so no bundler adds its helpers to what the page evaluates.
 */
export const SNAPSHOT_SCRIPT = `(async () => {
  const LIMIT = 4_000_000;
  const local = (address) => new URL(address, document.baseURI).origin === location.origin;
  const data = async (address) => {
    try {
      if (!local(address)) return address;
      const answer = await fetch(address);
      if (!answer.ok) return address;
      const blob = await answer.blob();
      if (blob.size > LIMIT) return address;
      return await new Promise((done) => {
        const reader = new FileReader();
        reader.onload = () => done(reader.result);
        reader.readAsDataURL(blob);
      });
    } catch {
      return address;
    }
  };
  const inline = async (css, base) => {
    const found = [...css.matchAll(/url\\(\\s*(["']?)(?!data:|#)([^"')]+)\\1\\s*\\)/g)];
    const swaps = new Map();
    for (const [whole, , address] of found)
      if (!swaps.has(whole))
        swaps.set(whole, 'url("' + (await data(new URL(address, base).href)) + '")');
    for (const [from, to] of swaps) css = css.split(from).join(to);
    return css;
  };
  const styles = async (sheet) => {
    let css = '';
    for (const rule of sheet.cssRules)
      css +=
        rule instanceof CSSImportRule && rule.styleSheet && local(rule.href)
          ? await styles(rule.styleSheet)
          : (await inline(rule.cssText, sheet.href || document.baseURI)) + '\\n';
    return sheet.media.mediaText ? '@media ' + sheet.media.mediaText + ' {\\n' + css + '}\\n' : css;
  };
  const style = (css) => {
    const el = document.createElement('style');
    el.textContent = css;
    return el;
  };
  for (const sheet of [...document.styleSheets]) {
    let css;
    try {
      css = await styles(sheet);
    } catch {
      continue; // Another site's style sheet keeps its link.
    }
    sheet.ownerNode.replaceWith(style(css));
  }
  for (const sheet of document.adoptedStyleSheets) document.head.append(style(await styles(sheet)));
  for (const image of document.querySelectorAll('img')) {
    const shown = image.currentSrc || image.src;
    if (!shown) continue;
    image.setAttribute('src', await data(shown));
    image.removeAttribute('srcset');
    image.removeAttribute('loading');
    if (image.parentElement.tagName === 'PICTURE')
      for (const source of image.parentElement.querySelectorAll('source')) source.remove();
  }
  // A drawing taken from another file (an icon sheet) cannot be fetched from disk, so it is brought in.
  const sheets = new Map();
  for (const use of document.querySelectorAll('use')) {
    const address = use.getAttribute('href') || use.getAttribute('xlink:href') || '';
    const [file, id] = address.split('#');
    if (!file || !id || !local(file)) continue;
    if (!sheets.has(file))
      sheets.set(
        file,
        await fetch(file)
          .then((answer) => answer.text())
          .then((text) => new DOMParser().parseFromString(text, 'image/svg+xml'))
          .catch(() => null),
      );
    const symbol = sheets.get(file)?.getElementById(id);
    if (!symbol) continue;
    if (!document.getElementById(id)) {
      const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      holder.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
      holder.setAttribute('aria-hidden', 'true');
      holder.append(document.importNode(symbol, true));
      document.body.append(holder);
    }
    use.removeAttribute('xlink:href');
    use.setAttribute('href', '#' + id);
  }
  for (const canvas of document.querySelectorAll('canvas')) {
    const image = document.createElement('img');
    try {
      image.src = canvas.toDataURL();
    } catch {
      continue;
    }
    for (const { name, value } of canvas.attributes) image.setAttribute(name, value);
    image.width = canvas.width;
    image.height = canvas.height;
    canvas.replaceWith(image);
  }
  for (const field of document.querySelectorAll('input, textarea, option')) {
    if (field.type === 'password' || field.type === 'hidden') field.removeAttribute('value');
    else if (field.tagName === 'TEXTAREA') field.textContent = field.value;
    else if (field.tagName === 'OPTION') field.toggleAttribute('selected', field.selected);
    else {
      field.setAttribute('value', field.value);
      field.toggleAttribute('checked', field.checked);
    }
  }
  const gone =
    'script, noscript, base, link[rel~="modulepreload"], link[rel~="preload"], link[rel~="prefetch"], meta[http-equiv]';
  for (const el of document.querySelectorAll(gone)) el.remove();
  for (const el of document.querySelectorAll('*'))
    for (const { name, value } of [...el.attributes])
      if (name.startsWith('on') || /^\\s*javascript:/i.test(value)) el.removeAttribute(name);
  for (const link of document.querySelectorAll('a[href]:not([href^="#"])'))
    link.setAttribute('href', '#');
  for (const frame of document.querySelectorAll('iframe')) {
    frame.removeAttribute('src');
    frame.removeAttribute('srcdoc');
  }
  return '<!doctype html>\\n' + document.documentElement.outerHTML + '\\n';
})()`;
