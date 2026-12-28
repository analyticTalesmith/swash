import { openProject } from '@swash/design';
import { shippedCorpus, type Entry } from '@swash/knowledge';
import { defineTool } from '@swash/registry';
import { z } from 'zod';
import { writeBoard } from './write';

let loaded: Entry[] | undefined;
/** The shipped knowledge (its media's canvases), read once per process: it never changes while the server runs. */
const corpus = (): Entry[] => (loaded ??= shippedCorpus());

// Prism wrote these pages with its project command (../prism src/logic/project/projectListed.ts at e84c223); here they
// are their own tool, because the token projection is the system module's and this module depends on it. It
// writes into the user's design/ folder, so it runs locally only (ADR 0015).
export const boardTool = defineTool({
  id: 'board',
  title: 'Write the design board',
  kind: 'generator',
  runs: 'local',
  description:
    'Writes the pages a person opens from disk to see and tune the design system in design/: the board (design/board/index.html: tokens, brand kit, components, pages, stress, layouts, directions and work; before any tokens exist, only the layout and direction options side by side, each under the label its page carries), the brand kit page (kit.html), the brand guidelines document made from the tokens, brief, logo and design/brand/guidelines.md, with its tune panel; the result lists, as problems, what is wrong with those notes or the fonts they name, a tune copy of each saved page, a review copy of each artifact in design/work/ where the person pins notes, the one review page (design/board/review.html) that holds everything there is to judge (sets of options waiting for a choice, the listed pages, each component with a sample in design/components/, the brand kit), and finished decks, where the person flips between them, switches each between Still (to pin notes) and Live (to try its hovers, motion and slide builds; a listed page with a url is shown as the running app), marks the option to go with and saves once to design/feedback/inbox/ (a listed page with a url is drawn in a browser, so its server must be running; one that cannot be read is listed with the reason and returned in problems), and the stress pages of each saved page. It also keeps the rounds of each listed page in design/history/: the page as shown, its files and a picture at laptop and phone width, with the notes given on it, so the review page shows how the page changed. Run it before changing a page someone has given notes on, so the round they saw is kept. With `restore` it first puts one listed page back as it was in a round (the current page is kept as a round first): when a file that would change is used by other pages too, nothing is written and `restore.shared` says which, until it is called again with `shared` set. Rewrites only what changed, removes pages no longer produced, and refuses to overwrite a hand-written file. Run it after design/ changes, and after the project tool so the pages show the current CSS.',
  input: z.strictObject({
    restore: z
      .strictObject({
        page: z.string().describe('The id of a page in design/swash.json.'),
        round: z.number().int().positive().describe('The round to go back to.'),
        shared: z
          .enum(['restore', 'keep'])
          .optional()
          .describe('For files other pages use too: put them back as well, or leave them.'),
      })
      .optional(),
  }),
  example: {},
  run: async ({ restore }, root) => writeBoard(await openProject(root), root, corpus, restore),
});
