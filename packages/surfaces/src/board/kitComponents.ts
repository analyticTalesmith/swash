// From ../prism src/logic/board/kitComponents.ts at e84c223.
import type { SwashJson, Token } from '@swash/design';
import { tokenName } from '@swash/system';
import { projectSurface } from './surfaces';

import { escape } from './escape';

/** A component's own markup, drawn in a shadow root with the project's CSS, so its styles stay its own. */
export const specimenMarkup = (html: string): string =>
  `<div class="kit-own"><template shadowrootmode="open"><link rel="stylesheet" href="../css/index.css">${html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')}</template></div>`;

export type Specimen = { id: string; html: string; hasEntry: boolean };

const STATUSES = [
  [
    'danger',
    ['danger', 'error', 'destructive'],
    'Payment failed',
    'Check the card details and try again.',
  ],
  ['success', ['success', 'positive'], 'Changes saved', 'Everyone on the team sees them now.'],
  [
    'warning',
    ['warning', 'caution'],
    'Storage almost full',
    'Remove old files or move to a larger plan.',
  ],
  ['info', ['info'], 'New version ready', 'It installs the next time you restart.'],
] as const;

/** The Components section of the brand kit page: the standard set in every theme, then the person's own specimens. */
export function kitComponents(
  tokens: readonly Token[],
  themes: readonly string[],
  settings: SwashJson,
  specimens?: readonly Specimen[],
): string {
  const color = (names: readonly string[]) =>
    names
      .map((n) => tokens.find((t) => t.type === 'color' && t.path === `color.${n}`))
      .find(Boolean);
  const partner = (t: Token | undefined) =>
    t
      ? tokens.find((x) => x.type === 'color' && x.path === t.path.replace(/\.([^.]+)$/, '.on-$1'))
      : undefined;
  const variable = (t: Token) => `var(${tokenName(t.path, settings)})`;

  const action = color(['primary', 'action', 'accent', 'brand']);
  const onAction = partner(action);
  const ground = color(['ground', 'background', 'bg']);
  const text = color(['ink', 'foreground', 'text']);
  const surface = projectSurface(tokens);
  // Dividers take `border`, which may stay light; the edge a person finds a control by takes the control edge.
  const border = color(['border', 'outline', 'line', 'border-control', 'control-border']);
  const edge = color(['border-control', 'control-border']) ?? border;
  const muted = color(['muted', 'ink-muted', 'subtle', 'text-muted']);
  // Without a focus colour, the action's text shade: a light brand's fill may not stand out from the ground.
  const focus = color(['focus', 'ring', 'primary-text']);
  // The checked switch and the selected tab are marked in the action's text shade, which stands out where a
  // light brand's fill does not.
  const mark = color(['primary-text']) ?? action;
  const radius =
    tokens.find((t) => t.path === 'radius.control') ??
    tokens.find((t) => t.type === 'dimension' && t.path.startsWith('radius.'));
  const font =
    tokens.find(
      (t) => t.type === 'fontFamily' && (t.path === 'font.body' || t.path === 'font.sans'),
    ) ?? tokens.find((t) => t.type === 'fontFamily');
  const display = ['font.display', 'font.heading']
    .map((p) => tokens.find((t) => t.type === 'fontFamily' && t.path === p))
    .find(Boolean);
  const danger = color(STATUSES[0][1]);
  // A kit whose danger is a fill keeps a text shade for words in it (the colour generator's `danger-text`).
  const dangerText = color(['danger-text']) ?? danger;
  const statuses = STATUSES.flatMap(([key, names, title, body]) => {
    const t = color(names);
    return t ? [{ key, token: t, title, body }] : [];
  });

  const mix = (a: string, share: number, b: string) =>
    `color-mix(in oklab,var(${a}) ${share}%,var(${b}))`;
  const roles: [string, string][] = [
    ['--k-ground', ground ? variable(ground) : '#fff'],
    ['--k-text', text ? variable(text) : '#000'],
    ['--k-action', action ? variable(action) : 'var(--k-text)'],
    ['--k-on-action', onAction ? variable(onAction) : 'var(--k-ground)'],
    ['--k-surface', surface ? variable(surface) : 'var(--k-ground)'],
    ['--k-border', border ? variable(border) : mix('--k-text', 25, '--k-ground')],
    ['--k-edge', edge ? variable(edge) : mix('--k-text', 55, '--k-ground')],
    ['--k-muted', muted ? variable(muted) : mix('--k-text', 70, '--k-ground')],
    ['--k-mark', mark ? variable(mark) : 'var(--k-text)'],
    ['--k-focus', focus ? variable(focus) : 'var(--k-action)'],
    ['--k-danger', danger ? variable(danger) : 'var(--k-text)'],
    ['--k-danger-text', dangerText ? variable(dangerText) : 'var(--k-text)'],
    ['--k-radius', radius ? `var(${tokenName(radius.path, settings)})` : '.375rem'],
    ['--k-font', font ? `var(${tokenName(font.path, settings)})` : 'system-ui,sans-serif'],
    ['--k-display', display ? `var(${tokenName(display.path, settings)})` : 'var(--k-font)'],
  ];
  const stood: string[] = [
    ...(action
      ? []
      : ['No action colour: the text colour stands in. Add color.primary to set it.']),
    ...(ground ? [] : ['No ground colour: white stands in. Add color.background to set it.']),
    ...(text ? [] : ['No text colour: black stands in. Add color.foreground to set it.']),
    ...(surface ? [] : ['No surface colour: the ground stands in. Add color.surface to set it.']),
    ...(border
      ? []
      : [
          'No border colour: a mix of the text and the ground stands in. Add color.border to set it.',
        ]),
    ...(muted
      ? []
      : [
          'No muted text colour: a mix of the text and the ground stands in. Add color.muted to set it.',
        ]),
    ...(focus ? [] : ['No focus colour: the action colour stands in. Add color.focus to set it.']),
  ];

  const painted = (...ts: (Token | undefined)[]) => [
    ...new Set(ts.filter((t): t is Token => Boolean(t)).map((t) => t.path)),
  ];
  const state = (name: string, inner: string) =>
    `<div class="kit-state">${inner}<span class="kit-state-name">${name}</span></div>`;
  const style = escape(roles.map(([k, v]) => `${k}:${v}`).join(';'));
  const split = (body: string) =>
    `<div class="kit-split">${themes
      .map(
        (name) =>
          `<div class="kit-theme" data-theme="${escape(name)}" style="${style};color-scheme:${name.toLowerCase().includes('dark') ? 'dark' : 'light'}"><span class="kit-theme-name">${escape(name)}</span><div class="kit-stage">${body}</div></div>`,
      )
      .join('')}</div>`;
  const figure = (id: string, title: string, body: string, paints: string[], extra = '') =>
    `<figure class="kit-component${extra ? ` ${extra}` : ''}" data-component="${escape(id)}"><figcaption><strong>${title}</strong>${paints.length ? `<span class="kit-painted">${paints.map((p) => `<button type="button" class="kit-chip" data-token="${escape(p)}">${escape(p)}</button>`).join('')}</span>` : ''}${noteBox(id, id, paints)}</figcaption>${split(body)}</figure>`;
  const STATES = [
    ['Default', ''],
    ['Hover', 'hover'],
    ['Focus', 'focus'],
    ['Pressed', 'pressed'],
    ['Disabled', 'disabled'],
  ] as const;
  const buttons = (kind: string, label: string) =>
    `<div class="kit-row">${STATES.map(([name, s]) => state(name, `<button type="button" class="kit-button kit-${kind}"${s ? ` data-state="${s}"` : ''}${s === 'disabled' ? ' disabled' : ''}>${label}</button>`)).join('')}</div>`;
  const field = (name: string, s: string, value: string) =>
    state(
      name,
      `<label class="kit-field"${s ? ` data-state="${s}"` : ''}><span class="kit-label">Full name</span><input class="kit-input" ${value ? `value="${value}"` : 'placeholder="Ada Lovelace"'}${s === 'disabled' ? ' disabled' : ''}${s === 'error' ? ' aria-invalid="true"' : ''}><span class="kit-help">${s === 'error' ? 'Enter your full name.' : 'Shown on your profile.'}</span></label>`,
    );
  const toggle = (name: string, on: boolean, s: string) =>
    state(
      name,
      `<button type="button" role="switch" class="kit-switch" aria-checked="${on}" aria-label="Email updates"${s ? ` data-state="${s}"` : ''}${s === 'disabled' ? ' disabled' : ''}><span class="kit-thumb"></span></button>`,
    );
  const success = statuses.find((s) => s.key === 'success');
  const warning = statuses.find((s) => s.key === 'warning');
  const successColor = success ? variable(success.token) : 'var(--k-action)';
  const warningColor = warning ? variable(warning.token) : 'var(--k-muted)';
  const notification = (label: string, description: string, checked: boolean) =>
    `<div class="kit-screen-row"><div><strong>${label}</strong><span class="kit-screen-muted">${description}</span></div><button type="button" role="switch" class="kit-switch" aria-checked="${checked}" aria-label="${label}"><span class="kit-thumb"></span></button></div>`;
  const member = (name: string, role: string, status: string, color: string) =>
    `<div class="kit-screen-row"><div><strong>${name}</strong><span class="kit-screen-muted">${role}</span></div><span class="kit-badge" style="--k-status:${color}">${status}</span></div>`;
  const screen = `<div class="kit-screen"><div class="kit-screen-head"><div><strong class="kit-screen-title">Workspace settings</strong><span class="kit-screen-muted">Changes apply to everyone on the team.</span></div><div class="kit-screen-actions"><button type="button" class="kit-button kit-secondary">Cancel</button><button type="button" class="kit-button kit-primary">Save changes</button></div></div><div class="kit-tabs" role="tablist" aria-label="Workspace settings"><button type="button" role="tab" class="kit-tab" aria-selected="true">General</button><button type="button" role="tab" class="kit-tab" aria-selected="false">Members</button><button type="button" role="tab" class="kit-tab" aria-selected="false">Billing</button></div><div class="kit-screen-cards"><div class="kit-card"><strong class="kit-card-title">Notifications</strong><div class="kit-screen-list">${notification('Weekly summary', 'A digest every Monday.', true)}${notification('Mentions', 'When someone names you.', true)}${notification('Product news', 'New features, once a month.', false)}</div></div><div class="kit-card"><strong class="kit-card-title">Members</strong><label class="kit-field"><span class="kit-label">Invite by email</span><input class="kit-input" type="email" placeholder="name@example.com"></label><div class="kit-screen-list">${member('Ada Lovelace', 'Owner', 'Active', successColor)}${member('Alan Turing', 'Editor', 'Active', successColor)}${member('Grace Hopper', 'Viewer', 'Invited', warningColor)}</div></div></div><div class="kit-alert" style="--k-status:${successColor}"><strong>Changes saved</strong><span>Everyone on the team sees them now.</span></div></div>`;
  const set = [
    figure(
      'in-use',
      'In use',
      screen,
      painted(
        action,
        onAction,
        ground,
        text,
        surface,
        border,
        muted,
        focus,
        radius,
        font,
        success?.token,
        warning?.token,
      ),
      'kit-in-use',
    ),
    figure(
      'button',
      'Button',
      `${buttons('primary', 'Save changes')}${buttons('secondary', 'Cancel')}`,
      painted(action, onAction, border, text, focus, radius),
    ),
    figure(
      'field',
      'Field',
      `<div class="kit-row">${field('Empty', '', '')}${field('Filled', '', 'Ada Lovelace')}${field('Focus', 'focus', 'Ada Lovelace')}${field('Error', 'error', '')}${field('Disabled', 'disabled', 'Ada Lovelace')}</div>`,
      painted(surface, border, text, muted, focus, danger, radius),
    ),
    figure(
      'switch',
      'Switch',
      `<div class="kit-row">${toggle('Off', false, '')}${toggle('On', true, '')}${toggle('Focus', true, 'focus')}${toggle('Disabled', false, 'disabled')}</div>`,
      painted(action, onAction, border, surface, focus),
    ),
    figure(
      'tabs',
      'Tabs',
      `<div class="kit-tabs" role="tablist" aria-label="Account"><button type="button" role="tab" class="kit-tab" aria-selected="true">Profile</button><button type="button" role="tab" class="kit-tab" aria-selected="false" data-state="hover">Billing</button><button type="button" role="tab" class="kit-tab" aria-selected="false" data-state="focus">Team</button></div>`,
      painted(text, muted, action, border, focus),
    ),
    figure(
      'alert',
      'Alert',
      (statuses.length
        ? statuses.map(
            (s) =>
              `<div class="kit-alert" style="--k-status:${variable(s.token)}"><strong>${s.title}</strong><span>${s.body}</span></div>`,
          )
        : [
            '<div class="kit-alert" style="--k-status:var(--k-action)"><strong>New version ready</strong><span>It installs the next time you restart.</span></div>',
          ]
      ).join(''),
      painted(...(statuses.length ? statuses.map((s) => s.token) : [action]), text, ground),
    ),
    figure(
      'card',
      'Card',
      `<div class="kit-card"><strong class="kit-card-title">Team plan</strong><p>Up to ten people, with shared files and one bill.</p><button type="button" class="kit-button kit-primary">Choose plan</button></div>`,
      painted(surface, border, text, muted, action, onAction, radius),
    ),
    figure(
      'table',
      'Table',
      `<table class="kit-table"><thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Status</th></tr></thead><tbody><tr><td>Ada Lovelace</td><td>Owner</td><td>Active</td></tr><tr aria-selected="true"><td>Alan Turing</td><td>Editor</td><td>Active</td></tr><tr><td>Grace Hopper</td><td>Viewer</td><td>Invited</td></tr></tbody></table>`,
      painted(surface, border, text, muted, action),
    ),
  ].join('');
  const yours = (specimens ?? [])
    .map((sp) =>
      figure(
        sp.id,
        sp.hasEntry
          ? `<a href="index.html#component-${escape(sp.id)}">${escape(sp.id)}</a>`
          : escape(sp.id),
        specimenMarkup(sp.html),
        [],
      ),
    )
    .join('');
  return `<div class="kit-set">${set}</div>${yours ? `<h3>Yours</h3><div class="kit-set">${yours}</div>` : specimens ? '<p class="muted">Add design/components/&lt;id&gt;.html, markup of a component in its states, to show your own here.</p>' : ''}${stood.length ? `<ul class="kit-stood">${stood.map((x) => `<li>${escape(x)}</li>`).join('')}</ul>` : ''}`;
}

/** A closed `Note for Claude` box for one part of the kit page, knowing the tokens that paint it. */
export function noteBox(part: string, label: string, tokens: readonly string[]): string {
  return `<details class="kit-note" data-part="${escape(part)}" data-tokens="${escape(tokens.join(' '))}"><summary>Note for Claude</summary><textarea rows="3" aria-label="Note for Claude about ${escape(label)}" placeholder="What should change, and why?"></textarea></details>`;
}

/** The look of the Components section; every colour is one of the roles set on its theme panel. */
export const kitStyle = `.kit-screen{display:grid;gap:1rem;min-width:0}.kit-screen-head{display:flex;justify-content:space-between;flex-wrap:wrap;gap:.75rem 1rem}.kit-screen-title,.kit-card-title{font-family:var(--k-display)}.kit-screen-title{display:block;font-size:1.125rem}.kit-screen-muted{display:block;color:var(--k-muted);font-size:.875rem}.kit-screen-actions{display:flex;flex-wrap:wrap;gap:.5rem}.kit-screen-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1rem}.kit-screen .kit-card{max-width:none;min-width:0;justify-items:stretch;align-content:start}.kit-screen .kit-field{width:100%;min-width:0}.kit-screen .kit-input{box-sizing:border-box;min-width:0}.kit-screen-list{min-width:0}.kit-screen-row{display:flex;align-items:center;justify-content:space-between;gap:.75rem;min-width:0;padding:.6rem 0;font-size:.875rem}.kit-screen-row+.kit-screen-row{border-top:1px solid var(--k-border)}.kit-screen-row>div{min-width:0;overflow-wrap:anywhere}.kit-screen-row .kit-switch{flex:none;margin:0}.kit-screen .kit-tabs{flex-wrap:wrap}.kit-badge{flex:none;font-size:.75rem;font-weight:600;padding:.15rem .5rem;border-radius:999px;background:color-mix(in oklab,var(--k-status) 16%,var(--k-ground));color:var(--k-text);box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--k-status) 45%,transparent)}.kit-note{margin:.75rem 0 0;font-size:.875rem}.kit-note summary{cursor:pointer;color:var(--swash-board-muted);width:max-content;min-height:2.25rem;display:flex;align-items:center;gap:.45rem;padding:0 .75rem 0 .6rem;border-radius:999px;list-style:none;font-weight:500;transition:background-color .12s,color .12s}.kit-note summary::-webkit-details-marker{display:none}.kit-note summary::before{content:"+";display:grid;place-items:center;width:1.1rem;height:1.1rem;border-radius:50%;box-shadow:inset 0 0 0 1.25px currentColor;font-size:.875rem;line-height:1}.kit-note[open] summary::before{content:"\\2212"}.kit-note summary:hover{background:var(--swash-board-hover);color:var(--swash-board-text)}.kit-note summary:focus-visible{outline:2px solid var(--swash-board-accent);outline-offset:2px}.kit-note[data-written] summary::after{content:" · written";color:var(--swash-board-muted)}.kit-note textarea{display:block;width:100%;max-width:40rem;margin-top:.5rem;font:inherit;padding:.75rem .9rem;border-radius:12px;border:1px solid var(--swash-board-border);background:var(--swash-board-raised);color:var(--swash-board-text);resize:vertical}.kit-note textarea:focus-visible{outline:2px solid var(--swash-board-accent);outline-offset:1px;border-color:transparent}.kit-theme{min-width:0;padding:1.5rem;border-radius:20px;background:var(--k-ground);color:var(--k-text);font-family:var(--k-font);box-shadow:inset 0 0 0 1px rgb(128 128 128/.22)}.kit-theme-name{display:block;margin-bottom:1rem;font-size:.6875rem;letter-spacing:.04em;text-transform:capitalize;color:var(--k-muted)}.kit-split{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:12px}.kit-set{display:grid;gap:3.5rem}.kit-component{margin:0;min-width:0}.kit-stage{display:grid;gap:1rem}.kit-component figcaption{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:0 0 .9rem;font-size:.75rem}.kit-component figcaption strong{color:var(--swash-board-text);font-size:1.0625rem;font-weight:650;letter-spacing:-.015em}.kit-component figcaption a{color:inherit}.kit-painted{display:flex;flex-wrap:wrap;gap:.35rem}.kit-chip{font:.75rem/1 var(--swash-board-mono,ui-monospace,monospace);letter-spacing:0;min-height:1.75rem;padding:.3rem .6rem;border-radius:7px;border:0;background:var(--swash-board-hover);color:var(--swash-board-muted);cursor:pointer;transition:background-color .12s,color .12s}.kit-chip:hover{background:color-mix(in srgb,var(--swash-board-accent) 12%,transparent);color:var(--swash-board-text)}.kit-chip:focus-visible{outline:2px solid var(--swash-board-accent);outline-offset:2px}.kit-row{display:flex;flex-wrap:wrap;gap:1rem 1.25rem;align-items:flex-start}.kit-state{display:flex;flex-direction:column;align-items:flex-start;gap:.4rem}.kit-state-name{font-size:.6875rem;color:var(--k-muted);letter-spacing:.02em}.kit-button{font:inherit;font-size:.875rem;font-weight:600;min-height:2.75rem;padding:0 1rem;border-radius:var(--k-radius);border:1px solid transparent;cursor:pointer;transition:background-color .15s,box-shadow .15s}.kit-primary{--k-away:oklch(from var(--k-on-action) calc(1 - l) 0 0);background:var(--k-action);color:var(--k-on-action)}.kit-primary:hover,.kit-primary[data-state=hover]{background:color-mix(in oklab,var(--k-action) 86%,var(--k-away))}.kit-primary:active,.kit-primary[data-state=pressed]{background:color-mix(in oklab,var(--k-action) 72%,var(--k-away))}.kit-secondary{background:transparent;color:var(--k-text);border-color:var(--k-edge)}.kit-secondary:hover,.kit-secondary[data-state=hover]{background:color-mix(in oklab,var(--k-text) 7%,transparent)}.kit-secondary:active,.kit-secondary[data-state=pressed]{background:color-mix(in oklab,var(--k-text) 13%,transparent)}.kit-theme :focus-visible,.kit-theme [data-state=focus]{outline:2px solid var(--k-focus);outline-offset:2px}.kit-button:disabled,.kit-switch:disabled{opacity:.45;cursor:not-allowed}.kit-field{display:flex;flex-direction:column;gap:.3rem;width:10.5rem;font-size:.875rem}.kit-theme .kit-field[data-state=focus]{outline:0}.kit-label{font-weight:600}.kit-input{font:inherit;min-height:2.75rem;padding:0 .75rem;border-radius:var(--k-radius);border:1px solid var(--k-edge);background:var(--k-ground);color:var(--k-text);width:100%}.kit-input::placeholder{color:var(--k-muted)}.kit-field[data-state=focus] .kit-input{outline:2px solid var(--k-focus);outline-offset:1px;border-color:var(--k-focus)}.kit-field[data-state=error] .kit-input{border-color:var(--k-danger);box-shadow:inset 0 0 0 1px var(--k-danger)}.kit-field[data-state=error] .kit-help{color:var(--k-danger-text)}.kit-input:disabled{opacity:.5}.kit-field[data-state=disabled]{color:var(--k-muted)}.kit-help{font-size:.75rem;color:var(--k-muted)}.kit-switch{position:relative;box-sizing:border-box;width:3.25rem;height:2rem;margin:.375rem 0;transition:background-color .15s,border-color .15s;border-radius:999px;border:1px solid var(--k-edge);background:color-mix(in oklab,var(--k-text) 12%,var(--k-ground));cursor:pointer;padding:0}.kit-switch[aria-checked=true]{background:var(--k-action);border-color:var(--k-mark)}.kit-thumb{position:absolute;top:50%;left:3px;width:1.5rem;height:1.5rem;margin-top:-.75rem;border-radius:50%;background:var(--k-ground);box-shadow:0 1px 3px rgb(0 0 0/.25),0 0 0 .5px rgb(0 0 0/.08);transition:left .15s}.kit-switch[aria-checked=true] .kit-thumb{left:calc(100% - 1.5rem - 3px);background:var(--k-on-action)}.kit-tabs{display:flex;gap:.25rem;border-bottom:1px solid var(--k-border)}.kit-tab{font:inherit;font-size:.875rem;font-weight:600;min-height:2.75rem;padding:0 1rem;background:none;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;color:var(--k-muted);cursor:pointer}.kit-tab[aria-selected=true]{color:var(--k-text);border-bottom-color:var(--k-mark)}.kit-tab:hover,.kit-tab[data-state=hover]{color:var(--k-text);background:color-mix(in oklab,var(--k-text) 6%,transparent)}.kit-alert{display:grid;gap:.2rem;padding:.85rem 1rem .85rem 1.1rem;border-radius:var(--k-radius);background:color-mix(in oklab,var(--k-status) 12%,var(--k-ground));box-shadow:inset 4px 0 0 var(--k-status);font-size:.875rem}.kit-card{display:grid;gap:.5rem;justify-items:start;max-width:20rem;padding:1.25rem;border-radius:calc(var(--k-radius)*2);background:var(--k-surface);box-shadow:inset 0 0 0 1px var(--k-border),0 4px 14px rgb(0 0 0/.06)}.kit-card-title{font-size:1.1rem}.kit-card p{margin:0 0 .5rem;color:var(--k-muted);font-size:.875rem}.kit-table{border-collapse:collapse;width:100%;font-size:.875rem}.kit-table th,.kit-table td{border:0;border-bottom:1px solid var(--k-border);padding:.6rem .75rem;min-width:0;text-align:left}.kit-theme .kit-table th{color:var(--k-muted);font-weight:600;font-size:.75rem}.kit-table tr[aria-selected=true] td{background:color-mix(in oklab,var(--k-action) 12%,transparent)}.kit-stood{font-size:.875rem;color:var(--swash-board-muted)}@media(max-width:45rem){.kit-theme{padding:1rem}}`;
