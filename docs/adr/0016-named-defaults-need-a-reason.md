# 0016: Common defaults are named and need a reason, not banned

**Status:** accepted, 2026-12-13 (owner); amends the
"owner tells" in point 4 of [ADR 0010](0010-design-quality-from-routed-context-and-checks.md)

## Context

Swash's `ai-tells` rules (`packages/design/rules/`) ban patterns that generated pages fall into: cards in cards,
a row of three cards, a cream or orange wash with green accents, gradient text and others. The owner's concern:
a ban moves the default rather than removing it. When the blue-and-purple gradient became a known tell, the
default moved to a cream page with a terracotta or green accent.

The `reasons-not-bans` spike built one page from one
brief four ways, one build each:

- **Bans** escaped the cream default because the ban named it.
- **Craft, with no list,** fell straight into it: cream, deep green, small monospaced labels, with reasons
  written to fit.
- **Design what an AI would not:** the model reported an out-of-date default (orange and teal), steered away
  from that, and landed near the real one.
- **Named defaults allowed only with a reason, written before building** used none of them, made the most
  focused page, and was the owner's pick.

Every arm that avoided the default did so because it was told what the default currently is. The model cannot
be trusted to know its own default.

## Decision

1. **Defaults are named, not banned.** The `ai-tells` rules become named defaults: each says what the pattern
   is and that it is a common default of generated design.
2. **A named default needs a reason.** A design may use one when the brand, then the chosen aesthetic, then the
   sector or the brief gives a specific reason, recorded in the design package before the build. A finding fires
   only when no recorded reason covers the pattern, and it asks for the reason or another choice; it never says
   "don't".
3. **The list is measured, not remembered.** Which patterns are named comes from what plain builds actually
   produce, and the list is refreshed as defaults move, so it follows the model rather than the last
   generation's folklore.
4. **Skills start from the person and the job,** choose constraints on purpose, and write each choice and its
   reason before building, so a reason is a constraint rather than a caption.

## Consequences

- The `ai-tells` rules, their detectors (`staticTells.ts`, `tells.ts`) and their tests change from bans to
  reason checks; the design package gains a place to record reasons.
- The build skills gain the craft standards and "reasons before the page".
- A way to measure current defaults from plain runs is needed; its runs cost usage, so each needs the owner's
  yes.
- **Cost accepted:** a reason can be weak and still pass. The check proves a reason was given before the build,
  not that it is good; that stays with the person's eye.
- **Evidence is thin:** one build per approach on one brief. A wider run can overturn this record.
