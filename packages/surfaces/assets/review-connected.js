// What the review page does only while a Claude session serves it (ADR 0025), put inside its script by the server:
// sending to Claude, saying what Claude is doing, showing new work as it arrives, and keeping what is unsent.
const connection = {
  /** What the server last said of Claude: undefined before the first word, null when nothing answers. */
  news: undefined,
  /** What is waiting to be sent, as last drawn, and since when. */
  unsent: [],
  read: '',
  since: 0,
  /** Something unsent was replaced or taken away by a frame, not by a button here. */
  altered: false,
  sending: false,
  compare: false,
};
const withKey = () => ({ 'x-swash-key': sessionStorage.getItem('swash-key') || '' });
/** Longer than this with no word from Claude, and the page stops saying it is at work. */
const QUIET = 3 * 60 * 1000;

// ---- What is going to Claude ----

/**
 * Everything written and not yet sent: how it reads, what it adds to the file, how to take it back, and whether it is
 * about what the person is looking at.
 */
function toSend() {
  const same = (a) => (b) => JSON.stringify(a) === JSON.stringify(b);
  const on = (item, note, take) => ({
    where: [item.name, ...pointsAt(note), item.plan && videoAbout(item, note)]
      .filter(Boolean)
      .join(' · '),
    words: String(note.note),
    item,
    note: { ...note, ...item.on },
    take,
    here: () => item === items[current] && !comparing,
  });
  const drop = (list, entry) => {
    const at = list.findIndex(same(entry));
    if (at >= 0) list.splice(at, 1);
    return at;
  };
  return [
    ...items.flatMap((item) => [
      ...item.notes.map((note) =>
        on(item, note, () => {
          const at = drop(item.notes, note);
          if (at >= 0) item.frame?.contentWindow?.postMessage({ swashRemove: at }, '*');
        }),
      ),
      ...item.moments.map((note) => on(item, note, () => drop(item.moments, note))),
      ...item.videoNotes.map((note) => on(item, note, () => drop(item.videoNotes, note))),
      ...(item.retimed
        ? [
            {
              where: item.name,
              words: timingWords(item),
              item,
              timing: { artifact: item.on.artifact, frames: item.retimed },
              here: () => item === items[current] && !comparing,
              take: (sent) => (sent ? settleTiming(item) : (item.retimed = undefined)),
            },
          ]
        : []),
      ...item.sliderAsks.map((ask) => ({
        ...on(item, ask, () => drop(item.sliderAsks, ask)),
        words: sliderWords(ask.request),
      })),
      ...(item.whole
        ? [
            on(item, { width: item.wholeWidth, note: item.whole }, () => {
              item.whole = '';
            }),
          ]
        : []),
      ...(item.makeReal
        ? [
            {
              ...on(item, item.makeReal, () => {
                item.makeReal = undefined;
              }),
              words: versionWords(item.makeReal),
            },
          ]
        : []),
      ...(item.back
        ? [
            on(item, backNote(item), () => {
              item.back = undefined;
            }),
          ]
        : []),
    ]),
    ...unsaved().choices.map((choice) => ({
      where: groupOf(choice),
      words: choice.option
        ? 'Go with ' + optionName(choice, choice.option)
        : 'Not going with one after all',
      choice,
      here: () => setFor(choice) === setOf(items[current]),
      take: (sent) => {
        const set = setFor(choice);
        if (sent) savedChoice[set] = choice.option;
        else chosen[set] = savedChoice[set];
      },
    })),
    ...asks.map((ask) => ({
      where: groupOf(ask),
      words: [
        ASKS[ask.ask][0],
        ask.options.map((option) => optionName(ask, option)).join(', '),
        ask.note,
      ]
        .filter(Boolean)
        .join(': '),
      ask,
      here: () => setFor(ask) === setOf(items[current]),
      take: () => drop(asks, ask),
    })),
  ];
}
/**
 * What a note says it is about. A page's own script can write a note, so every word in it is shown, the ids in its
 * selector too.
 */
function pointsAt({ name, element, elements, quote, request, selector, sliders }) {
  const ids = (selector ?? '').match(ID) ?? [];
  // The name often holds the part's own words already.
  const more = [element, ...(elements ?? []), ...ids].filter((said) => !name?.includes(said));
  return [
    ...new Set([name, ...more]),
    quote && '“' + quote + '”',
    request && { add: 'something new here', sliders: 'sliders' }[request.kind],
    request?.kind === 'other-ways' && request.count + ' other ways',
    // A version to make real says it in its words.
    sliders &&
      request?.kind !== 'make-real' &&
      'with ' + sliders.map(({ says, level }) => says + ': ' + level).join(', '),
  ].filter(Boolean);
}
const ID = /#(?:\\[0-9a-f]+ |[^\s>,])+/g;
/** Whether a selector is one the panel writes: a path of real tags from `body` or an id, which holds no other words. */
function isPath(selector) {
  return selector
    .replace(ID, 'body')
    .split(', ')
    .every((one) => {
      const [first, ...tags] = one.split(' > ');
      return (
        first === 'body' && tags.every((tag) => isTag(tag.replace(/:nth-of-type\(\d+\)$/, '')))
      );
    });
}
const isTag = (tag) =>
  tag === 'svg' ||
  (/^[a-z][a-z0-9]*$/.test(tag) && !(document.createElement(tag) instanceof HTMLUnknownElement));
/** Text without characters that can't be seen, except the joiners and the emoji mark that some words need. */
const visible = (text) =>
  text.replace(
    /(?![\u200c\u200d\ufe0f])[\p{Default_Ignorable_Code_Point}\p{Cf}\p{Co}\p{Cn}]/gu,
    '',
  );

/** The notes a frame says it has, keeping only what a note can hold: any script in the frame can say this. */
function heardNotes(given) {
  const words = (value) => typeof value === 'string' && visible(value).trim() !== '';
  const fits = {
    element: words,
    elements: (value) => Array.isArray(value) && value.length > 1 && value.every(words),
    quote: words,
    name: words,
    selector: (value) => words(value) && isPath(value),
    area: (value) =>
      ['x', 'y', 'width', 'height'].every((side) => Number.isFinite(value?.[side])) &&
      Object.keys(value).length === 4,
    request: (value) =>
      ['other-ways', 'add'].includes(value?.kind) &&
      Number.isInteger(value.count) &&
      Object.keys(value).length === 2,
  };
  return given
    .filter((note) => typeof note?.note === 'string' && Number.isInteger(note.width))
    .map((note) => {
      const kept = { width: note.width, note: visible(note.note) };
      for (const [field, fit] of Object.entries(fits))
        if (fit(note[field])) kept[field] = JSON.parse(visible(JSON.stringify(note[field])));
      return kept;
    });
}
const groupOf = (about) => items.find((item) => item.set === setFor(about))?.group ?? '';
/** What the row calls one option of the set a choice or a request is about. */
function optionName(about, option) {
  const set = setFor(about);
  const way = waysOf(set).find((item) => optionOf(item, set) === option);
  return way ? nameOf(way, set) : option;
}

function entryLine({ where, words }) {
  return make('span', { class: 'entry' }, make('b', {}, where), words ? ' ' + words : '');
}
function takeBack(entry, then) {
  const back = make(
    'button',
    { type: 'button', class: 'outlined', 'aria-label': 'Remove: ' + entry.words },
    'Remove',
  );
  back.onclick = () => {
    entry.take(false);
    startAfresh();
    update();
    then?.();
  };
  return back;
}

/** Beside Claude's line: the one thing waiting to be sent, whole, or how many there are. */
function showUnsent() {
  const unsent = toSend();
  const read = JSON.stringify(
    unsent.map(({ where, words, note, choice, ask, timing }) => [
      where,
      words,
      note,
      choice,
      ask,
      timing,
    ]),
  );
  if (read !== connection.read) {
    const altered = connection.altered || connection.unsent.length > 0;
    Object.assign(connection, { read, altered, since: Date.now() });
    const all = make('button', { class: 'outlined' }, 'See them');
    all.onclick = () => askToSend(toSend());
    $('unsent').replaceChildren(
      ...(unsent.length === 1
        ? [entryLine(unsent[0]), takeBack(unsent[0])]
        : [make('span', { class: 'entry' }, unsent.length + ' things to send'), all]),
    );
  }
  // The buttons above act on what is unsent now, not on what it was when they were drawn.
  connection.unsent = unsent;
  $('unsent').hidden = !unsent.length;
  $('save').disabled = !unsent.length || !!connection.sending;
  $('save').textContent =
    (connection.news === null ? 'Download notes' : 'Send to Claude') +
    (unsent.length > 1 ? ' (' + unsent.length + ')' : '');
}
/** With nothing left unsent by the person's own button, the next note is a first one again. */
function startAfresh() {
  if (!toSend().length) Object.assign(connection, { unsent: [], read: '', altered: false });
}

/**
 * Only what the person could read goes (ADR 0025, rule 6): a project page's script can write, change or swap a note at
 * any moment. One thing goes at once when it is about the page or set on screen, is shown whole beside the button and has
 * not changed since it was written; anything else is listed first, and exactly that list goes. An answer goes from its
 * own box, under the question it was written for.
 */
function pressSend() {
  const unsent = connection.unsent;
  const shown = $('unsent').querySelector('.entry');
  // On a narrow screen the list of pages covers it, and then it has no height.
  const whole = shown.clientHeight > 0 && shown.scrollHeight <= shown.clientHeight + 1;
  const settled = !connection.altered && Date.now() - connection.since > 500;
  if (unsent.length === 1 && unsent[0].here() && whole && settled) sendEntries(unsent);
  else askToSend(unsent);
}
let listed = [];
function askToSend(entries) {
  listed = entries;
  $('send-title').textContent =
    'Going to Claude: ' + entries.length + (entries.length === 1 ? ' thing' : ' things');
  $('send-list').replaceChildren(
    ...entries.map((entry) =>
      make(
        'li',
        {},
        entryLine(entry),
        takeBack(entry, () => {
          const left = listed.filter((other) => other !== entry);
          if (left.length) askToSend(left);
          else $('send-box').close('cancel');
        }),
      ),
    ),
  );
  if ($('send-box').open) return;
  $('send-box').returnValue = 'cancel';
  $('send-box').showModal();
  // Not on the button: a held key would press it, and the list would open at its end.
  $('send-title').focus();
}
$('send-box').addEventListener('close', () => {
  if ($('send-box').returnValue === 'send') sendEntries(listed);
});

async function sendEntries(entries) {
  const pick = (kind) => entries.flatMap((entry) => (entry[kind] ? [entry[kind]] : []));
  const asked = pick('ask');
  const timed = pick('timing');
  const sent = await post({
    choices: pick('choice'),
    notes: pick('note'),
    ...(asked.length ? { asks: asked } : {}),
    ...(timed.length ? { timing: timed } : {}),
  });
  if (sent)
    for (const entry of [...entries].reverse()) {
      entry.take(true);
      if (entry.item) entry.item.waiting += 1;
    }
  startAfresh();
  update();
}

/**
 * Puts one file of notes in the project's inbox, or downloads it when the session has gone, since the next one has
 * another address and never sees what is here. True when the notes have left the page.
 */
async function post(file) {
  connection.sending = true;
  $('save').disabled = true;
  const { saved, stamp } = swashNow();
  const whole = { saved, ...file };
  let status = 0;
  try {
    ({ status } = await fetch('/notes', {
      method: 'POST',
      headers: withKey(),
      body: JSON.stringify(whole),
    }));
  } catch {
    /* Nothing answered, which the message below covers. */
  }
  connection.sending = false;
  if (!status)
    return swashSave({
      filename: 'notes-' + stamp + '.json',
      content: JSON.stringify(whole, null, 2) + '\n',
      depth: 0,
      say,
    });
  say(
    status === 204
      ? ''
      : status === 413
        ? 'Not sent: that is more than fits in one go. Shorten a note or remove one.'
        : 'Not sent. Nothing is lost: it is all still here.',
  );
  return status === 204;
}

// ---- What Claude is doing ----

/** The one line about Claude. It says no more than is known: silence is called silence, not work. */
function claudeLine() {
  const news = connection.news;
  if (news === undefined) return '';
  if (!news)
    return "This page isn't connected to Claude. Ask in the chat to open the review page again.";
  const quiet = Date.now() - news.at > QUIET;
  const all = news.pieces > 0 && news.coming === 0;
  const doing = {
    has: 'Claude has your notes.',
    working:
      'Claude is working on ' +
      news.words +
      (news.handed ? ', and has your new notes.' : '.') +
      (news.coming ? ' ' + news.coming + ' still to come.' : all ? ' All of it is here.' : ''),
  }[news.phase];
  const wake = "Claude isn't listening. Say anything in the chat to wake it.";
  if (news.kept)
    return doing && !quiet
      ? doing + ' Your new notes are kept until it can take them.'
      : 'Your notes are kept. ' + wake;
  if (news.phase === 'question') return 'Claude asks: ' + news.words;
  if (doing && !(quiet && all))
    return !quiet
      ? doing
      : doing +
          ' No word for a few minutes: ' +
          (news.listening ? 'send a note to ask.' : 'say anything in the chat to ask.');
  const said =
    news.phase === 'ready'
      ? 'Ready: ' + news.words
      : news.phase === 'back'
        ? 'New work is here.'
        : '';
  if (news.listening) return said || 'Claude is listening.';
  return [said.replace(/[^.!?]$/, '$&.'), wake].filter(Boolean).join(' ');
}
setInterval(() => line(), 10_000);

$('answer').onclick = () => {
  // Words meant for another question would answer this one wrongly.
  if ($('answer-question').textContent !== connection.news.words) $('answer-text').value = '';
  $('answer-question').textContent = connection.news.words;
  $('answer-box').returnValue = 'cancel';
  $('answer-box').showModal();
  $('answer-text').focus();
};
$('answer-box').addEventListener('close', async () => {
  const answer = $('answer-text').value.trim();
  if ($('answer-box').returnValue !== 'send' || !answer) return;
  const question = $('answer-question').textContent;
  if (await post({ choices: [], notes: [], answers: [{ question, answer }] }))
    $('answer-text').value = '';
  keep();
});

/** Hears from the server for as long as the page is open, and looks again when it goes quiet. */
async function hearNews() {
  for (;;) {
    try {
      const response = await fetch('/news', { headers: withKey(), cache: 'no-store' });
      const reader = response.ok && response.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = '';
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = (text + value).split('\n');
        text = lines.pop();
        for (const heard of lines) {
          const { claude, board } = JSON.parse(heard);
          if (board) arrive(board);
          if (claude) {
            connection.news = claude;
            say('');
            showUnsent();
          }
        }
      }
    } catch {
      /* The session ended or the computer slept. */
    }
    connection.news = null;
    line();
    showUnsent();
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

// ---- New work ----

/**
 * Takes in the board as it is now. What the person is looking at is left as it is, with a button to see the new
 * version; everything else is brought up to date where it stands.
 */
function arrive(board) {
  const here = items[current];
  const known = new Map(items.map((item) => [item.key, item]));
  const next = board.map((written) => {
    const item = known.get(written.key);
    const about = { ...written, ...(written.copy ? { copy: copyOf(written) } : {}) };
    for (const set of written.chosenAsIs ?? [])
      if (!(set in savedChoice)) chosen[set] = savedChoice[set] = 'original';
    if (!item) {
      if (written.set && !(written.set in savedChoice) && written.chosen)
        chosen[written.set] = savedChoice[written.set] = written.option;
      return prepared({ ...about, arrived: true, changed: false });
    }
    known.delete(written.key);
    const { sliders, sliderMarks, plan } = item;
    const changed = item.version !== written.version;
    for (const name of [
      'reason',
      'mockup',
      'chosen',
      'chosenAsIs',
      'firstName',
      'moves',
      'refuses',
      'history',
    ])
      if (!(name in written)) delete item[name];
    Object.assign(item, about, { gone: false, sliders, sliderMarks });
    if (changed) {
      item.changed = true;
      item.stale = !!item.frame;
    }
    if (plan) {
      replanned(item, basisOf(plan));
      // The outline stays with the stills on screen until the person asks for the new ones.
      if (item.stale) item.plan = plan;
    }
    // They are made for the page as it is now, so they wait for the person to ask for it.
    if (item.stale) item.nextSliders = written;
    else if (JSON.stringify(sliders) !== JSON.stringify(written.sliders)) {
      // Nothing the person is looking at moves: a button says the first ones are here.
      if (item === here && !sliders) item.slidersShut = true;
      takeSliders(item, written);
    }
    return item;
  });
  // What is settled goes, unless the person is on it or has something unsent about it.
  for (const item of known.values()) {
    item.gone = true;
    if (item !== here && !count({ ...item, waiting: 0 }) && !item.draft) continue;
    next.splice(Math.min(items.indexOf(item), next.length), 0, item);
  }
  if (comparing && next.some((item) => item.set === setOf(here) && !items.includes(item)))
    connection.compare = true;
  items.splice(0, items.length, ...next);
  current = items.indexOf(here);
  arrange();
  head();
  showSliders();
  update();
}

/** The one button that shows new work: the new version of what is on screen, or else the newest thing not yet seen. */
function showFresh() {
  const item = items[current];
  const next = items.find((other) => other.arrived && other !== item);
  const button = $('fresh');
  button.hidden = !(item.stale || connection.compare || next);
  button.textContent = item.stale
    ? 'Show new version'
    : connection.compare
      ? 'Show the new one here'
      : next
        ? 'See ' + next.name
        : '';
  button.onclick = () => {
    if (connection.compare && !item.stale) {
      connection.compare = false;
      compare();
      update();
    } else show(item.stale ? current : items.indexOf(next));
  };
}

/** A page about to be shown is shown as it is now, with the person's notes and place put back. */
function freshen(item) {
  if (item.stale) {
    item.frame.remove();
    item.frame = null;
    item.stale = false;
    takeSliders(item, item.nextSliders);
    if (item.plan) item.plan = item.nextSliders.plan;
  }
  item.arrived = false;
  connection.compare = false;
}

// ---- What is unsent outlives a reload ----

const unsentKey = 'swash-unsent';
const boxes = {
  'whole-text': 'whole-box',
  'ask-text': 'ask-box',
  'sliders-text': 'sliders-box',
  'answer-text': 'answer-box',
};
function keep() {
  const half = Object.entries(boxes).flatMap(([text, box]) =>
    $(text).value.trim() && $(box).open ? [{ text, value: $(text).value }] : [],
  )[0];
  try {
    localStorage.setItem(
      unsentKey,
      JSON.stringify({
        items: items.map((item) => ({
          key: item.key,
          notes: item.notes,
          moments: item.moments,
          videoNotes: item.videoNotes,
          retimed: item.retimed,
          retimedFrom: item.retimedFrom,
          sliderAsks: item.sliderAsks,
          whole: item.whole,
          wholeWidth: item.wholeWidth,
          makeReal: item.makeReal,
          back: item.back,
          backWidth: item.backWidth,
          draft: item.draft,
          scroll: item.scroll,
        })),
        // In full, so what the person wrote about one stays when it has left the board by the next visit.
        written: items.filter((item) => item.gone || count(item) || item.draft).map(bare),
        chosen,
        savedChoice,
        asks,
        half: half && {
          ...half,
          asking,
          moment,
          on,
          part: sliderAsk?.part,
          question: $('answer-question').textContent,
        },
      }),
    );
  } catch {
    /* Without storage the page works, and a reload loses what is unsent. */
  }
}
/** An item without what only this visit's page has. */
const bare = ({ frame, app, tab, came, motion, goTo, restoring, play, still, ...item }) => item;
function restore() {
  let kept;
  try {
    kept = JSON.parse(localStorage.getItem(unsentKey));
  } catch {
    /* As above. */
  }
  if (!kept) return;
  for (const item of kept.written)
    if (!items.some((other) => other.key === item.key))
      items.push(Object.assign(prepared(item), { gone: true }));
  arrange();
  for (const { key, ...was } of kept.items) {
    const item = items.find((other) => other.key === key);
    if (!item) continue;
    Object.assign(item, was);
    dropOldVersion(item);
    if (item.plan && item.retimed) replanned(item, item.retimedFrom);
  }
  Object.assign(chosen, kept.chosen);
  // Sent, though the board may not have been written again since.
  Object.assign(savedChoice, kept.savedChoice);
  asks.push(...kept.asks);
  return kept.half;
}
/** Opens the box the person was writing in, with their words. */
function reopen({ text, value, asking: kind, moment: seen, on: about, part, question }) {
  if (text === 'whole-text') noteOnWhole(items[current], seen, about);
  else if (text === 'ask-text' && setOf(items[current])) {
    $('else').onclick();
    askStep(kind);
  } else if (text === 'sliders-text' && canSlide(items[current]))
    askForSliders(items[current], part);
  else if (text === 'answer-text') {
    $('answer-question').textContent = question;
    $('answer-box').returnValue = 'cancel';
    $('answer-box').showModal();
  } else return;
  $(text).value = value;
  $(text).dispatchEvent(new Event('input'));
}
for (const text of Object.keys(boxes)) $(text).addEventListener('input', keep);

/**
 * A frame that has just opened gets back the notes and the half-written one it had. Until it has them it says it has
 * none, which `restoring` marks as not to be believed.
 */
function giveBack(item) {
  item.restoring = item.notes.length > 0;
  if (!item.notes.length && !item.draft) return;
  item.frame.contentWindow.postMessage(
    { swashRestore: { notes: item.notes, draft: item.draft } },
    '*',
  );
}
