---
id: visual-micro-craft-polish
name: Visual Micro-Craft Polish
summary: Fine-grained visual and interaction-state details — nested corners, focus rings, disabled states, press feedback, image loading, button microcopy — that give controls and content a polished finish.
scope: pattern
appliesTo:
  - corner radius
  - border radius
  - nested corners
  - rounded corners
  - focus ring
  - focus-visible
  - disabled state
  - aria-disabled
  - press state
  - active state
  - state layer
  - layout shift
  - cumulative layout shift
  - CLS
  - blur placeholder
  - LQIP
  - button label
  - button copy
  - microcopy
  - polish
  - craft
  - elevation
  - shadow
  - box-shadow
  - raised
  - floating
  - depth
  - callout
  - card shadow
  - status dot
  - colour alone
  - indicator
  - severity
requirements:
  - id: focus-ring-intentional-style
    rule: "Style the focus ring as a deliberate design choice, not the browser default: use `:focus-visible` (not `:focus`) so the ring shows for keyboard navigation but not for mouse clicks, and choose a colour/offset combination with enough contrast against BOTH light and dark surfaces the component might sit on — a single fixed colour can fail contrast on some backgrounds. For a control on a coloured or dark surface, use an inset ring (`outline-offset: -2px` or a box-shadow ring) rather than an outset one, so it doesn't get clipped or blend into a busy background."
    when: Any focusable interactive element (button, link, input, custom control) being styled.
  - id: disabled-state-aria-vs-attribute
    rule: The native `disabled` attribute removes an element from the tab order and screen-reader navigation entirely — a keyboard/screen-reader user may never discover the control exists or why it's unavailable. `aria-disabled="true"` instead keeps the element focusable and announced as disabled, which is more discoverable, but the author must then manually block activation (since the browser no longer prevents interaction) and it stays in the tab order, which can also frustrate keyboard users if overused. Prefer `aria-disabled` when the reason a control is disabled is useful for the user to discover (e.g. "complete the required fields above"); native `disabled` remains reasonable for controls that are disabled for the whole task's duration with no actionable reason to communicate.
    when: Any interactive control that can be in a disabled/unavailable state.
  - id: press-active-state-feedback
    rule: "A press/active state is distinct from hover and needs its own feedback, not just a darker hover colour held longer — use a semi-transparent \"state layer\" overlaid on the control using its own content colour, applied only while pressed (use an opacity in the 12-16% range consistently). A scale-down-on-press (e.g. `transform: scale(0.97)`) is a separate, complementary convention that gives tactile feedback the color-overlay alone doesn't."
    when: Any button or tappable control, on `:active`/pointerdown.
  - id: image-layout-shift-prevention
    rule: "Reserve an image's display space before it loads so the surrounding layout doesn't jump — set explicit `width`/`height` (or CSS `aspect-ratio`) on the element rather than relying on `width: auto; height: auto`, which defeats the browser's automatic space-reservation from the HTML attributes. For a genuinely polished load-in, pair this with a low-quality blurred placeholder (LQIP) shown at the reserved size until the real image decodes, then cross-fade — never an abrupt pop-in."
    when: Any image, especially above-the-fold or in a list/grid where many images load at once.
  - id: button-cta-microcopy
    rule: "A button's label should name the specific action and its object, not a generic verb — \"Save changes\" or \"Add to cart\", never bare \"Submit\" or \"OK\". Use a verb-led label such as \"Go to accounts\" rather than a vague noun-only label such as \"Accounts\". For confirmation dialogs specifically, avoid \"OK\" as a label — users click through it from habit without reading the surrounding text; restate the actual action instead (\"Delete file\", not \"OK\")."
    when: Any button, submit control, or primary call-to-action being labelled.
  - id: use-real-elevation-tokens-not-flat-border
    rule: "A compiled Prism kit already generates a complete, aesthetic-aware elevation/shadow token system — reference tiers `--{prefix}-ref-shadow-100..400` (plus a hard-offset family for brutalist-style aesthetics and a glow family for neon-style ones, chosen automatically per encoding) and semantic roles `--{prefix}-ref-sem-elevation-raised-1`, `-raised-2`, `-float-1`, `-float-2` that already alias to the right shadow family for that specific kit. Use these for anything meant to read as \"sitting above\" the page (a callout/CTA box, a popover-like card, a featured item) instead of reaching for a flat border or a solid color-fill band as the only emphasis device — a flat border signals \"this is a distinct region,\" a real shadow additionally signals \"this is CLOSER to the viewer than its surroundings,\" which is a different and stronger visual-hierarchy cue. Don't invent ad-hoc shadow values by hand; the semantic elevation tokens already encode the right shadow style for THIS kit's aesthetic (a soft blurred shadow for most encodings, a hard offset shadow for brutalist ones, a coloured glow for neon/retro-tech ones) — a hand-picked generic `box-shadow` risks looking wrong for the compiled aesthetic even when the border-only version would have been aesthetically neutral. Note `elevation-raised-1/2`/`elevation-float-1/2` can legitimately resolve to `none` for encodings whose own identity is deliberately flat (e.g. most brutalist/neumorphic-flat aesthetics set `depthModel: \"none\"`) — that's the kit's own honest answer, not a gap to work around with an unwanted shadow."
    when: Any UI element meant to read as raised/floating above the page — a callout or CTA/newsletter band, a card meant to stand out from sibling cards, a popover or dropdown panel, a modal — built against a compiled Prism system.
  - id: corners-fit-inside-out
    rule: "First settle whether this design has rounded corners at all, and how round they may get. That is the person's choice, or it comes from their system, aesthetic or brief. A square design stays square at every layer, and a mix it states (square cards, rounded buttons) stands: never add rounding, or raise the largest corner, to satisfy what follows. Where corners are rounded, work from the inside out: a container's corner is the corner of what sits against it plus the space between (border and padding), the layer outside does the same with that one, and no corner goes past the system's largest, because layers further apart than that read as separate. Nothing needs to know what it is placed in. Write each container's corner as that sum in the project's own styling (CSS variables, a Tailwind theme, SCSS variables, a component library's theme), so changing the innermost corner or a space moves every layer; in CSS, `border-radius: min(var(--radius-control) + var(--space-2), var(--radius-max))`. The largest is the biggest radius the system already names, not a pill value such as 999px, and the person raises or lowers it there. The sum does not apply everywhere: a box holding only text, or nothing near its corners, takes the system's own corner; a picture that fills its box to the edge shares the box's corner (clip it); where the space differs across and down, any corner between the two sums will do; a pill or circle (a corner drawn at half the shorter side, however it is written) is a shape someone chose and sets nothing; one small control near one corner of a much larger panel does not set the panel's corner, only what fills the box or runs along one of its edges does; and an aesthetic or an existing norm that says otherwise wins."
    when: Any design where a rounded box holds another rounded thing close to its corners, such as a button in a card or a card in a tray.
  - id: state-never-colour-alone
    rule: "Never carry a state by colour alone. A status dot, badge, severity, active item or page indicator also changes shape, icon, size or words: signal bars plus 'High', an arrow plus a percent, the active page dot stretched into a pill, a written ON or OFF."
    when: "Any indicator of status, severity, selection or progress."
defining:
  - focus-ring-intentional-style
  - disabled-state-aria-vs-attribute
  - press-active-state-feedback
  - image-layout-shift-prevention
  - button-cta-microcopy
  - use-real-elevation-tokens-not-flat-border
---
