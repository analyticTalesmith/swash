import type { BrandNotes, Brief, Problem } from '@swash/design';
import type { z } from 'zod';
import type { BrandParts } from './brandBoard';
import type { Colour } from './colours';
import { escape } from './escape';
import type { MissingFace } from './fontStacks';
import { inline } from './markdown';
import { pairKey, resultLine, roleName, type CheckedPair } from './palette';

/** The kit page's sections, in order: the brand guidelines document. */
export const GUIDELINE_SECTIONS = [
  { id: 'cover', title: 'Cover' },
  { id: 'voice', title: 'Voice' },
  { id: 'logo', title: 'Logo' },
  { id: 'colour', title: 'Colour' },
  { id: 'type', title: 'Type' },
  { id: 'pictures', title: 'Pictures' },
  { id: 'components', title: 'Components' },
  { id: 'mediums', title: 'Mediums' },
  { id: 'approval', title: 'For approval' },
] as const;
export type GuidelineSection = (typeof GUIDELINE_SECTIONS)[number]['id'];

/** What the sections are filled from. Pieces that are HTML are made by the board, from the tokens. */
export type Guidelines = {
  brief: z.infer<typeof Brief> | null;
  /** The brand notes, or null when there are none or they could not be read. */
  notes: BrandNotes | null;
  /** What was wrong with the brand notes, by field. */
  problems: readonly Problem[];
  /** The files in design/brand/, by name. */
  brandFiles: readonly string[];
  look: BrandParts | null;
  /** The decision that accepted the kit, when one did. */
  accepted: { id: string; date: string } | null;
  /** The colours of each theme, the main theme first. */
  themes: readonly { name: string; colours: readonly Colour[]; pairs: readonly CheckedPair[] }[];
  /** The text contrast the kit has to meet. */
  floor: number;
  /** The size, leading and weight tokens, for the type scale. */
  typeTokens: readonly {
    path: string;
    cssVariable: string;
    value: string | null;
    description?: string;
  }[];
  /** The duration and easing tokens, each shown moving. */
  motion: readonly {
    path: string;
    type: string;
    cssVariable: string;
    value: string | null;
    description?: string;
  }[];
  /** Every type token with its sample, for the collapsed detail. */
  rawType: string;
  /** Faces the tokens name that no font file loads, with what stands in. */
  missingFaces: readonly MissingFace[];
  components: readonly ComponentCard[];
  /** Lines for the approval list about what the page could not use, such as a font file that is not there. */
  warnings: readonly string[];
  /** Space, shape and the other tokens with their samples, for the collapsed detail. */
  rawOther: string;
  /** The standard controls drawn on the tokens, which the tune panel works on. */
  tuning: string;
  noteBox: (part: string, label: string) => string;
};

/** A component entry of the kit, with its own drawing when the kit has one. */
export type ComponentCard = {
  id: string;
  aliases: readonly string[];
  useFor: string;
  doNotUseFor: string;
  variants: readonly string[];
  states: readonly string[];
  /** The drawing's markup, made by `specimenMarkup`, or null when design/components/<id>.html is not there. */
  drawing: string | null;
};

const NOTES_FILE = 'design/brand/guidelines.md';
const STAGE = 'The brand kit stage (the design-brand-kit skill)';

/** The opening of a section: its heading, the note box beside it and what it holds. */
const head = (g: Guidelines, id: GuidelineSection, intro: string) => {
  const title = GUIDELINE_SECTIONS.find((s) => s.id === id)?.title ?? id;
  return `<div class="section-head"><h2>${escape(title)}</h2>${g.noteBox(id, title.toLowerCase())}</div><p class="section-intro">${escape(intro)}</p>`;
};

/** What a section says when its source is absent: what is missing and which stage writes it. */
const missing = (what: string, where: string) =>
  `<p class="kit-missing">${escape(what)} is not written yet. ${STAGE} writes it into ${escape(where)}.</p>`;

/** A section's notes could not be read: the file, each field and what is wrong with it. */
const unreadable = (problems: readonly Problem[]) =>
  `<div class="kit-missing"><p>${NOTES_FILE} could not be read, so this page is made without it.</p><ul>${problems.map((p) => `<li><code>${escape(p.field)}</code>: ${escape(p.message)}</li>`).join('')}</ul></div>`;

/** The part of a notes-driven section that has no notes: the problems with the file, or what is missing. */
const absent = (g: Guidelines, what: string) =>
  g.problems.length ? unreadable(g.problems) : missing(what, NOTES_FILE);

const list = (items: readonly string[]) =>
  `<ul class="guide-list">${items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;

/** Whether the logo rules keep the mark off this colour: named in `notOn` or in a line of `dont`. */
function isBarred(rules: BrandNotes['logo'], name: string): boolean {
  const lower = name.toLowerCase();
  const named = new RegExp(`\\b${name}\\b`, 'i');
  return (
    (rules?.notOn ?? []).some((n) => n.toLowerCase() === lower) ||
    (rules?.dont ?? []).some((line) => named.test(line))
  );
}

/**
 * The colour a version of the mark is shown on. Its own `on` colours stand even where the logo's rules bar them,
 * since those speak of the mark in general and an on-dark version exists to go where the full mark may not.
 * Without `on`: the logo's `allowedOn`, else the ground or a role colour, less what the rules bar.
 */
function versionGround(g: Guidelines, on: readonly string[] | undefined): Colour | undefined {
  const rules = g.notes?.logo;
  const wanted = on ??
    rules?.allowedOn ?? ['ground', 'background', 'bg', ...logoRoles(g).map((r) => r.name)];
  return wanted
    .flatMap(
      (name) =>
        g.themes[0]?.colours.filter((c) => c.name.toLowerCase() === name.toLowerCase()) ?? [],
    )
    .find((colour) => on !== undefined || !isBarred(rules, colour.name));
}

/** The roles the logo rules allow it on, most preferred first. Without rules the action colour comes first. */
function logoRoles(g: Guidelines) {
  const roles = g.look?.roleList ?? [];
  const rules = g.notes?.logo;
  const allowed = rules?.allowedOn?.map((n) => n.toLowerCase());
  const ok = roles.filter(
    (r) => !isBarred(rules, r.name) && (!allowed || allowed.includes(r.name.toLowerCase())),
  );
  if (!allowed)
    return ok.sort((a, b) => Number(b.name === g.look?.action) - Number(a.name === g.look?.action));
  return ok.sort(
    (a, b) => allowed.indexOf(a.name.toLowerCase()) - allowed.indexOf(b.name.toLowerCase()),
  );
}

function cover(g: Guidelines): string {
  // The cover is set on a ground the logo rules allow, or on the brand's ground with the mark in ink.
  const ground = logoRoles(g)[0]?.paint ?? 'background:var(--g-ground);color:var(--g-ink)';
  const name = g.brief?.name;
  const status = g.accepted ? `Accepted ${g.accepted.date}` : 'Proposal, not yet accepted';
  // The logo carries the name; without one the name, set in the display face, is the mark.
  const hasLogo = g.brandFiles.includes('logo.svg');
  const mark =
    hasLogo && g.look ? g.look.mark : name ? `<p class="guide-cover-name">${escape(name)}</p>` : '';
  const absent = name
    ? ''
    : '<p class="kit-missing">The brand has no name yet. The brief names it in design/brand/brief.md.</p>';
  const job = g.brief?.job ? `<p class="kit-cover-job">${escape(g.brief.job)}</p>` : '';
  return `<div class="guide-cover" style="${ground}"><div class="guide-cover-mark">${mark}</div>${absent}<p class="guide-cover-title">Brand guidelines</p>${job}<p class="kit-cover-meta">${escape(status)}</p></div>`;
}

function voice(g: Guidelines): string {
  const intro = head(g, 'voice', 'What the brand says, what it does not, and why.');
  const voice = g.notes?.voice;
  if (!voice) return intro + absent(g, 'The voice');
  const rows = voice.lines
    .map(
      (l) =>
        `<tr><td class="guide-say">${inline(l.say)}</td><td class="guide-not">${inline(l.not)}</td><td>${inline(l.why)}</td></tr>`,
    )
    .join('');
  return `${intro}${voice.intro ? `<p class="guide-lead">${inline(voice.intro)}</p>` : ''}<div class="table"><table class="guide-voice"><thead><tr><th>Say</th><th>Not</th><th>Why</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function logo(g: Guidelines): string {
  const intro = head(
    g,
    'logo',
    'Each version of the mark, the room it needs, and what to leave alone.',
  );
  const hasLogo = g.brandFiles.includes('logo.svg');
  if (!hasLogo && !g.notes?.logo) return `${intro}${missing('The logo', 'design/brand/logo.svg')}`;
  const onColours = g.look
    ? `<div class="guide-tiles">${g.look.hero}${logoRoles(g)
        .map((r) => r.tile)
        .join('')}</div>`
    : '';
  const rules = g.notes?.logo;
  if (!rules)
    return `${intro}${onColours}${absent(g, 'The logo rules (clear space, smallest size, colours and what not to do)')}`;
  const versions = (rules.versions ?? [])
    .map((v) => {
      const ground = versionGround(g, v.on);
      const style = ground ? ` style="background:var(${escape(ground.variable)})"` : '';
      const image =
        v.file && g.brandFiles.includes(v.file)
          ? `<img src="../brand/${escape(encodeURI(v.file))}" alt="${escape(v.name)}"${style}>`
          : '';
      return `<figure class="guide-version">${image}<figcaption><strong>${escape(v.name)}</strong> ${inline(v.use)}</figcaption></figure>`;
    })
    .join('');
  const facts = (
    [
      ['Clear space', rules.clearSpace],
      ['Smallest size', rules.smallest],
      ['Colours', rules.colours],
    ] as const
  ).flatMap(([label, value]) =>
    value ? [`<div><dt>${label}</dt><dd>${inline(value)}</dd></div>`] : [],
  );
  return `${intro}${onColours}${versions ? `<div class="guide-versions">${versions}</div>` : ''}${facts.length ? `<dl class="guide-facts">${facts.join('')}</dl>` : ''}${rules.dont ? `<h3>Please do not</h3>${list(rules.dont)}` : ''}`;
}

const ratio = (n: number) => `<b>${n.toFixed(2)}</b> : 1`;

/** One colour, once: its swatch, role, values and where its text reads; the raw token is a collapsed detail. */
function colourEntry(c: Colour, floor: number): string {
  const reads = c.asText.filter((r) => r.ratio >= floor);
  const pairs = [
    ...(c.textOnIt
      ? [
          `<li class="guide-pair"><span class="guide-aa" style="background:var(${escape(c.variable)});color:var(${escape(c.textOnIt.variable)})">Aa</span>${ratio(c.textOnIt.ratio)} ${escape(c.textOnIt.name)} on ${escape(c.name)}</li>`,
        ]
      : []),
    ...reads.map(
      (r) =>
        `<li class="guide-pair"><span class="guide-aa" style="background:var(${escape(r.groundVariable)});color:var(${escape(c.variable)})">Aa</span>${ratio(r.ratio)} ${escape(c.name)} on ${escape(r.ground)}</li>`,
    ),
  ];
  return `<article class="guide-colour"><div class="guide-swatch" style="background:var(${escape(c.variable)});color:${escape(c.ink)}"><b>${escape(c.name)}</b></div><div class="guide-colour-body">${c.role ? `<p class="guide-role">${escape(c.role)}</p>` : ''}<p class="guide-values">${escape(c.hex)} \u00b7 ${escape(c.rgb)}</p>${pairs.length ? `<ul class="guide-pairs">${pairs.join('')}</ul>` : ''}<details class="guide-raw"><summary>Token</summary><code>${escape(c.path)} \u00b7 ${escape(c.variable)} \u00b7 ${escape(c.raw)}</code></details></div></article>`;
}

/** The same checked pairs the board shows, with the same results, each drawn so the tune panel can redo it. */
function checkedList(pairs: readonly CheckedPair[]): string {
  if (!pairs.length) return '';
  const below = pairs.filter((p) => p.ratio !== undefined && p.ratio < p.floor).length;
  const items = pairs.map((pair) => {
    const { foreground: fg, background: bg, edge } = pair;
    const { foreground, background } = pair.variables;
    const sample = `${background ? `background:var(${escape(background)});` : ''}border-color:var(${escape(foreground)})`;
    return `<li data-pair="${escape(pairKey(pair))}"${edge ? ` data-floor="${pair.floor}"` : ''}><span class="pair-swatch" style="${sample}"></span>${escape(roleName(fg))} ${edge ? 'around' : 'on'} ${escape(roleName(bg))}<div>${escape(resultLine(pair))}</div></li>`;
  });
  return `<details class="guide-checked"><summary>${pairs.length} checked pairs, ${below || 'none'} below their floor</summary><ul>${items.join('')}</ul></details>`;
}

function colour(g: Guidelines): string {
  const intro = head(
    g,
    'colour',
    'Each colour once, with its role and values, and where text in it reads well.',
  );
  const themes = g.themes
    .map((theme) => {
      const never = theme.colours.flatMap((c) =>
        c.asText
          .filter((r) => r.ratio < g.floor)
          .map((r) => `<li>${escape(c.name)} on ${escape(r.ground)}, ${ratio(r.ratio)}</li>`),
      );
      // Painted in its own theme, or every theme's samples would show the main theme's colours.
      return `<div class="guide-theme" data-theme="${escape(theme.name)}">${g.themes.length > 1 ? `<h3>${escape(theme.name)} theme</h3>` : ''}<div class="guide-colours">${theme.colours.map((c) => colourEntry(c, g.floor)).join('')}</div>${never.length ? `<h3>Not for text</h3><p>These are below ${g.floor} : 1, the least text needs, so they are not used as text.</p><ul class="guide-never">${never.join('')}</ul>` : ''}${checkedList(theme.pairs)}</div>`;
    })
    .join('');
  return `${intro}${themes || missing('The colours', 'design/tokens/color.json')}`;
}

function typeScale(g: Guidelines): string {
  const sizes = g.typeTokens.filter((t) => /^text\.[^.]+\.size$/.test(t.path));
  const sample = g.brief?.job ?? g.brief?.name ?? 'Aa Bb Cc';
  return sizes.length
    ? `<h3>Sizes</h3><div class="guide-scale">${sizes.map((t) => `<div class="guide-scale-row"><span class="muted">${escape(t.path.split('.')[1])} \u00b7 ${escape(t.value)}</span><p style="font-size:var(${escape(t.cssVariable)})">${escape(sample)}</p>${t.description ? `<span class="muted">${escape(t.description)}</span>` : ''}</div>`).join('')}</div>`
    : '';
}

function type(g: Guidelines): string {
  const faces = g.look
    ? `<div class="brand-board brand-one-face">${g.look.type}${g.look.bodyCard}</div>`
    : '';
  const scripts = g.notes?.scripts
    ? `<h3>Scripts</h3><div class="guide-scripts">${g.notes.scripts.map((s) => `<div class="guide-script"><span class="muted">${escape(s.script)}</span><p class="guide-display">${escape(s.sample)}</p><p>${escape(s.sample)}</p></div>`).join('')}</div>`
    : `<h3>Scripts</h3>${absent(g, 'The scripts the brand has to set')}`;
  const none = g.rawType
    ? ''
    : '<p class="muted">No type tokens yet. Add design/tokens/font.json.</p>';
  const raw = g.rawType
    ? `<details class="guide-raw"><summary>Every type token</summary>${g.rawType}</details>`
    : '';
  const gone = g.missingFaces
    .map(
      (f) =>
        `<p class="kit-missing">${escape(f.face)} (${escape(f.role)}) has no font file loaded, so ${escape(f.standIn)} stands in. ${STAGE} adds the file and lists it under fonts in ${NOTES_FILE}.</p>`,
    )
    .join('');
  return `${head(g, 'type', 'The faces and what each is for, the sizes, and a line in each script the brand sets.')}${gone}${faces}${typeScale(g)}${none}${scripts}${raw}`;
}

/** One component entry as the kit describes it, with its drawing or a note that there is none. */
function componentCard(c: ComponentCard, themes: readonly string[]): string {
  const labels = (items: readonly string[]) =>
    items.map((i) => `<span>${escape(i)}</span>`).join('');
  const drawing = c.drawing
    ? themes
        .map(
          (theme, i) =>
            `<div class="guide-drawing"${i ? ` data-theme="${escape(theme)}"` : ''}>${c.drawing}</div>`,
        )
        .join('')
    : `<p class="kit-missing">No drawing yet: design/components/${escape(c.id)}.html is not written. ${STAGE} draws it, in each state.</p>`;
  return `<article class="guide-component" data-entry="${escape(c.id)}"><h3>${escape(c.id)}${c.aliases.length ? ` <span class="muted">${escape(c.aliases.join(', '))}</span>` : ''}</h3>${drawing}<div class="guide-component-facts">${c.useFor ? `<div><h4>Use it for</h4><p>${inline(c.useFor)}</p></div>` : ''}${c.doNotUseFor ? `<div><h4>Do not use it for</h4><p>${inline(c.doNotUseFor)}</p></div>` : ''}${c.variants.length ? `<div><h4>Variants</h4><div class="labels">${labels(c.variants)}</div></div>` : ''}${c.states.length ? `<div><h4>States</h4><div class="labels">${labels(c.states)}</div></div>` : ''}</div></article>`;
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Each motion token on a sample that moves as it says, named by what it is for, so a person can say which one is
 * too slow or too bouncy. A number alone says neither.
 */
function motion(g: Guidelines): string {
  if (!g.motion.length) return '';
  const first = (type: string) => g.motion.find((t) => t.type === type)?.cssVariable;
  const duration = first('duration');
  const easing = first('cubicBezier');
  const rows = g.motion
    .map((token) => {
      const own = `var(${token.cssVariable})`;
      const isTime = token.type === 'duration';
      const time = isTime ? own : duration ? `var(${duration})` : '600ms';
      const curve = !isTime ? own : easing ? `var(${easing})` : 'ease';
      const step = (token.path.split('.').at(-1) ?? token.path).replaceAll('-', ' ');
      const value = isTime ? `, ${token.value?.replace(/(\d)(ms|s)$/, '$1 $2') ?? ''}` : '';
      const use = token.description?.replace(/\.$/, '');
      const name = `${use ? `${use}: ${step}` : sentence(step)}${value}`;
      // The dot rests between moves: it moves for a fifth of the loop, which is the token's own time.
      return `<div class="guide-motion-row"><span class="guide-motion-track" aria-hidden="true"><span class="guide-motion-dot" style="animation-duration:calc(${escape(time)} * 5);animation-timing-function:${escape(curve)}"></span></span><p>${escape(name)}</p></div>`;
    })
    .join('');
  return `<h3>Motion</h3><div class="guide-motion">${rows}</div>`;
}

function components(g: Guidelines): string {
  const intro = head(
    g,
    'components',
    'The kit\u2019s components, as its entries describe them, built on the tokens.',
  );
  const cards = g.components.length
    ? `<div class="guide-components">${g.components
        .map((c) =>
          componentCard(
            c,
            g.themes.map((t) => t.name),
          ),
        )
        .join('')}</div>`
    : missing('The kit\u2019s components', 'design/components/');
  const rest = g.rawOther
    ? `<details class="guide-raw"><summary>Space, shape and the other tokens</summary>${g.rawOther}</details>`
    : '';
  const tuning = g.tuning
    ? `<details class="guide-tuning"><summary>Tuning specimens: the standard controls on the kit's tokens (for the tune panel; not part of the guidelines, not printed)</summary>${g.tuning}</details>`
    : '';
  return `${intro}${cards}${motion(g)}${rest}${tuning}`;
}

/** The brand in use for one medium of the brief: the notes' line and the figures that show it. */
function medium(g: Guidelines, id: string): string {
  const uses = g.look?.uses;
  const figures: Record<string, string[]> = {
    web: [uses?.browser ?? ''],
    'web-app': [uses?.browser ?? '', uses?.app ?? ''],
    app: [uses?.app ?? ''],
    'social-image': [uses?.social ?? ''],
  };
  const line = g.notes?.mediums?.[id];
  const shown = (figures[id] ?? []).join('');
  return `<article class="guide-medium"><h3>${escape(id)}</h3>${line ? `<p>${inline(line)}</p>` : absent(g, `How the brand is used on ${id}`)}${shown ? `<div class="brand-applied">${shown}</div>` : ''}</article>`;
}

function mediums(g: Guidelines): string {
  const named = g.brief?.media ?? [];
  const extra = Object.keys(g.notes?.mediums ?? {}).filter((id) => !named.includes(id));
  const intro = head(
    g,
    'mediums',
    'How the brand is used in each medium the brief names, and in any other the notes cover.',
  );
  if (!named.length && !extra.length)
    return `${intro}${missing('The brief’s media', 'design/brand/brief.md')}`;
  return `${intro}${[...named, ...extra].map((id) => medium(g, id)).join('')}`;
}

const IMAGE = /\.(svg|png|jpe?g|webp|gif|avif)$/i;

/** The pictures to show: each the notes name, then each picture file in design/brand/ they do not. */
function pictureList(g: Guidelines) {
  const named = g.notes?.pictures ?? [];
  const taken = new Set([
    ...named.flatMap((p) => (p.file ? [p.file] : [])),
    'logo.svg',
    ...(g.notes?.logo?.versions ?? []).flatMap((v) => (v.file ? [v.file] : [])),
  ]);
  const loose = g.brandFiles.filter((f) => IMAGE.test(f) && !taken.has(f));
  return [
    ...named.map((p) => ({
      ...p,
      file: p.file && g.brandFiles.includes(p.file) ? p.file : undefined,
    })),
    ...loose.map((file) => ({
      name: (file.split('/').at(-1) ?? file).replace(/\.[^.]+$/, ''),
      file,
      kind: undefined,
      use: undefined,
    })),
  ];
}

function pictures(g: Guidelines): string {
  const intro = head(
    g,
    'pictures',
    'The drawings, illustrations and photographs that belong to the brand.',
  );
  const list = pictureList(g);
  if (!list.length) return `${intro}${absent(g, 'The pictures')}`;
  const figures = list
    .map((p) => {
      const note = p.use ? `<p>${inline(p.use)}</p>` : '';
      return p.file
        ? `<figure class="guide-picture"><img src="../brand/${escape(encodeURI(p.file))}" alt="${escape(p.name)}"><figcaption><strong>${escape(p.name)}</strong>${note}</figcaption></figure>`
        : `<figure class="guide-picture guide-placeholder"><div class="guide-frame" role="img" aria-label="${escape(p.name)}: ${p.kind ?? 'picture'} to come"><span>${escape(p.name)}: ${p.kind ?? 'picture'} to come</span></div><figcaption><strong>${escape(p.name)}</strong>${note}</figcaption></figure>`;
    })
    .join('');
  return `${intro}<div class="guide-pictures">${figures}</div>`;
}

function approval(g: Guidelines): string {
  const gaps = [
    ...(g.notes?.voice ? [] : ['The voice is not written yet.']),
    ...(g.brandFiles.includes('logo.svg') ? [] : ['The logo is not drawn yet.']),
    ...(g.notes?.logo ? [] : ['The logo rules are not written yet.']),
    ...(g.notes?.logo?.versions ?? [])
      .filter((v) => v.on && !versionGround(g, v.on))
      .map((v) => `The ${v.name} logo names no colour in \`on\` that the kit has.`),
    ...(g.notes?.scripts ? [] : ['No script samples are written yet.']),
    ...g.components
      .filter((c) => !c.drawing)
      .map((c) => `The ${c.id} component has no drawing yet.`),
    ...g.missingFaces.map(
      (f) =>
        `${f.face}: add its font file to design/fonts/ and list it under fonts in ${NOTES_FILE}; ${f.standIn} stands in until then.`,
    ),
    ...pictureList(g)
      .filter((p) => !p.file)
      .map((p) => `${p.name}: ${p.kind ?? 'picture'} to come.`),
    ...g.problems.map((p) => `${p.file}: ${p.field} ${p.message}.`),
  ];
  const confirm = g.notes?.approval?.confirm;
  const todo = [...(g.notes?.approval?.todo ?? []), ...gaps, ...g.warnings];
  const status = g.accepted
    ? `<p>Accepted on ${escape(g.accepted.date)}, by the decision <code>${escape(g.accepted.id)}</code>.</p>`
    : '<p>A proposal: nothing here has been accepted yet.</p>';
  return `${head(g, 'approval', 'What to confirm, and what is still to do.')}${status}<h3>Please confirm</h3>${confirm ? list(confirm) : absent(g, 'What to confirm')}<h3>Still to do</h3>${todo.length ? list(todo) : '<p class="muted">Nothing is waiting.</p>'}`;
}

/** The nine sections of the guidelines page, in order, each filled from the kit or marked as missing. */
export function guidelineSections(g: Guidelines) {
  const body: Record<GuidelineSection, string> = {
    cover: cover(g),
    voice: voice(g),
    logo: logo(g),
    colour: colour(g),
    type: type(g),
    pictures: pictures(g),
    components: components(g),
    mediums: mediums(g),
    approval: approval(g),
  };
  return GUIDELINE_SECTIONS.map((s) => ({ ...s, html: body[s.id] }));
}

/**
 * The guidelines page's look. On screen each section is as tall as its content; printed, each starts a page and the
 * page's chrome (header, tune panel, note boxes) is left off.
 */
export const guidelinesStyle = `.guide .brand-tile figcaption{color:inherit;opacity:1}
.guide-pictures{display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:1.5rem}
.guide-picture{margin:0;display:flex;flex-direction:column;gap:.5rem}
.guide-picture img,.guide-frame{display:block;width:100%;aspect-ratio:1;object-fit:contain;background:var(--g-surface);border:1px solid var(--g-edge);border-radius:.5rem;padding:1rem;box-sizing:border-box;color:var(--g-ink)}
.guide-placeholder .guide-frame{display:flex;align-items:center;justify-content:center;text-align:center;border-style:dashed;background:transparent;color:var(--g-muted);font-size:.9375rem}
.guide-picture figcaption p{margin:.25rem 0 0}
.guide-motion{display:grid;gap:1rem;margin:0 0 2rem}.guide-motion-row{display:grid;grid-template-columns:minmax(6rem,14rem) minmax(0,1fr);align-items:center;gap:1rem}.guide-motion-row p{margin:0}.guide-motion-track{position:relative;display:block;height:1rem;border-radius:999px;background:var(--g-surface);box-shadow:inset 0 0 0 1px var(--g-edge)}.guide-motion-dot{position:absolute;top:0;left:0;width:1rem;height:1rem;border-radius:50%;background:var(--g-action);animation:guide-motion 3s ease infinite}@keyframes guide-motion{20%,50%{left:calc(100% - 1rem)}70%,100%{left:0}}@media(prefers-reduced-motion:reduce){.guide-motion-dot{animation:none}}@media(max-width:45rem){.guide-motion-row{grid-template-columns:minmax(0,1fr);gap:.4rem}}
main.guide{--g-ground:var(--swash-board-bg);--g-ink:var(--swash-board-text);--g-muted:var(--swash-board-muted);--g-edge:var(--swash-board-line);--g-surface:var(--swash-board-raised);--g-action:var(--swash-board-text);--g-on-action:var(--swash-board-bg);--g-display:inherit;--g-body:inherit;max-width:none;margin:0;padding:0;background:var(--g-ground);color:var(--g-ink);font-family:var(--g-body)}.guide>section{max-width:76rem;margin:0 auto;padding:5rem 2rem;border-top:1px solid var(--g-edge)}.guide>section:first-child{max-width:none;padding:0;border:0}.guide h2,.guide h3,.guide h4,.guide-cover-title,.guide-cover-name{font-family:var(--g-display);font-weight:400;letter-spacing:0;color:inherit}.guide h2{font-size:clamp(2rem,4vw,3rem);line-height:1.1}.guide h3{font-size:1.5rem}.guide h4{font-size:1.0625rem}.guide .muted,.guide figcaption,.guide .section-intro,.guide-role,.guide-values{color:var(--g-muted)}.guide .section-intro{font-size:1.1875rem;max-width:48ch}.guide p,.guide li,.guide dd{max-width:60ch}.guide th,.guide td{border-color:var(--g-edge)}.guide thead th{color:var(--g-muted)}.guide-cover{display:flex;flex-direction:column;justify-content:flex-end;gap:1.25rem;min-height:30rem;padding:4rem max(2rem,calc((100% - 72rem)/2));background:var(--g-action);color:var(--g-on-action)}.guide-cover p{margin:0}.guide-cover-mark .brand-logo{width:min(34rem,100%);height:8rem}.guide-cover-name{font-size:clamp(3rem,8vw,6rem);line-height:1}.guide-cover-title{font-size:1.5rem;opacity:.85}.guide-cover .kit-missing{color:inherit}.guide-cover .kit-cover-job{font-size:1.375rem;max-width:36ch;color:inherit}.guide-cover .kit-cover-meta{color:inherit;opacity:.8;font-family:var(--g-body)}.kit-missing{margin:0 0 1.5rem;padding:1rem 1.25rem;max-width:60ch;border-radius:12px;border:1px dashed var(--g-edge);color:var(--g-muted)}.kit-missing p{margin:0 0 .5rem}.kit-missing ul{margin:0;padding-left:1.25rem}.guide-lead{font-size:1.375rem;max-width:40ch}.guide-voice td,.guide-voice th{min-width:10rem}.guide-voice .guide-say{font-weight:700}.guide-voice .guide-not{color:var(--g-muted);text-decoration:line-through;text-decoration-thickness:1px}.guide-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(12rem,1fr));gap:12px;margin:0 0 2rem}.guide-tiles .brand-tile{grid-column:auto;grid-row:auto;min-height:9.5rem}.guide-versions{display:flex;flex-wrap:wrap;gap:1.5rem;margin:0 0 2rem}.guide-version{margin:0;max-width:20rem}.guide-version img{display:block;max-width:100%;max-height:6rem;padding:1rem;border-radius:12px;box-shadow:inset 0 0 0 1px var(--g-edge);background:#fff}.guide-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:1rem 2rem;margin:0 0 1rem}.guide-facts dt{font-family:var(--g-display)}.guide-list{padding-left:1.25rem}.guide-colours{display:grid;grid-template-columns:repeat(auto-fill,minmax(17rem,1fr));gap:1.5rem}.guide-colour{display:flex;flex-direction:column;border-radius:16px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--g-edge)}.guide-swatch{display:flex;align-items:flex-end;min-height:7.5rem;padding:1rem;font-family:var(--g-display);font-size:1.375rem;font-weight:400;box-shadow:inset 0 -1px 0 var(--g-edge)}.guide-swatch b{font-weight:400}.guide-colour-body{padding:1rem 1.1rem 1.1rem}.guide-colour-body p{margin:0 0 .5rem}.guide-values{font-size:.875rem;font-variant-numeric:tabular-nums}.guide-pairs,.guide-never{list-style:none;margin:.75rem 0 0;padding:0}.guide-pairs li{display:flex;align-items:center;gap:.6rem;padding:.25rem 0;font-size:.875rem}.guide-aa{display:inline-grid;place-items:center;flex:none;width:2.25rem;height:2.25rem;border-radius:8px;box-shadow:inset 0 0 0 1px var(--g-edge);font-weight:700}.guide-pair b{font-size:1rem}.guide-never li{padding:.2rem 0}.guide-checked{margin-top:1.5rem}.guide-checked>summary{cursor:pointer}.guide-checked ul{list-style:none;padding:0}.guide-checked li{display:flex;align-items:center;gap:.6rem;max-width:none;padding:.2rem 0;font-size:.875rem}.pair-swatch{flex:none;width:1.5rem;height:1.5rem;border:3px solid;border-radius:6px}.guide-raw{margin:.5rem 0 0;font-size:.8125rem;color:var(--g-muted)}.guide-raw summary{cursor:pointer;min-height:2rem;display:flex;align-items:center}.guide-raw code{display:block;overflow-wrap:anywhere}.guide-scale-row{display:grid;gap:.1rem;padding:.75rem 0;border-top:1px solid var(--g-edge)}.guide-scale-row p{margin:0;max-width:none;line-height:1.2;font-family:var(--g-display)}.guide-scripts{display:grid;grid-template-columns:repeat(auto-fit,minmax(16rem,1fr));gap:1rem 2rem}.guide-script .guide-display{font-family:var(--g-display);font-size:1.5rem;line-height:1.25}.guide-components{display:grid;gap:3rem}.guide-component h3{margin-top:0}.guide-component-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(14rem,1fr));gap:0 2rem;margin-top:1rem}.guide-component .labels span{background:var(--g-surface)}.guide-drawing{display:flex;flex-wrap:wrap;gap:1rem;padding:1.5rem;border-radius:16px;background:var(--g-surface);box-shadow:inset 0 0 0 1px var(--g-edge)}.guide-tuning{margin-top:3rem;padding:1rem 1.25rem;border-radius:16px;border:1px dashed var(--g-edge)}.guide-tuning>summary{cursor:pointer;color:var(--g-muted)}.guide-tuning[open]>summary{margin-bottom:1.5rem}.guide-medium{margin:0 0 2.5rem}.guide-medium h3{margin-top:0;text-transform:capitalize}.guide .brand-board{margin:0 0 2rem}main.guide>section>:last-child,.guide-medium>:last-child{margin-bottom:0}@media(max-width:45rem){.guide>section{padding:3rem 1rem}.guide-cover{min-height:22rem;padding:2rem 1rem}}@media print{html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{background:#fff}header,#swash-tune,.kit-note,.guide-tuning{display:none!important}main.guide>section{break-before:page;padding:0;border:0;max-width:none}main.guide>section:first-child{break-before:auto}.guide-cover{min-height:0}.guide-component,.guide-colour,.brand-use,.brand-tile,.guide-medium,tr{break-inside:avoid}.guide-raw{display:none}}`;
