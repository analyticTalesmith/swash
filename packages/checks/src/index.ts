import type { ToolDefinition } from '@swash/registry';
import { checkTool, verifyTool } from './tools';

// The checks module's public contract (ADR 0015): the check and verify tools, the stamp a generated page
// carries, and the helpers the system and surfaces modules import. Other modules import only from here.

export { checkTool, verifyTool, type CheckSources } from './tools';
export { componentExports } from './checks/drift';
export { isMockup, mockupIdea } from './data/artifactMarks';
export { pageStamp, type PageInput } from './checks/pageStamp';
export { withCulori } from './pageLibraries';
export { drawPage, type Drawn } from './draw/drawPage';
export { openBrowser } from './render/playwright';
export { hasEmptyTargets, stress, type StressCase, type StressParams } from './stress/stress';
export { contrast } from './render/detectors/contrast';
export { over } from './render/detectors/background';
export { CheckInput } from './schemas/checkInput';
export { Evidence } from './schemas/evidence';
export { Finding } from './schemas/finding';
export { Verdict } from './schemas/verdict';
export type { Colour, Snapshot } from './schemas/snapshot';

/** The checks module's tools, for the front doors to compose (see apps/local/src/tools.ts). All run locally. */
export const tools: ToolDefinition[] = [checkTool(), verifyTool()];
