// Fills the source cache for `originality-check --fetch`. The pure parts (robots.txt, HTML to text) are
// exported for tests; fetchSource does the network I/O.

export const AGENT = 'swash-originality-check';

/**
 * Whether robots.txt lets AGENT fetch `path`. Uses the group for AGENT if there is one, else the `*` group;
 * the longest matching Allow or Disallow rule wins (RFC 9309), and an Allow wins a tie.
 */
export function robotsAllows(robotsTxt, path) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const field = m[1].toLowerCase();
    const value = m[2].trim();
    if (field === 'user-agent') {
      if (!lastWasAgent) groups.push((current = { agents: [], rules: [] }));
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (current && (field === 'allow' || field === 'disallow') && value)
      current.rules.push({ allow: field === 'allow', prefix: value });
  }
  const group =
    groups.find((g) => g.agents.includes(AGENT)) ?? groups.find((g) => g.agents.includes('*'));
  if (!group) return true;
  let best = null;
  for (const rule of group.rules) {
    const pattern = new RegExp(
      '^' +
        rule.prefix
          .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\*/g, '.*')
          .replace(/\\\$$/, '$'),
    );
    if (!pattern.test(path)) continue;
    const longer = !best || rule.prefix.length > best.prefix.length;
    const tieAllow = best && rule.prefix.length === best.prefix.length && rule.allow;
    if (longer || tieAllow) best = rule;
  }
  return best ? best.allow : true;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** The readable text of an HTML page: no scripts, styles or tags; block elements end lines. */
export function htmlToText(html) {
  return html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<\/?(p|div|li|h[1-6]|br|tr|section|article|blockquote|pre|dt|dd)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
      if (name[0] === '#')
        return String.fromCodePoint(
          name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)),
        );
      return ENTITIES[name.toLowerCase()] ?? whole;
    })
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

/** How long one request may take before the source is listed as not cached. */
export const TIMEOUT_MS = 20_000;
/** Redirects followed on the same host before giving up. */
const MAX_REDIRECTS = 5;

/**
 * Fetches one source's page as text, honouring robots.txt. Returns `{ text }` or `{ refused }`. Each request
 * gives up after `timeoutMs`. A redirect is followed only on the same host (scheme, name and port): another
 * host has its own robots.txt, which this fetch never read.
 */
export async function fetchSource(url, timeoutMs = TIMEOUT_MS) {
  const headers = { 'user-agent': AGENT };
  const get = (target) =>
    fetch(target, { headers, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
  try {
    let target = new URL(url);
    // RFC 9309: a robots.txt that is missing (4xx) allows everything; one that fails (5xx) allows nothing. Its
    // redirects are followed on the same host; one to another host is refused, since that host's rules govern it.
    let robots = await get(new URL('/robots.txt', target));
    for (let hops = 0; robots.status >= 300 && robots.status < 400; hops++) {
      const next = new URL(robots.headers.get('location') ?? '', robots.url || target);
      if (next.origin !== target.origin || hops === MAX_REDIRECTS)
        return { refused: 'robots.txt redirects elsewhere, so nothing may be fetched' };
      robots = await get(next);
    }
    if (robots.status >= 500)
      return { refused: `robots.txt answered ${robots.status}, so nothing may be fetched` };
    const robotsTxt = robots.ok ? await robots.text() : '';
    for (let hops = 0; ; hops++) {
      if (!robotsAllows(robotsTxt, target.pathname + target.search))
        return { refused: 'robots.txt disallows it' };
      const page = await get(target);
      const location = page.headers.get('location');
      if (page.status >= 300 && page.status < 400 && location) {
        const next = new URL(location, target);
        if (next.origin !== target.origin)
          return { refused: `it redirects to another host (${next.host}), which was not fetched` };
        if (hops === MAX_REDIRECTS) return { refused: `more than ${MAX_REDIRECTS} redirects` };
        target = next;
        continue;
      }
      if (!page.ok) return { refused: `the page answered ${page.status}` };
      const type = page.headers.get('content-type') ?? '';
      if (type.includes('pdf')) return { refused: 'it is a PDF; save its text by hand' };
      const body = await page.text();
      return { text: type.includes('html') ? htmlToText(body) : body };
    }
  } catch (error) {
    if (error.name === 'TimeoutError') return { refused: `no answer within ${timeoutMs / 1000} s` };
    throw error;
  }
}
