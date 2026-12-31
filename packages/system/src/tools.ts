import { openProject } from '@swash/design';
import { defineTool, type LocalTool } from '@swash/registry';
import { z } from 'zod';
import { apply, ApplyInput } from './apply/apply';
import { context, ContextInput } from './context/context';
import { generate } from './generate/generate';
import { GenerateInput } from './generate/schemas';
import { project } from './project/project';
import { sync, SyncInput } from './sync/sync';

// Prism's context, project, generate, apply and sync tools (../prism src/front/mcp/server.ts at e84c223). Each
// reads or writes the user's design/ folder, so each runs locally only (ADR 0015), in the folder the front door
// started in. They answer with their result as JSON; Prism's formatted reports are not ported.

export const contextTool = defineTool({
  id: 'context',
  title: 'Find design context',
  kind: 'knowledge',
  runs: 'local',
  description:
    'Finds what the design system in design/ says before you build: by component id, the component with its states, tokens (with their CSS variables and each theme\'s value), contracts and the decisions behind it; by a job in plain words ("confirm deleting a project", "muted text on a card"), the components, tokens, flows, decisions and open feedback that match. Reports the gaps in each entry. With inFlight, lists the open and changed feedback notes.',
  input: ContextInput,
  example: { job: 'primary action' },
  run: async (input, root) => context(input, await openProject(root)),
});

export const projectTool = defineTool({
  id: 'project',
  title: 'Project tokens',
  kind: 'generator',
  runs: 'local',
  description:
    "Writes the stack's variables from design/tokens: a CSS file per token group and an index under design/css/, each extra theme's CSS, the DTCG resolver, the Tailwind and shadcn maps that design/swash.json turns on (Tailwind v4 CSS with its dark variant, or a Tailwind v3 config when the settings say \"tailwindVersion\": 3), the token and component maps in design/maps/, and DESIGN.md at the repo root in Google's format. Rewrites only what changed, removes generated files no longer produced, and refuses to overwrite a hand-written file, except a hand-written DESIGN.md, which it leaves as it is and lists in `kept` while the run goes on. `notes`, when there, says what the projection changes for existing code: tell the person. Run it after the tokens change.",
  input: z.strictObject({}),
  example: {},
  run: async (_input, root) => project(await openProject(root)),
});

export const generateTool = defineTool({
  id: 'generate',
  title: 'Generate tokens',
  kind: 'generator',
  runs: 'local',
  description:
    "Generates a proposal from a few choices, the same for the same input and seed: colour makes light and dark palettes with every role (ground, surfaces, ink, border, primary, accent, status) that meet the project's contrast floors, with a contrast report; spacing makes a space scale; directions draws two or three aesthetics from the design knowledge for the brief's registers and medium; combinations deals the facets of a design idea, one level of each, so chance pairs them. With write, saves the token files under design/work/<generator>-<seed>/ for the person to review; apply moves them into design/ once accepted. For a type scale use the type-scale tool, and for one colour pair the contrast tool.",
  input: GenerateInput,
  example: { generator: 'colour', input: { brand: '#0e8f8f', scheme: 'analogous' }, write: true },
  run: async (input, root) => generate(input, await openProject(root)),
});

/** Prism's `apply`. `clock` dates the decision note; tests give a fixed one. */
export function applyTool(clock: () => Date = () => new Date()): LocalTool {
  return defineTool({
    id: 'apply',
    title: 'Apply a proposal',
    kind: 'generator',
    runs: 'local',
    description:
      'Moves an accepted proposal from design/work/<proposal>/ into design/ with a decision note saying why, then projects the tokens. Everything is checked before anything is written, and a failed write is undone; a process stopped partway can leave some files written. Call it only when the person has accepted the proposal in their own words; the proposal folder is left as it is.',
    input: ApplyInput,
    example: {
      proposal: 'colour-0',
      note: {
        id: 'teal-palette',
        decision: 'Use the teal palette.',
        reasonType: 'preference',
        why: 'The person chose it from the proposals.',
      },
    },
    run: async (input, root) => apply(input, await openProject(root), clock),
  });
}

export const syncTool = defineTool({
  id: 'sync',
  title: 'Adopt an existing project',
  kind: 'generator',
  runs: 'local',
  description:
    "Observes an existing project: its theme's CSS variables (and the dark theme's), DTCG token files and exported components without an entry, and writes them as a new proposal under design/work/<proposal>/ for the person to review. Reports every value it skipped and why, and in `computed` what each calc() came to, since a token holds a value and not a sum. Apply the proposal once the person accepts it.",
  input: SyncInput,
  example: {},
  run: async (input, root) => sync(input, await openProject(root)),
});
