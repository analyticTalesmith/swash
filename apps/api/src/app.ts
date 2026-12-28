import { createMcpHandler } from '@modelcontextprotocol/server';
import { runsAnywhere, type ToolDefinition } from '@swash/registry';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import type { Authenticator, Principal } from './auth';
import { createMcpServer, SERVER_INFO } from './mcp';
import { describeTool, invoke } from './tools';
import { fromTraceparent, log, type TraceContext } from './trace';

type Env = { Variables: { trace: TraceContext; principal: Principal } };

/** The body of every error response: a code, and the reference id a user can quote to an operator (H2). */
function errorBody(c: Context<Env>, error: string, extra: object = {}) {
  return { error, ...extra, ref: c.get('trace').traceId };
}

export function createApp({ auth, ...given }: { tools: ToolDefinition[]; auth: Authenticator }) {
  // A local tool reads or writes the user's project, which the hosted server never holds (ADR 0015).
  const tools = given.tools.filter(runsAnywhere);
  const byId = new Map(tools.map((t) => [t.id, t]));
  const app = new Hono<Env>();

  // Tracing first, so every response (refusals included) carries the reference ID.
  app.use(async (c, next) => {
    const trace = fromTraceparent(c.req.header('traceparent'));
    c.set('trace', trace);
    const started = performance.now();
    c.header('x-request-id', trace.traceId);
    await next();
    c.header('x-request-id', trace.traceId);
    const principal = c.get('principal');
    log(c.res.status >= 500 ? 'ERROR' : 'INFO', trace, {
      event: 'request',
      method: c.req.method,
      route: c.req.routePath,
      status: c.res.status,
      ms: Math.round(performance.now() - started),
      // The one line for this request also says what threw, so the reference id finds exactly one line.
      ...(c.error && !(c.error instanceof HTTPException) && { error: c.error.name }),
      ...(principal && {
        userId: principal.userId,
        tenantId: principal.tenantId,
        clientId: principal.clientId,
      }),
    });
  });

  app.get('/healthz', (c) => c.json({ ok: true, version: SERVER_INFO.version }));

  // Everything below needs an approved caller. No tool code runs before this passes.
  app.use('/v1/*', bodyLimit({ maxSize: 64 * 1024 }));
  app.use('/mcp', bodyLimit({ maxSize: 64 * 1024 }));
  for (const path of ['/v1/*', '/mcp'])
    app.use(path, async (c, next) => {
      const result = await auth.authenticate(c.req.raw);
      if (!result.ok) return c.json(errorBody(c, 'unauthorized'), result.status);
      c.set('principal', result.principal);
      await next();
    });

  app.get('/v1/tools', (c) => c.json({ tools: tools.map(describeTool) }));

  app.post('/v1/tools/:id', async (c) => {
    const tool = byId.get(c.req.param('id'));
    if (!tool) return c.json(errorBody(c, 'not_found'), 404);
    const body = await c.req.json().catch(() => undefined);
    if (body === undefined) return c.json(errorBody(c, 'invalid_json'), 400);
    const started = performance.now();
    const outcome = invoke(tool, body);
    log('INFO', c.get('trace'), {
      event: 'tool_call',
      front: 'rest',
      tool: tool.id,
      outcome: outcome.ok ? 'ok' : 'invalid_input',
      ms: Math.round(performance.now() - started),
    });
    return outcome.ok
      ? c.json({ result: outcome.result })
      : c.json(errorBody(c, 'invalid_input', { issues: outcome.issues }), 400);
  });

  app.all('/mcp', async (c) => {
    const trace = c.get('trace');
    const principal = c.get('principal');
    const handler = createMcpHandler(() =>
      createMcpServer(tools, (tool, ms, outcome) =>
        log('INFO', trace, { event: 'tool_call', front: 'mcp', tool, ms: Math.round(ms), outcome }),
      ),
    );
    return handler.fetch(c.req.raw, {
      authInfo: { token: 'redacted', clientId: principal.clientId, scopes: principal.scopes },
    });
  });

  app.notFound((c) => c.json(errorBody(c, 'not_found'), 404));

  app.onError((error, c) => {
    // Deliberate HTTP errors (413 from the body limit, for example) keep their status.
    if (error instanceof HTTPException)
      return c.json(
        errorBody(c, error.status === 413 ? 'payload_too_large' : 'http_error'),
        error.status,
      );
    return c.json(errorBody(c, 'internal'), 500);
  });

  return app;
}
