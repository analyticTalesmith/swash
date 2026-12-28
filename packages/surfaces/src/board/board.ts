// From ../prism src/logic/board/board.ts at e84c223. The board is written by this module's `board` tool, not by
// the token projection (ADR 0015): the system module's catalogue, context and token naming come from its index.
import { posix } from 'node:path';
import {
  ArtifactManifest,
  BOARD_HEADER,
  BRAND_NOTES_FILE,
  Brief,
  FeedbackNote,
  compareText,
  parseFrontMatter,
  readBrandNotes,
  readSections,
  replacements,
  resolveTokenValue,
  routeFile,
  sectionText,
  type BrandNotes,
  type ListedFile,
  type Problem,
  type ProjectFiles,
} from '@swash/design';
import { hasEmptyTargets, isMockup } from '@swash/checks';
import { parse, type DefaultTreeAdapterMap } from 'parse5';
import type { Entry } from '@swash/knowledge';
import { context, readCatalog, tokenName, tokenValue } from '@swash/system';
import { rebaseHtml } from './rebase';
import { checkedPairs, palette, type CheckedPair, type Floors } from './palette';
import { brandBoard, brandParts, type BrandParts } from './brandBoard';
import { escape } from './escape';
import { missingFaces, type MissingFace } from './fontStacks';
import { guidelineSections, guidelinesStyle, type ComponentCard } from './guidelines';
import { colours, type Colour } from './colours';
import { kitComponents, kitStyle, noteBox, specimenMarkup } from './kitComponents';
import { partOf, type KitPart } from './kitGroups';
import type * as z from 'zod';

type ContextAnswer = Awaited<ReturnType<typeof context>>;
/** An artifact in design/work/, with its canvas width and the label its page carries, if any. */
type Artifact = z.infer<typeof ArtifactManifest> & { width: number; label?: string };

type SampleToken = {
  path: string;
  type: string;
  cssVariable: string;
  value: string | null;
  description?: string;
  swatches?: { name: string; colour: string }[];
};
type BoardData = {
  tokens: { name: string; tokens: SampleToken[] }[];
  palette: string;
  brandBoard: string;
  brand: {
    notes: BrandNotes | null;
    problems: Problem[];
    files: string[];
    look: BrandParts | null;
    accepted: { id: string; date: string } | null;
  };
  /** The standard controls on the tokens, which the tune panel works on. */
  tuning: string;
  componentCards: ComponentCard[];
  colourThemes: { name: string; colours: Colour[]; pairs: CheckedPair[] }[];
  floor: number;
  /** The @font-face rules for the font files the brand notes name. */
  fontCss: string;
  /** The faces the kit names that no loaded font file supplies. */
  missingFaces: MissingFace[];
  /** What is wrong with the fonts the notes name, as lines for the approval list. */
  warnings: string[];
  fontProblems: Problem[];
  mainTheme: string;
  themeCount: number;
  brief: z.infer<typeof Brief> | null;
  sheets: { id: string; decision: string; canvas: string; width: number }[];
  /** `replacedBy` names the note that replaced this one, read from the newer note's `supersedes`. */
  decisions: { date: string; id: string; decision: string; why: string; replacedBy?: string }[];
  answers: ContextAnswer[];
  artifacts: Artifact[];
  notes: (z.infer<typeof FeedbackNote> & {
    note: string;
    change: string;
    source?: string;
    before?: string;
    width: number;
  })[];
  pages: {
    id: string;
    file?: string;
    hasEmptyTargets: boolean;
    title: string;
    address: string;
    source: string;
    widths: number[];
  }[];
};
const list = (items: readonly string[]) =>
  items.length ? `<ul>${items.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>` : '';
function sample(token: SampleToken, easing = 'ease'): string {
  const variable = escape(token.cssVariable);
  if (token.type === 'duration' || token.type === 'cubicBezier') {
    let curve = '';
    if (token.type === 'cubicBezier') {
      const match = /^cubic-bezier\(\s*([^,]+),\s*([^,]+),\s*([^,]+),\s*([^,]+)\s*\)$/.exec(
        token.value ?? '',
      );
      const values = match?.slice(1).map((value) => Number(value.trim()));
      if (
        values?.length === 4 &&
        values.every(Number.isFinite) &&
        match?.slice(1).every((value) => value.trim() !== '')
      ) {
        const [x1, y1, x2, y2] = values as [number, number, number, number];
        curve = `<svg class="motion-curve" viewBox="0 0 1 1" aria-hidden="true"><path d="M0 1 C${x1} ${1 - y1} ${x2} ${1 - y2} 1 0" stroke="currentColor" fill="none" vector-effect="non-scaling-stroke" stroke-width="2"></path></svg>`;
      }
    }
    const duration = token.type === 'duration' ? `var(${variable})` : '600ms';
    const motionEasing = token.type === 'duration' ? easing : `var(${variable})`;
    return `<span class="motion-sample" style="--motion-duration:${duration};--motion-easing:${motionEasing}">${curve}<span class="motion-track"><span class="motion-dot"></span></span><label class="motion-play"><input type="checkbox" aria-label="Play ${escape(token.path)}"> Play</label></span>`;
  }
  if (token.type === 'shadow')
    return `<span class="shadow-sample" style="box-shadow:var(${variable})"></span>`;
  if (token.type === 'dimension' && /^radius\./.test(token.path))
    return `<span class="radius-sample" style="border-radius:var(${variable})"></span>`;
  if (token.type === 'dimension' && /^line\./.test(token.path))
    return `<span class="line-sample" style="border-top-width:var(${variable})"></span>`;
  if (/line-height/.test(token.path))
    return `<span class="leading-sample" style="line-height:var(${variable})">Aa Bb<br>Cc Dd</span>`;
  const isBar = token.type === 'dimension' && !/^(text|font-size)\./.test(token.path);
  const property =
    token.type === 'color'
      ? 'background'
      : token.type === 'dimension'
        ? isBar
          ? 'width'
          : 'font-size'
        : token.type === 'fontFamily'
          ? 'font-family'
          : token.type === 'fontWeight'
            ? 'font-weight'
            : '';
  return property
    ? `<span class="${token.type === 'color' ? 'swatch' : isBar ? 'bar' : 'type-sample'}" style="${property}:var(${variable})">${token.type === 'color' || isBar ? '' : 'Aa Bb Cc'}</span>`
    : '';
}
/** A token's sample in its well, or nothing when the token has no sample. */
const sampleCell = (inner: string) => (inner ? `<span class="sample-cell">${inner}</span>` : '');
function preview(
  title: string,
  source: string,
  width: number,
  label: string,
  srcdoc = false,
): string {
  const scale = Number(Math.min(1, 360 / width).toFixed(4));
  return `<figure><div class="preview" style="width:${width * scale}px;height:${900 * scale}px"><iframe loading="lazy" title="${escape(`${title} at ${width}`)}" ${srcdoc ? `srcdoc="${escape(source)}"` : `src="${escape(source)}"`} style="width:${width}px;height:900px;transform:scale(${scale})"></iframe></div><figcaption>${escape(label)}</figcaption></figure>`;
}
function tokensView(groups: BoardData['tokens']): string {
  const firstEasing = groups
    .flatMap((group) => group.tokens)
    .find((token) => token.type === 'cubicBezier');
  const easing = firstEasing ? `var(${escape(firstEasing.cssVariable)})` : 'ease';
  return groups
    .map(
      (group) =>
        `<h3>${escape(group.name)}</h3><div class="token-grid">${group.tokens
          .map(
            (t) =>
              `<div class="token">${t.swatches ? `<span class="theme-samples">${t.swatches.map((theme) => `<span class="theme-sample"><span class="swatch" style="background:${escape(theme.colour)}"></span><span>${escape(theme.name)}</span></span>`).join('')}</span>` : sampleCell(sample(t, easing))}<div><strong>${escape(t.path)}</strong>${t.description ? `<div>${escape(t.description)}</div>` : ''}<div class="muted"><code>${escape(t.cssVariable)} · ${escape(t.value)}</code></div>${(
                t.swatches ?? []
              )
                .slice(1)
                .map(
                  (theme) =>
                    `<div class="muted"><code>${escape(theme.name)} · ${escape(theme.colour)}</code></div>`,
                )
                .join('')}</div></div>`,
          )
          .join('')}</div>`,
    )
    .join('');
}
function brandView(data: BoardData): string {
  const brief = data.brief
    ? `<dl>${Object.entries(data.brief)
        .filter(([key]) => key !== 'id')
        .map(
          ([key, value]) =>
            `<dt>${escape(key)}</dt><dd>${escape(Array.isArray(value) ? value.join(', ') : value)}</dd>`,
        )
        .join('')}</dl>`
    : '<p>No brief yet. The brief skill writes design/brand/brief.md.</p>';
  const sheets = data.sheets
    .map(
      (s) =>
        `<h3>${escape(s.id)}</h3><p>Decision: ${escape(s.decision)}</p><a href="../work/${escape(s.id)}/index.html" target="_blank" rel="noopener">Open in a new tab</a> <a href="review/${escape(s.id)}.html">Review</a>${preview(s.id, `../work/${s.id}/index.html`, s.width, `${s.canvas} · ${s.width} wide`)}`,
    )
    .join('');
  const decisions = data.decisions.length
    ? `<h3>Decisions</h3><ul class="decisions">${data.decisions.map((d) => `<li id="decision-${escape(d.id)}"><span class="muted">${escape(d.date)}</span> <strong>${escape(d.id)}</strong>: ${escape(d.decision)}${d.replacedBy ? ` <span class="muted">Replaced by <a href="#decision-${escape(d.replacedBy)}">${escape(d.replacedBy)}</a></span>` : ''}<div>${escape(d.why)}</div></li>`).join('')}</ul>`
    : '';
  return `<p><a href="kit.html">Open the brand kit</a></p>${data.brandBoard}${brief}${sheets}${decisions}`;
}
function componentsView(answers: ContextAnswer[]): string {
  if (!answers.length)
    return '<p>No components yet. The document skill writes design/components/.</p>';
  const labels = (items: string[]) =>
    `<div class="labels">${items.map((item) => `<span>${escape(item)}</span>`).join('')}</div>`;
  return answers
    .map(({ components, flows }) =>
      components
        .map(
          (c) =>
            `<article class="entry" id="component-${escape(c.id)}"><h3>${escape(c.id)}${c.aliases.length ? ` <span class="muted aliases">${escape(c.aliases.join(', '))}</span>` : ''}</h3>${c.code ? `<p>Code: ${escape(c.code)} ${escape(c.export)}</p>` : ''}<div class="component-body"><div><h4>Use it for</h4><p>${escape(c.useFor)}</p><h4>Do not use it for</h4><p>${escape(c.doNotUseFor)}</p><h4>Variants</h4>${labels(c.variants)}<h4>States</h4>${labels(c.states)}<h4>Tokens</h4><div class="chips">${c.tokens.map((t) => `<span class="chip">${sample(t)} ${escape(t.path)}</span>`).join('')}</div>${c.decisions.length ? `<h4>Decisions</h4>${list(c.decisions.map((d) => `${d.id}: ${d.decision}`))}` : ''}${c.gaps.length ? `<h4>Missing</h4>${list(c.gaps.map((g) => `${g.field}: ${g.message}`))}` : ''}</div><div>${c.contracts.map((contract) => `<h4>${escape(contract.id)}</h4><div class="table"><table><thead><tr>${['State', 'Trigger', 'Shows', 'Actions', 'Exit'].map((v) => `<th>${v}</th>`).join('')}</tr></thead><tbody>${contract.states.map((state) => `<tr>${[state.state, state.trigger, state.shows, state.actions, state.exit].map((v) => `<td>${escape(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><h5>Keyboard and focus</h5><p>${escape(contract.keyboard)}</p><h5>Announcements</h5><p>${escape(contract.announcements)}</p><h5>Failure and recovery</h5><p>${escape(contract.failure)}</p>`).join('')}${flows.length ? `<h4>Flows</h4>${list(flows.map((f) => `${f.id}: ${f.goal}`))}` : ''}</div></div></article>`,
        )
        .join(''),
    )
    .join('');
}
function stressView(pages: BoardData['pages']): string {
  const saved = pages.filter((p) => p.file);
  const cases = [
    ['long', 'Long'],
    ['empty', 'Empty'],
    ['translated', 'Translated'],
    ['rtl', 'Right to left'],
  ];
  return `<p>Each page shown with stress content. Reduced motion is checked by the motion-reduced rule.</p><p>URL pages cannot be copied and changed as files yet.</p>${saved.length ? saved.map((p) => `<article class="entry"><h3>${escape(p.title)}</h3>${cases.map(([id, label]) => `<h4>${label}</h4>${id === 'empty' && !p.hasEmptyTargets ? '<p>Nothing on this page is marked as a value (data-swash-sample).</p>' : ''}<div class="previews">${p.widths.map((w) => preview(`${p.title} ${label}`, `stress/${p.id}/${id}.html`, w, `${w} wide`)).join('')}</div>`).join('')}</article>`).join('') : '<p>No saved pages to stress. Add a page with "file" to "pages" in design/swash.json.</p>'}`;
}
function pagesView(pages: BoardData['pages']): string {
  return `<p>A blank preview means the page is not running or does not allow being shown in a frame; open it in a new tab.</p>${pages.length ? pages.map((p) => `<article class="entry"><h3>${escape(p.title)}</h3><p class="muted"><code>${escape(p.address)}</code></p><a href="${escape(p.source)}" target="_blank" rel="noopener">Open in a new tab</a>${p.file ? ` <a href="tune/${escape(p.id)}.html">Tune</a>` : ''}<div class="previews">${p.widths.map((w) => preview(p.title, p.source, w, `${w} wide`)).join('')}</div></article>`).join('') : '<p>No pages listed. Add them to "pages" in design/swash.json.</p>'}`;
}
function artifactView(
  artifacts: BoardData['artifacts'],
  decisions: BoardData['decisions'],
): string {
  /** The note that stands for a choice: the last in its chain of replacements (a loop is never in the chain). */
  const standing = (id: string): string => {
    const by = decisions.find((d) => d.id === id)?.replacedBy;
    return by === undefined ? id : standing(by);
  };
  // A replaced decision keeps its option chosen under the note that replaced it, unless that note chose an option
  // of its own, which is then the one chosen.
  const chosen = artifacts
    .map((a) => {
      const by = a.decision === undefined ? undefined : standing(a.decision);
      const moved = by !== a.decision && artifacts.some((other) => other.decision === by);
      return { ...a, chosenBy: moved ? undefined : by };
    })
    .sort(
      (a, b) =>
        Number(Boolean(b.chosenBy)) - Number(Boolean(a.chosenBy)) ||
        compareText(a.label ?? a.id, b.label ?? b.id),
    );
  return `<div class="previews">${chosen
    .map((a) => {
      const decision = decisions.find((d) => d.id === a.chosenBy);
      const source = `../work/${a.id}/index.html`;
      // Held to its preview's width, so options sit side by side however long a label or note runs.
      const shown = Math.round(Math.min(a.width, 360));
      return `<article class="entry" style="flex:0 0 ${shown}px;max-width:100%"><h3>${escape(a.label ?? a.id)}</h3><p>${[a.register, a.aesthetic, a.lens].filter(Boolean).map(escape).join(' \u00b7 ')}</p><p>${a.chosenBy ? `<strong>Chosen</strong> by <code>${escape(a.chosenBy)}</code>` : 'Not chosen'}</p><a href="${escape(source)}" target="_blank" rel="noopener">Open in a new tab</a> <a href="review/${escape(a.id)}.html">Review</a>${preview(a.id, source, a.width, `${a.canvas} \u00b7 ${a.width} wide`)}${a.chosenBy ? `<p>${escape(decision?.decision)}</p><details><summary>Why</summary><p>${escape(decision?.why)}</p></details>` : ''}</article>`;
    })
    .join('')}</div>`;
}
function workView(data: BoardData): string {
  const other = data.artifacts
    .filter((a) => a.stage === 'build' || (a.stage === 'brand-kit' && !a.decision))
    .sort((a, b) => compareText(a.stage, b.stage) || compareText(a.id, b.id));
  if (!data.notes.length && !other.length)
    return '<p>No open notes. The revise skill writes them to design/feedback/.</p>';
  const notes = data.notes
    .map((n) => {
      const target =
        'artifact' in n.target
          ? `${n.target.artifact} \u00b7 ${n.target.element}`
          : 'kit' in n.target
            ? `brand kit \u00b7 ${n.target.kit}`
            : `${n.target.route} \u00b7 ${n.target.selector}`;
      const before =
        n.status === 'changed'
          ? n.before
            ? preview(n.id, n.before, n.width, 'Before', true)
            : '<p>No before copy.</p>'
          : '';
      const current = n.source
        ? preview(n.id, n.source, n.width, n.status === 'changed' ? 'After' : 'Now')
        : 'kit' in n.target
          ? '<p><a href="kit.html">Open the brand kit</a></p>'
          : `<p>The screen at ${escape('route' in n.target ? n.target.route : '')} is not a file in the project; open the running page.</p>`;
      return `<article class="entry"><h3>${escape(n.id)}</h3><p>${escape(n.status)} \u00b7 ${escape(n.date)}</p><p>${escape(target)}${n.width ? ` \u00b7 ${n.width}` : ''}${n.state ? ` \u00b7 ${escape(n.state)}` : ''}</p>${'artifact' in n.target && n.source ? `<a href="${escape(n.source)}" target="_blank" rel="noopener">Open in a new tab</a> <a href="review/${escape(n.target.artifact)}.html">Review</a>` : ''}<h4>Note</h4><p>${escape(n.note)}</p>${n.change ? `<h4>Change</h4><p>${escape(n.change)}</p>` : ''}${n.outsideTarget ? `<p>${escape(n.outsideTarget)}</p>` : ''}<div class="previews">${before}${current}</div></article>`;
    })
    .join('');
  return `${notes}${other.length ? `<h3>Other artifacts</h3>${artifactView(other, data.decisions)}` : ''}`;
}
const style = `:root{color-scheme:light dark;--swash-board-bg:#f7f7f5;--swash-board-raised:#fff;--swash-board-text:#16171a;--swash-board-muted:#5d6068;--swash-board-border:#80858e;--swash-board-line:rgb(20 22 26/.09);--swash-board-hover:rgb(20 22 26/.05);--swash-board-accent:#2457c5;--swash-board-mono:ui-monospace,'SF Mono','Cascadia Code',Consolas,monospace}*{box-sizing:border-box}body{margin:0;background:var(--swash-board-bg);color:var(--swash-board-text);font:1rem/1.55 'Inter var',Inter,'Segoe UI Variable Text','Segoe UI Variable','SF Pro Text',-apple-system,system-ui,sans-serif;letter-spacing:-.006em;overflow-wrap:anywhere;-webkit-font-smoothing:antialiased}main{max-width:90rem;margin:auto;padding:0 2rem 4rem}header{position:sticky;top:0;z-index:10;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem 2rem;max-width:none;margin:0;padding:.75rem max(2rem,calc((100% - 86rem)/2));background:color-mix(in srgb,var(--swash-board-bg) 82%,transparent);-webkit-backdrop-filter:saturate(1.6) blur(16px);backdrop-filter:saturate(1.6) blur(16px);border-bottom:1px solid var(--swash-board-line)}header h1{margin:0;font-size:1.0625rem;font-weight:650;letter-spacing:-.015em}nav{display:flex;flex-wrap:wrap;gap:.25rem}nav a,.kit-back{display:inline-flex;align-items:center;min-height:2.25rem;padding:0 .85rem;border-radius:999px;color:var(--swash-board-muted);font-size:.9375rem;font-weight:500;text-decoration:none;transition:background-color .12s,color .12s}nav a:hover,.kit-back:hover{background:var(--swash-board-hover);color:var(--swash-board-text)}a{color:var(--swash-board-accent);text-underline-offset:3px}a:focus-visible{outline:2px solid var(--swash-board-accent);outline-offset:3px;border-radius:4px}section{padding:4.5rem 0;scroll-margin-top:3.5rem}.kit-cover{padding:1.5rem 0 3.5rem;margin-bottom:3.5rem;border-bottom:1px solid var(--swash-board-line)}.kit-cover-name{margin:0;font-size:clamp(2.75rem,7vw,5rem);font-weight:700;letter-spacing:-.05em;line-height:.95}.kit-cover-job{margin:1.5rem 0 0;max-width:42ch;font-size:clamp(1.125rem,2vw,1.375rem);line-height:1.45;color:var(--swash-board-muted)}.kit-cover-meta{margin:1.75rem 0 0;font:500 .8125rem/1 var(--swash-board-mono);color:var(--swash-board-muted)}.kit-contents{display:flex;flex-wrap:wrap;gap:.25rem}header>nav:has(.kit-contents){margin-left:auto}.palette-variable{display:block;font-weight:400;color:var(--swash-board-muted)}.section-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem 1rem}.section-head h2{margin:0}.section-head .kit-note{margin:0}.section-intro{margin:.75rem 0 2.25rem;max-width:60ch;font-size:1.0625rem;color:var(--swash-board-muted)}.kit-component>figcaption .kit-note{margin:0 0 0 auto}.section-head .kit-note[open],.kit-component>figcaption .kit-note[open]{flex-basis:100%}section+section{border-top:1px solid var(--swash-board-line)}p,dd,li,li>div{max-width:45ch}h1,h2,h3,h4,h5{line-height:1.2;font-weight:650;letter-spacing:-.015em}h1{font-size:2.25rem;letter-spacing:-.03em}h2{margin:0 0 1.25rem;font-size:2rem;letter-spacing:-.03em}h3{margin:2.5rem 0 1rem;font-size:1.1875rem;letter-spacing:-.02em}h4{font-size:1rem;letter-spacing:-.01em}h5{font-size:.875rem;letter-spacing:0}.muted,figcaption{color:var(--swash-board-muted)}.aliases,figcaption{font-size:.875rem}code{font:.8125rem/1.4 var(--swash-board-mono);letter-spacing:0}.token-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr));column-gap:2.5rem}.token{display:flex;align-items:center;gap:1rem;min-width:0;border-top:1px solid var(--swash-board-line);padding:.85rem 0}.token>div{max-width:62ch}.token strong{font:600 .875rem/1.4 var(--swash-board-mono);letter-spacing:0}.theme-samples{display:flex;flex-wrap:wrap;gap:.5rem;flex:none}.theme-sample{display:flex;flex-direction:column;align-items:center;font-size:.75rem;color:var(--swash-board-text)}.swatch{display:inline-block;flex:none;width:2.5rem;height:2.5rem;border-radius:10px;box-shadow:inset 0 0 0 1px rgb(128 128 128/.3)}.bar{display:inline-block;flex:none;height:.5rem;max-width:100%;border-radius:999px;background:var(--swash-board-accent)}.token:has(.bar) .sample-cell{flex:0 0 min(10rem,40%)}.motion-sample{display:flex;flex-direction:column;gap:.35rem;width:100%}.motion-track{position:relative;display:block;height:.75rem;border-radius:999px;background:color-mix(in oklab,var(--swash-board-text) 12%,transparent)}.motion-dot{position:absolute;top:0;left:0;width:.75rem;height:.75rem;border-radius:50%;background:var(--swash-board-accent)}.motion-sample:has(input:checked) .motion-dot{animation:swash-motion var(--motion-duration) var(--motion-easing) infinite alternate}@keyframes swash-motion{to{left:calc(100% - .75rem)}}.motion-play{display:inline-flex;align-items:center;gap:.4rem;min-height:2.75rem;font-size:.875rem;cursor:pointer}.motion-play input{width:1.25rem;height:1.25rem}.motion-curve{width:2.75rem;height:2.75rem;overflow:visible}.token:has(.motion-sample) .sample-cell{flex:0 0 min(10rem,40%)}@media(prefers-reduced-motion:reduce){.motion-sample:has(input:checked) .motion-dot{animation-iteration-count:2}}.radius-sample{display:block;width:2.75rem;height:2.75rem;border:2px solid var(--swash-board-text);border-right-color:transparent;border-bottom-color:transparent}.shadow-sample{display:block;width:2.75rem;height:2.75rem;border-radius:.5rem;background:var(--swash-board-bg);border:1px solid rgb(128 128 128/.25)}.type-sample{display:inline-block;white-space:nowrap}.line-sample{display:block;width:3.5rem;border-top:0 solid var(--swash-board-text)}.leading-sample{display:block;font-size:.8125rem;white-space:nowrap}.sample-cell{flex:0 0 auto;box-sizing:border-box;min-width:5rem;min-height:3.75rem;padding:.5rem .75rem;display:flex;align-items:center;justify-content:center;border-radius:12px;background:var(--swash-board-raised);border:1px solid var(--swash-board-line)}.token:has(.bar) .sample-cell,.token:has(.motion-sample) .sample-cell{justify-content:flex-start}.token:has(.type-sample){flex-direction:column;align-items:flex-start;gap:.25rem}.token:has(.type-sample) .sample-cell{flex:none}.entry{min-width:0;border-top:1px solid var(--swash-board-line);padding:1.5rem 0}.component-body{font-size:.875rem;line-height:1.35;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2rem}.component-body h4,.component-body h5{margin:.65rem 0 .15rem}.component-body p{margin:.15rem 0}.component-body ul{margin:.25rem 0;padding-left:1.25rem}.labels,.chips{display:flex;flex-wrap:wrap;gap:.35rem}.labels span,.chip{border-radius:6px;padding:.15rem .5rem;background:var(--swash-board-hover);font-size:.8125rem}.chip{display:inline-flex;align-items:center;gap:.35rem}.chip .swatch{width:1rem;height:1rem}.chip .type-sample{font-size:.875rem!important}.chip .bar{max-width:1rem}.chip .radius-sample,.chip .shadow-sample{width:1rem;height:1rem;border-width:1px}.previews{display:flex;flex-wrap:wrap;align-items:flex-start;gap:1rem}figure{margin:1rem 0;max-width:100%}.preview{max-width:100%;overflow:hidden;border-radius:12px;box-shadow:inset 0 0 0 1px var(--swash-board-line),0 0 0 1px var(--swash-board-line)}.preview iframe{border:0;transform-origin:top left;display:block}.table{overflow-x:auto;max-width:100%}.palette-table{border-radius:16px;box-shadow:inset 0 0 0 1px var(--swash-board-line)}table{border-collapse:collapse;overflow-wrap:normal}th,td{min-width:7rem}th:first-child,td:first-child{min-width:0;white-space:nowrap}th,td{border:0;border-bottom:1px solid var(--swash-board-line);padding:.6rem .75rem;text-align:left;vertical-align:top}thead th{color:var(--swash-board-muted);font-size:.8125rem;font-weight:600}tbody th{font:600 .8125rem/1.4 var(--swash-board-mono);letter-spacing:0}dt{font-weight:700}dd{margin:0 0 .75rem}.decisions li{margin-bottom:.75rem}.palette-panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,25rem),1fr));gap:1rem}.palette-panel{min-width:0;border-radius:20px;overflow:hidden;box-shadow:inset 0 0 0 1px rgb(128 128 128/.2)}.palette-content{padding:1.5rem;container-type:inline-size}.palette-panel h3,.palette-panel h4{color:inherit}.palette-levels{display:flex;flex-wrap:wrap;align-items:flex-end;gap:.5rem;margin:0 0 1.5rem}.palette-level{flex:1 1 7.5rem;min-height:calc(6.5rem + var(--level)*1.5rem);min-width:0;display:flex;flex-direction:column;justify-content:flex-end;gap:.2rem;padding:.75rem;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);font-size:.8125rem}.palette-level strong{font-size:.875rem;overflow-wrap:anywhere}.palette-content>h3:first-child{margin-top:0}.palette-roles{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,12rem),1fr));gap:.5rem}.palette-tile>span,.palette-text>span{display:block;font-size:.75rem;line-height:1.35;overflow-wrap:anywhere}.palette-ratio{margin-top:.6rem;font-size:.75rem}.palette-ratio b{font-size:1.375rem;font-weight:650;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin-right:.1rem}.palette-families{display:grid;gap:.75rem}.palette-band{position:relative;display:flex;height:4.5rem;border-radius:12px;overflow:hidden}.palette-band::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgb(128 128 128/.3);pointer-events:none}.palette-band-lead{flex:0 0 36%;min-width:0;padding:.6rem .75rem;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}.palette-band-lead strong{font-size:1rem}.palette-band-lead span{font:.75rem/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}.palette-band .palette-strips{flex:1;min-width:0;display:flex}.palette-band:has(.palette-strips>div:only-child) .palette-band-lead{flex:1}.palette-band:has(.palette-strips>div:only-child) .palette-strips{flex:0 0 2.5rem}.palette-band:has(.palette-strips>div:only-child) .palette-step{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.palette-band .palette-strips>div{flex:1;min-width:0;position:relative}.palette-band .palette-chip{width:auto;height:100%;box-shadow:none}.palette-step{position:absolute;bottom:.3rem;left:.3rem;font-size:.75rem;line-height:1}.palette-band .palette-chip.used::after{top:.35rem;right:.35rem;left:auto;margin:0}@container (max-width:20rem){.palette-step{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}.palette-tile,.palette-text,.palette-card{padding:.75rem .9rem;border-radius:12px;border:1px solid color-mix(in srgb,currentColor 22%,transparent);font-size:.875rem}.palette-card{margin:1rem 0}.palette-chip{display:block;width:2.75rem;height:2.75rem;box-shadow:inset 0 0 0 1px rgb(128 128 128/.45)}.palette-strip{min-width:0}.palette-chip.used{position:relative}.palette-chip.used::after{content:"";position:absolute;top:50%;left:50%;width:.5rem;height:.5rem;margin:-.25rem;border-radius:50%;background:#fff;box-shadow:0 0 0 1.5px #000}.palette-uses{list-style:none;padding:0;margin:.35rem 0 0;font-size:.75rem}.palette-uses li{display:flex;gap:.4rem}.palette-key{margin:0 0 1rem;font-size:.75rem}.palette-key div{display:grid;grid-template-columns:4.5rem minmax(0,1fr);gap:.75rem}.palette-key dd{margin:0}.palette-button,.palette-link{display:inline-flex;align-items:center;min-height:2.75rem;padding:.75rem;font:inherit}.palette-button{border:0;cursor:pointer}.palette-table{margin:1rem 0}.palette-table table{width:100%;margin:0}.palette-table .swatch{vertical-align:middle}.brand-board{--brand-radius:18px;display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px;margin:1rem 0 2rem}.brand-tile{position:relative;margin:0;display:grid;place-items:center;min-height:9.5rem;padding:1.5rem 1.25rem 2.25rem;border-radius:var(--brand-radius);grid-column:span 4;overflow:hidden;box-shadow:inset 0 0 0 1px rgb(128 128 128/.22)}.brand-hero{grid-column:span 8;grid-row:span var(--brand-rows);min-height:21rem}.brand-tile figcaption{position:absolute;left:1.1rem;bottom:.8rem;font-size:.75rem;color:inherit;opacity:.75}.brand-mark{font-size:2.6rem;line-height:1;letter-spacing:-.015em}.brand-hero .brand-mark{font-size:clamp(3.25rem,8vw,7rem);letter-spacing:-.03em}.brand-logo{display:block;width:55%;height:3.5rem}.brand-hero .brand-logo{height:8rem}.brand-strip{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:12px}.brand-block{flex-basis:0;min-width:5.75rem;min-height:9.5rem;padding:.9rem .8rem;border-radius:var(--brand-radius);display:flex;flex-direction:column;justify-content:space-between;box-shadow:inset 0 0 0 1px rgb(128 128 128/.22)}.brand-block-name{font-weight:600;font-size:.8125rem;text-transform:capitalize;overflow-wrap:normal;word-break:normal;hyphens:auto}.brand-block-value{font:.75rem/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;opacity:.8;text-transform:uppercase}.brand-card{border-radius:var(--brand-radius);padding:1.75rem;box-shadow:inset 0 0 0 1px rgb(128 128 128/.22);min-width:0}.brand-type{grid-column:span 7}.brand-body{grid-column:span 5}.brand-registers{grid-column:1/-1}.brand-one-face .brand-registers{grid-column:span 5;align-self:stretch;align-content:center}.brand-type-head{display:flex;align-items:flex-end;gap:1.25rem}.brand-aa{font-size:5.5rem;line-height:.85;letter-spacing:-.03em}.brand-face{display:block;font-size:1.1rem}.brand-role{display:block;font-size:.8rem;opacity:.75}.brand-card p.brand-type-sample{font-size:1.6rem;line-height:1.25;margin:1.5rem 0;max-width:30ch}.brand-body p.brand-type-sample{font-size:1rem;line-height:1.55;max-width:45ch}.brand-weights{display:flex;flex-wrap:wrap;gap:1rem 2rem;padding-top:1rem;border-top:1px solid rgb(128 128 128/.3)}.brand-weight{font-size:1.5rem;line-height:1.2}.brand-weight-name{font-size:.75rem;opacity:.75;text-transform:capitalize}.brand-registers{display:flex;flex-wrap:wrap;align-items:center;gap:.6rem}.brand-card p.brand-register{font-size:1.5rem;line-height:1;margin:0;padding:.55rem 1.1rem;border-radius:999px;box-shadow:inset 0 0 0 1px currentColor;text-transform:capitalize}.brand-card p.brand-job{flex-basis:100%;max-width:none;margin:.5rem 0 0;font-size:.8rem;opacity:.75}.brand-board>.muted{grid-column:1/-1}.brand-applied{grid-column:1/-1;display:flex;gap:12px;flex-wrap:wrap}.brand-use{position:relative;display:flex;flex-direction:column;min-width:0;margin:0;padding:1.25rem 1.25rem 2.5rem;border-radius:var(--brand-radius);box-shadow:inset 0 0 0 1px rgb(128 128 128/.22)}.brand-use-app{flex:1 1 10rem}.brand-use-browser,.brand-use-social{flex:2 1 18rem}.brand-use figcaption{position:absolute;left:1.1rem;bottom:.8rem;font-size:.75rem;color:inherit;opacity:.75}.brand-use-stage{display:flex;align-items:center;justify-content:center;gap:1rem;flex:1;min-width:0}.brand-app-icon{width:6rem;height:6rem;flex:none;border-radius:22%;display:grid;place-items:center;font-size:3rem;line-height:1;box-shadow:0 6px 18px rgb(0 0 0/.18)}.brand-app-icon .brand-logo{width:60%;height:60%}.brand-app-small{width:2.75rem;height:2.75rem;font-size:1.375rem}.brand-browser{width:100%;min-width:0;border:1px solid var(--brand-edge);border-radius:10px;overflow:hidden}.brand-tab-strip{background:var(--brand-surface);padding:.5rem .5rem 0}.brand-tab{display:flex;align-items:center;gap:.4rem;width:75%;min-width:0;padding:.4rem;border-radius:7px 7px 0 0}.brand-favicon{width:1.25rem;height:1.25rem;flex:none;display:grid;place-items:center;border-radius:22%;font-size:.75rem;line-height:1}.brand-favicon .brand-logo{width:60%;height:60%}.brand-tab-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.75rem;flex:1}.brand-close{color:var(--brand-muted)}.brand-address{margin:.5rem;padding:.25rem .5rem;border:1px solid var(--brand-edge);border-radius:999px;color:var(--brand-muted);font-size:.75rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.brand-social{flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:1.5rem;min-height:9rem}.brand-social .brand-mark{font-size:1.1rem}.brand-social .brand-logo{width:4rem;height:2rem}.brand-card p.brand-social-job,.brand-social-job{margin:0;font-size:1.5rem;line-height:1.15;max-width:24ch}@media(max-width:45rem){main{padding:0 1rem 3rem}header:has(.kit-contents){padding:.5rem 1rem 0;gap:0 1rem}header>nav:has(.kit-contents){order:1;flex-basis:calc(100% + 2rem);margin:0 -1rem;padding:.25rem 1rem .5rem;overflow-x:auto;scrollbar-width:none}.kit-contents{flex-wrap:nowrap}.kit-contents a{flex:none}.palette-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.palette-table tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.75rem 1rem;padding:1rem;border-bottom:1px solid var(--swash-board-line)}.palette-table tbody tr:last-child{border-bottom:0}.palette-table th,.palette-table td{display:block;min-width:0;padding:0;border:0;white-space:normal}.palette-table tbody th{grid-column:1/-1;overflow-wrap:anywhere}.palette-table td::before{content:attr(data-label);display:block;margin-bottom:.25rem;font-size:.75rem;font-weight:600;color:var(--swash-board-muted)}.palette-table td[data-label=Tier]{grid-column:1/-1;display:flex;gap:.5rem;align-items:baseline}.palette-table td[data-label=Tier]::before{margin:0}.brand-use{flex-basis:100%}.palette-panels{grid-template-columns:minmax(0,1fr)}.brand-board{grid-template-columns:repeat(2,minmax(0,1fr))}.brand-tile{grid-column:span 1;min-height:8rem}.brand-hero,.brand-type,.brand-body,.brand-registers,.brand-one-face .brand-registers{grid-column:1/-1}.brand-hero{grid-row:auto;min-height:13rem}.brand-block{min-width:calc(50% - 6px);min-height:7rem}.brand-aa{font-size:4rem}.brand-card{padding:1.25rem}.component-body{grid-template-columns:minmax(0,1fr);gap:0}}@media(prefers-color-scheme:dark){:root{--swash-board-bg:#0f1012;--swash-board-raised:#18191c;--swash-board-text:#ececee;--swash-board-muted:#a3a7b0;--swash-board-border:#7a7f88;--swash-board-line:rgb(255 255 255/.08);--swash-board-hover:rgb(255 255 255/.06);--swash-board-accent:#9db8ff}}`;
/** The Layouts and Directions views: each stage's options side by side. */
function optionViews(data: Pick<BoardData, 'artifacts' | 'decisions'>): string {
  return `<section id="layouts"><h2>Layouts</h2>${
    data.artifacts.some((a) => a.stage === 'layout')
      ? artifactView(
          data.artifacts.filter((a) => a.stage === 'layout'),
          data.decisions,
        )
      : '<p>No layouts yet. The layouts skill writes them to design/work/.</p>'
  }</section><section id="directions"><h2>Directions</h2>${
    data.artifacts.some((a) => a.stage === 'direction')
      ? artifactView(
          data.artifacts.filter((a) => a.stage === 'direction'),
          data.decisions,
        )
      : '<p>No directions yet. The directions skill writes them to design/work/.</p>'
  }</section>`;
}
function renderBoard(data: BoardData): string {
  return `${BOARD_HEADER}\n<!doctype html>\n<html lang="en" data-theme="${escape(data.mainTheme)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Design board</title><link rel="stylesheet" href="../css/index.css"><style>${style}</style></head><body><header><h1>Design board</h1><nav><a href="#tokens">Tokens</a><a href="#brand-kit">Brand kit</a><a href="#components">Components</a><a href="#pages">Pages</a><a href="#stress">Stress</a><a href="#layouts">Layouts</a><a href="#directions">Directions</a><a href="#work">Work</a></nav></header><main><section id="tokens"><h2>Tokens</h2><p><a href="kit.html">Open the brand kit</a></p>${data.palette}${tokensView(data.tokens)}</section><section id="brand-kit"><h2>Brand kit</h2>${brandView(data)}</section><section id="components"><h2>Components</h2>${componentsView(data.answers)}</section><section id="pages"><h2>Pages</h2>${pagesView(data.pages)}</section><section id="stress"><h2>Stress</h2>${stressView(data.pages)}</section>${optionViews(data)}<section id="work"><h2>Work</h2>${workView(data)}</section></main></body></html>\n`;
}
/** What a font name or file may hold: no quote, brace, backslash, angle bracket, semicolon or newline. */
const CSS_SAFE = /^[^"'\\<>{};()\n]+$/;
/** A font weight or style: words, numbers and ranges only. */
const CSS_WORDS = /^[a-z0-9 ]+$/i;

/**
 * An @font-face rule for each font file the brand notes name that the design folder holds. An entry that cannot be
 * written safely, or whose file is not in the folder, is left out and reported, so a typo does not look like a
 * failure of the font.
 */
function fontFaces(
  notes: BrandNotes | null,
  listed: readonly ListedFile[],
): { css: string; loaded: string[]; problems: Problem[] } {
  const css: string[] = [];
  const loaded: string[] = [];
  const problems: Problem[] = [];
  (notes?.fonts ?? []).forEach((f, i) => {
    const safe =
      CSS_SAFE.test(f.family) &&
      CSS_SAFE.test(f.file) &&
      [f.weight, f.style].every((v) => v === undefined || CSS_WORDS.test(v));
    const held = listed.some((item) => item.file === `design/${f.file}`);
    if (safe && held) {
      loaded.push(f.family);
      css.push(
        `@font-face{font-family:"${f.family}";src:url("../${encodeURI(f.file)}")${f.weight ? `;font-weight:${f.weight}` : ''}${f.style ? `;font-style:${f.style}` : ''};font-display:swap}`,
      );
    } else
      problems.push({
        file: BRAND_NOTES_FILE,
        field: `fonts.${i}`,
        message: safe
          ? `${f.file} is not in the design folder`
          : 'has a name, file or weight that cannot be used',
      });
  });
  return { css: css.join(''), loaded, problems };
}
/** The brand notes, or what is wrong with them; a file that is not there is neither. */
async function readNotes(
  files: ProjectFiles,
  listed: readonly ListedFile[],
): Promise<{ notes: BrandNotes | null; problems: Problem[] }> {
  if (!listed.some((item) => item.file === BRAND_NOTES_FILE)) return { notes: null, problems: [] };
  const read = readBrandNotes(await files.read(BRAND_NOTES_FILE));
  return 'notes' in read
    ? { notes: read.notes, problems: [] }
    : { notes: null, problems: read.problems };
}
/**
 * The artifacts in design/work/ whose canvas the library knows, the chosen first, then in the order of their labels
 * (or ids), so options read A, B, C.
 */
export async function readArtifacts(
  files: ProjectFiles,
  listed: readonly ListedFile[],
  mediums: readonly Entry[],
): Promise<Artifact[]> {
  const artifacts: Artifact[] = [];
  for (const item of listed.filter((x) => /^design\/work\/[^/]+\/manifest\.json$/.test(x.file))) {
    const manifest = ArtifactManifest.parse(JSON.parse(await files.read(item.file)));
    const medium = mediums.find((m) => m.id === manifest.medium);
    const canvas = medium?.canvases?.find((c) => c.name === manifest.canvas);
    if (!canvas) continue;
    const page = item.file.replace(/manifest\.json$/, 'index.html');
    const label = listed.some((x) => x.file === page)
      ? optionLabel(await files.read(page))
      : undefined;
    artifacts.push({ ...manifest, width: canvas.width, ...(label ? { label } : {}) });
  }
  return artifacts.sort(
    (a, b) =>
      Number(Boolean(b.decision)) - Number(Boolean(a.decision)) ||
      compareText(a.label ?? a.id, b.label ?? b.id),
  );
}

type Node = DefaultTreeAdapterMap['node'];

/** The text of the first element of a page that matches, as a person reads it: entities decoded, spaces joined. */
export function elementText(
  html: string,
  matches: (element: DefaultTreeAdapterMap['element']) => boolean,
): string | undefined {
  const children = (node: Node): Node[] => ('childNodes' in node ? node.childNodes : []);
  const find = (node: Node): Node | undefined =>
    'attrs' in node && matches(node)
      ? node
      : children(node).reduce<Node | undefined>((found, child) => found ?? find(child), undefined);
  const text = (node: Node): string =>
    'value' in node && node.nodeName === '#text' ? node.value : children(node).map(text).join('');
  const found = find(parse(html));
  const words = found ? text(found).replace(/\s+/g, ' ').trim() : '';
  return words || undefined;
}

/** The text of the element an option's page marks `data-swash-id="option-label"`, as the artifact format says. */
const optionLabel = (html: string): string | undefined =>
  elementText(html, (element) =>
    element.attrs.some((a) => a.name === 'data-swash-id' && a.value === 'option-label'),
  );

/** The decision notes, newest first, each replaced one with the note that replaced it. */
function readDecisions(catalog: Awaited<ReturnType<typeof readCatalog>>): BoardData['decisions'] {
  const replaced = replacements(catalog.decisions.map((d) => d.note));
  return [...catalog.decisions]
    .sort((a, b) => compareText(b.note.date, a.note.date) || compareText(a.note.id, b.note.id))
    .map((d) => {
      const replacedBy = replaced.get(d.note.id);
      return {
        date: d.note.date,
        id: d.note.id,
        decision: d.note.decision,
        why: d.why,
        ...(replacedBy === undefined ? {} : { replacedBy }),
      };
    });
}

async function gatherBoard(
  files: ProjectFiles,
  listed: readonly ListedFile[],
  floors: Floors,
  knowledge: readonly Entry[],
): Promise<BoardData> {
  const catalog = await readCatalog(files, listed);
  const mediums = knowledge.filter((k) => k.kind === 'medium');
  const widths = (ids: string[]) =>
    [
      ...new Set(
        mediums
          .filter((m) => ids.includes(m.id))
          .flatMap((m) => (m.canvases ?? []).map((c) => c.width)),
      ),
    ].sort((a, b) => a - b);
  const mainTheme = catalog.settings.theme ?? 'light';
  const themed = [...catalog.themes].map(([name, overrides]) => ({
    name,
    tokens: catalog.tokens.map((t) => overrides.find((o) => o.path === t.path) ?? t),
  }));
  const colour = (t: (typeof catalog.tokens)[number], tokens: typeof catalog.tokens) =>
    tokenValue('color', resolveTokenValue(t, tokens), catalog.settings) ?? '';
  const themesOf = (t: (typeof catalog.tokens)[number]) => {
    if (t.type !== 'color' || !themed.length) return undefined;
    const main = colour(t, catalog.tokens);
    const changed = themed
      .map((theme) => ({
        name: theme.name,
        colour: colour(theme.tokens.find((x) => x.path === t.path) ?? t, theme.tokens),
      }))
      .filter((theme) => theme.colour !== main);
    return changed.length ? [{ name: mainTheme, colour: main }, ...changed] : undefined;
  };
  const tokens = [...new Set(catalog.tokens.map((t) => t.file))].sort(compareText).map((file) => ({
    name: posix.basename(file, '.json'),
    tokens: catalog.tokens
      .filter((t) => t.file === file)
      .map((t) => ({
        ...t,
        cssVariable: tokenName(t.path, catalog.settings),
        value: tokenValue(t.type, t.value, catalog.settings),
        ...(themesOf(t) ? { swatches: themesOf(t) } : {}),
      })),
  }));
  const briefFile = listed.find((item) => item.file === 'design/brand/brief.md');
  let brief: z.infer<typeof Brief> | null = null;
  if (briefFile) {
    const parsed = parseFrontMatter(await files.read(briefFile.file), 'brief');
    if ('data' in parsed) brief = Brief.parse(parsed.data);
  }
  const artifacts = await readArtifacts(files, listed, mediums);
  const sheets: BoardData['sheets'] = artifacts.flatMap((a) =>
    a.stage === 'brand-kit' && a.decision
      ? [{ id: a.id, decision: a.decision, canvas: a.canvas, width: a.width }]
      : [],
  );
  sheets.sort((a, b) => compareText(a.id, b.id));
  const decisions = readDecisions(catalog);
  const answers = await Promise.all(
    [...catalog.components]
      .sort((a, b) => compareText(a.entry.id, b.entry.id))
      .map((c) => context({ id: c.entry.id, limit: 5 }, files)),
  );
  const pages = await Promise.all(
    (catalog.settings.pages ?? []).map(async (page) => ({
      id: page.id,
      file: page.file,
      hasEmptyTargets: page.file ? hasEmptyTargets(await files.read(page.file)) : false,
      title: page.title,
      address: page.url ?? page.file ?? '',
      source: page.url ?? `../../${page.file ?? ''}`,
      widths: page.widths ?? widths(catalog.settings.media ?? []),
    })),
  );
  const notes: BoardData['notes'] = [];
  for (const item of listed.filter((x) => /^design\/feedback\/[^/]+\.md$/.test(x.file))) {
    const parsed = parseFrontMatter(await files.read(item.file), '');
    if (!('data' in parsed)) continue;
    const note = FeedbackNote.parse(parsed.data);
    if (note.status === 'accepted') continue;
    const target = note.target;
    const file =
      'artifact' in target
        ? `design/work/${target.artifact}/index.html`
        : 'route' in target
          ? routeFile(target.route)
          : undefined;
    const location = file ? await files.locate(file) : undefined;
    const source =
      file && location && 'kind' in location && location.kind === 'file'
        ? posix.relative('design/board', file)
        : undefined;
    const artifact =
      'artifact' in target ? artifacts.find((a) => a.id === target.artifact) : undefined;
    const copy = item.file.replace(/\.md$/, '.before.html');
    const copyLocation = await files.locate(copy);
    let before: string | undefined;
    if (file && 'kind' in copyLocation && copyLocation.kind === 'file') {
      const folder = `${posix.relative('design/board', posix.dirname(file)) || '.'}/`;
      before = rebaseHtml(await files.read(copy), folder);
    }
    const sections = readSections(parsed.body);
    notes.push({
      ...note,
      note: sectionText(sections, 'Note'),
      change: sectionText(sections, 'Change'),
      source,
      before,
      width:
        note.width ??
        artifact?.width ??
        widths(catalog.settings.media ?? [])[0] ??
        widths(['web'])[0] ??
        0,
    });
  }
  notes.sort((a, b) => compareText(b.date, a.date) || compareText(a.id, b.id));
  const otherThemes = [...catalog.themes.keys()].filter((name) => name !== mainTheme);
  const logo = listed.some((item) => item.file === 'design/brand/logo.svg')
    ? await files.read('design/brand/logo.svg')
    : null;
  const brandNotes = await readNotes(files, listed);
  const fonts = fontFaces(brandNotes.notes, listed);
  // The kit is accepted when a brand kit sheet names a decision note that exists; the latest such note dates it.
  const found = decisions.find((d) => sheets.some((sheet) => sheet.decision === d.id));
  const accepted = found ? { id: found.id, date: found.date } : null;
  const samples = await Promise.all(
    listed
      .filter((item) => /^design\/components\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(item.file))
      .map(
        async (item) => [posix.basename(item.file, '.html'), await files.read(item.file)] as const,
      ),
  );
  // The kit shows what was kept: a mockup joins it once it is.
  const drawings = new Map(samples.filter(([, html]) => !isMockup(html)));
  const componentCards: ComponentCard[] = [...catalog.components]
    .sort((a, b) => compareText(a.entry.id, b.entry.id))
    .flatMap((c, i) => {
      const found = answers[i]?.components.find((x) => x.id === c.entry.id);
      const drawing = drawings.get(c.entry.id);
      return found
        ? [
            {
              id: found.id,
              aliases: found.aliases,
              useFor: found.useFor,
              doNotUseFor: found.doNotUseFor,
              variants: found.variants,
              states: found.states,
              drawing: drawing === undefined ? null : specimenMarkup(drawing),
            },
          ]
        : [];
    });
  for (const [id, drawing] of drawings)
    if (!componentCards.some((c) => c.id === id))
      componentCards.push({
        id,
        aliases: [],
        useFor: '',
        doNotUseFor: '',
        variants: [],
        states: [],
        drawing: specimenMarkup(drawing),
      });
  return {
    tokens,
    mainTheme,
    themeCount: new Set([mainTheme, ...catalog.themes.keys()]).size,
    palette: palette(catalog.tokens, catalog.themes, catalog.settings, floors),
    brandBoard: brandBoard(catalog.tokens, otherThemes, catalog.settings, brief, logo),
    brand: {
      ...brandNotes,
      files: listed
        .filter((item) => item.file.startsWith('design/brand/'))
        .map((item) => item.file.slice('design/brand/'.length)),
      look: brandParts(catalog.tokens, otherThemes, catalog.settings, brief, logo),
      accepted,
    },
    tuning: kitComponents(catalog.tokens, [mainTheme, ...otherThemes], catalog.settings),
    componentCards,
    colourThemes: [
      { name: mainTheme, tokens: catalog.tokens },
      ...themed.filter((theme) => theme.name !== mainTheme),
    ].map((theme) => ({
      name: theme.name,
      colours: colours(theme.tokens, catalog.settings, floors.text),
      pairs: checkedPairs(theme.name, theme.tokens, catalog.settings, floors),
    })),
    floor: floors.text,
    fontCss: fonts.css,
    missingFaces: missingFaces(catalog.tokens, fonts.loaded),
    warnings: fonts.problems.map((p) => `${p.file}: ${p.field} ${p.message}.`),
    fontProblems: fonts.problems,
    brief,
    sheets,
    decisions,
    answers,
    pages,
    artifacts,
    notes,
  };
}
/** The token samples of the groups that belong to one part of the kit, or nothing when it has none. */
function tokenGroups(data: BoardData, ...tabs: KitPart[]): string {
  const groups = data.tokens.filter((group) => tabs.includes(partOf(group.name)));
  return groups.length ? tokensView(groups) : '';
}
/** The kit page: the brand guidelines, nine sections in a fixed order (see guidelines.ts). */
function kitSections(data: BoardData) {
  const { brand } = data;
  const type = tokenGroups(data, 'type');
  const rest = tokenGroups(data, 'shape', 'other');
  return guidelineSections({
    brief: data.brief,
    notes: brand.notes,
    problems: brand.problems,
    brandFiles: brand.files,
    look: brand.look,
    accepted: brand.accepted,
    themes: data.colourThemes,
    floor: data.floor,
    motion: data.tokens
      .flatMap((group) => group.tokens)
      .filter((token) => token.type === 'duration' || token.type === 'cubicBezier'),
    typeTokens: data.tokens
      .filter((group) => partOf(group.name) === 'type')
      .flatMap((group) => group.tokens),
    rawType: type,
    missingFaces: data.missingFaces,
    components: data.componentCards,
    warnings: data.warnings,
    rawOther: rest,
    tuning: data.tuning,
    noteBox: (part, label) => (part === 'components' ? '' : noteBox(part, `the ${label}`, [])),
  });
}
/**
 * The board before a design system exists: the layout and direction options side by side, each under its label, so
 * a person can tell them apart before any tokens are written.
 */
export async function optionsBoard(
  files: ProjectFiles,
  listed: readonly ListedFile[],
  knowledge: readonly Entry[],
): Promise<string | undefined> {
  const artifacts = (
    await readArtifacts(
      files,
      listed,
      knowledge.filter((k) => k.kind === 'medium'),
    )
  ).filter((a) => a.stage === 'layout' || a.stage === 'direction');
  if (!artifacts.length) return undefined;
  const decisions = readDecisions(await readCatalog(files, listed));
  return `${BOARD_HEADER}\n<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Design board</title><style>${style}</style></head><body><header><h1>Design board</h1><nav><a href="#layouts">Layouts</a><a href="#directions">Directions</a></nav></header><main><p>There is no design system yet, so the board shows only the options. Open each in a new tab to see it at full size.</p>${optionViews({ artifacts, decisions })}</main></body></html>\n`;
}
export async function board(
  files: ProjectFiles,
  listed: readonly ListedFile[],
  floors: Floors,
  knowledge: readonly Entry[],
) {
  const data = await gatherBoard(files, listed, floors, knowledge);
  const sections = kitSections(data);
  return {
    board: renderBoard(data),
    html: sections.map((s) => `<section id="${s.id}">${s.html}</section>`).join(''),
    sections: sections.map(({ id, title }) => ({ id, title })),
    style: data.fontCss + style + kitStyle + guidelinesStyle,
    /** The kit's colours and faces, as the custom properties the guidelines are set in. */
    mainStyle: data.brand.look?.vars ?? '',
    mainTheme: data.mainTheme,
    /** What was wrong with the brand notes, by file and field. */
    problems: [...data.brand.problems, ...data.fontProblems],
  };
}
