# 0022: Swash encodes the what; looks and tools serve it

**Status:** accepted, 2026-12-16 (owner). Refines the vision's "route, compose, check" ([ADR 0010](0010-design-quality-from-routed-context-and-checks.md))
by putting understanding first. Leaves ADR 0020 (a draft, not among these records) paused until the spike on goals against
conventions reports; this record doesn't decide its form.

## Context

The owner, 2026-12-16: to make Swash really useful, encode the what of it all: the user experience, understanding
the audience and the problem to be solved, the user stories, and how to design well. The how matters less than the
what. Design isn't only making something pretty: it starts from what to communicate, what the goal is and who the
audience is, whether the thing is an image, a slide deck or a website.

What ships today leans the other way:

- **The library is mostly looks:** 148 aesthetic entries, against 77 UX entries, 10 sectors and 6 media.
- **The build skill starts from style:** `design-build`, the skill for pages and screens, triggers on a page "in
  a named aesthetic or mood" and is done when the checks pass. The medium skills (social image, explainer, figures,
  deck) and `design-package` already start from purpose and audience; they show the way.
- **The files Swash writes leave the what out:** the brief has no field for success or context of use, and a
  recorded reason can name the brand, aesthetic, sector or brief but not the audience or the job.
- **The library has no named UX laws** (no Fitts, Hick, Jakob or Nielsen in any shipped text), nothing on
  understanding an audience, and most of the 77 UX entries prescribe conventions; only two are end-to-end flows.
- **The vision already names the what,** in the screen-type guide ("how the screen works for the person's mind,
  not how it looks": the job, context of use, information hierarchy, cognitive load, flows, observable success),
  but it sits inside "route", after the medium is chosen, rather than at the front.

Evidence that points the same way: the 2026-12-09/10 spikes found structured knowledge chosen for the job helped,
and adjectives and creativity procedures didn't (ADR 0010). The axes spike found a plain-language goal did as well
as an axis mechanism or better. The spike on goals against conventions tests the next step: stating goals and stories
rather than prescribing conventions.

A what-first audit of every shipped skill, library entry, tool description and template (2026-12-16, kept outside
the repo) found the above; its ranked changes become the cards that carry this out.

## Decision

1. **Understand before designing, in every medium.** Every shipped skill that makes something starts from the
   what, and doesn't move to style until it is answered or stated as an assumption:
   - what the design must communicate, and its goal;
   - who the audience is, and what we need to understand about them;
   - how they will meet it: glanced at as an image, presented or read as slides, used as a site or app, and the
     attention, device and context that come with that;
   - the problem each flow, feature, chart or screen solves;
   - what success looks like, in terms someone can observe.

   The answers are written once per project, in the brief and its user stories, and reused rather than asked
   again.
2. **The library teaches the what first.** New entries and rewrites go to:
   - understanding an audience and context of use;
   - communication goals and hierarchy for each medium;
   - the UX laws and design frameworks that apply, when they apply, why, and their primary sources;
   - flows, failure states and accessibility as user needs.

   Aesthetics stay, as ways of serving a job, and each says which jobs and audiences it suits. No new aesthetic
   entries are added until the gaps the audit finds are filled.
3. **Guidance is written as goals and outcomes.** Skills and entries state the goal, the stories ("As a…, I
   need…, in order to…", including "As an LLM, I need…") and what success looks like as Given/When/Then. A
   convention is kept where it is the reason something works. How far this goes is set by the goals spike.
4. **Tools serve the what.** Each tool's description says which question it answers for the design. Its result
   keeps what the user gave, says what it changed, and comes in standard formats.
5. **Success is judged against the stated what.** The vision gains a measure, "on purpose": each design states
   its goal, audience and success, and is reviewed against them, as well as for looks and floors.
6. **The rewrite goes with the originality sweep, so each shipped file is
   read and rewritten once, for both reasons.

## Consequences

- **Every skill and much of the library get rewritten.** This is the largest change to shipped content so far.
  It is split into cards from the audit, ranked by value.
- **Skills ask more up front,** a cost in the first minutes of a project. The brief keeps it to once per project,
  and a stated assumption can stand in for an answer when the person wants to move fast.
- **The aesthetic library stops growing for now.**
- **Evals change:** the design-package eval and the goals spike gain the "on purpose" measure.
- **The vision is edited** (owner-owned): the one-sentence summary, the problem list, an "understand" step before
  route, compose and check, and the "on purpose" measure.

## Would reverse this

The goals spike or the design-package eval showing that what-first guidance makes designs no better or slower to
reach, for the same briefs, than today's style-first skills.
