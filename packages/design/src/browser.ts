// The design module's browser contract (surfaces-module, 2026-12-12): the token projection and the file patterns
// it reads, pure, so the surfaces module's tune panel saves the same CSS the project tool writes. Node code
// imports from the package index instead.
export { projectTokens } from './data/projectTokens';
export { THEME_FILE, TOKEN_FILE } from './data/generatedFiles';
export type { SwashJson } from './schemas/swashJson';
