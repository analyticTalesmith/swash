/**
 * Plays a planned film in the page that holds its stills: a function of the plan (`VideoPlan`, or the few of its fields
 * used here) that answers `{ length, parts, seek, end }`. The timeline is worked out from the plan each time and kept
 * nowhere else, so a time or an order changed there is changed in the film. `seek` draws any moment and depends on
 * nothing but the time, so frames can be drawn in any order and on several pages at once.
 *
 * A move is CSS on the two frames it joins, which carry `data-swash-from` (arriving) and `data-swash-to` (leaving) only
 * while the plan has them side by side; `--move` is its length. What both frames mark with the same `data-swash-same`
 * goes from its old place to its new one. Between moves the page's own still shows, with nothing of the film on it but
 * what the frame itself keeps moving: CSS under `data-swash-live`, which every frame carries only while the film plays
 * for someone who has not asked for less motion. What repeats without end runs on the film's clock, so the same motion
 * in two frames is in step where they meet.
 *
 * A string, not a function, for the reason PLAY_SCRIPT is one: the review page, the checks and the exporter each put
 * it in a page as text.
 */
export const FILM_SCRIPT = `(plan) => {
  const film = plan.frames.filter((frame) => !frame.out);
  let length = 0;
  const add = (frame, before, rest) => {
    // Planned from another frame than the one it now follows, a move no longer says anything: the film cuts.
    const holds = before && frame.move?.from === before.id;
    const move = holds ? frame.move.seconds : 0;
    const start = length;
    // In thousandths, so adding tenths never leaves a sliver of a picture at the end.
    length = Math.round((start + move + rest) * 1000) / 1000;
    return { id: frame.id, from: holds ? before.id : null, move, start, end: length };
  };
  const parts = film.map((frame, i) => add(frame, film[i - 1], frame.rest));
  // The first frame moving from the last one closes a loop.
  const last = film.at(-1);
  if (film.length > 1 && film[0].move?.from === last.id) parts.push(add(film[0], last, 0));

  const style = document.createElement('style');
  style.textContent = [
    '[data-swash-on=""] { display: none !important }',
    '[data-swash-on="top"], [data-swash-on="under"] { display: var(--swash-display) !important }',
    '[data-swash-on="top"], [data-swash-on="under"], .swash-ground { position: fixed !important; inset: 0; margin: 0 }',
    '[data-swash-on="under"], [data-swash-on="under"] * { visibility: hidden }',
    '[data-swash-on="under"] [data-swash-leaving], [data-swash-on="under"] [data-swash-leaving] * { visibility: visible }',
    '[data-swash-on="under"] [data-swash-carried], [data-swash-on="under"] [data-swash-carried] * { visibility: hidden }',
    '.swash-ground ~ [data-swash-on] { background: none !important }',
    // The review page shrinks the frames to fit; places are measured at the size they are drawn at.
    '[data-swash-measuring] { zoom: 1 !important; margin: 0 !important }',
  ].join('\\n');
  document.head.append(style);
  const byId = (id) => document.getElementById(id);
  const frames = plan.frames.map((frame) => byId(frame.id)).filter(Boolean);
  // A frame keeps its own way of laying itself out, read while the page shows it.
  for (const frame of frames) {
    const { display } = getComputedStyle(frame);
    frame.style.setProperty('--swash-display', display === 'none' ? 'block' : display);
  }
  // Under both frames while one becomes the other lies the arriving one's background.
  const ground = document.createElement('div');
  ground.className = 'swash-ground';
  const mark = (node, name, value = '') => node.setAttribute('data-swash-' + name, value);
  const clear = (...names) => {
    for (const name of names)
      for (const node of document.querySelectorAll('[data-swash-' + name + ']'))
        node.removeAttribute('data-swash-' + name);
  };

  let part = null;
  // Animations playing now, each with when it began: the frame's own, and the move's with the leaving frame's. Of the
  // move's, those this script made are kept apart, to be taken away.
  let owned = [];
  let moved = [];
  let glides = [];

  /** Where an element is on screen: how its own space is laid on it, or for HTML how a unit square is laid on its box. */
  const placeOf = (node) => {
    if (node.getScreenCTM) return DOMMatrix.fromMatrix(node.getScreenCTM());
    const { x, y, width, height } = node.getBoundingClientRect();
    return new DOMMatrix([width || 1, 0, 0, height || 1, x, y]);
  };
  const placesIn = (frame) =>
    new Map(
      [...frame.querySelectorAll('[data-swash-same]')].map((node) => {
        const holder = node.parentElement.closest('[data-swash-same]');
        return [
          node.dataset.swashSame,
          { node, at: placeOf(node), holder: holder?.dataset.swashSame, held: holder && placeOf(holder) },
        ];
      }),
    );
  function glide(was, now, seconds) {
    const { node } = now;
    // Inside something that is itself carried, only its movement within that is its own.
    const from =
      was.holder && was.holder === now.holder
        ? now.held.multiply(was.held.inverse()).multiply(was.at)
        : was.at;
    const own = getComputedStyle(node);
    const rest = new DOMMatrix(own.transform);
    let start;
    if (node.getScreenCTM && node.ownerSVGElement) {
      start = placeOf(node.parentElement).inverse().multiply(from);
    } else {
      const [a, b] = [from, now.at];
      const [x, y] = [a.a / b.a, a.d / b.d];
      // HTML turns and grows about its middle.
      start = new DOMMatrix([x, 0, 0, y, a.e + a.a / 2 - b.e - b.a / 2, a.f + a.d / 2 - b.f - b.d / 2]).multiply(rest);
    }
    if ([...'abcdef'].every((key) => Math.abs(start[key] - rest[key]) < 0.01)) return [];
    const ms = (time) => parseFloat(time) * 1000;
    const timed = ms(own.transitionDuration) > 0;
    return [
      node.animate([{ transform: start.toString() }, {}], {
        duration: timed ? ms(own.transitionDuration) : seconds * 1000,
        delay: timed ? ms(own.transitionDelay) : 0,
        easing: timed ? own.transitionTimingFunction : 'cubic-bezier(.4, 0, .2, 1)',
        fill: 'both',
      }),
    ];
  }

  const animationsIn = (...nodes) =>
    document
      .getAnimations()
      .filter(({ effect }) => nodes.some((node) => node.contains(effect?.target)));
  const endOf = ({ effect }) => effect.getComputedTiming().endTime;
  /** A frame's own animations: from when it came on, or on the film's clock when they never end. */
  const ownOf = (frame, start) =>
    animationsIn(frame).map((animation) => ({ animation, start: endOf(animation) === Infinity ? 0 : start }));

  /** Takes the move off the page, which leaves the still. */
  function settle() {
    for (const animation of glides) animation.cancel();
    glides = [];
    moved = [];
    clear('from', 'to', 'leaving', 'carried');
    ground.remove();
  }
  function enter(next) {
    owned = [];
    settle();
    for (const frame of frames) mark(frame, 'on');
    part = next;
    const frame = byId(next.id);
    mark(frame, 'on', 'top');
    // The page's own animations run on the film's time too, or no two exports would be alike.
    owned = ownOf(frame, next.start);
    if (next.move > 0) begin(frame, byId(next.from));
    for (const { animation } of [...owned, ...moved]) animation.pause();
  }
  function begin(frame, old) {
    mark(old, 'on', 'top');
    for (const node of [frame, old]) mark(node, 'measuring');
    const before = parts[parts.indexOf(part) - 1];
    const leaving = ownOf(old, before.start);
    const theirs = new Set([...owned, ...leaving].map(({ animation }) => animation));
    const was = placesIn(old);
    const { width, height, background } = getComputedStyle(frame);
    const { zoom, margin } = frame.style;
    Object.assign(ground.style, { width, height, background, zoom, margin });
    mark(old, 'on', 'under');
    mark(frame, 'from', old.id);
    mark(old, 'to', frame.id);
    for (const node of [frame, old]) node.style.setProperty('--move', part.move + 's');
    const made = animationsIn(frame, old).filter((animation) => !theirs.has(animation));
    for (const animation of made) {
      animation.pause();
      // Before it starts a thing is where the move has it start, and once it has left it stays gone.
      animation.effect.updateTiming({ fill: 'both' });
      animation.currentTime = 0;
      if (old.contains(animation.effect.target)) mark(animation.effect.target, 'leaving');
    }
    const written = new Set(
      made
        .filter(({ effect }) => effect.getKeyframes().some((step) => 'transform' in step))
        .map(({ effect }) => effect.target),
    );
    for (const [name, now] of placesIn(frame)) {
      const then = was.get(name);
      if (!then) continue;
      mark(then.node, 'carried');
      if (!written.has(now.node)) glides.push(...glide(then, now, part.move));
    }
    clear('measuring');
    made.push(...glides);
    if (!made.length) return settle();
    moved = [...leaving, ...made.map((animation) => ({ animation, start: part.start }))];
    frames[0].before(ground);
  }

  // Someone who asked for less motion, or a move with nothing to show it yet, gets a cut: the frame before rests until
  // the move would have ended.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) for (const frame of frames) mark(frame, 'live');
  for (const [i, at] of parts.entries()) {
    if (!at.move) continue;
    if (!reduced) enter(at);
    if (!reduced && document.querySelector('[data-swash-from]')) continue;
    parts[i - 1].end = at.start += at.move;
    at.move = 0;
  }

  /** Draws the film at a time, and answers whether that picture stays as it is until the part ends. */
  function seek(seconds) {
    const next = parts.find(({ end }) => seconds < end - 1e-6) ?? parts.findLast(({ start, end }) => end > start);
    const since = seconds - next.start;
    const moving = since < next.move - 1e-6;
    if (next !== part || (moving && !ground.isConnected)) enter(next);
    if (next.move) mark(byId(next.from), 'on', moving ? 'under' : '');
    for (const { animation, start } of [...owned, ...moved]) animation.currentTime = (seconds - start) * 1000;
    const ended = ({ animation, start }) => (seconds - start) * 1000 >= endOf(animation) - 0.01;
    // The leaving frame's own motion ends with the move, however long it would have gone on.
    const done = !moving && moved.every((each) => each.start < next.start || ended(each));
    if (done) settle();
    const still = done && owned.every(ended);
    return { frame: next.id, moving, still, until: next.end };
  }
  function end() {
    settle();
    clear('on', 'measuring', 'live');
    style.remove();
  }
  return { length, parts, seek, end };
}`;
