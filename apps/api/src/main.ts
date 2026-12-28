import { serve } from '@hono/node-server';
import { createApp } from './app';
import { authenticatorFromEnv } from './auth';
import { allTools } from './tools';
import { log } from './trace';

const auth = authenticatorFromEnv();
const app = createApp({ tools: allTools(), auth });
const port = Number(process.env.PORT ?? 8080);
// Bind to loopback unless told otherwise; the container sets HOST=0.0.0.0.
const hostname = process.env.HOST ?? '127.0.0.1';

serve({ fetch: app.fetch, port, hostname }, () =>
  log('INFO', undefined, { event: `listening on ${hostname}:${port} (auth ${auth.mode})` }),
);
