// Sliders on a listed page, put inside the review page's script: asking Claude for them, and playing with the ones a page
// has. Moving one only changes what is on screen: it is told to the page's frame, at most once a frame, and nothing is
// written or sent. Where the sliders are lives in this tab; the copies kept also outlive a reload. A version leaves only as a
// request the person asked for, with the notes.

// ---- Asking ----

const MOST_SLIDERS = 8;
let sliderAsk = null;
const canSlide = (item) => !!item.on.page && !item.component && !item.part && !item.reason;

/** Opens the box that asks for sliders, on all of a page or on the one `part` that was picked in it. */
function askForSliders(item, part) {
  sliderAsk = { item, part, ideas: 3, levels: 3 };
  $('sliders-title').textContent = 'Sliders for ' + (part ? part.name + ', on ' : '') + item.name;
  $('sliders-text').value = '';
  drawSliderAsk();
  $('sliders-box').returnValue = 'cancel';
  $('sliders-box').showModal();
  $('sliders-text').focus();
}
const namedSliders = () =>
  $('sliders-text')
    .value.split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
/** What a request for sliders says, in the words the person sees before it goes. */
function sliderWords({ named, ideas, levels }) {
  const own = ideas ? ideas + (named.length ? ' more' : '') + " of Claude's ideas" : '';
  return [named.join(', '), own].filter(Boolean).join(', and ') + '. ' + levels + ' levels each.';
}
function drawSliderAsk() {
  const { item, ideas, levels } = sliderAsk;
  const named = namedSliders();
  const wanted = named.length + ideas;
  $('ideas').textContent = ideas;
  $('levels').textContent = levels;
  $('fewer-ideas').disabled = ideas === 0;
  $('more-ideas').disabled = ideas === MOST_SLIDERS;
  $('fewer-levels').disabled = levels === 2;
  $('more-levels').disabled = levels === 7;
  $('sliders-why').textContent =
    wanted > MOST_SLIDERS
      ? 'Eight at most in one go. Ask for the rest after these.'
      : named.some((name) => name.length > 200)
        ? 'One of these is very long. Keep each to a few words.'
        : '';
  $('sliders-keep').disabled = !wanted || !!$('sliders-why').textContent;
  $('sliders-keep').textContent = 'Ask for ' + wanted + (wanted === 1 ? ' slider' : ' sliders');
  $('sliders-kept').replaceChildren(
    ...item.sliderAsks.map((entry) => {
      const back = make('button', { type: 'button', class: 'outlined' }, 'Take back');
      back.onclick = () => {
        item.sliderAsks.splice(item.sliderAsks.indexOf(entry), 1);
        say('');
        drawSliderAsk();
        update();
      };
      const about = entry.name ? entry.name + ': ' : '';
      return make('li', {}, make('span', {}, about + sliderWords(entry.request)), back);
    }),
  );
}
for (const [id, what, by] of [
  ['fewer-ideas', 'ideas', -1],
  ['more-ideas', 'ideas', 1],
  ['fewer-levels', 'levels', -1],
  ['more-levels', 'levels', 1],
])
  $(id).onclick = () => {
    sliderAsk[what] += by;
    drawSliderAsk();
  };
$('sliders-text').addEventListener('input', drawSliderAsk);
$('sliders-box').addEventListener('close', () => {
  if ($('sliders-box').returnValue !== 'keep') return;
  const { item, part, ideas, levels } = sliderAsk;
  item.sliderAsks.push({
    ...part,
    width: narrow.matches ? innerWidth : width,
    note: '',
    request: { kind: 'sliders', named: namedSliders(), ideas, levels },
  });
  if (!connected) say('Kept. Press Save when you are ready.');
  update();
});
/**
 * A page's frame says the person asked for sliders on one part. Any script there can say so, so it only opens the box,
 * only after a real press in the page on screen, and never over another box. What goes is still the person's to send.
 */
function slidersPicked(item, given) {
  const pressed = navigator.userActivation.isActive && document.activeElement === item.frame;
  if (item !== items[current] || !canSlide(item) || !pressed) return;
  if (document.querySelector('dialog[open]')) return;
  const [heard] = connected ? heardNotes([{ ...given, width: 0, note: '' }]) : [given];
  const { element, selector, name } = heard;
  if (element && selector && name) askForSliders(item, { element, selector, name });
}

// ---- Playing ----

const levelsOf = (control) => control.levels ?? control.choices;
const leftAs = ({ controls }) => Object.fromEntries(controls.map(({ id, start }) => [id, start]));
const same = (a, b) => Object.keys(a).every((id) => a[id] === b[id]);
/** Where an item's sliders are, the steps that led there, and the copies kept, from the first time it is shown. */
function playOf(item) {
  if (!item.play) {
    const { copies, gone } = storedCopies(item);
    item.play = {
      at: leftAs(item.sliders),
      steps: [leftAs(item.sliders)],
      step: 0,
      copies,
      gone,
      made: Math.max(0, ...copies.map(({ name }) => Number(name.split(' ')[1]))),
      bag: [],
    };
  }
  return item.play;
}

/** The sliders not where they start in `at`, each with where it is, what the person reads there and its mark. */
const placesIn = ({ sliders, sliderMarks }, at) =>
  sliders.controls
    .filter(({ id, start }) => at[id] !== start)
    .map((control) => ({
      id: control.id,
      says: control.says,
      at: at[control.id],
      level: placeName(control, at[control.id]),
      made: sliderMarks[control.id],
    }));
/** Whether every slider in `places` is still the one it was. */
const stillThere = ({ sliderMarks }, places) =>
  places.every(({ id, made }) => sliderMarks?.[id] === made);
/** What the person is looking at, as far as sliders made it so; undefined when they did not. */
function movedOn(item) {
  // A running app is shown as it is, whatever the sliders say.
  if (!item.sliders || !item.play || (live && item.app)) return undefined;
  const places = placesIn(item, item.play.at);
  return places.length ? places : undefined;
}
function withPlaces(item, note) {
  const sliders = movedOn(item);
  return sliders ? { ...note, sliders } : note;
}
/**
 * The notes a frame says it has, each with where the sliders were when it was first heard. What the frame itself says of
 * them is left out, and so is a request only this page makes: any script in the frame can say either.
 */
function placedNotes(item, heard) {
  const plain = ({ sliders, ...note }) => note;
  const itsOwn = ({ request }) => !request || ['other-ways', 'add'].includes(request.kind);
  return heard.filter(itsOwn).map((given) => {
    const note = plain(given);
    const words = JSON.stringify(note);
    return (
      item.notes.find((known) => JSON.stringify(plain(known)) === words) ?? withPlaces(item, note)
    );
  });
}

// ---- Copies outlive a reload ----

const copiesKey = 'swash-copies:' + location.pathname;
let copiesStored = true;
const readCopies = () => JSON.parse(localStorage.getItem(copiesKey)) ?? {};
/** Copies as they are stored, made ready to show; `gone` names any that a slider made again since would show differently. */
function readyCopies(item, stored) {
  const good = stored.filter(({ places }) => stillThere(item, places));
  return {
    copies: good.map(({ name, places }) => ({
      name,
      at: { ...leftAs(item.sliders), ...Object.fromEntries(places.map(({ id, at }) => [id, at])) },
    })),
    gone: stored.filter((copy) => !good.includes(copy)).map(({ name }) => name),
  };
}
function storedCopies(item) {
  try {
    return readyCopies(item, readCopies()[item.key] ?? []);
  } catch {
    return { copies: [], gone: [] };
  }
}
const toStore = (item) =>
  item.play?.copies.map(({ name, at }) => ({ name, places: placesIn(item, at) }));
function storeCopies(item) {
  try {
    localStorage.setItem(copiesKey, JSON.stringify({ ...readCopies(), [item.key]: toStore(item) }));
    copiesStored = true;
  } catch {
    copiesStored = false;
  }
}
/** Gives an item the sliders Claude has now written, keeping where the person had the ones that are still there. */
function takeSliders(item, { sliders, sliderMarks }) {
  const { play } = item;
  const spread = tiles.size > 0 && item === items[current];
  // As they were with the sliders they were kept with.
  const copies = play && toStore(item);
  Object.assign(item, { sliders, sliderMarks });
  dropOldVersion(item);
  if (!sliders) {
    if (item.frame) tellSliders(item.frame, item);
    delete item.play;
    if (spread) sideBySide(false);
    if (play) storeCopies(item);
    return;
  }
  if (!play) return;
  const carried = (at) =>
    Object.fromEntries(
      sliders.controls.map((control) => [
        control.id,
        at[control.id] < levelsOf(control).length ? at[control.id] : control.start,
      ]),
    );
  play.at = carried(play.at);
  play.steps = play.steps.map(carried);
  Object.assign(play, readyCopies(item, copies), { bag: [] });
  storeCopies(item);
  if (spread) sideBySide(true);
}

const tellSliders = (frame, item, at) =>
  frame.contentWindow?.postMessage({ swashSliders: item.sliders ?? null, swashAt: at }, '*');
/** The frames set side by side, each with where its sliders are; the one with none follows the sliders. */
const tiles = new Map();
let dueMove = 0;
/** Puts the sliders somewhere. However often this is called, the page hears of it once a frame. */
function moveTo(at) {
  playOf(items[current]).at = at;
  drawPlaces();
  dueMove ||= requestAnimationFrame(() => {
    dueMove = 0;
    const item = items[current];
    if (!item.sliders) return;
    const message = { swashAt: playOf(item).at };
    item.frame?.contentWindow?.postMessage(message, '*');
    for (const [frame, fixed] of tiles) if (!fixed) frame.contentWindow?.postMessage(message, '*');
  });
}
/** Remembers where the sliders have come to rest, so Undo can come back from there. */
function settle() {
  const play = playOf(items[current]);
  if (same(play.at, play.steps[play.step])) return;
  play.steps.splice(play.step + 1, Infinity, play.at);
  play.step += 1;
  drawPlaces();
}
function jump(at) {
  moveTo(at);
  settle();
}
function stepTo(step) {
  const play = playOf(items[current]);
  play.step = step;
  moveTo(play.steps[step]);
}

/** The next `wanted` of the combinations Claude looked at, none again until all have been shown. */
function drawCombinations(item, wanted) {
  const { combinations } = item.sliders;
  const play = playOf(item);
  const drawn = [];
  while (drawn.length < Math.min(wanted, combinations.length)) {
    if (!play.bag.length) {
      const last = drawn.at(-1) ?? play.shown;
      play.bag = combinations
        .map((_, i) => i)
        .filter((i) => !drawn.includes(i))
        .map((i) => [Math.random(), i])
        .sort(([a], [b]) => a - b)
        .map(([, i]) => i);
      // A new round does not open with the one that closed the last.
      if (play.bag.length > 1 && play.bag.at(-1) === last) play.bag.unshift(play.bag.pop());
    }
    drawn.push(play.bag.pop());
  }
  play.shown = drawn.at(-1);
  return drawn.map((i) => ({ ...leftAs(item.sliders), ...combinations[i] }));
}

/** A place on a slider in words. */
function placeName(control, at) {
  const names = levelsOf(control);
  return Number.isInteger(at)
    ? names[at]
    : 'Between ' + names[Math.floor(at)] + ' and ' + names[Math.ceil(at)];
}
/** What a combination changes from how Claude left the page. */
const whatMoved = ({ controls }, at) =>
  controls
    .filter((control) => at[control.id] !== control.start)
    .map((control) => control.says + ': ' + placeName(control, at[control.id]))
    .join('. ') || 'As Claude left it';

function sliderFor(control) {
  const names = levelsOf(control);
  if (control.choices) {
    const buttons = names.map((name, i) => {
      const button = make('button', { class: 'outlined' }, name);
      button.onclick = () => jump({ ...playOf(items[current]).at, [control.id]: i });
      return button;
    });
    const group = make('div', { class: 'choices', role: 'group', 'aria-label': control.says });
    group.append(...buttons);
    return {
      row: make('li', {}, make('span', { class: 'says' }, control.says), group),
      draw: (at) =>
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === at))),
    };
  }
  const id = 'slider-' + control.id;
  const input = make('input', {
    type: 'range',
    id,
    min: '0',
    max: String(names.length - 1),
    step: 'any',
    list: id + '-levels',
  });
  const move = (at) => moveTo({ ...playOf(items[current]).at, [control.id]: at });
  // What is kept is what was shown, so a place has no more digits than the page is given.
  input.oninput = () => move(Math.round(Number(input.value) * 100) / 100);
  input.onchange = settle;
  input.onkeydown = (e) => {
    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!by) return;
    // To the next level Claude designed; and the arrows don't also turn to the next page.
    e.preventDefault();
    e.stopPropagation();
    const at = playOf(items[current]).at[control.id];
    const next = by > 0 ? Math.floor(at) + 1 : Math.ceil(at) - 1;
    if (next < 0 || next >= names.length) return;
    move(next);
    settle();
  };
  const last = names.length - 1;
  // The two ends, with where it is between them; at an end, that end is where it is.
  const [first, now, end] = [names[0], '', names[last]].map((name) => make('span', {}, name));
  const levels = make('datalist', { id: id + '-levels' });
  levels.append(...names.map((_, i) => make('option', { value: String(i) })));
  return {
    row: make(
      'li',
      {},
      make('label', { class: 'says', for: id }, control.says),
      input,
      levels,
      make('div', { class: 'ends', 'aria-hidden': 'true' }, first, now, end),
    ),
    draw: (at) => {
      if (Number(input.value) !== at) input.value = String(at);
      const name = placeName(control, at);
      now.textContent = at === 0 || at === last ? '' : name;
      first.classList.toggle('now', at === 0);
      now.classList.add('now');
      end.classList.toggle('now', at === last);
      input.setAttribute('aria-valuetext', name);
    },
  };
}

/** The sliders on screen, drawn once for each set of them; moving one only updates its words. */
let drawnSliders = null,
  rows = new Map();
/** Shows the sliders of the page on screen, or nothing when it has none. */
function showSliders() {
  const item = items[current];
  const app = live && !!item.app;
  const shown = !!item.sliders && !comparing && !app;
  $('play').hidden = comparing || !canSlide(item) || (app && !!item.sliders);
  $('play').textContent = !item.sliders
    ? 'Ask for sliders'
    : item.slidersShut
      ? 'Show sliders'
      : 'Hide sliders';
  $('sliders').hidden = !shown || !!item.slidersShut;
  if (!shown) {
    drawnSliders = null;
    return;
  }
  if (drawnSliders !== item.sliders) {
    drawnSliders = item.sliders;
    rows = new Map(item.sliders.controls.map((control) => [control.id, sliderFor(control)]));
    $('slider-list').replaceChildren(...[...rows.values()].map(({ row }) => row));
    if (item.frame) tellSliders(item.frame, item, playOf(item).at);
  }
  drawPlaces();
  drawTogether();
  drawReal();
}
function drawPlaces() {
  const item = items[current];
  const { at, step, steps } = playOf(item);
  for (const [id, { draw }] of rows) draw(at[id]);
  $('undo').disabled = step === 0;
  $('redo').disabled = step === steps.length - 1;
  $('left-as').disabled = same(at, leftAs(item.sliders));
  $('make-real').disabled = $('left-as').disabled;
}
/** The panel only counts the copies; Side by side is where they are looked at, used and removed. */
function drawTogether() {
  const kept = playOf(items[current]).copies.length;
  $('together').textContent = tiles.size
    ? 'Back to one'
    : 'Side by side' + (kept ? ' (' + kept + ')' : '');
}

/** What the sliders show now, the copies kept and a few combinations, each the whole page made small. `again` keeps the ones on screen. */
let mixes = [];
function sideBySide(open, again) {
  const item = items[current];
  tiles.clear();
  $('spread').hidden = !open;
  if (!open) {
    $('spread').replaceChildren();
    // The sliders may have just been taken away.
    if (item.sliders) drawTogether();
    return inTheBar();
  }
  const as = sizes();
  const { copies, gone, at: now } = playOf(item);
  mixes =
    again ??
    drawCombinations(item, 3)
      .filter((mix) => ![now, ...copies.map(({ at }) => at)].some((at) => same(at, mix)))
      .map((at, i) => ({ name: 'Mix ' + (i + 1), at }));
  const lost = make(
    'p',
    { id: 'gone' },
    gone.map((name) => name + ' is gone: a slider in it has changed since.').join(' '),
  );
  lost.hidden = !gone.length;
  $('spread').replaceChildren(
    lost,
    ...[{ name: 'What you have now' }, ...copies, ...mixes].map((shown) => {
      const { name, at } = shown;
      const frame = make('iframe', {
        ...walled(item),
        src: item.copy + '#play',
        tabindex: '-1',
        'aria-hidden': 'true',
        title: name,
      });
      tiles.set(frame, at);
      const picture = make('div', { class: 'thumb' }, frame);
      new ResizeObserver(() => {
        if (!picture.clientWidth) return;
        const scale = picture.clientWidth / as;
        frame.style.width = as + 'px';
        frame.style.height = picture.clientHeight / scale + 'px';
        frame.style.transform = 'scale(' + scale + ')';
      }).observe(picture);
      const use = make('button', { class: 'outlined', 'aria-label': 'Use ' + name }, 'Use this');
      use.onclick = () => {
        sideBySide(false);
        jump(at);
      };
      const drop = make('button', { class: 'outlined', 'aria-label': 'Remove ' + name }, 'Remove');
      drop.onclick = () => {
        copies.splice(copies.indexOf(shown), 1);
        storeCopies(item);
        sideBySide(true, mixes);
      };
      const isCopy = copies.includes(shown);
      return make(
        'figure',
        isCopy ? { class: 'copy' } : {},
        picture,
        make(
          'figcaption',
          {},
          make('strong', {}, name),
          ...(at
            ? [
                make('span', { class: 'meta' }, whatMoved(item.sliders, at)),
                use,
                ...(isCopy ? [drop] : []),
              ]
            : [make('span', { class: 'meta' }, 'Follows the sliders')]),
        ),
      );
    }),
  );
  drawTogether();
  inTheBar();
}
/** The hint and the switch above the page, which do not suit pages side by side. */
function inTheBar() {
  head();
  tools();
}

$('play').onclick = () => {
  const item = items[current];
  if (!item.sliders) return askForSliders(item);
  item.slidersShut = !item.slidersShut;
  if (item.slidersShut) sideBySide(false);
  showSliders();
};
$('ask-more').onclick = () => askForSliders(items[current]);
$('surprise').onclick = () => {
  const item = items[current];
  const [at] = drawCombinations(item, 1);
  jump(at);
  $('announce').textContent = whatMoved(item.sliders, at);
};
$('undo').onclick = () => stepTo(playOf(items[current]).step - 1);
$('redo').onclick = () => stepTo(playOf(items[current]).step + 1);
$('left-as').onclick = () => jump(leftAs(items[current].sliders));
$('keep-copy').onclick = () => {
  const item = items[current];
  const play = playOf(item);
  play.made += 1;
  play.copies.push({ name: 'Copy ' + play.made, at: play.at });
  storeCopies(item);
  drawTogether();
  $('announce').textContent = 'Kept as copy ' + play.made;
  if (tiles.size) sideBySide(true, mixes);
};
$('make-real').onclick = () => {
  const item = items[current];
  const { at } = playOf(item);
  item.makeReal = {
    width: sizes(),
    note: 'Make the page like this. ' + whatMoved(item.sliders, at) + '.',
    sliders: placesIn(item, at),
    request: { kind: 'make-real' },
  };
  item.oldVersion = false;
  say('');
  update();
};
$('asked-real').querySelector('button').onclick = () => {
  items[current].makeReal = undefined;
  update();
};
/** The line under the button that asks for a version, with the way to take one back while it waits. */
function drawReal() {
  const { makeReal, oldVersion } = items[current];
  $('asked-real').querySelector('button').hidden = !makeReal;
  $('asked-real').firstElementChild.textContent = oldVersion
    ? 'What you asked to be made real was taken back: a slider in it has changed since.'
    : 'No project changes until ' + (connected ? 'sent' : 'saved');
  line();
}
/** A version as the person reads it before it goes: beside the Send button, or from disk in the status line. */
const versionWords = ({ note }) => note + ' Once it is real, these sliders and their copies go.';
/** Takes back a version whose sliders Claude has since made again: it would not be what the person saw. */
function dropOldVersion(item) {
  if (!item.makeReal || stillThere(item, item.makeReal.sliders)) return;
  item.makeReal = undefined;
  item.oldVersion = true;
}
$('together').onclick = () => sideBySide(!tiles.size);
addEventListener('beforeunload', (e) => {
  if (!copiesStored && items.some((item) => item.play?.copies.length)) e.preventDefault();
});
