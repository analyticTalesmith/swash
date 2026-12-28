// A video on the review page, put inside its script: the outline in words, the player, and the person's changes to
// how long each frame rests, the order and what is left out. All of it is this page's own: a frame only ever hears
// which still to show or which film to play, so no project page's script can change what is played or sent. Nothing leaves before Save or
// Send, and nothing plays by itself.

const STEP = 0.5;
let playing = null;

const timingOf = (frames) =>
  frames.map(({ id, rest, out }) => ({ id, rest, ...(out ? { out: true } : {}) }));
/** What unsent timing was made against: the plan's frames, their order and times. */
const basisOf = (plan) => JSON.stringify(timingOf(plan.frames));
/** The frames as they now stand: the plan's, in the person's order and times when those are of the same frames. */
function framesOf(item) {
  const { frames } = item.plan;
  const byId = new Map(frames.map((frame) => [frame.id, frame]));
  const mine = item.retimed;
  if (!mine || mine.length !== frames.length || !mine.every(({ id }) => byId.has(id)))
    return frames;
  return mine.map(({ id, rest, out }) => ({ ...byId.get(id), rest, out }));
}
/** Keeps the person's order and times, or nothing when they are the plan's again. */
function retime(item, frames) {
  stop();
  const mine = timingOf(frames);
  item.retimed = JSON.stringify(mine) === basisOf(item.plan) ? undefined : mine;
  item.retimedFrom = basisOf(item.plan);
  item.setAside = false;
  say('');
  update();
}
/**
 * A new plan has arrived. Times changed against the old one would undo what Claude changed, or name frames that are
 * gone, so they are dropped and the person is told.
 */
function replanned(item, was) {
  const now = basisOf(item.plan);
  if (was === now) return;
  stop();
  if (!item.retimed) return;
  item.retimed = undefined;
  // Said in the outline, where Claude's news can't write over it.
  item.setAside = true;
}
/** Once it has left the page, what was sent is the plan as this page shows it. */
function settleTiming(item) {
  if (!item.retimed) return;
  item.plan = { ...item.plan, frames: framesOf(item) };
  item.retimed = undefined;
}
const timings = () =>
  items.flatMap((item) =>
    item.retimed ? [{ artifact: item.on.artifact, frames: item.retimed }] : [],
  );

const seconds = (n) => Math.round(n * 10) / 10;
const called = (frame) => (frame.words.length ? frame.words.join(' ') : frame.shows);
/**
 * A move holds only between the two frames it was planned for; after a reorder the film cuts instead. The first frame
 * may move from the last, which closes a loop.
 */
const moveInto = (film, at) =>
  film.length > 1 && film[at].move?.from === film.at(at - 1).id ? film[at].move : null;
const filmOf = (item) => framesOf(item).filter((frame) => !frame.out);
function lengthOf(item) {
  const film = filmOf(item);
  return seconds(
    film.reduce((sum, frame, at) => sum + frame.rest + (moveInto(film, at)?.seconds ?? 0), 0),
  );
}
/** What a change of timing says, as the person reads it before it goes. */
function timingWords(item) {
  const was = item.plan.frames;
  const now = framesOf(item);
  const before = new Map(was.map((frame) => [frame.id, frame]));
  const changes = now.flatMap((frame) => {
    const { rest, out } = before.get(frame.id);
    return [
      frame.rest !== rest && '“' + called(frame) + '” rests ' + frame.rest + ' s',
      !frame.out !== !out && '“' + called(frame) + '” ' + (frame.out ? 'left out' : 'put back'),
    ].filter(Boolean);
  });
  if (now.some((frame, i) => frame.id !== was[i].id))
    changes.push('new order: ' + now.map(called).join(', '));
  return changes.join('; ') + '. ' + lengthOf(item) + ' seconds.';
}

// ---- Notes on a frame or a move ----

/** The frame or move a note is on, in the words of its frames. */
function videoAbout(item, { frame, move }) {
  const named = (id) => {
    const found = item.plan.frames.find((other) => other.id === id);
    return found ? '“' + called(found) + '”' : 'a frame that is gone';
  };
  if (frame) return 'frame ' + named(frame);
  if (move) return 'the move from ' + named(move.from) + ' to ' + named(move.to);
  return undefined;
}

const sameAbout = (note, { frame, move }) =>
  frame ? note.frame === frame : note.move?.from === move.from && note.move?.to === move.to;
const keptNote = (item, about) => item.videoNotes.find((note) => sameAbout(note, about));
/** A note on one frame or move, which takes the place of the one there; without words it is taken back. */
function keepNote(item, { frame, move }, words, width) {
  const about = frame ? { frame } : { move };
  const at = item.videoNotes.findIndex((note) => sameAbout(note, about));
  if (at >= 0) item.videoNotes.splice(at, 1);
  if (words) item.videoNotes.push({ ...about, width, note: words });
}

// ---- Which still shows, and playing ----

/** Where the film being played is, in seconds from its start. */
const played = () => (performance.now() - playing.began) / 1000;
/** Tells the page which still to show; while the film plays, which film and from when, which it then plays itself. */
const tellStill = (item) =>
  item.still &&
  item.frame?.contentWindow?.postMessage(
    {
      swashFrame: {
        id: item.still,
        ...item.canvas,
        ...(playing?.item === item
          ? {
              film: filmOf(item).map(({ id, rest, move }) => ({ id, rest, move })),
              at: played(),
            }
          : {}),
      },
    },
    '*',
  );
function showStill(item, id) {
  item.still = id;
  tellStill(item);
}
function stop() {
  if (!playing) return;
  clearTimeout(playing.timer);
  const { item } = playing;
  playing = null;
  tellStill(item);
}
/** When the frame at `at` has arrived, in seconds from the film's start. */
function arrivesAt(film, at) {
  const before = film.slice(0, at).reduce((sum, frame) => sum + frame.rest, 0);
  const moves = film.slice(0, at + 1).map((_, i) => (i ? (moveInto(film, i)?.seconds ?? 0) : 0));
  return before + moves.reduce((sum, each) => sum + each, 0);
}
/** Plays the film on from the frame at `at`. Its page draws it, and the outline here follows on the same clock. */
function playFrom(item, at) {
  playing = { item, at, began: performance.now() - arrivesAt(filmOf(item), at) * 1000 };
  follow();
}
/** Marks the frame being played for its rest and the move out of it, then the next; a loop ends on its first frame. */
function follow() {
  const { item, at } = playing;
  const film = filmOf(item);
  item.still = film[at].id;
  // Said again at every frame, so the picture and the outline never part.
  tellStill(item);
  const last = at === film.length - 1;
  const until = last ? lengthOf(item) : arrivesAt(film, at + 1);
  playing.timer = setTimeout(
    () => {
      if (!last) {
        playing.at = at + 1;
        return follow();
      }
      if (moveInto(film, 0)) item.still = film[0].id;
      stop();
      drawFilm();
    },
    Math.max(0, until - played()) * 1000,
  );
  drawFilm();
}
$('film-play').onclick = () => {
  const item = items[current];
  if (playing) {
    item.paused = playing.at;
    stop();
    return drawFilm();
  }
  const film = filmOf(item);
  if (!film.length) return;
  // On from where it was paused, and otherwise from the start.
  const from = item.paused ?? 0;
  item.paused = undefined;
  playFrom(item, from < film.length ? from : 0);
};
$('film-note').onclick = () => noteOnWhole(items[current]);

/** Opens a frame: its still shows, and its controls with it. */
function openFrame(item, id) {
  stop();
  item.paused = undefined;
  item.open = id;
  showStill(item, id);
  drawFilm();
}

// ---- The outline ----

/** Sets up the player for the item on screen, and hides it for anything else. */
function film() {
  const item = items[current];
  $('film').hidden = !item.plan;
  if (!item.plan) return;
  if (!framesOf(item).some((frame) => frame.id === item.still)) item.still = framesOf(item)[0].id;
  tellStill(item);
  drawFilm();
}

function keptVideoNotes(item, about) {
  const note = keptNote(item, about);
  if (!note) return [];
  const back = make(
    'button',
    {
      type: 'button',
      class: 'outlined',
      'aria-label': 'Take back: ' + note.note,
      'data-control': 'take-back',
    },
    'Take back',
  );
  back.onclick = () => {
    keepNote(item, about, '', 0);
    update();
  };
  return [make('p', { class: 'kept-note' }, make('span', {}, 'Your note: ' + note.note), back)];
}

function control(text, name, press, disabled) {
  const button = make(
    'button',
    { type: 'button', class: 'outlined', 'aria-label': name, 'data-control': name },
    text,
  );
  // Times are not changed against stills that are about to be replaced.
  button.disabled = !!disabled || (!!items[current].stale && !name.startsWith('Note'));
  button.onclick = press;
  return button;
}

function frameRow(item, frames, index, move) {
  const frame = frames[index];
  const open = item.open === frame.id;
  const on = playing?.item === item && filmOf(item)[playing.at]?.id === frame.id;
  const name = make(
    'button',
    { type: 'button', class: 'frame-name', 'aria-expanded': String(open), 'data-control': 'row' },
    make('b', {}, called(frame)),
    make('span', {}, frame.out ? 'left out' : frame.rest + ' s'),
  );
  if (on) name.setAttribute('aria-current', 'true');
  name.onclick = () => openFrame(item, frame.id);
  const classes = [open || on ? 'open' : '', frame.out ? 'out' : ''].join(' ').trim();
  const row = make('li', { 'data-frame': frame.id, class: classes }, name);
  if (!open) {
    row.append(...keptVideoNotes(item, { frame: frame.id }));
    if (move) row.append(...keptVideoNotes(item, { move: { from: move.from, to: frame.id } }));
    return row;
  }
  const swap = (to) => () => {
    const next = [...frames];
    [next[index], next[to]] = [next[to], next[index]];
    retime(item, next);
  };
  const change = (with_) => () =>
    retime(
      item,
      frames.map((other) => (other === frame ? { ...frame, ...with_ } : other)),
    );
  const noteOn = (about, ask) => () => noteOnWhole(item, '', { ...about, ask });
  row.append(
    make(
      'div',
      { class: 'frame-more' },
      make('p', {}, frame.shows),
      make('p', { class: 'why' }, 'Rests ' + frame.rest + ' s: ' + frame.why),
      ...(frame.needs ? [make('p', {}, 'Needed from you: ' + frame.needs)] : []),
      make(
        'div',
        { class: 'frame-controls' },
        control('−', 'Rest less', change({ rest: seconds(frame.rest - STEP) }), frame.rest <= STEP),
        make('span', {}, frame.rest + ' s'),
        control('+', 'Rest longer', change({ rest: seconds(frame.rest + STEP) })),
        control('Earlier', 'Earlier', swap(index - 1), index === 0),
        control('Later', 'Later', swap(index + 1), index === frames.length - 1),
        control(
          frame.out ? 'Put back' : 'Leave out',
          frame.out ? 'Put back' : 'Leave out',
          change({ out: !frame.out }),
          !frame.out && filmOf(item).length === 1,
        ),
        control(
          'Note this frame',
          'Note this frame',
          noteOn({ frame: frame.id }, 'What should change in this frame?'),
        ),
        ...(move
          ? [
              control(
                'Note this move',
                'Note this move',
                noteOn(
                  { move: { from: move.from, to: frame.id } },
                  'What should change in the move into this frame?',
                ),
              ),
            ]
          : []),
      ),
      ...keptVideoNotes(item, { frame: frame.id }),
      ...(move ? keptVideoNotes(item, { move: { from: move.from, to: frame.id } }) : []),
    ),
  );
  return row;
}

/** The outline: the story, then each beat with its frames, and between frames the move into the next. */
function drawFilm() {
  const item = items[current];
  if (!item.plan) return;
  const { story, through, beats, length } = item.plan;
  const frames = framesOf(item);
  // The same objects as the rows', so each row finds its place.
  const film = frames.filter((frame) => !frame.out);
  const total = lengthOf(item);
  $('film-play').hidden = !item.copy;
  $('film-play').textContent = playing ? 'Pause' : 'Play';
  $('film-length').textContent =
    total + ' seconds' + (length && length !== total ? ', ' + length + ' wanted' : '');
  $('film-story').replaceChildren(
    ...(item.setAside
      ? [
          make(
            'p',
            { role: 'status' },
            'The video’s plan changed, so the times and order you had not sent were set aside.',
          ),
        ]
      : []),
    make('p', {}, make('b', {}, story.about)),
    make('p', {}, 'For: ' + story.viewer),
    make('p', {}, 'So that: ' + story.goal),
    make('p', {}, 'Held together by: ' + through),
  );
  $('film-note').textContent = item.whole ? '✓ Note on the story' : 'Note on the story';
  // A button that is drawn again keeps the focus it had, for someone working by keyboard.
  const focused = document.activeElement;
  const at = focused?.closest('#film-outline [data-frame]')?.dataset.frame;
  const what = focused?.dataset.control;
  let beat;
  const rows = frames.flatMap((frame, index) => {
    const place = film.indexOf(frame);
    const move = place < 0 ? null : moveInto(film, place);
    const head = [];
    if (frame.beat !== beat) {
      beat = frame.beat;
      const { name, learns } = beats.find((other) => other.id === beat) ?? { name: beat };
      head.push(make('li', { class: 'beat' }, make('h3', {}, name), make('p', {}, learns ?? '')));
    }
    let between = '';
    if (move)
      between =
        item.open === frame.id
          ? '↓ ' +
            move.seconds +
            ' s · ' +
            move.tells +
            ' ' +
            move.changes +
            ' What stays: ' +
            move.stays
          : '↓ ' + move.seconds + ' s · ' + move.tells;
    else if (place > 0 && frame.move)
      between = '↓ Plain cut: this move was planned from another frame.';
    // It is played after the last frame, and shown where it lands.
    if (move && !place) between = between.replace('↓ ', '↓ From the last frame, ');
    return [
      ...head,
      ...(between ? [make('li', { class: 'move' }, between)] : []),
      frameRow(item, frames, index, move),
    ];
  });
  $('film-outline').replaceChildren(...rows);
  if (at && what) {
    const row = $('film-outline').querySelector('[data-frame="' + CSS.escape(at) + '"]');
    const again = row?.querySelector('[data-control="' + what + '"]');
    (again && !again.disabled ? again : row?.querySelector('.frame-name'))?.focus();
  }
}
