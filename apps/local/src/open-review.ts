// The open-review and tell-review tools. The page they share lives as long as this process, so only a session can open one: the
// command line ends as soon as it has answered.
import { fileURLToPath } from 'node:url';
import { DesignError, openProject } from '@swash/design';
import { defineTool, type ToolDefinition } from '@swash/registry';
import { z } from 'zod';
import { serveReview, type ReviewServer } from './review-server';

let inSession = false;
let served: Promise<ReviewServer> | undefined;

/** Lets open-review serve the page from now until the session's input ends. */
export function serveWhileSessionLasts(input: NodeJS.ReadableStream): void {
  inSession = true;
  const stop = () => {
    inSession = false;
    void served?.then((server) => server.close());
  };
  input.once('end', stop);
  input.once('close', stop);
}

const openReview = defineTool({
  id: 'open-review',
  title: 'Open the review page, connected',
  kind: 'generator',
  runs: 'local',
  description:
    'Serves the review page (design/board/review.html, which the board tool writes) at an address only this computer can reach, until this session ends, so the person can send notes from the page without saving a file. Returns `address`, to give to the person whole, and `listen`, a command to run in the background: it ends when the person sends, says which files in design/feedback/inbox/ hold their notes, and is run again after each round. The page tells the person whether it is running. Calling it again returns the same address. With no review page yet, `opened` is false.',
  input: z.strictObject({}),
  example: {},
  run: async (_input, root) => {
    if (!inSession)
      throw new DesignError(
        'open-review works only as an MCP tool in a session, which keeps the page open. From the command line, open design/board/review.html from disk.',
      );
    if ('refused' in (await (await openProject(root)).locate('design/board/review.html')))
      return {
        opened: false,
        reason: 'There is nothing to review yet. Run the board tool first.',
      };
    served ??= serveReview(root);
    const opening = served;
    const server = await opening.catch((error: unknown) => {
      // A board caught half written opens on the next call.
      if (served === opening) served = undefined;
      throw error;
    });
    // The session may have ended while it was starting, with nothing yet to close.
    if (!inSession) server.close();
    const { address, listen } = server;
    // Compiled, this file is swash-local.js itself. Forward slashes, so any shell reads the path as written.
    const program = fileURLToPath(import.meta.url).replaceAll('\\', '/');
    return {
      opened: true,
      address,
      listen: `node "${program}" listen ${listen.port} ${listen.key}`,
    };
  },
});

const Said = z.string().trim().min(1).max(160);
const tellReview = defineTool({
  id: 'tell-review',
  title: 'Say on the review page what you are doing',
  kind: 'generator',
  runs: 'local',
  description:
    'Puts one line on the review page open-review opened, for the person looking at it. Give one of: `workingOn`, when you start on their notes, in their words for the part ("the price" shows "Claude is working on the price."), with `pieces` when that many new options or pages will appear one by one (the page counts them in as the board tool writes each; leave it out when you say more about the same round); `question`, when you need an answer, which they give there or in the chat; `ready`, when it is done, naming it in a few words ("three ways to do the price"). New work shows on the page by itself each time the board tool runs, so nothing needs saying for each piece. `shown` is false when no review page is open.',
  input: z
    .strictObject({
      workingOn: Said.optional(),
      pieces: z.number().int().min(1).max(20).optional(),
      question: z.string().trim().min(1).max(400).optional(),
      ready: Said.optional(),
    })
    .superRefine(({ workingOn, pieces, question, ready }, context) => {
      if ([workingOn, question, ready].filter((said) => said !== undefined).length !== 1)
        context.addIssue({ code: 'custom', message: 'give one of workingOn, question or ready' });
      if (pieces !== undefined && workingOn === undefined)
        context.addIssue({ code: 'custom', path: ['pieces'], message: 'goes with workingOn' });
    }),
  example: { workingOn: 'the price', pieces: 3 },
  run: async ({ workingOn, pieces, question, ready }) => {
    const server = await served;
    if (!server) return { shown: false, reason: 'No review page is open. open-review opens one.' };
    if (workingOn !== undefined) server.tell({ workingOn, pieces });
    else if (question !== undefined) server.tell({ question });
    else if (ready !== undefined) server.tell({ ready });
    return { shown: true };
  },
});

export const tools: ToolDefinition[] = [openReview, tellReview];
