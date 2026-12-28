// The deck's script: paging, present mode and the speaker view. Put it, unchanged, in one <script> at the end of
// the deck's <body> (the design-deck skill says why and what the deck's markup must hold). It needs no network.
//
// - Opened as a page, the deck scrolls and the keys page it (arrows, space, page keys, home, end).
// - Opened at #present, one slide fills the window at a time, scaled from the canvas, and a build (an element with
//   `data-build`) arrives on a key; the slide's number shows in the corner; F toggles full screen (the first click
//   or key asks for it, as a browser only allows on a gesture); S opens the speaker view in a window of its own
//   with this slide's notes and the next slide. Notes are each slide's `aside.notes`.
// - Print and the design check never see present mode: it starts only with #present in the address.
(() => {
  const CANVAS = { width: 1920, height: 1080 };
  const root = document.documentElement;
  const slides = [...document.querySelectorAll('section[data-swash-id]')];
  let current = 0;
  let presenting = false;
  let speaker = null;

  const style = document.createElement('style');
  style.textContent = `
    html.present { background: #000; }
    html.present, html.present body { height: 100%; margin: 0; overflow: hidden; }
    html.present section[data-swash-id] {
      position: fixed; left: 50%; top: 50%; margin: 0; zoom: 1;
      width: ${CANVAS.width}px; height: ${CANVAS.height}px;
      transform: translate(-50%, -50%) scale(var(--present-scale, 1));
    }
    html.present section[data-swash-id]:not(.present-current) { display: none; }
    html.present [data-build]:not(.shown) { opacity: 0; }
    .present-number { display: none; }
    html.present .present-number {
      display: block; position: fixed; right: 16px; bottom: 12px; z-index: 10;
      font: 14px/1 system-ui, sans-serif; color: #fff; opacity: 0.6;
    }
  `;
  document.head.append(style);
  const number = document.createElement('div');
  number.className = 'present-number';
  document.body.append(number);

  const builds = (slide) => [...slide.querySelectorAll('[data-build]')];
  const noteOf = (slide) =>
    (slide.querySelector('aside.notes')?.textContent ?? '').trim().replace(/\s+/g, ' ');

  const fit = () =>
    root.style.setProperty(
      '--present-scale',
      String(Math.min(innerWidth / CANVAS.width, innerHeight / CANVAS.height)),
    );

  function drawSpeaker() {
    if (!speaker || speaker.closed) return (speaker = null);
    const view = speaker.document;
    const note = noteOf(slides[current]);
    const next = slides[current + 1];
    const placed = builds(slides[current]).filter((b) => b.classList.contains('shown')).length;
    const all = builds(slides[current]).length;
    view.body.innerHTML = `
      <p class="where">Slide ${current + 1} of ${slides.length}${all ? `, build ${placed} of ${all}` : ''}</p>
      <p class="notes"></p>
      <p class="where">Next</p>
      <div class="frame"><div class="inner"></div></div>`;
    view.querySelector('.notes').textContent = note || 'No notes for this slide.';
    const inner = view.querySelector('.inner');
    if (next) {
      const copy = next.cloneNode(true);
      copy.classList.remove('present-current');
      copy.querySelectorAll('aside.notes').forEach((n) => n.remove());
      copy.style.cssText = 'position: static; transform: none; display: block; zoom: 1;';
      inner.append(copy);
    } else {
      inner.textContent = 'End of the deck';
      inner.style.cssText += 'color: #fff; font: 96px system-ui, sans-serif; padding: 64px;';
    }
  }

  function openSpeaker() {
    if (speaker && !speaker.closed) return speaker.focus();
    speaker = open('', 'swash-speaker', 'popup,width=960,height=640');
    if (!speaker) return;
    const view = speaker.document;
    view.title = `Speaker view: ${document.title}`;
    // The deck's own styles, so the next slide looks as it does here, then the view's.
    view.head.innerHTML = [...document.querySelectorAll('style, link[rel="stylesheet"]')]
      .filter((el) => el !== style)
      .map((el) => el.outerHTML)
      .join('');
    const own = view.createElement('style');
    own.textContent = `
      html { background: #111; font-size: 16px; }
      body { margin: 24px; color: #fff; font: 16px/1.4 system-ui, sans-serif; }
      .where { margin: 0 0 8px; opacity: 0.6; }
      p.notes { display: block; margin: 0 0 24px; font-size: 32px; line-height: 1.4; }
      .frame { width: 480px; height: 270px; overflow: hidden; outline: 1px solid #555; }
      .inner { width: ${CANVAS.width}px; height: ${CANVAS.height}px; transform: scale(0.25); transform-origin: 0 0; }
    `;
    view.head.append(own);
    drawSpeaker();
  }

  function show(index, { finished = false } = {}) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    if (presenting) {
      slides.forEach((s, i) => s.classList.toggle('present-current', i === current));
      // A slide reached by going back is complete; one reached by going on starts bare.
      builds(slides[current]).forEach((b) => b.classList.toggle('shown', finished));
      number.textContent = `${current + 1} / ${slides.length}`;
      drawSpeaker();
    } else {
      slides[current].scrollIntoView({ block: 'center' });
    }
  }

  function forward() {
    const waiting =
      presenting && builds(slides[current]).find((b) => !b.classList.contains('shown'));
    if (waiting) {
      waiting.classList.add('shown');
      drawSpeaker();
    } else show(current + 1);
  }

  function back() {
    const shown =
      presenting && builds(slides[current]).filter((b) => b.classList.contains('shown'));
    if (shown?.length) {
      shown.at(-1).classList.remove('shown');
      drawSpeaker();
    } else show(current - 1, { finished: true });
  }

  function setPresenting(on) {
    const was = presenting;
    presenting = on;
    root.classList.toggle('present', on);
    if (on) {
      fit();
      show(current);
    } else if (was) {
      slides.forEach((s) => s.classList.remove('present-current'));
      builds(slides[current]).forEach((b) => b.classList.remove('shown'));
      slides[current].scrollIntoView({ block: 'center' });
    }
  }

  const goFullscreen = () => {
    if (!document.fullscreenElement) root.requestFullscreen?.().catch(() => {});
  };

  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!presenting && e.isIntersecting) current = slides.indexOf(e.target);
      }),
    { threshold: 0.6 },
  );
  slides.forEach((s) => seen.observe(s));

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (presenting) goFullscreen();
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) forward();
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) back();
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1, { finished: true });
    else if (presenting && e.key.toLowerCase() === 's') openSpeaker();
    else if (presenting && e.key.toLowerCase() === 'f')
      document.fullscreenElement ? document.exitFullscreen() : goFullscreen();
    else return;
    e.preventDefault();
  });
  addEventListener('click', () => {
    if (!presenting) return;
    goFullscreen();
    forward();
  });
  addEventListener('resize', () => presenting && fit());
  addEventListener('hashchange', () => setPresenting(location.hash === '#present'));
  setPresenting(location.hash === '#present');
})();
