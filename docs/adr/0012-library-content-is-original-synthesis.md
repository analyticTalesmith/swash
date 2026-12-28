# 0012: Library content is our own synthesis of several sources, with provenance kept

**Status:** accepted, 2026-12-10 (owner direction in chat: compile from multiple sources, summarise and
paraphrase, add the opinions; never plagiarise)

## Context
The pattern library is Swash's core: what Claude retrieves to design well. It is built from public design
knowledge (accessibility specifications, platform guidelines, design-system documentation, research articles and
observed products). This repo will be public, and the library is served to every user, so anything copied is
published and redistributed.

Ideas, facts and conventions (a tree is one Tab stop; arrow keys move inside it) are free to use. A source's
wording, examples, code, images, and its selection and order of material are its author's. Today none of the 239
corpus entries copied from Prism records where its content came from: Prism removed sources on purpose to keep
answers short. Without that record nothing can show an entry is original, and nothing can be checked.

## Decision
- **Synthesis, not copying.** Every entry draws on at least two independent sources, written in our own words
  and our own structure. No run of a source's wording beyond a short quote (under 15 words) in quotation marks
  with attribution, and no copied examples, code samples, images, tables or outlines.
- **Our judgement is the product.** Each entry says what is required, recommended, optional, a decision between
  options (with the trade-off and when each wins), and what to avoid, with a reason for each call. The exact
  field names are settled by a spike on composing facets.
- **Licence decides use.** A source whose licence allows reuse with attribution (for example the W3C document
  licence, CC BY) may be quoted briefly and credited. A source without one (a vendor's help pages, paywalled
  articles, a product observed in use) informs facts only, never wording.
- **Provenance is kept apart from the entry.** A sources register records each source's link, licence, date
  read and what it informed, per entry. Agents get only our entry, so answers stay short (Prism's reason for
  dropping sources still holds); the register answers "where did this come from".
- **A check enforces it.** Before a library change merges, a deterministic check compares each changed entry
  with local copies of its registered sources and refuses shared runs of wording above a threshold. The copies
  stay out of git, since committing them would itself be copying. A reviewer still reads each new entry.
- **Existing content is audited** before the repo or the plugin is published, and anything that fails is
  rewritten. The same applies to `experiments/` and `reference/` (kept
  in the private repo).

## Consequences
- Writing an entry costs more: finding several sources, registering them and passing the check.
- The library's value is visible and defensible: the opinions and the choices are ours.
- The check makes a wording leak a failed build, not a later discovery.
- This is a cautious reading, not legal advice. **Revisit if** Swash becomes commercial (have the licence
  register reviewed by someone qualified) or a source's owner raises a concern.
