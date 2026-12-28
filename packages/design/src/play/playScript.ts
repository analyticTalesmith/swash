/**
 * Moves a page's sliders: a function of the declared sliders (`PageControls`) that runs in the page and answers
 * `{ to, stop }`. `to` takes where every slider is, by its id; a place between two levels blends them. Values reach the
 * page only through `setProperty`, which holds one value for one property, so none can add a rule or load anything. The
 * page's own values are read once and again when the window changes size, so a move only writes what changed.
 *
 * A string, not a function, because two scripts carry it: the review panel in a project's page, which is written as text,
 * and the one the checks run, where a bundler would add its helpers.
 */
export const PLAY_SCRIPT = `(sliders) => {
  const sheet = new CSSStyleSheet();
  const still = new CSSStyleSheet();
  still.replaceSync('* { transition: none !important }');
  const rule = ({ part, from }) => {
    const at = sheet.cssRules.length;
    sheet.insertRule(from ? '@media (min-width: ' + from + ') { x {} }' : 'x {}', at);
    const made = from ? sheet.cssRules[at].cssRules[0] : sheet.cssRules[at];
    // A selector the browser can't read is ignored, which leaves a rule for nothing.
    made.selectorText = part;
    return made;
  };
  // A wider screen's rules come later, so they win over the same property set for every width.
  const changes = sliders.controls
    .flatMap(({ id, changes }) => changes.map((change) => ({ ...change, id })))
    .sort((a, b) => (parseFloat(a.from) || 0) - (parseFloat(b.from) || 0));
  for (const change of changes) Object.assign(change, { rule: rule(change), now: null, own: null });

  /** What the page itself gives a part, in a form that can be blended, or null when there is none. */
  const ownValue = ({ part, set }) => {
    let element;
    try {
      element = document.querySelector(part);
    } catch {
      return null;
    }
    if (!element) return null;
    const style = getComputedStyle(element);
    const value = style.getPropertyValue(set).trim();
    // Its computed form is in pixels, which can't be blended with the plain number a slider gives.
    if (set === 'line-height')
      return String(value === 'normal' ? 1.2 : parseFloat(value) / parseFloat(style.fontSize));
    return value === 'normal' ? '0px' : value || null;
  };
  const valueAt = ({ to, as, set, own }, place) => {
    const low = Math.floor(place);
    const share = place - low;
    const [a, b] = [to[low], to[low + 1]];
    const nearest = share < 0.5 ? a : b;
    if (share === 0 || a === b || as === 'switch') return nearest;
    const [x, y] = [a ?? own, b ?? own];
    if (x === null || y === null) return nearest;
    const mixed =
      as === 'color'
        ? 'color-mix(in oklab, ' + x + ', ' + y + ' ' + (share * 100).toFixed(1) + '%)'
        : 'calc((' + x + ') * ' + (1 - share).toFixed(3) + ' + (' + y + ') * ' + share.toFixed(3) + ')';
    return set.startsWith('--') || CSS.supports(set, mixed) ? mixed : nearest;
  };
  const give = (change, value) => {
    if (value === change.now) return;
    if (value === null) change.rule.style.removeProperty(change.set);
    else change.rule.style.setProperty(change.set, value, 'important');
    change.now = value;
  };
  const adopt = (...ours) => {
    document.adoptedStyleSheets = [
      ...document.adoptedStyleSheets.filter((other) => other !== sheet && other !== still),
      ...ours,
    ];
  };

  let at = Object.fromEntries(sliders.controls.map(({ id, start }) => [id, start]));
  const to = (places) => {
    at = places;
    for (const change of changes) give(change, valueAt(change, at[change.id]));
  };
  const measure = () => {
    adopt(sheet, still);
    for (const change of changes) give(change, null);
    for (const change of changes) if (change.as !== 'switch') change.own = ownValue(change);
    to(at);
    adopt(sheet);
  };
  let due = 0;
  const resized = () => {
    due ||= requestAnimationFrame(() => {
      due = 0;
      measure();
    });
  };
  measure();
  addEventListener('resize', resized);
  return {
    to,
    stop() {
      cancelAnimationFrame(due);
      removeEventListener('resize', resized);
      adopt();
    },
  };
}`;
