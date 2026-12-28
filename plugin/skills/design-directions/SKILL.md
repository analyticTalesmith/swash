---
name: design-directions
description: Use when a person asks to compare styled directions for a chosen layout. Do not make directions automatically or decide on the person's behalf.
---

# Directions

**The goal:** two or three styled versions of the chosen layout, each plainly carrying its own aesthetic and
right for the product, so the person can choose or mix by seeing them side by side. When the person has already
chosen the aesthetic, the versions are strengths of that one aesthetic instead.

**Think before the look:** read the [design-thinking core](../design-start/thinking.md) first. A direction is a
choice of where the aesthetic is spent and where it holds back for this audience, so each one should answer the
core's last question differently in the look, with the same idea, and the rest the same.

## Gather inputs

- Read `design/brand/brief.md`, the chosen layout and its decision note. Preserve audience, job, content and locked material.
- Ask the `context` tool by the job if a system applies. Read the brief's medium, its canvases and its "How to make it" section with the `knowledge-get` tool, and follow that section. Read the sector entry too: it says where an aesthetic may speak and what stays plain.
- Directions vary the look, not the [idea](../design-start/idea.md): each carries the same one, or none.
- Hold each direction, drawn or chosen, to the brief's `dislikes`: an aesthetic that goes against one is struck before the draw. Say which of the brief's likes or dislikes shaped the set.
- Pick a canvas to compare and use it for every direction. Ask for a chosen layout if none exists.

## When the aesthetic is already chosen

When a decision note already records the aesthetic (from the [aesthetic shortlist](../design-start/SKILL.md#an-aesthetic-shortlist-in-words), or named in the request), a draw would throw that choice away. Offer strengths of it instead, so the question becomes how far to take the look, not which look:

- **Restrained:** the aesthetic's two or three strongest moves, on the pieces that carry the product, and quiet everywhere else.
- **Full:** the aesthetic leads wherever the product allows, in composition, type, surfaces and the ordinary components.
- **With a secondary aesthetic:** the chosen one leads and a second, picked from the library for a reason the brief gives, shows in a named place (the empty states, the section breaks). Say which and why.

Read the aesthetic with the `knowledge-get` tool, then build each strength as the rest of this skill says, with `strength` in the manifest in place of `seed`, as the [artifact format](../design-start/artifacts.md) says. The person may ask for a different set (two strengths, or a strength with a lens); follow them. Draw only when no look is chosen yet.

## Draw

- Make directions only when the person asks. With an aesthetic already chosen, offer its strengths (above) instead of drawing.
- If the brief has no registers yet, choose one to three from its goal, audience and how people meet the design,
  write them into the brief, and tell the person which you chose and why, before going on.
- Strike what does not suit the product before the dice roll. Registers alone let through looks that share the brief's feel but not its product (a calm aesthetic built on gold-mended pottery is still wrong for a finance tool). List the aesthetics the draw can pick from with the `knowledge-search` tool: no query, the brief's `medium` and one of its registers as `register`, a call per register (each list is every aesthetic naming both, with the total). Search with the sector's words and the same `medium` to see which of them speak to the sector. Read their summaries against the product, audience and job. Note each one you strike and why in a sentence.
- Use the `generate` tool with the `directions` generator, the brief's registers, chosen medium, a count of two or three, the struck ids in `exclude` and a seed. If the answer has a note that the draw widened to fewer registers, say so to the person.
- When the brief hints at a treatment a lens gives, offer it in plain words with its scope: the whole design, one section, or off. Request lenses only when the person agrees. Build a lens's texture from irregular marks, not even stripes, dashes or hatching laid over fills. Keep the seed so the draw can be repeated.
- If too few aesthetics are eligible, explain and agree on the next step.
- For each draw, read the aesthetic and any returned lens with the `knowledge-get` tool.
- Note useful cues, the colour approach and medium adaptations. Note which of the aesthetic's devices this direction leaves out, and why.
- Give each direction its own ground and lead colour, each with a stated reason: the brand first, then its aesthetic's colour character, then the sector's tone. Choose by reason, not by ruling colours out. Directions that share one ground and palette are not a comparison. Keep a light scheme light unless a dark band is the better design for that content.
- Tie each cue to something real in the product: a cue that decorates nothing the person will use is noise. Name the object it lives on (the plan card, the empty state, the section break).
- Decide how much expression each direction spends, from the register. A calm or functional brief keeps the page uncluttered and puts cues in a few places, but each cue must be strong enough that the aesthetic still reads. A bold or playful brief can spend more. Spend it where it helps the job, not evenly.
- Style what the layout already has. Eyebrow labels, pills, small capital labels, number markers, cards inside cards and soft shadows on everything are habits that need a reason the content or the aesthetic gives; when you use one, say why.
- Keep inputs looking like inputs, buttons like buttons and tabs like tabs, whatever the aesthetic.
- Never change the person's own content to suit the aesthetic: a lowercase or all-capitals style applies to titles
  and labels the design wrote, never to names, figures or anything a person typed.
- Translate cues into composition, type, surfaces and ordinary components as well as the prominent area.
- For each direction, name one place where it makes a choice a generic page would leave to habit, and the reason that choice serves this product. An expected pattern that serves the product is not a fault.
- Respect locked brand values and references without copying reference imagery.

## Make comparable artifacts

- Build two or three styled versions of the chosen layout, one per draw, with the same content, task and canvas.
- Write each direction's colours, type and spacing once, as custom properties at the top of its style, named by role. The chosen direction's values then become a token proposal without retyping, and a later change to them is one edit. Compare colours as screens show them [rule: token-colour-displayable].
- Include a demanding real content case where useful.
- Build every figure by the [figures skill](../design-figures/SKILL.md).
- Keep pictures as placeholders unless the person gave you the real image: style the placeholder's fill, edge and corner with the aesthetic, and write its note so it describes a picture in this direction's style. Do not draw vector art to stand in for photographs or illustrations. Build icons, charts from real data and the aesthetic's own shapes for real. A key visual made from the product's own interface or documents, built in markup, is real content, not drawn art. For a component that may appear with or without an image, build both versions, switched by `data-images` on the page.
- Mark any figure, quote or name you invent as sample content, with a note of what the real one is, as the [artifact format](../design-start/artifacts.md) describes. Use real content from the brief wherever it exists, and tell the person what you invented.
- Open each page with the direction's label, large, as the [artifact format](../design-start/artifacts.md#the-options-label) says ("A · Restrained", or the aesthetic's name for a draw).
- Give each version a `design/work/<id>/` folder with `index.html` and `manifest.json`, and copy in the chosen layout's `tree.yaml` with its root id set to the new folder's name. Keep every node's element and mark: a direction changes how the tree looks, not its goals.
- Make each page self-contained with inline or local assets and no network requests.
- Set `id` to the folder name, `stage` to `direction`, and include `medium`, `canvas`, `aesthetic`, `register`, and `seed` for a draw or `strength` for a strength of a chosen aesthetic.
- Include `lens` only when returned and applied.
- Mark important elements with unique `data-swash-id` values. Mark components and tokens only when their targets exist [rule: artifact-marks-known].
- Keep token proposals from the `generate` tool in `design/work/` until the person accepts them; then use the `apply` tool, as the start skill says.
- Run the `validate-design` tool on each direction's folder, then check each page as the [build skill](../design-build/SKILL.md) says in "Run it and check it"; address findings or report what remains.
- Render each direction at every canvas, at its width and its height, and at widths between them (a fixed canvas, a slide or an image, at exactly its size, where the design check's `fits-the-canvas` reports what scrolls or runs past it), in each state the layout greyboxed (empty, loading, failed, a panel open), and fix overlap, clipped graphics, sideways scroll and awkward wraps before showing it. An empty or failed state shows nothing left over from the full case: no headline about data that is not there, no selected item.
- Check text contrast [rule: text-contrast-minimum] and meaningful control boundaries [rule: non-text-contrast-minimum]; the `contrast` tool gives the nearest passing colour for a pair that fails. Check text over gradients, textures and pictures by eye, since a contrast check reads only flat colours.
- Before showing them, check that each direction visibly carries its own aesthetic, not a nearby one or a generic page, and that the set does not share one ground and palette. If one fails, rebuild it from its aesthetic's signature pieces, or draw a replacement with a new seed.
- Show them side by side under their labels, as "Showing options" in the [start skill](../design-start/SKILL.md) says; say if a preview was not inspected.

## Choose and record

- Describe each option plainly. Ask which is closer and what does not work in the others.
- Invite a mix of colour, type or surface; clarify conflicting requests. For a mix, name which aesthetic leads and where the other shows, settle the ground, main colour, accent and ink before the rest, and check both aesthetics are visible.
- If the person rejects every direction, do not draw a fresh set. Write down what they rejected and why, then make one more round that applies those rejections to the closest direction. Draw again only if that round fails too.
- Record only the person's actual choice and reasons as a decision note in `design/decisions/`.
- Write it in the [decision-note format](../design-start/artifacts.md#a-decision-note); explain why in prose, including rejected options and open questions. For a strength, the decision names it.
- A direction is built in one theme. When the product needs the other (a web app needs both), the system stage makes it from this direction's roles, as the [system files skill](../design-system/SKILL.md) says; tell the person that step comes next.
- Add the decision id to the chosen manifest once the note exists. Keep rejected artifacts and reasons for later review.

If no person is there to answer, follow "When no person is there to answer" in the [start skill](../design-start/SKILL.md).

When the request started this stage as part of a run, go back to the plan in "Run the request" in the [start skill](../design-start/SKILL.md) when you finish.

If a tool this skill names is not offered, follow "The tools" in the [start skill](../design-start/SKILL.md).
