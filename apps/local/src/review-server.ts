// The review page served on this computer while a session uses it (ADR 0025), so the person can send notes and see
// whether Claude hears them. Two addresses on 127.0.0.1: the review page's, and one the project's pages are read
// from, so the browser keeps their scripts away from the review page and its secret.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import {
  createServer,
  type IncomingMessage,
  type RequestListener,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { BoardInbox, openProject } from '@swash/design';
import {
  SHOWN_TYPES,
  boardItems,
  connectedPage,
  shownFiles,
  type BoardItem,
} from '@swash/surfaces';

const REVIEW_PAGE = 'design/board/review.html';
/** Far more than a long round of notes; anything bigger is not notes. */
const MOST_NOTES = 256 * 1024;

export interface ReviewServer {
  /** The review page's address, its secret after the `#`, where a browser sends it to no server. */
  address: string;
  /** Where Claude waits for notes, with a secret of its own: a command line is easier to see than an address. */
  listen: { port: number; key: string };
  /** Puts what Claude is doing on the page. */
  tell(status: Status): void;
  close(): void;
}

/** What Claude says of itself, one at a time. `pieces` is how many new things will appear on the page one by one. */
export type Status =
  { workingOn: string; pieces?: number | undefined } | { question: string } | { ready: string };

/** What the page is told about Claude. The page puts it in words. */
interface News {
  /** Claude is waiting for notes right now. */
  listening: boolean;
  /** Sends that no one has taken yet. */
  kept: number;
  /** Where the round is: notes taken, then what Claude says of itself; `back` is new work it said nothing about. */
  phase: 'idle' | 'has' | 'working' | 'question' | 'ready' | 'back';
  /** What it is working on, asks or has ready. */
  words: string;
  /** It took more notes since it said what it is working on. */
  handed: boolean;
  /** How many new things it said would come, and how many of those have not. */
  pieces: number;
  coming: number;
  /** When it last gave a sign of life, in milliseconds. */
  at: number;
}

/** How often the board is looked at for new work. */
const LOOK = 400;

export async function serveReview(root: string): Promise<ReviewServer> {
  const files = await openProject(root);
  const pageKey = secret();
  const listenKey = secret();
  const kept: string[] = [];
  const listeners = new Set<ServerResponse>();
  const watchers = new Set<ServerResponse>();
  let round: Pick<News, 'phase' | 'words' | 'handed' | 'pieces' | 'at'> = {
    phase: 'idle',
    words: '',
    handed: false,
    pieces: 0,
    at: Date.now(),
  };
  let board: BoardItem[] = [];
  /** What was on the board when Claude said how many new things would come. */
  let before = new Set<string>();

  const news = (): string => {
    const arrived = board.filter((item) => !before.has(item.key) && item.option !== 'original');
    const claude: News = {
      ...round,
      listening: listeners.size > 0,
      kept: kept.length,
      coming: Math.max(0, round.pieces - arrived.length),
    };
    return `${JSON.stringify({ claude })}\n`;
  };
  const tellAll = (line: string): void => {
    for (const watcher of watchers) watcher.write(line);
  };
  /** Gives everything kept to whoever has waited longest. */
  const handOver = (): void => {
    const [listener] = listeners;
    if (listener && kept.length) {
      listeners.delete(listener);
      const taken = kept.splice(0);
      const was = round;
      round =
        round.phase === 'working'
          ? { ...round, handed: true, at: Date.now() }
          : { phase: 'has', words: '', handed: false, pieces: 0, at: Date.now() };
      listener.once('close', () => {
        if (listener.writableFinished) return;
        // It went away before the notes reached it, so they are still no one's.
        kept.unshift(...taken);
        round = was;
        handOver();
      });
      listener.end(taken.map((file) => `${file}\n`).join(''));
    }
    tellAll(news());
  };

  let written = 0;
  /** Reads the board when it has been written again, and tells the page. */
  const look = async (): Promise<void> => {
    const { mtimeMs } = await stat(path.join(root, REVIEW_PAGE));
    if (mtimeMs === written) return;
    // Fails while the file is half written, and the next look tries again.
    const items = boardItems(await files.read(REVIEW_PAGE));
    const first = written === 0;
    written = mtimeMs;
    board = items;
    if (first) return;
    round = { ...round, at: Date.now(), ...(round.phase === 'has' ? { phase: 'back' } : {}) };
    tellAll(`${JSON.stringify({ board })}\n`);
    tellAll(news());
  };
  await look();
  const looking = setInterval(() => void look().catch(() => undefined), LOOK);

  let lastStamp = 0;
  /** A name no other notes have: names go by the second, and two sends can share one. */
  const nextName = async (): Promise<string> => {
    for (;;) {
      lastStamp = Math.max(Date.now(), lastStamp + 1000);
      const file = `design/feedback/inbox/notes-${stampOf(new Date(lastStamp))}.json`;
      if ('refused' in (await files.locate(file))) return file;
    }
  };

  const pages = await listen(async (request, response) => {
    if (request.headers.host !== hostOf(pages) || request.method !== 'GET')
      return refuse(response, 403);
    const file = await shownFile(request.url ?? '/');
    const type = file && SHOWN_TYPES[path.extname(file).toLowerCase()];
    if (!type) return refuse(response, 404);
    response.writeHead(200, {
      ...HEADERS,
      'content-type': type,
      'content-security-policy': `frame-ancestors http://${hostOf(review)} http://${hostOf(pages)}`,
    });
    response.end(await readFile(path.join(root, file)));
  });

  let shown: { written: number; files: Map<string, string> } | undefined;
  /** The project file a request leads to, when the review page as last written shows it. */
  const shownFile = async (url: string): Promise<string | undefined> => {
    const { mtimeMs } = await stat(path.join(root, REVIEW_PAGE));
    if (shown?.written !== mtimeMs)
      shown = {
        written: mtimeMs,
        files: await shownFiles(files, await files.read(REVIEW_PAGE)),
      };
    const file = decodeURIComponent(new URL(url, 'http://127.0.0.1').pathname).slice(1);
    const place = await files.locate(file);
    // Still the file it was when the list was made, not a link put there since.
    return 'real' in place && place.real === shown.files.get(file) ? place.real : undefined;
  };

  const review = await listen(async (request, response) => {
    const { host, origin } = request.headers;
    if (host !== hostOf(review)) return refuse(response, 403);
    const own = `http://${hostOf(review)}`;
    const key = request.headers['x-swash-key'];
    switch (`${request.method} ${request.url}`) {
      case 'GET /': {
        const page = connectedPage(
          await files.read(REVIEW_PAGE),
          `http://${hostOf(pages)}/design/board/`,
        );
        response.writeHead(200, {
          ...HEADERS,
          'content-type': 'text/html; charset=utf-8',
          'content-security-policy': reviewPolicy(page),
        });
        response.end(page);
        return;
      }
      case 'GET /news':
        if ((origin !== undefined && origin !== own) || !same(key, pageKey))
          return refuse(response, 403);
        response.writeHead(200, { ...HEADERS, 'content-type': 'application/x-ndjson' });
        watchers.add(response);
        response.once('close', () => watchers.delete(response));
        response.write(`${JSON.stringify({ board })}\n`);
        response.write(news());
        return;
      case 'POST /notes': {
        if (origin !== own || !same(key, pageKey)) return refuse(response, 403);
        if (Number(request.headers['content-length']) > MOST_NOTES) return refuse(response, 413);
        const text = await bodyOf(request);
        if (text === undefined) return refuse(response, 413);
        const notes = BoardInbox.safeParse(parsed(text));
        if (!notes.success) return refuse(response, 400);
        const file = await nextName();
        await files.writeDesign?.(file, `${JSON.stringify(notes.data, null, 2)}\n`);
        kept.push(file);
        // A question is over once the person has sent something, whatever it is.
        if (round.phase === 'question') round = { ...round, phase: 'idle', words: '' };
        handOver();
        response.writeHead(204, HEADERS).end();
        return;
      }
      case 'POST /listen':
        // A browser always names the page a POST comes from; only the command line names none.
        if (origin !== undefined || !same(key, listenKey)) return refuse(response, 403);
        response.writeHead(200, { ...HEADERS, 'content-type': 'text/plain; charset=utf-8' });
        response.flushHeaders();
        listeners.add(response);
        response.once('close', () => {
          if (listeners.delete(response)) tellAll(news());
        });
        handOver();
        return;
      default:
        return refuse(response, 404);
    }
  });

  return {
    address: `http://${hostOf(review)}/#key=${pageKey}`,
    listen: { port: portOf(review), key: listenKey },
    tell: (status) => {
      const [phase, words] =
        'workingOn' in status
          ? (['working', status.workingOn] as const)
          : 'question' in status
            ? (['question', status.question] as const)
            : (['ready', status.ready] as const);
      const given = 'workingOn' in status ? status.pieces : undefined;
      if (given !== undefined) before = new Set(board.map((item) => item.key));
      // Told what it is on now, without a new count, the count goes on.
      const going = phase === 'working' && round.phase === 'working' ? round.pieces : 0;
      const pieces = given ?? going;
      round = { phase, words, handed: false, pieces, at: Date.now() };
      tellAll(news());
    },
    close: () => {
      clearInterval(looking);
      for (const server of [review, pages]) {
        server.close();
        server.closeAllConnections();
      }
    },
  };
}

const HEADERS = {
  'cache-control': 'no-store',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};

/** Only the page's own script runs, it talks only to this computer, and no other page can hold it in a frame. */
function reviewPolicy(page: string): string {
  const script = /<script>(.*?)<\/script>/s.exec(page)?.[1] ?? '';
  const hash = createHash('sha256').update(script).digest('base64');
  const local = 'http://127.0.0.1:* http://localhost:* https://127.0.0.1:* https://localhost:*';
  return [
    "default-src 'none'",
    `script-src 'sha256-${hash}'`,
    "style-src 'unsafe-inline'",
    `connect-src 'self' ${local}`,
    `frame-src ${local}`,
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
}

const secret = (): string => randomBytes(32).toString('base64url');

function same(given: string | string[] | undefined, expected: string): boolean {
  const [a, b] = [Buffer.from(String(given)), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
}

/** An address of our own on this computer, on a port the system picks. */
function listen(
  answer: (request: IncomingMessage, response: ServerResponse) => Promise<void>,
): Promise<Server> {
  const listener: RequestListener = (request, response) => {
    // The reason stays here: it may name the project's files.
    answer(request, response).catch(() => refuse(response, 500));
  };
  return new Promise((resolve, reject) => {
    // Every program on 127.0.0.1 shares its cookies, so a page of the project could fill the usual 16 KB and lock the
    // person out of the review page.
    const server = createServer({ maxHeaderSize: 1024 * 1024 }, listener);
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const portOf = (server: Server): number => (server.address() as AddressInfo).port;
const hostOf = (server: Server): string => `127.0.0.1:${portOf(server)}`;

function refuse(response: ServerResponse, status: number): void {
  if (response.headersSent) response.destroy();
  else response.writeHead(status, HEADERS).end();
}

/** The request's text, or undefined once it is longer than notes can be, whatever length it claimed. */
async function bodyOf(request: IncomingMessage): Promise<string | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MOST_NOTES) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The local date and time as the inbox's file names carry it: 20261223-140509. */
function stampOf(time: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${time.getFullYear()}${pad(time.getMonth() + 1)}${pad(time.getDate())}`;
  return `${day}-${pad(time.getHours())}${pad(time.getMinutes())}${pad(time.getSeconds())}`;
}
