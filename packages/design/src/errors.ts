// From ../prism src/errors.ts at e84c223 (its error class, renamed).
/** An error whose message is a plain sentence a person or agent can act on. */
export class DesignError extends Error {
  override name = 'DesignError';
}
