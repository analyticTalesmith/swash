import { randomBytes } from 'node:crypto';

/**
 * Correlation IDs. The W3C trace ID is the one ID for a request: it comes in on `traceparent` (or is
 * made here), goes out on `x-request-id` so a user can quote it, and is written on every log line in the
 * field Cloud Logging uses to group logs under a trace.
 */
export interface TraceContext {
  traceId: string;
  spanId: string;
}

const TRACEPARENT = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/;
const ZERO_TRACE = '0'.repeat(32);

export function fromTraceparent(header: string | undefined): TraceContext {
  const match = header ? TRACEPARENT.exec(header.trim().toLowerCase()) : null;
  const traceId = match && match[1] !== ZERO_TRACE ? match[1]! : randomBytes(16).toString('hex');
  return { traceId, spanId: randomBytes(8).toString('hex') };
}

/** Only these fields may appear in a log line. Tool inputs, outputs, prompts and tokens never do. */
const LOG_FIELDS = new Set([
  'event',
  'method',
  'route',
  'status',
  'tool',
  'front',
  'ms',
  'userId',
  'tenantId',
  'clientId',
  'outcome',
  'error',
]);

export type LogFields = Partial<Record<string, string | number | boolean>>;

export function logLine(
  severity: 'INFO' | 'WARNING' | 'ERROR',
  trace: TraceContext | undefined,
  fields: LogFields,
): string {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) if (LOG_FIELDS.has(key)) safe[key] = value;
  const project = process.env.GOOGLE_CLOUD_PROJECT;
  return JSON.stringify({
    severity,
    message: fields.event ?? '',
    ...safe,
    ...(trace && {
      'logging.googleapis.com/trace': project
        ? `projects/${project}/traces/${trace.traceId}`
        : trace.traceId,
      'logging.googleapis.com/spanId': trace.spanId,
    }),
  });
}

export function log(
  severity: 'INFO' | 'WARNING' | 'ERROR',
  trace: TraceContext | undefined,
  fields: LogFields,
) {
  const line = logLine(severity, trace, fields);
  if (severity === 'INFO') console.log(line);
  else console.error(line);
}
