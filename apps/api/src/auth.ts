/**
 * Who is calling. The tenant comes from here and only here: never from tool arguments, which the model
 * writes and a prompt injection could fill with someone else's ID.
 */
export interface Principal {
  userId: string;
  tenantId: string;
  clientId: string;
  scopes: string[];
}

export type AuthResult = { ok: true; principal: Principal } | { ok: false; status: 401 | 403 };

export interface Authenticator {
  readonly mode: 'dev-open' | 'oauth';
  authenticate(request: Request): Promise<AuthResult>;
}

/** Local development only: every request is the same fake user. Refused in production. */
export function devOpenAuthenticator(): Authenticator {
  if (process.env.NODE_ENV === 'production')
    throw new Error('AUTH_MODE=dev-open is not allowed when NODE_ENV=production.');
  const principal: Principal = {
    userId: 'dev-user',
    tenantId: 'dev-tenant',
    clientId: 'dev-client',
    scopes: ['tools:run'],
  };
  return { mode: 'dev-open', authenticate: async () => ({ ok: true, principal }) };
}

/**
 * OAuth 2.1 resource server. Token verification (PKCE and CIMD at the authorization server, DPoP proofs
 * here) is not wired yet, so this refuses every request: the service fails closed until it is.
 */
export function oauthAuthenticator(): Authenticator {
  return { mode: 'oauth', authenticate: async () => ({ ok: false, status: 401 }) };
}

export function authenticatorFromEnv(): Authenticator {
  const mode = process.env.AUTH_MODE ?? 'oauth';
  if (mode === 'dev-open') return devOpenAuthenticator();
  if (mode === 'oauth') return oauthAuthenticator();
  throw new Error(`Unknown AUTH_MODE "${mode}".`);
}
