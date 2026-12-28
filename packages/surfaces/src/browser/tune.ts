/* eslint-disable @typescript-eslint/no-non-null-assertion */
// From ../prism src/browser/tune.ts at e84c223: the tune panel's page script, built into plugin/dist/swash-tune.js
// (scripts/browser.mjs). It measures contrast with the checks module's collector and detectors, from its
// browser contract.
import { converter, formatHex, parse, wcagContrast } from 'culori';
import { collect, runDetectors, type RenderFinding } from '@swash/checks/browser';
import {
  affected,
  changes,
  changeLine,
  choices,
  saved,
  rolePairs,
  scale,
  target,
  tier,
  type TuneToken,
} from '../tune/tune';
import type { TuneData } from '../tune/page';
import { saveInboxFile, saveToDesign } from './save';

declare global {
  interface Window {
    swashTune: TuneData;
  }
}
const data = window.swashTune;
const panel = document.getElementById('swash-tune')!;
const root = document.documentElement;
/** Moves carry from page to page of one project within a tab, while its token files are unchanged. */
const storeKey = `swash-tune:${location.pathname.slice(0, location.pathname.lastIndexOf('/board/'))}`;
const pristine = JSON.stringify(data.themes);
let original = structuredClone(data.themes);
let originalOverrides = structuredClone(data.overrides);
let carried = false;
let query = '';
let save: HTMLButtonElement | undefined;
let status = '';
let failing: RenderFinding[] = [];
let pending = 0;
const outlined = new Set<HTMLElement>();
const kept = () => changes(original, data.themes, data.overrides, data.main);
/** Runs the contrast rules over the page as it now looks, leaving the panel out. */
function measure() {
  cancelAnimationFrame(pending);
  if (!panel.matches(':popover-open')) return;
  pending = requestAnimationFrame(() => {
    failing = runDetectors(collect(panel), data.rules, {
      version: 0,
      planId: '',
      page: location.pathname,
      width: innerWidth,
    }).findings;
    showContrast();
  });
}
function showContrast() {
  const box = panel.querySelector<HTMLDetailsElement>('.swash-tune-contrast');
  if (!box) return;
  for (const element of outlined) element.style.outline = '';
  outlined.clear();
  box.hidden = !failing.length;
  const summary = box.querySelector('summary')!;
  summary.textContent = `${failing.length} below the contrast floor`;
  const list = box.querySelector('ul')!;
  list.replaceChildren(
    ...failing.map((f) => {
      const item = document.createElement('li');
      let element: HTMLElement | null = null;
      try {
        element = document.querySelector<HTMLElement>(f.selector);
      } catch {
        /* A selector the page cannot match is listed without an outline. */
      }
      const words = element?.textContent.trim().slice(0, 40);
      item.textContent = `${words ? `"${words}"` : f.selector}: ${f.message}`;
      if (element && box.open) {
        element.style.outline = '3px dashed #d4351c';
        outlined.add(element);
      }
      return item;
    }),
  );
}
const noteBoxes = () => [...document.querySelectorAll<HTMLDetailsElement>('details.kit-note')];
const noteText = (box: HTMLDetailsElement) => box.querySelector('textarea')?.value.trim() ?? '';
let notesCount: HTMLElement | undefined;
let changeCount: HTMLElement | undefined;
const changesText = () => {
  const n = kept().length;
  return n ? `${n} change${n === 1 ? '' : 's'}` : 'No changes';
};
let saveNotesButton: HTMLButtonElement | undefined;
function countNotes() {
  const boxes = noteBoxes();
  for (const box of boxes) box.toggleAttribute('data-written', Boolean(noteText(box)));
  const n = boxes.filter(noteText).length;
  if (notesCount) notesCount.textContent = `${n} note${n === 1 ? '' : 's'}`;
  if (saveNotesButton) saveNotesButton.disabled = !n;
}
document.addEventListener('input', (event) => {
  if (event.target instanceof HTMLTextAreaElement && event.target.closest('.kit-note'))
    countNotes();
});
async function saveNotes() {
  const boxes = noteBoxes().filter(noteText);
  if (!boxes.length) return;
  const unsaved = kept().map((c) => changeLine(c, data.main));
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  const time = `${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`;
  const notes = boxes.map((box) => ({
    part: box.dataset.part ?? '',
    tokens: (box.dataset.tokens ?? '').split(' ').filter(Boolean),
    ...(unsaved.length ? { unsaved } : {}),
    note: box.querySelector('textarea')?.value ?? '',
  }));
  const file = `kit-${day.replaceAll('-', '')}-${time.replaceAll(':', '')}.json`;
  const text = `${JSON.stringify({ page: 'kit', saved: `${day}T${time}`, notes }, null, 2)}\n`;
  if (await saveInboxFile(file, text, notes.length, say)) {
    for (const box of boxes) {
      const area = box.querySelector('textarea');
      if (area) area.value = '';
    }
    countNotes();
  }
}
function say(text: string) {
  status = text;
  const line = panel.querySelector('.swash-tune-status');
  if (line) line.textContent = text;
}
type Step = { themes: typeof data.themes; overrides: typeof data.overrides };
const history: Step[] = [];
const future: Step[] = [];
let redoButton: HTMLButtonElement | undefined;
const now = (): Step => structuredClone({ themes: data.themes, overrides: data.overrides });
/** Steps back one move, or forward one undone move, and redraws the panel. */
function travel(from: Step[], to: Step[]) {
  const step = from.pop();
  if (!step) return;
  to.push(now());
  data.themes = step.themes;
  data.overrides = step.overrides;
  apply();
  render();
}
let theme = data.main;
try {
  const saved = JSON.parse(sessionStorage.getItem(storeKey) ?? 'null') as {
    pristine: string;
    themes: typeof data.themes;
    overrides: typeof data.overrides;
    original: typeof data.themes;
    originalOverrides: typeof data.overrides;
    theme: string;
  } | null;
  if (saved?.pristine === pristine) {
    data.themes = saved.themes;
    data.overrides = saved.overrides;
    original = saved.original;
    originalOverrides = saved.originalOverrides;
    theme = saved.theme in data.themes ? saved.theme : data.main;
    carried = true;
  }
} catch {
  /* Storage may be unavailable; the page then starts from its token files. */
}
addEventListener('pagehide', () => {
  try {
    sessionStorage.setItem(
      storeKey,
      JSON.stringify({
        pristine,
        themes: data.themes,
        overrides: data.overrides,
        original,
        originalOverrides,
        theme,
      }),
    );
  } catch {
    /* Moves then stay on this page only. */
  }
});
/** The projected value until a token moves; after that, the few shapes a move makes. */
const css = (t: TuneToken): string => {
  if (t.css !== undefined) return t.css;
  const ref = target(t.value);
  if (ref) return `var(${data.themes[data.main]?.find((x) => x.path === ref)?.variable ?? ''})`;
  if (t.type === 'color') {
    const c = t.value as { colorSpace: string; components: number[]; alpha?: number };
    const a = c.alpha !== undefined && c.alpha < 1 ? ` / ${c.alpha}` : '';
    const parts = c.components.join(' ');
    return ['srgb', 'srgb-linear', 'display-p3'].includes(c.colorSpace)
      ? `color(${c.colorSpace} ${parts}${a})`
      : `${c.colorSpace}(${parts}${a})`;
  }
  if (typeof t.value === 'object' && t.value !== null) {
    const v = t.value as { value: number; unit: string };
    return `${v.value}${v.unit}`;
  }
  return String(t.value);
};
const tokens = () => data.themes[theme] ?? [];
function apply() {
  for (const [name, list] of Object.entries(data.themes)) {
    const themed = document.querySelectorAll<HTMLElement>(
      `body [data-theme="${CSS.escape(name)}"]`,
    );
    for (const token of list) {
      if (!['color', 'dimension', 'duration', 'fontWeight', 'number'].includes(token.type))
        continue;
      for (const element of themed) element.style.setProperty(token.variable, css(token));
      if (name === theme) root.style.setProperty(token.variable, css(token));
    }
  }
  root.dataset.theme = theme;
  for (const tile of document.querySelectorAll<HTMLElement>(
    '.palette-tile, .palette-text, .swash-tune-pair-sample, .guide-checked li',
  )) {
    // The brand kit's list paints its pair on a swatch; a control edge is drawn as a border, not as words.
    const swatch = tile.querySelector('.pair-swatch');
    const style = getComputedStyle(swatch ?? tile);
    const foreground = parse(swatch || 'edge' in tile.dataset ? style.borderTopColor : style.color),
      background = parse(style.backgroundColor);
    const floor = Number(tile.dataset.floor ?? data.floor);
    const label = tile.querySelector('div');
    if (foreground && background && label) {
      // The lower of the contrast as written and in the 8 bits a screen shows, as the pages were written.
      const ratio = Math.min(
        wcagContrast(foreground, background),
        wcagContrast(formatHex(foreground), formatHex(background)),
      );
      const status = ratio >= floor ? `meets ${floor}` : `below ${floor}`;
      if (label.classList.contains('palette-ratio')) {
        const figure = document.createElement('b');
        figure.textContent = ratio.toFixed(2);
        label.replaceChildren(figure, ` · ${status}`);
      } else label.textContent = `${ratio.toFixed(2)} · ${status}`;
    }
  }
  for (const list of document.querySelectorAll('.guide-checked')) {
    const results = [...list.querySelectorAll('li div')];
    const below = results.filter((result) => result.textContent.includes('below')).length;
    list.querySelector('summary')!.textContent =
      `${results.length} checked pairs, ${below || 'none'} below their floor`;
  }
  for (const block of document.querySelectorAll<HTMLElement>('.brand-block')) {
    const value = block.querySelector('.brand-block-value');
    const colour = parse(getComputedStyle(block).backgroundColor);
    if (value && colour) value.textContent = formatHex(colour);
  }
  if (save) save.disabled = !kept().length;
  if (changeCount) changeCount.textContent = changesText();
  measure();
}
function remember() {
  history.push(now());
  future.length = 0;
  if (redoButton) redoButton.disabled = true;
}
function move(path: string, value: unknown, projected?: string, record = true) {
  if (record) remember();
  const item = tokens().find((t) => t.path === path);
  if (!item) return;
  item.value = value;
  item.css = projected;
  if (theme !== data.main)
    data.overrides[theme] = [...new Set([...(data.overrides[theme] ?? []), path])];
  if (theme === data.main)
    for (const [name, list] of Object.entries(data.themes)) {
      if (name !== theme && !data.overrides[name]?.includes(path)) {
        const inherited = list.find((t) => t.path === path);
        if (inherited) Object.assign(inherited, { value: structuredClone(value), css: projected });
      }
    }
  for (const t of affected(tokens(), path)) root.style.setProperty(t.variable, css(t));
  apply();
}
let rangeId = 0;
/** One slider; a drag or a run of key presses is one step to undo. */
function range(
  label: string,
  value: number,
  min: number,
  max: number,
  step: number,
  change: (v: number) => void,
  path?: string,
  paint?: () => string,
) {
  const places = (String(step).split('.')[1] ?? '').length;
  const round = (n: number) => Number(n.toFixed(places));
  const row = document.createElement('div');
  row.className = 'swash-tune-range';
  const name = document.createElement('span');
  name.id = `swash-tune-range-${rangeId++}`;
  name.textContent = label;
  const input = document.createElement('input');
  input.type = 'range';
  input.min = String(min);
  input.max = String(max);
  input.step = String(step);
  input.value = String(round(value));
  input.setAttribute('aria-labelledby', name.id);
  const number = document.createElement('input');
  number.type = 'number';
  number.min = input.min;
  number.max = input.max;
  number.step = input.step;
  number.value = input.value;
  number.setAttribute('aria-labelledby', name.id);
  if (path) number.setAttribute('aria-describedby', path);
  const updateTrack = () => {
    if (paint) input.style.background = paint();
    else input.style.setProperty('--fill', `${((Number(input.value) - min) / (max - min)) * 100}%`);
  };
  updateTrack();
  let started = false;
  input.onchange = () => {
    started = false;
  };
  input.oninput = () => {
    if (!started) remember();
    started = true;
    number.value = input.value;
    updateTrack();
    change(round(Number(input.value)));
  };
  number.onchange = () => {
    if (number.value === '') {
      number.value = input.value;
      return;
    }
    remember();
    number.value = String(round(Math.min(max, Math.max(min, Number(number.value)))));
    input.value = number.value;
    number.value = input.value;
    updateTrack();
    change(Number(input.value));
  };
  row.append(name, input, number);
  return row;
}
/** Shows only the rows whose path holds the search words, opening the groups that hold them. */
/** Shows one token's row in the panel: clears the search, opens its group and focuses its first control. */
function reveal(path: string) {
  query = '';
  const search = panel.querySelector<HTMLInputElement>('.swash-tune-search');
  if (search) search.value = '';
  filter();
  const row = [...panel.querySelectorAll<HTMLElement>('.swash-tune-token')].find(
    (r) => r.dataset.path === path,
  );
  if (!row) {
    say(`${path} has no control here.`);
    return;
  }
  const group = row.closest('details');
  if (group) group.open = true;
  row.scrollIntoView({ block: 'center' });
  row.querySelector<HTMLElement>('input, select, button')?.focus({ preventScroll: true });
  row.classList.add('swash-tune-found');
  setTimeout(() => {
    row.classList.remove('swash-tune-found');
  }, 2000);
}
document.addEventListener('click', (event) => {
  const chip =
    event.target instanceof Element
      ? event.target.closest<HTMLElement>('.kit-chip[data-token]')
      : null;
  if (chip?.dataset.token) reveal(chip.dataset.token);
});
function filter() {
  const words = query.trim().toLowerCase();
  for (const row of panel.querySelectorAll<HTMLElement>('.swash-tune-token'))
    row.hidden = Boolean(words) && !(row.dataset.path ?? '').toLowerCase().includes(words);
  for (const pair of panel.querySelectorAll<HTMLElement>('.swash-tune-pair'))
    pair.hidden = ![...pair.querySelectorAll<HTMLElement>('.swash-tune-token')].some(
      (r) => !r.hidden,
    );
  for (const head of panel.querySelectorAll<HTMLElement>('.swash-tune-subhead'))
    head.hidden = Boolean(words);
  for (const group of panel.querySelectorAll<HTMLDetailsElement>('details.swash-tune-group')) {
    const shown = [...group.querySelectorAll<HTMLElement>('.swash-tune-token')].some(
      (r) => !r.hidden,
    );
    group.hidden = !shown;
    if (words && shown) group.open = true;
  }
}
function render() {
  panel.replaceChildren();
  const title = document.createElement('h2');
  title.textContent = 'Tune tokens';
  panel.append(title);
  if (data.start !== 'fixed') {
    const close = document.createElement('button');
    close.className = 'swash-tune-close';
    close.textContent = 'Close';
    close.onclick = () => {
      panel.hidePopover();
    };
    panel.append(close);
  }
  const names = [data.main, ...Object.keys(data.themes).filter((name) => name !== data.main)];
  if (names.length > 1) {
    const group = document.createElement('div');
    group.className = 'swash-tune-themes';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', 'Theme to tune');
    for (const name of names) {
      const list = data.themes[name] ?? [];
      const find = (paths: string[]) =>
        paths.map((path) => list.find((token) => token.path === path)).find(Boolean);
      const ground = find(['color.ground', 'color.background', 'color.bg']);
      const text = find(['color.ink', 'color.foreground', 'color.text']);
      const action = find(['color.primary', 'color.action', 'color.accent', 'color.brand']);
      const card = document.createElement('label');
      card.className = 'swash-tune-theme-card';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'swash-tune-theme';
      radio.value = name;
      radio.checked = name === theme;
      radio.onchange = () => {
        theme = name;
        render();
        panel.querySelector<HTMLInputElement>('input[name="swash-tune-theme"]:checked')?.focus();
      };
      const preview = document.createElement('span');
      preview.className = 'swash-tune-theme-preview';
      preview.dataset.theme = name;
      preview.textContent = 'Aa';
      if (ground) preview.style.background = `var(${ground.variable})`;
      if (text) preview.style.color = `var(${text.variable})`;
      if (action) {
        const dot = document.createElement('span');
        dot.className = 'swash-tune-theme-dot';
        dot.style.background = `var(${action.variable})`;
        preview.append(dot);
      }
      const label = document.createElement('span');
      label.textContent = name;
      card.append(radio, preview, label);
      group.append(card);
    }
    panel.append(group);
  }
  const button = (label: string, action: () => void, disabled = false) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.disabled = disabled;
    b.onclick = action;
    return b;
  };
  const actions = document.createElement('div');
  actions.className = 'swash-tune-actions';
  const row = document.createElement('div');
  row.className = 'swash-tune-buttons';
  changeCount = document.createElement('span');
  changeCount.className = 'swash-tune-count';
  changeCount.textContent = changesText();
  actions.append(row);
  row.append(
    changeCount,
    button('Undo', () => {
      travel(history, future);
    }),
    (redoButton = button(
      'Redo',
      () => {
        travel(future, history);
      },
      !future.length,
    )),
    button('Reset all', () => {
      remember();
      data.themes = structuredClone(original);
      data.overrides = structuredClone(originalOverrides);
      apply();
      render();
    }),
    (save = button('Save', () => void saveChanges(), !kept().length)),
  );
  save.className = 'swash-tune-save';
  if (noteBoxes().length) {
    const notes = document.createElement('p');
    notes.className = 'swash-tune-notes';
    notesCount = document.createElement('span');
    saveNotesButton = button('Save notes', () => void saveNotes(), true);
    notes.append(notesCount, ' ', saveNotesButton);
    actions.append(notes);
    countNotes();
  }
  const line = document.createElement('p');
  line.className = 'swash-tune-status';
  line.setAttribute('role', 'status');
  line.textContent = status;
  const contrast = document.createElement('details');
  contrast.className = 'swash-tune-contrast';
  contrast.append(document.createElement('summary'), document.createElement('ul'));
  contrast.ontoggle = showContrast;
  actions.append(line);
  panel.append(contrast);
  showContrast();
  if (data.links.length) {
    const pages = document.createElement('p');
    pages.className = 'swash-tune-pages';
    pages.append('Preview on: ');
    data.links.forEach((link, i) => {
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.title;
      pages.append(...(i ? [', ', a] : [a]));
    });
    panel.append(pages);
  }
  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'swash-tune-search';
  search.placeholder = 'Find a token';
  search.setAttribute('aria-label', 'Find a token');
  search.value = query;
  search.oninput = () => {
    query = search.value;
    filter();
  };
  panel.append(search);
  for (const group of [...new Set(tokens().map((t) => t.group))]) {
    const details = document.createElement('details');
    details.className = 'swash-tune-group';
    const summary = document.createElement('summary');
    summary.textContent = group;
    details.append(summary);
    if (tokens().some((t) => t.group === group && t.type === 'dimension' && !target(t.value))) {
      details.append(
        range('Scale', 1, 0.5, 2, 0.05, (v) => {
          for (const changed of scale(original[theme] ?? [], group, v)) {
            const item = tokens().find((t) => t.path === changed.path);
            if (item) Object.assign(item, { value: changed.value, css: undefined });
            if (theme !== data.main)
              data.overrides[theme] = [
                ...new Set([...(data.overrides[theme] ?? []), changed.path]),
              ];
            if (theme === data.main)
              for (const [name, list] of Object.entries(data.themes)) {
                if (name !== theme && !data.overrides[name]?.includes(changed.path)) {
                  const inherited = list.find((t) => t.path === changed.path);
                  if (inherited)
                    Object.assign(inherited, {
                      value: structuredClone(changed.value),
                      css: undefined,
                    });
                }
              }
          }
          apply();
        }),
      );
    }
    const members = tokens().filter((t) => t.group === group);
    const { pairs, rest } = rolePairs(members);
    const subhead = (text: string) => {
      const h = document.createElement('h3');
      h.className = 'swash-tune-subhead';
      h.textContent = text;
      return h;
    };
    if (pairs.length) details.append(subhead('Role pairs'));
    for (const pair of pairs) {
      const box = document.createElement('div');
      box.className = 'swash-tune-pair';
      const sample = document.createElement('div');
      sample.className = 'swash-tune-pair-sample';
      sample.style.background = `var(${pair.role.variable})`;
      sample.style.color = `var(${pair.on.variable})`;
      const label = document.createElement('span');
      label.textContent = `Aa ${pair.name}`;
      sample.append(label, document.createElement('div'));
      box.append(sample, tokenRow(pair.role), tokenRow(pair.on));
      details.append(box);
    }
    const others = members.filter((t) => t.type !== 'color' || rest.includes(t));
    if (pairs.length && others.length) details.append(subhead('Other colours'));
    for (const token of others) details.append(tokenRow(token));
    panel.append(details);
  }
  panel.append(actions);
  filter();
  apply();
}
function tokenRow(token: TuneToken): HTMLElement {
  const button = (label: string, action: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = action;
    return b;
  };
  const row = document.createElement('div');
  row.className = 'swash-tune-token';
  row.dataset.path = token.path;
  const name = document.createElement('strong');
  name.id = token.path;
  name.textContent = token.path;
  const kind = document.createElement('span');
  kind.className = 'swash-tune-tier';
  kind.textContent = tier(token, tokens());
  const head = document.createElement('div');
  head.className = 'swash-tune-head';
  if (token.type === 'color') {
    const chip = document.createElement('span');
    chip.className = 'swash-tune-chip';
    chip.style.background = `var(${token.variable})`;
    head.append(chip);
  }
  head.append(name, kind);
  row.append(head);
  const ref = target(token.value);
  if (ref) {
    const pick = document.createElement('select');
    pick.setAttribute('aria-label', token.path);
    for (const option of choices(token, tokens())) {
      const o = document.createElement('option');
      o.value = option.path;
      o.textContent = option.path;
      pick.append(o);
    }
    pick.value = ref;
    pick.onchange = () => {
      move(token.path, `{${pick.value}}`);
      render();
    };
    row.append(pick);
  } else if (token.type === 'color') {
    const color = converter('oklch')(parse(css(token)));
    if (color) {
      const values = [color.l, color.c, color.h ?? 0, color.alpha ?? 1].map((n, i) =>
        Number(n.toFixed([3, 3, 1, 2][i])),
      );
      const labels = ['Lightness', 'Chroma', 'Hue', 'Alpha'];
      const paints = [
        () =>
          `linear-gradient(to right in oklab, oklch(0 ${values[1]} ${values[2]}), oklch(1 ${values[1]} ${values[2]}))`,
        () =>
          `linear-gradient(to right in oklab, oklch(${values[0]} 0 ${values[2]}), oklch(${values[0]} 0.4 ${values[2]}))`,
        () =>
          `linear-gradient(to right, ${Array.from({ length: 13 }, (_, h) => `oklch(${values[0]} ${values[1]} ${h * 30})`).join(', ')})`,
        () =>
          `linear-gradient(to right, oklch(${values[0]} ${values[1]} ${values[2]} / 0), oklch(${values[0]} ${values[1]} ${values[2]})), repeating-conic-gradient(#999 0 25%, #fff 0 50%) 0 0/10px 10px`,
      ];
      for (let i = 0; i < (color.alpha === undefined ? 3 : 4); i++) {
        const index = i;
        row.append(
          range(
            labels[i]!,
            values[i]!,
            0,
            [1, 0.4, 360, 1][i]!,
            [0.005, 0.005, 0.5, 0.01][i]!,
            (v) => {
              values[index] = v;
              row.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((track, i) => {
                track.style.background = paints[i]!();
              });
              move(
                token.path,
                {
                  colorSpace: 'oklch',
                  components: values.slice(0, 3),
                  ...(color.alpha !== undefined ? { alpha: values[3] } : {}),
                },
                undefined,
                false,
              );
            },
            token.path,
            paints[i],
          ),
        );
      }
    }
  } else if (['dimension', 'duration', 'number', 'fontWeight'].includes(token.type)) {
    const object =
      typeof token.value === 'object' && token.value !== null
        ? (token.value as { value: number; unit: string })
        : undefined;
    const n = object?.value ?? Number(css(token));
    if (Number.isFinite(n))
      row.append(
        range(
          'Value',
          n,
          token.type === 'fontWeight' ? 100 : 0,
          token.type === 'fontWeight' ? 900 : n ? n * 4 : 4,
          token.type === 'fontWeight'
            ? 100
            : object?.unit === 'rem' || object?.unit === 'em'
              ? 0.125
              : object?.unit === 'px'
                ? 1
                : 0.01,
          (v) => {
            move(token.path, object ? { ...object, value: v } : v, undefined, false);
          },
          token.path,
        ),
      );
  } else {
    const value = document.createElement('span');
    value.textContent = JSON.stringify(token.value);
    row.append(value);
  }
  row.append(
    button('Reset', () => {
      const inherits = theme !== data.main && !originalOverrides[theme]?.includes(token.path);
      const prior = (inherits ? data.themes[data.main] : original[theme])?.find(
        (t) => t.path === token.path,
      );
      if (prior) {
        move(token.path, structuredClone(prior.value), prior.css);
        if (inherits)
          data.overrides[theme] = (data.overrides[theme] ?? []).filter((p) => p !== token.path);
        render();
      }
    }),
  );
  return row;
}
async function saveChanges() {
  const list = kept();
  if (!list.length) return;
  const { id, files } = saved(
    data.files,
    list,
    data.main,
    data.config,
    new Date(),
    failing.map((f) => `${f.selector}: ${f.message}`),
  );
  if (await saveToDesign(id, files, say)) {
    for (const [file, text] of Object.entries(files))
      if (file.startsWith('tokens/')) data.files[`design/${file}`] = JSON.parse(text) as unknown;
    original = structuredClone(data.themes);
    originalOverrides = structuredClone(data.overrides);
    if (save) save.disabled = true;
  }
}
document.addEventListener('keydown', (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    ['z', 'y'].includes(event.key.toLowerCase()) &&
    !(event.target instanceof HTMLInputElement && ['text', 'search'].includes(event.target.type)) &&
    !(event.target instanceof HTMLTextAreaElement)
  ) {
    event.preventDefault();
    if (event.shiftKey || event.key.toLowerCase() === 'y') travel(future, history);
    else travel(history, future);
  }
});
render();
measure();
if (data.start !== 'closed') {
  panel.showPopover();
  apply();
} else if (carried) apply();
document.addEventListener('swash-tune-toggle', () => {
  if (panel.matches(':popover-open')) panel.hidePopover();
  else {
    panel.showPopover();
    apply();
  }
});
